package experiment

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"go-xray/internal/analysis"
	"go-xray/internal/runner"
)

type Request struct {
	Source     string   `json:"source,omitempty"`
	Dir        string   `json:"dir,omitempty"`
	Command    []string `json:"command,omitempty"`
	Mode       string   `json:"mode"`
	Entry      string   `json:"entry,omitempty"`
	Function   string   `json:"function,omitempty"`
	GOMAXPROCS int      `json:"gomaxprocs,omitempty"`
	GOGC       int      `json:"gogc,omitempty"`
	TimeoutMS  int      `json:"timeoutMs,omitempty"`
}
type Report struct {
	Schema     int                          `json:"schema"`
	Mode       string                       `json:"mode"`
	Source     string                       `json:"source,omitempty"`
	Command    []string                     `json:"command"`
	Output     string                       `json:"output"`
	ExitCode   int                          `json:"exitCode"`
	DurationMS float64                      `json:"durationMs"`
	Error      string                       `json:"error,omitempty"`
	Warnings   []string                     `json:"warnings"`
	Trace      *analysis.Trace              `json:"trace,omitempty"`
	Profiles   map[string]*analysis.Profile `json:"profiles,omitempty"`
	Stats      map[string]any               `json:"stats,omitempty"`
	Artifacts  map[string][]byte            `json:"artifacts,omitempty"`
}

func Run(ctx context.Context, req Request) (*Report, error) {
	if len(req.Source) > 256<<10 {
		return nil, errors.New("source exceeds 256 KiB")
	}
	if req.Mode == "" {
		req.Mode = "trace"
	}
	if req.Entry == "" {
		req.Entry = "."
	}
	if req.TimeoutMS == 0 {
		req.TimeoutMS = 15000
	}
	if req.TimeoutMS < 100 || req.TimeoutMS > 120000 {
		return nil, errors.New("timeout must be 100..120000 ms")
	}
	if req.GOMAXPROCS < 0 || req.GOMAXPROCS > 128 || req.GOGC < 0 || req.GOGC > 10000 {
		return nil, errors.New("invalid runtime parameters")
	}
	if req.Source != "" && req.Dir != "" {
		return nil, errors.New("provide source or directory, not both")
	}
	if req.Source != "" {
		dir, err := os.MkdirTemp("", "xray-source-*")
		if err != nil {
			return nil, err
		}
		defer func() { _ = os.RemoveAll(dir) }()
		req.Dir = dir
		if err := os.WriteFile(filepath.Join(dir, "main.go"), []byte(req.Source), 0600); err != nil {
			return nil, err
		}
		if err := os.WriteFile(filepath.Join(dir, "go.mod"), []byte("module experiment\n\ngo 1.26.0\n\nrequire golang.org/x/sync v0.23.0\n"), 0600); err != nil {
			return nil, err
		}
	}
	if req.Dir == "" {
		return nil, errors.New("source or repository directory is required")
	}
	goBin, err := exec.LookPath("go")
	if err != nil {
		return nil, err
	}
	args := append([]string{}, req.Command...)
	if len(args) == 0 {
		args = []string{goBin, "run", req.Entry}
	}
	isTest := len(args) > 1 && filepath.Base(args[0]) == "go" && args[1] == "test"
	if args[0] == "go" {
		args[0] = goBin
	}
	env := append(os.Environ(), "GOWORK=off", "GOTOOLCHAIN=local", "XRAY_CAPTURE="+req.Mode)
	if req.Source != "" {
		env = append(env, "GOFLAGS=-mod=mod")
	}
	if req.GOMAXPROCS > 0 {
		env = append(env, "GOMAXPROCS="+strconv.Itoa(req.GOMAXPROCS))
	}
	if req.GOGC > 0 {
		env = append(env, "GOGC="+strconv.Itoa(req.GOGC))
	}
	opts := runner.Options{Dir: req.Dir, Env: env, Timeout: time.Duration(req.TimeoutMS) * time.Millisecond, MaxOutputBytes: 2 << 20, MaxCopyBytes: 256 << 20, MaxCopyEntries: 50000, MaxArtifactBytes: analysis.MaxArtifactBytes}
	report := &Report{Schema: 1, Mode: req.Mode, Source: req.Source, Warnings: []string{}, Profiles: map[string]*analysis.Profile{}}
	switch req.Mode {
	case "trace", "profile":
		if isTest {
			flags := []string{"-count=1"}
			if req.Mode == "trace" {
				flags = append(flags, "-trace=execution.trace")
				opts.Artifacts = []string{"execution.trace"}
			} else {
				flags = append(flags, "-cpuprofile=cpu.pprof", "-memprofile=heap.pprof", "-blockprofile=block.pprof", "-mutexprofile=mutex.pprof")
				opts.Artifacts = []string{"cpu.pprof", "heap.pprof", "block.pprof", "mutex.pprof"}
			}
			args = append(append(append([]string{}, args[:2]...), flags...), args[2:]...)
		} else {
			opts.Prepare = func(_ context.Context, dir string) error { return instrument(dir, req.Entry) }
			opts.Artifacts = []string{"stats.json"}
			if req.Mode == "trace" {
				opts.Artifacts = append(opts.Artifacts, "execution.trace")
			} else {
				for _, name := range []string{"cpu", "heap", "allocs", "goroutine", "mutex", "block"} {
					opts.Artifacts = append(opts.Artifacts, name+".pprof")
				}
			}
			report.Warnings = append(report.Warnings, "A deferred collector was inserted into main in a disposable copy. Original line numbers are retained; first-line columns may shift. Collection changes timing, misses init(), and cannot flush after os.Exit or forced termination.")
		}
	case "race":
		if len(args) < 2 || filepath.Base(args[0]) != "go" || (args[1] != "run" && args[1] != "test") {
			return nil, errors.New("race mode requires go run or go test")
		}
		args = append(append([]string{}, args[:2]...), append([]string{"-race"}, args[2:]...)...)
		report.Warnings = append(report.Warnings, "No race report does not prove race freedom. Only exercised paths are checked.")
	case "escape":
		args = []string{goBin, "build", "-gcflags=-m=2", req.Entry}
	case "asm":
		args = []string{goBin, "build", "-gcflags=-S", req.Entry}
	case "ssa":
		if req.Function == "" {
			req.Function = "main"
		}
		if strings.ContainsAny(req.Function, "/\\\x00") {
			return nil, errors.New("invalid SSA function name")
		}
		env = append(env, "GOSSAFUNC="+req.Function)
		opts.Env = env
		args = []string{goBin, "build", req.Entry}
		opts.Artifacts = []string{"ssa.html"}
	case "scheduler":
		env = append(env, "GODEBUG=schedtrace=100,scheddetail=1")
		opts.Env = env
	case "gc":
		env = append(env, "GODEBUG=gctrace=1")
		opts.Env = env
	case "run":
	default:
		return nil, fmt.Errorf("unknown mode %q", req.Mode)
	}
	opts.Args = args
	report.Command = args
	result, runErr := runner.Run(ctx, opts)
	report.Output, report.ExitCode, report.DurationMS = result.Output, result.ExitCode, float64(result.Duration)/float64(time.Millisecond)
	report.Artifacts = result.Artifacts
	if runErr != nil {
		report.Error = runErr.Error()
	}
	if result.OutputTruncated {
		report.Warnings = append(report.Warnings, "Console output exceeded 2 MiB and was truncated.")
	}
	for name, data := range result.Artifacts {
		switch {
		case name == "execution.trace":
			report.Trace, err = analysis.ParseTrace(data)
		case name == "stats.json":
			err = json.Unmarshal(data, &report.Stats)
		case strings.HasSuffix(name, ".pprof"):
			report.Profiles[name], err = analysis.ParseProfile(data)
		}
		if err != nil {
			report.Warnings = append(report.Warnings, name+": "+err.Error())
			err = nil
		}
	}
	return report, nil
}
