package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"runtime/debug"
	"sort"
	"strings"
	"time"

	"github.com/atharvamhaske/gofunc/internal/analysis"
	"github.com/atharvamhaske/gofunc/internal/experiment"
	"github.com/atharvamhaske/gofunc/internal/labs"
	"github.com/atharvamhaske/gofunc/internal/server"
	"github.com/modelcontextprotocol/go-sdk/mcp"
)

const mcpInstructions = `gofunc captures Go execution traces and pprof profiles and summarizes them.
Use run to execute a built-in lab or a local Go project, attach to capture a running program that serves net/http/pprof, inspect to summarize a saved report, trace or pprof file, and diff to compare two saved trace reports.
run executes code with the user's permissions. Every run saves its full report to a file that diff and inspect accept and that https://gofunc.xyz/lab can import.`

type runArgs struct {
	Lab       string   `json:"lab,omitempty" jsonschema:"lab ID from list_labs; leave empty to run a local Go project"`
	Variant   string   `json:"variant,omitempty" jsonschema:"lab variant: minimal (default), production or broken"`
	Dir       string   `json:"dir,omitempty" jsonschema:"absolute path of a local Go module when lab is empty"`
	Entry     string   `json:"entry,omitempty" jsonschema:"package inside dir to run, default ."`
	Mode      string   `json:"mode,omitempty" jsonschema:"trace (default), profile, race, bench, test, escape, gc, metrics or another gofunc mode"`
	Command   []string `json:"command,omitempty" jsonschema:"explicit command for a local project, for example go test ."`
	TimeoutMS int      `json:"timeoutMs,omitempty" jsonschema:"total timeout in milliseconds, 100 to 120000, default 15000"`
}

type pathArgs struct {
	Path string `json:"path" jsonschema:"path to a gofunc JSON report, a runtime/trace file, or a pprof profile"`
}

type attachArgs struct {
	Target  string `json:"target" jsonschema:"address of a running program that serves net/http/pprof, for example localhost:6060"`
	Seconds int    `json:"seconds,omitempty" jsonschema:"capture length in seconds, 1 to 60, default 5"`
}

type diffArgs struct {
	Before string `json:"before" jsonschema:"path to the earlier gofunc trace report"`
	After  string `json:"after" jsonschema:"path to the later gofunc trace report"`
}

func serveMCP(ctx context.Context) error {
	return newMCPServer().Run(ctx, &mcp.StdioTransport{})
}

func newMCPServer() *mcp.Server {
	s := mcp.NewServer(&mcp.Implementation{Name: "gofunc", Version: buildVersion()}, &mcp.ServerOptions{Instructions: mcpInstructions})
	mcp.AddTool(s, &mcp.Tool{Name: "list_labs", Description: "List the built-in Go concurrency labs that run can execute."},
		func(context.Context, *mcp.CallToolRequest, struct{}) (*mcp.CallToolResult, any, error) {
			all, err := labs.All()
			if err != nil {
				return nil, nil, err
			}
			var b strings.Builder
			for _, lab := range all {
				fmt.Fprintf(&b, "- %s: %s. %s\n", lab.ID, lab.Title, lab.Description)
			}
			return text(b.String()), nil, nil
		})
	mcp.AddTool(s, &mcp.Tool{Name: "run", Description: "Run a built-in lab or a local Go project under a gofunc mode (trace by default), save the full report, and summarize waits, stuck goroutines and profile hotspots."},
		func(ctx context.Context, _ *mcp.CallToolRequest, in runArgs) (*mcp.CallToolResult, any, error) {
			req := server.RunRequest{Request: experiment.Request{Dir: in.Dir, Entry: in.Entry, Mode: in.Mode, Command: in.Command, TimeoutMS: in.TimeoutMS}, Lab: in.Lab, Variant: in.Variant}
			if req.Mode == "" {
				req.Mode = "trace"
			}
			if req.Lab == "" && req.Dir == "" {
				return nil, nil, errors.New("set lab or dir")
			}
			if req.Lab == "" && req.Entry == "" {
				req.Entry = "."
			}
			r, err := server.Execute(ctx, req)
			if err != nil {
				return nil, nil, err
			}
			path, err := saveReport(r)
			if err != nil {
				return nil, nil, err
			}
			return text("Saved report: " + path + "\n\n" + summary(r)), nil, nil
		})
	mcp.AddTool(s, &mcp.Tool{Name: "attach", Description: "Capture an execution trace, CPU profile, and goroutine and heap snapshots from a running Go program that serves net/http/pprof, save the report, and summarize it. Use this for a service that hangs or is slow right now."},
		func(ctx context.Context, _ *mcp.CallToolRequest, in attachArgs) (*mcp.CallToolResult, any, error) {
			if in.Seconds == 0 {
				in.Seconds = 5
			}
			r, err := captureService(ctx, in.Target, in.Seconds)
			if err != nil {
				return nil, nil, err
			}
			path, err := saveReport(r)
			if err != nil {
				return nil, nil, err
			}
			return text("Saved report: " + path + "\n\n" + summary(r)), nil, nil
		})
	mcp.AddTool(s, &mcp.Tool{Name: "inspect", Description: "Summarize a saved gofunc report, a runtime/trace file, or a pprof profile."},
		func(_ context.Context, _ *mcp.CallToolRequest, in pathArgs) (*mcp.CallToolResult, any, error) {
			r, err := loadCapture(in.Path)
			if err != nil {
				return nil, nil, err
			}
			return text(summary(r)), nil, nil
		})
	mcp.AddTool(s, &mcp.Tool{Name: "diff", Description: "Compare two saved gofunc trace reports: elapsed time, cumulative wait, and wait reasons ranked by change."},
		func(_ context.Context, _ *mcp.CallToolRequest, in diffArgs) (*mcp.CallToolResult, any, error) {
			var b bytes.Buffer
			if err := diffCaptures([]string{"-markdown", in.Before, in.After}, &b); err != nil {
				return nil, nil, err
			}
			return text(b.String()), nil, nil
		})
	return s
}

func text(s string) *mcp.CallToolResult {
	return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: s}}}
}

// version is set by release builds.
var version string

func buildVersion() string {
	if version != "" {
		return version
	}
	if info, ok := debug.ReadBuildInfo(); ok {
		return info.Main.Version
	}
	return "devel"
}

func saveReport(r *experiment.Report) (string, error) {
	f, err := os.CreateTemp("", "gofunc-*.json")
	if err != nil {
		return "", err
	}
	if err = errors.Join(json.NewEncoder(f).Encode(r), f.Close()); err != nil {
		return "", err
	}
	return f.Name(), nil
}

func loadCapture(path string) (*experiment.Report, error) {
	if strings.HasSuffix(path, ".json") {
		return readCapture(path)
	}
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer func() { _ = f.Close() }()
	data, err := io.ReadAll(io.LimitReader(f, analysis.MaxArtifactBytes+1))
	if err != nil {
		return nil, err
	}
	r := &experiment.Report{Schema: 1}
	if strings.HasSuffix(path, ".pprof") || strings.HasSuffix(path, ".prof") {
		p, err := analysis.ParseProfile(data)
		if err != nil {
			return nil, err
		}
		r.Mode, r.Profiles = "profile", map[string]*analysis.Profile{"profile": p}
		return r, nil
	}
	r.Mode = "trace"
	if r.Trace, err = analysis.ParseTrace(data); err != nil {
		return nil, err
	}
	return r, nil
}

func summary(r *experiment.Report) string {
	var b strings.Builder
	fmt.Fprintf(&b, "Mode %s, exit code %d, %.0f ms\n", r.Mode, r.ExitCode, r.DurationMS)
	if r.Error != "" {
		fmt.Fprintf(&b, "Error: %s\n", r.Error)
	}
	if t := r.Trace; t != nil {
		traceSummary(&b, r, t)
	}
	names := make([]string, 0, len(r.Profiles))
	for name := range r.Profiles {
		names = append(names, name)
	}
	sort.Strings(names)
	for _, name := range names {
		profileSummary(&b, name, r.Profiles[name])
	}
	for _, w := range r.Warnings {
		fmt.Fprintf(&b, "\nNote: %s\n", w)
	}
	if out := strings.TrimSpace(r.Output); out != "" {
		if len(out) > 2000 {
			out = "..." + out[len(out)-2000:]
		}
		fmt.Fprintf(&b, "\n## Output\n%s\n", out)
	}
	return b.String()
}

func traceSummary(b *strings.Builder, r *experiment.Report, t *analysis.Trace) {
	fmt.Fprintf(b, "\n## Trace\nElapsed %s, %d goroutines, %d events.\n", time.Duration(t.Duration), len(t.Goroutines), len(t.Events))
	if t.Incomplete {
		b.WriteString("The capture is incomplete; totals cover recorded intervals only.\n")
	}
	if w, err := summarize(r); err == nil && len(w.reasons) > 0 {
		reasons := make([]string, 0, len(w.reasons))
		for k := range w.reasons {
			reasons = append(reasons, k)
		}
		sort.Slice(reasons, func(i, j int) bool { return w.reasons[reasons[i]] > w.reasons[reasons[j]] })
		fmt.Fprintf(b, "Cumulative wait %s by reason:\n", w.total)
		for _, k := range reasons[:min(5, len(reasons))] {
			fmt.Fprintf(b, "- %s: %s\n", k, w.reasons[k])
		}
	}
	type wait struct {
		g     *analysis.Goroutine
		s     analysis.Segment
		where string
	}
	var stuck, longest []wait
	for _, g := range t.Goroutines {
		if strings.HasPrefix(g.Name, "runtime.") || strings.HasPrefix(g.Name, "runtime/") {
			continue
		}
		for _, s := range g.Segments {
			if s.State != "Waiting" || s.Event < 0 || s.Event >= len(t.Events) {
				continue
			}
			ev := t.Events[s.Event]
			w := wait{g, s, userFrame(ev.ResourceStack, ev.Stack)}
			longest = append(longest, w)
			if s.Open && s.End-s.Start >= t.Duration/10 {
				stuck = append(stuck, w)
			}
		}
	}
	sort.Slice(longest, func(i, j int) bool { return longest[i].s.End-longest[i].s.Start > longest[j].s.End-longest[j].s.Start })
	line := func(w wait) {
		name := ""
		if w.g.Name != "" {
			name = " " + w.g.Name
		}
		fmt.Fprintf(b, "- G%d%s %s for %s at %s\n", w.g.ID, name, reasonOf(t, w.s), time.Duration(w.s.End-w.s.Start), w.where)
	}
	if len(stuck) > 0 {
		b.WriteString("Still waiting when the capture ended, after at least a tenth of it (possible stuck or leaked goroutines):\n")
		for _, w := range stuck[:min(10, len(stuck))] {
			line(w)
		}
	}
	if len(longest) > 0 {
		b.WriteString("Longest single waits:\n")
		for _, w := range longest[:min(5, len(longest))] {
			line(w)
		}
	}
}

func reasonOf(t *analysis.Trace, s analysis.Segment) string {
	if reason := t.Events[s.Event].Reason; reason != "" {
		return "waiting on " + reason
	}
	return "waiting"
}

func userFrame(stacks ...[]analysis.Frame) string {
	for _, stack := range stacks {
		for _, f := range stack {
			if !strings.HasPrefix(f.Function, "runtime.") && !strings.HasPrefix(f.Function, "internal/") {
				return fmt.Sprintf("%s (%s:%d)", f.Function, f.File, f.Line)
			}
		}
	}
	return "no recorded stack"
}

func profileSummary(b *strings.Builder, name string, p *analysis.Profile) {
	if p == nil || len(p.Types) == 0 || len(p.Units) != len(p.Types) || len(p.Total) != len(p.Types) {
		return
	}
	i := len(p.Types) - 1
	fmt.Fprintf(b, "\n## Profile %s (%s, %s)\nTop functions by self weight:\n", name, p.Types[i], p.Units[i])
	fns := make([]*analysis.Function, 0, len(p.Functions))
	for _, f := range p.Functions {
		if len(f.Flat) > i && len(f.Cumulative) > i {
			fns = append(fns, f)
		}
	}
	sort.Slice(fns, func(a, c int) bool { return fns[a].Flat[i] > fns[c].Flat[i] })
	pct := func(v int64) float64 { return 100 * float64(v) / float64(max(1, p.Total[i])) }
	for _, f := range fns[:min(10, len(fns))] {
		fmt.Fprintf(b, "- %s: self %.1f%%, with callees %.1f%%\n", f.Name, pct(f.Flat[i]), pct(f.Cumulative[i]))
	}
}
