package runner_test

import (
	"context"
	"errors"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/atharvamhaske/gofunc/internal/runner"
)

func windowsOptions(t *testing.T, command string, timeout time.Duration) runner.Options {
	t.Helper()
	return runner.Options{
		Dir: t.TempDir(), Args: []string{os.Getenv("ComSpec"), "/c", command},
		Env: os.Environ(), Timeout: timeout,
		MaxOutputBytes: 1024, MaxCopyBytes: 1 << 20, MaxCopyEntries: 100,
		MaxArtifactBytes: 1 << 20,
	}
}

func TestRunOnWindows(t *testing.T) {
	result, err := runner.Run(t.Context(), windowsOptions(t, "echo ok", 10*time.Second))
	if err != nil || result.ExitCode != 0 || strings.TrimSpace(result.Output) != "ok" {
		t.Fatalf("result=%+v err=%v", result, err)
	}
}

func TestRunStopsWindowsProcessTreeOnTimeout(t *testing.T) {
	start := time.Now()
	_, err := runner.Run(t.Context(), windowsOptions(t, "ping -n 30 127.0.0.1 >NUL", time.Second))
	if !errors.Is(err, context.DeadlineExceeded) || time.Since(start) > 10*time.Second {
		t.Fatalf("err=%v after %s", err, time.Since(start))
	}
}
