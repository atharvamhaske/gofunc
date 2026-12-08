package main

import (
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"math"
	"os"
	"sort"
	"strings"
	"text/tabwriter"
	"time"

	"github.com/atharvamhaske/gofunc/internal/analysis"
	"github.com/atharvamhaske/gofunc/internal/experiment"
)

func readCapture(path string) (*experiment.Report, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer func() { _ = f.Close() }()
	data, err := io.ReadAll(io.LimitReader(f, analysis.MaxArtifactBytes+1))
	if err != nil {
		return nil, err
	}
	if len(data) > analysis.MaxArtifactBytes {
		return nil, errors.New("capture exceeds 64 MiB")
	}
	var r experiment.Report
	if err = json.Unmarshal(data, &r); err != nil {
		return nil, fmt.Errorf("%s: %w", path, err)
	}
	if r.Schema != 1 || r.Mode == "" {
		return nil, fmt.Errorf("%s: expected a schema 1 gofunc report", path)
	}
	return &r, nil
}

type waits struct {
	elapsed, total time.Duration
	reasons        map[string]time.Duration
}

func summarize(r *experiment.Report) (waits, error) {
	w := waits{reasons: map[string]time.Duration{}}
	t := r.Trace
	if r.Error != "" || r.ExitCode != 0 || t == nil || t.Incomplete || len(t.Events) == 0 || t.Duration < 0 {
		return w, errors.New("a successful, complete trace report is required")
	}
	w.elapsed = time.Duration(t.Duration)
	for _, g := range t.Goroutines {
		if g == nil {
			return w, errors.New("invalid goroutine")
		}
		for _, s := range g.Segments {
			if s.State != "Waiting" {
				continue
			}
			if s.Start < 0 || s.End < s.Start || s.End > t.Duration || s.Event < 0 || s.Event >= len(t.Events) {
				return w, errors.New("invalid wait interval")
			}
			reason := t.Events[s.Event].Reason
			if reason == "" {
				reason = "unspecified"
			}
			d := time.Duration(s.End - s.Start)
			if d > math.MaxInt64-w.total {
				return w, errors.New("wait duration overflow")
			}
			w.total += d
			w.reasons[reason] += d
		}
	}
	return w, nil
}

func diffCaptures(args []string, out io.Writer) error {
	fs := flag.NewFlagSet("diff", flag.ContinueOnError)
	md := fs.Bool("markdown", false, "emit a Markdown table")
	if err := fs.Parse(args); err != nil {
		return err
	}
	if fs.NArg() != 2 {
		return errors.New("usage: gofunc diff [-markdown] before.json after.json")
	}
	var runs [2]waits
	for i, path := range fs.Args() {
		r, err := readCapture(path)
		if err != nil {
			return err
		}
		runs[i], err = summarize(r)
		if err != nil {
			return fmt.Errorf("%s: %w", path, err)
		}
	}
	a, b := runs[0], runs[1]
	keys := map[string]bool{}
	for k := range a.reasons {
		keys[k] = true
	}
	for k := range b.reasons {
		keys[k] = true
	}
	var names []string
	for k := range keys {
		names = append(names, k)
	}
	change := func(k string) time.Duration { return (b.reasons[k] - a.reasons[k]).Abs() }
	sort.Slice(names, func(i, j int) bool {
		if change(names[i]) == change(names[j]) {
			return names[i] < names[j]
		}
		return change(names[i]) > change(names[j])
	})
	tw := tabwriter.NewWriter(out, 0, 4, 2, ' ', 0)
	line := func(fields ...string) {
		if *md {
			_, _ = fmt.Fprintln(tw, "| "+strings.Join(fields, " | ")+" |")
		} else {
			_, _ = fmt.Fprintln(tw, strings.Join(fields, "\t"))
		}
	}
	line("Metric", "Before", "After", "Change")
	if *md {
		line("---", "---:", "---:", "---:")
	}
	row := func(name string, x, y time.Duration) {
		delta := (y - x).String()
		if y > x {
			delta = "+" + delta
		}
		line(name, x.String(), y.String(), delta)
	}
	row("Trace elapsed", a.elapsed, b.elapsed)
	row("Cumulative goroutine wait", a.total, b.total)
	for _, k := range names {
		name := strings.Join(strings.Fields(k), " ")
		if *md {
			name = strings.ReplaceAll(name, "|", "\\|")
		}
		row("Wait / "+name, a.reasons[k], b.reasons[k])
	}
	return tw.Flush()
}
