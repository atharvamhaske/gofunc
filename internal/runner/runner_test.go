//go:build darwin || linux

package runner_test

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/atharvamhaske/gofunc/internal/runner"
)

func options(t *testing.T, script string) runner.Options {
	t.Helper()
	return runner.Options{
		Dir: t.TempDir(), Args: []string{"/bin/sh", "-c", script},
		Env: []string{"PATH=/usr/bin:/bin"}, Timeout: 5 * time.Second,
		MaxOutputBytes: 1024, MaxCopyBytes: 1 << 20, MaxCopyEntries: 100,
		MaxArtifactBytes: 1 << 20,
	}
}

func TestRunPreservesSourceAndCleansWorkspace(t *testing.T) {
	t.Parallel()
	opts := options(t, "pwd; printf changed > input.txt; printf result > result.txt")
	opts.Artifacts = []string{"result.txt"}
	if err := os.WriteFile(filepath.Join(opts.Dir, "input.txt"), []byte("original"), 0600); err != nil {
		t.Fatal(err)
	}
	result, err := runner.Run(t.Context(), opts)
	if err != nil {
		t.Fatal(err)
	}
	if result.ExitCode != 0 || string(result.Artifacts["result.txt"]) != "result" {
		t.Fatalf("unexpected result: %+v", result)
	}
	original, err := os.ReadFile(filepath.Join(opts.Dir, "input.txt"))
	if err != nil || string(original) != "original" {
		t.Fatalf("original changed: %q, %v", original, err)
	}
	if _, err := os.Stat(filepath.Join(opts.Dir, "result.txt")); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("artifact leaked into source: %v", err)
	}
	if _, err := os.Stat(strings.TrimSpace(result.Output)); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("temporary workspace remains: %v", err)
	}
}

func TestRunBoundsOutputAndReportsFailure(t *testing.T) {
	t.Parallel()
	opts := options(t, "printf abcdef; printf ghijkl >&2; exit 7")
	opts.MaxOutputBytes = 5
	result, err := runner.Run(t.Context(), opts)
	if err == nil || result.ExitCode != 7 || len(result.Output) != 5 || !result.OutputTruncated {
		t.Fatalf("result = %+v, error = %v", result, err)
	}
}

func TestRunTimeout(t *testing.T) {
	t.Parallel()
	opts := options(t, "sleep 30 & wait")
	opts.Timeout = 100 * time.Millisecond
	start := time.Now()
	_, err := runner.Run(t.Context(), opts)
	if !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("expected deadline error, got %v", err)
	}
	if time.Since(start) > 3*time.Second {
		t.Fatal("cancellation did not promptly release inherited output pipes")
	}
}

func TestRunRejectsInvalidInputs(t *testing.T) {
	t.Parallel()
	for _, test := range []struct {
		name string
		edit func(*runner.Options)
	}{
		{"empty command", func(o *runner.Options) { o.Args = nil }},
		{"unbounded timeout", func(o *runner.Options) { o.Timeout = 0 }},
		{"escaping artifact", func(o *runner.Options) { o.Artifacts = []string{"../outside"} }},
		{"absolute artifact", func(o *runner.Options) { o.Artifacts = []string{"/etc/passwd"} }},
		{"duplicate artifact", func(o *runner.Options) { o.Artifacts = []string{"trace", "trace"} }},
		{"missing command", func(o *runner.Options) { o.Args = []string{"/no/such/command"} }},
	} {
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()
			opts := options(t, "true")
			test.edit(&opts)
			if _, err := runner.Run(t.Context(), opts); err == nil {
				t.Fatal("expected rejection")
			}
		})
	}
}

func TestRunRejectsSymlinks(t *testing.T) {
	t.Parallel()
	opts := options(t, "true")
	if err := os.Symlink("/etc/passwd", filepath.Join(opts.Dir, "outside")); err != nil {
		t.Fatal(err)
	}
	if _, err := runner.Run(t.Context(), opts); err == nil {
		t.Fatal("expected source symlink rejection")
	}
	opts = options(t, "ln -s /etc/passwd artifact")
	opts.Artifacts = []string{"artifact"}
	if _, err := runner.Run(t.Context(), opts); err == nil {
		t.Fatal("expected artifact symlink rejection")
	}
}

func TestRunRejectsOversizedAndStaleArtifacts(t *testing.T) {
	t.Parallel()
	opts := options(t, "printf abc > one; printf def > two")
	opts.Artifacts = []string{"one", "two"}
	opts.MaxArtifactBytes = 5
	if _, err := runner.Run(t.Context(), opts); err == nil {
		t.Fatal("expected combined artifact size rejection")
	}
	opts = options(t, "true")
	opts.Artifacts = []string{"trace"}
	if err := os.WriteFile(filepath.Join(opts.Dir, "trace"), []byte("old"), 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := runner.Run(t.Context(), opts); err == nil {
		t.Fatal("expected stale artifact rejection")
	}
}

func TestRunCopyLimitsAndCancellation(t *testing.T) {
	t.Parallel()
	opts := options(t, "true")
	if err := os.WriteFile(filepath.Join(opts.Dir, "large"), []byte("12345"), 0600); err != nil {
		t.Fatal(err)
	}
	opts.MaxCopyBytes = 4
	if _, err := runner.Run(t.Context(), opts); err == nil {
		t.Fatal("expected copy limit rejection")
	}
	ctx, cancel := context.WithCancel(t.Context())
	cancel()
	if _, err := runner.Run(ctx, opts); !errors.Is(err, context.Canceled) {
		t.Fatalf("expected cancellation, got %v", err)
	}
}
