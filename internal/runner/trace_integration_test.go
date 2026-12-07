//go:build integration && (darwin || linux)

package runner_test

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"
	"time"

	"github.com/atharvamhaske/gofunc/internal/runner"
)

func TestRunCapturesRealGoTrace(t *testing.T) {
	opts := options(t, "")
	for name, content := range map[string]string{
		"go.mod": "module experiment\n\ngo 1.26.0\n",
		"channel_test.go": `package experiment
import "testing"
func TestChannel(t *testing.T) {
    ch := make(chan int)
    go func() { ch <- 42 }()
    if got := <-ch; got != 42 { t.Fatalf("got %d", got) }
}
`,
	} {
		if err := os.WriteFile(filepath.Join(opts.Dir, name), []byte(content), 0600); err != nil {
			t.Fatal(err)
		}
	}
	goBin, err := exec.LookPath("go")
	if err != nil {
		t.Fatal(err)
	}
	opts.Args = []string{goBin, "test", "-count=1", "-trace=execution.trace", "."}
	opts.Env = append(os.Environ(), "GOWORK=off", "GOTOOLCHAIN=local", "GOPROXY=off")
	opts.Timeout = time.Minute
	opts.Artifacts = []string{"execution.trace"}
	result, err := runner.Run(t.Context(), opts)
	if err != nil {
		t.Fatalf("run: %v\n%s", err, result.Output)
	}
	trace := result.Artifacts["execution.trace"]
	if len(trace) == 0 {
		t.Fatal("no trace captured")
	}
	tracePath := filepath.Join(t.ArtifactDir(), "execution.trace")
	if err := os.WriteFile(tracePath, trace, 0600); err != nil {
		t.Fatal(err)
	}
	cmd := exec.CommandContext(t.Context(), goBin, "tool", "trace", "-pprof=sched", tracePath)
	profile, err := cmd.Output()
	if err != nil || len(profile) == 0 {
		t.Fatalf("Go rejected trace: profile bytes=%d, error=%v", len(profile), err)
	}
	t.Logf("captured %d trace bytes; Go produced %d scheduler profile bytes; artifact: %s", len(trace), len(profile), tracePath)
}
