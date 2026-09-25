//go:build darwin || linux

// Package runner executes trusted local commands in disposable repository copies.
// It is not a security sandbox: commands retain the user's filesystem and network access.
package runner

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"sync"
	"syscall"
	"time"
)

// Options makes execution limits and the command's environment explicit.
type Options struct {
	Dir              string
	Args             []string
	Env              []string // Complete environment; nil means an empty environment.
	Timeout          time.Duration
	MaxOutputBytes   int
	MaxCopyBytes     int64
	MaxCopyEntries   int
	MaxArtifactBytes int64                               // Combined size of all requested artifacts.
	Artifacts        []string                            // Relative regular-file paths, created by the command.
	Prepare          func(context.Context, string) error // Runs only against the disposable copy.
}

type Result struct {
	Output          string
	OutputTruncated bool
	ExitCode        int // -1 if the command did not start or was killed.
	Duration        time.Duration
	Artifacts       map[string][]byte
}

// Run copies Dir, executes Args without an implicit shell, collects artifacts,
// and removes the copy. Results, including partial output, accompany failures.
// Descendants that deliberately leave the process group cannot be cleaned up.
func Run(ctx context.Context, opts Options) (result Result, err error) {
	result.ExitCode = -1
	if opts.Dir == "" || len(opts.Args) == 0 || opts.Args[0] == "" {
		return result, errors.New("directory and command are required")
	}
	if opts.Timeout <= 0 || opts.MaxOutputBytes <= 0 || opts.MaxCopyBytes <= 0 || opts.MaxCopyEntries <= 0 || opts.MaxArtifactBytes <= 0 {
		return result, errors.New("timeout and all resource limits must be positive")
	}
	seen := make(map[string]bool)
	for _, path := range opts.Artifacts {
		if !filepath.IsLocal(path) || filepath.Clean(path) != path || path == "." || seen[path] {
			return result, fmt.Errorf("invalid or duplicate artifact path %q", path)
		}
		seen[path] = true
	}
	ctx, cancel := context.WithTimeout(ctx, opts.Timeout)
	defer cancel()
	if err := ctx.Err(); err != nil {
		return result, err
	}
	source, err := filepath.EvalSymlinks(opts.Dir)
	if err != nil {
		return result, fmt.Errorf("resolve repository: %w", err)
	}
	source, err = filepath.Abs(source)
	if err != nil {
		return result, fmt.Errorf("resolve repository: %w", err)
	}
	work, err := os.MkdirTemp("", "go-xray-*")
	if err != nil {
		return result, fmt.Errorf("create workspace: %w", err)
	}
	defer func() {
		if cleanupErr := os.RemoveAll(work); cleanupErr != nil {
			err = errors.Join(err, fmt.Errorf("remove workspace: %w", cleanupErr))
		}
	}()
	resolvedWork, err := filepath.EvalSymlinks(work)
	if err != nil {
		return result, err
	}
	if relative, err := filepath.Rel(source, resolvedWork); err != nil || filepath.IsLocal(relative) {
		return result, errors.New("temporary workspace must be outside the source directory")
	}
	if err := copyRepository(ctx, source, work, opts); err != nil {
		return result, fmt.Errorf("copy repository: %w", err)
	}
	for _, path := range opts.Artifacts {
		if _, err := os.Lstat(filepath.Join(work, path)); !errors.Is(err, fs.ErrNotExist) {
			return result, fmt.Errorf("artifact path must not already exist: %s", path)
		}
	}
	if opts.Prepare != nil {
		if err := opts.Prepare(ctx, work); err != nil {
			return result, fmt.Errorf("prepare workspace: %w", err)
		}
	}
	output := &boundedOutput{limit: opts.MaxOutputBytes}
	cmd := exec.CommandContext(ctx, opts.Args[0], opts.Args[1:]...)
	cmd.Dir = work
	cmd.Env = append([]string{}, opts.Env...)
	cmd.Stdout, cmd.Stderr = output, output
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	cmd.Cancel = func() error { return killGroup(cmd.Process.Pid) }
	cmd.WaitDelay = 250 * time.Millisecond
	start := time.Now()
	if err := cmd.Start(); err != nil {
		return result, fmt.Errorf("start command: %w", err)
	}
	waitErr := cmd.Wait()
	killErr := killGroup(cmd.Process.Pid)
	result.Duration = time.Since(start)
	result.ExitCode = cmd.ProcessState.ExitCode()
	result.Output, result.OutputTruncated = output.buffer.String(), output.truncated
	result.Artifacts, err = collectArtifacts(ctx, work, opts.Artifacts, opts.MaxArtifactBytes)
	if waitErr != nil {
		err = errors.Join(err, fmt.Errorf("execute command: %w", waitErr))
	}
	if killErr != nil && !errors.Is(killErr, os.ErrProcessDone) {
		err = errors.Join(err, fmt.Errorf("clean up process group: %w", killErr))
	}
	return result, errors.Join(err, ctx.Err())
}

func killGroup(pid int) error {
	err := syscall.Kill(-pid, syscall.SIGKILL)
	if errors.Is(err, syscall.ESRCH) {
		return os.ErrProcessDone
	}
	return err
}

func copyRepository(ctx context.Context, source, dest string, opts Options) error {
	var copied int64
	var entries int
	return filepath.WalkDir(source, func(path string, entry fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if err := ctx.Err(); err != nil {
			return err
		}
		relative, err := filepath.Rel(source, path)
		if err != nil {
			return err
		}
		if relative == "." {
			if !entry.IsDir() {
				return errors.New("source must be a directory")
			}
			return nil
		}
		if entry.Name() == ".git" {
			if entry.IsDir() {
				return filepath.SkipDir
			}
			return nil
		}
		entries++
		if entries > opts.MaxCopyEntries {
			return errors.New("repository entry limit exceeded")
		}
		target := filepath.Join(dest, relative)
		if entry.IsDir() {
			return os.Mkdir(target, 0700)
		}
		info, err := entry.Info()
		if err != nil {
			return err
		}
		if !info.Mode().IsRegular() {
			return fmt.Errorf("unsupported file %s: symlinks and special files cannot be copied", relative)
		}
		if info.Size() > opts.MaxCopyBytes-copied {
			return errors.New("repository byte limit exceeded")
		}
		n, err := copyFile(path, target, info.Mode(), opts.MaxCopyBytes-copied)
		copied += n
		return err
	})
}

func copyFile(source, dest string, mode fs.FileMode, limit int64) (int64, error) {
	in, err := os.Open(source)
	if err != nil {
		return 0, err
	}
	defer func() { _ = in.Close() }()
	out, err := os.OpenFile(dest, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600|mode.Perm()&0111)
	if err != nil {
		return 0, err
	}
	n, copyErr := io.Copy(out, io.LimitReader(in, limit))
	var extra [1]byte
	if count, readErr := in.Read(extra[:]); count != 0 || (readErr != nil && !errors.Is(readErr, io.EOF)) {
		copyErr = errors.Join(copyErr, errors.New("repository changed or exceeded byte limit during copy"), readErr)
	}
	return n, errors.Join(copyErr, out.Close())
}

func collectArtifacts(ctx context.Context, dir string, paths []string, limit int64) (map[string][]byte, error) {
	artifacts := make(map[string][]byte)
	root, err := os.OpenRoot(dir)
	if err != nil {
		return artifacts, err
	}
	defer func() { _ = root.Close() }()
	for _, path := range paths {
		if err := ctx.Err(); err != nil {
			return artifacts, err
		}
		info, err := root.Lstat(path)
		if err != nil {
			return artifacts, fmt.Errorf("inspect artifact %s: %w", path, err)
		}
		if !info.Mode().IsRegular() || info.Size() > limit {
			return artifacts, fmt.Errorf("artifact %s is not a regular file or exceeds the combined byte limit", path)
		}
		file, err := root.Open(path)
		if err != nil {
			return artifacts, fmt.Errorf("open artifact %s: %w", path, err)
		}
		data, readErr := io.ReadAll(io.LimitReader(file, info.Size()))
		closeErr := file.Close()
		if err := errors.Join(readErr, closeErr); err != nil {
			return artifacts, fmt.Errorf("read artifact %s: %w", path, err)
		}
		if int64(len(data)) != info.Size() {
			return artifacts, fmt.Errorf("artifact %s changed during collection", path)
		}
		artifacts[path] = data
		limit -= int64(len(data))
	}
	return artifacts, nil
}

type boundedOutput struct {
	mu        sync.Mutex
	buffer    bytes.Buffer
	limit     int
	truncated bool
}

func (b *boundedOutput) Write(p []byte) (int, error) {
	b.mu.Lock()
	defer b.mu.Unlock()
	n := min(len(p), b.limit-b.buffer.Len())
	_, _ = b.buffer.Write(p[:n])
	b.truncated = b.truncated || n != len(p)
	return len(p), nil
}
