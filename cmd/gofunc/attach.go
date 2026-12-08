package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/atharvamhaske/gofunc/internal/analysis"
	"github.com/atharvamhaske/gofunc/internal/experiment"
)

func attach(ctx context.Context, args []string) error {
	set := flag.NewFlagSet("attach", flag.ContinueOnError)
	seconds := set.Int("seconds", 5, "capture length in seconds (1 to 60)")
	if err := set.Parse(args); err != nil {
		return err
	}
	if set.NArg() != 1 {
		return errors.New("usage: gofunc attach [-seconds 5] <host:port>")
	}
	r, err := captureService(ctx, set.Arg(0), *seconds)
	if err != nil {
		return err
	}
	return emitReport(r)
}

// captureService records an execution trace, a CPU profile, and goroutine and
// heap snapshots from a running program that serves net/http/pprof.
func captureService(ctx context.Context, target string, seconds int) (*experiment.Report, error) {
	if seconds < 1 || seconds > 60 {
		return nil, errors.New("seconds must be 1 to 60")
	}
	base := strings.TrimSuffix(strings.TrimSuffix(target, "/"), "/debug/pprof")
	if strings.HasPrefix(base, ":") {
		base = "127.0.0.1" + base
	}
	if !strings.Contains(base, "://") {
		base = "http://" + base
	}
	endpoints := []struct{ name, path string }{
		{"trace", fmt.Sprintf("/debug/pprof/trace?seconds=%d", seconds)},
		{"cpu", fmt.Sprintf("/debug/pprof/profile?seconds=%d", seconds)},
		{"goroutine", "/debug/pprof/goroutine"},
		{"heap", "/debug/pprof/heap"},
	}
	client := &http.Client{Timeout: time.Duration(seconds+15) * time.Second}
	bodies := make([][]byte, len(endpoints))
	errs := make([]error, len(endpoints))
	start := time.Now()
	var wg sync.WaitGroup
	for i, e := range endpoints {
		wg.Go(func() { bodies[i], errs[i] = fetch(ctx, client, base+e.path) })
	}
	wg.Wait()
	r := &experiment.Report{Schema: 1, Mode: "trace", Command: []string{"attach", base}, DurationMS: float64(time.Since(start).Milliseconds()), Warnings: []string{}, Profiles: map[string]*analysis.Profile{}}
	if errs[0] != nil {
		return nil, fmt.Errorf("%w; does the program import net/http/pprof and serve it at %s?", errs[0], base)
	}
	var err error
	if r.Trace, err = analysis.ParseTrace(bodies[0]); err != nil {
		return nil, err
	}
	for i, e := range endpoints[1:] {
		if err := errs[i+1]; err != nil {
			r.Warnings = append(r.Warnings, e.name+" profile skipped: "+err.Error())
			continue
		}
		if r.Profiles[e.name], err = analysis.ParseProfile(bodies[i+1]); err != nil {
			delete(r.Profiles, e.name)
			r.Warnings = append(r.Warnings, e.name+" profile skipped: "+err.Error())
		}
	}
	return r, nil
}

func fetch(ctx context.Context, client *http.Client, url string) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("GET %s: %s", url, resp.Status)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, analysis.MaxArtifactBytes+1))
	if err == nil && len(data) > analysis.MaxArtifactBytes {
		err = fmt.Errorf("GET %s: response exceeds 64 MiB", url)
	}
	return data, err
}
