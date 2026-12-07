package main

import (
	"context"
	"net/http"
	"net/http/httptest"
	"net/http/pprof"
	"strings"
	"testing"
)

func TestCaptureService(t *testing.T) {
	mux := http.NewServeMux()
	mux.HandleFunc("/debug/pprof/", pprof.Index)
	mux.HandleFunc("/debug/pprof/profile", pprof.Profile)
	mux.HandleFunc("/debug/pprof/trace", pprof.Trace)
	srv := httptest.NewServer(mux)
	defer srv.Close()
	stuck := make(chan struct{})
	defer close(stuck)
	go func() { <-stuck }()
	r, err := captureService(context.Background(), srv.URL, 1)
	if err != nil {
		t.Fatal(err)
	}
	if r.Trace == nil || len(r.Trace.Goroutines) == 0 || len(r.Warnings) != 0 {
		t.Fatalf("bad report: trace %v, warnings %v", r.Trace != nil, r.Warnings)
	}
	for _, name := range []string{"cpu", "goroutine", "heap"} {
		if r.Profiles[name] == nil {
			t.Fatalf("missing %s profile", name)
		}
	}
	if !strings.Contains(summary(r), "chan receive") {
		t.Fatal("stuck goroutine missing from summary")
	}
	if _, err := captureService(context.Background(), srv.URL+"/missing", 1); err == nil || !strings.Contains(err.Error(), "net/http/pprof") {
		t.Fatalf("expected a pprof hint, got %v", err)
	}
}
