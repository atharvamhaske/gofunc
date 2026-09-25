//go:build hosted

package server

import (
	"go-xray/internal/experiment"
	"testing"
)

func TestIsolatedLab(t *testing.T) {
	r, err := runHosted(t.Context(), Config{Image: "go-xray-sandbox:local"}, RunRequest{Request: experiment.Request{Mode: "trace", GOMAXPROCS: 2}, Lab: "worker-pool", Variant: "minimal"})
	if err != nil {
		t.Fatal(err)
	}
	if r.Error != "" {
		t.Fatalf("%s\n%s", r.Error, r.Output)
	}
	if r.Trace == nil || len(r.Trace.Goroutines) == 0 {
		t.Fatal("missing isolated runtime trace")
	}
}
