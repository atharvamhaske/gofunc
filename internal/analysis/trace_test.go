package analysis

import (
	"bytes"
	"context"
	"runtime/trace"
	"strings"
	"testing"
	"time"
)

func TestParseRealTrace(t *testing.T) {
	var data bytes.Buffer
	if err := trace.Start(&data); err != nil {
		t.Fatal(err)
	}
	ctx, task := trace.NewTask(context.Background(), "test-task")
	trace.Log(ctx, "request", "abc")
	started, release, done := make(chan struct{}), make(chan struct{}), make(chan struct{})
	go func() {
		close(started)
		<-release
		close(done)
	}()
	<-started
	time.Sleep(time.Millisecond)
	close(release)
	<-done
	task.End()
	trace.Stop()
	r, err := ParseTrace(data.Bytes())
	if err != nil {
		t.Fatal(err)
	}
	if r.Incomplete || len(r.Events) == 0 || len(r.Goroutines) == 0 {
		t.Fatalf("bad trace: %+v", r)
	}
	annotation := false
	for _, e := range r.Events {
		if e.Category == "request" && e.Message == "abc" {
			annotation = true
			if e.Evidence != "application annotation" {
				t.Fatal("annotation mislabeled")
			}
		}
	}
	if !annotation {
		t.Fatal("annotation missing")
	}
	named := false
	for _, g := range r.Goroutines {
		named = named || strings.HasPrefix(g.Name, "github.com/atharvamhaske/gofunc/internal/analysis.TestParseRealTrace")
	}
	if !named {
		t.Fatal("goroutine not named after its start function")
	}
	for _, g := range r.Goroutines {
		for _, s := range g.Segments {
			if s.End < s.Start {
				t.Fatal("negative interval")
			}
			if s.State == "Running" && (s.P < 0 || s.M < 0) {
				t.Fatalf("running interval without P or M: %+v", s)
			}
		}
	}
}
func TestRejectMalformedTrace(t *testing.T) {
	if _, err := ParseTrace([]byte("not a trace")); err == nil {
		t.Fatal("invalid trace accepted")
	}
}

func TestParseTraceKeepsEventsUpToLimit(t *testing.T) {
	var data bytes.Buffer
	if err := trace.Start(&data); err != nil {
		t.Fatal(err)
	}
	for range MaxEvents + 1 {
		trace.Log(context.Background(), "tick", "")
	}
	trace.Stop()
	r, err := ParseTrace(data.Bytes())
	if err != nil {
		t.Fatal(err)
	}
	if !r.Incomplete || len(r.Events) != MaxEvents || r.Duration <= 0 {
		t.Fatalf("incomplete=%v events=%d duration=%d", r.Incomplete, len(r.Events), r.Duration)
	}
}
