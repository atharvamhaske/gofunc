package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"os"

	"gofunc/internal/experiment"
	"gofunc/internal/server"
)

func workerPoolDemo(ctx context.Context, args []string) error {
	if len(args) == 0 || args[0] != "worker-pool" {
		return errors.New("usage: gofunc demo worker-pool [-out viewer.html]")
	}
	fs := flag.NewFlagSet("demo worker-pool", flag.ContinueOnError)
	output := fs.String("out", "", "write the comparison without launching a browser")
	if err := fs.Parse(args[1:]); err != nil {
		return err
	}
	if fs.NArg() != 0 {
		return errors.New("unexpected demo arguments")
	}
	var views []captureView
	for _, workers := range []int{1, 4} {
		label := fmt.Sprintf("%d workers", workers)
		if workers == 1 {
			label = "1 worker"
		}
		fmt.Fprintln(os.Stderr, "Capturing 8 jobs with", label)
		r, err := server.Execute(ctx, server.RunRequest{Lab: "worker-pool", Params: map[string]int{"workers": workers, "jobs": 8}, Request: experiment.Request{Mode: "trace", TimeoutMS: 120000}})
		if err != nil {
			return err
		}
		if r.Error != "" {
			return fmt.Errorf("%s: %s\n%s", label, r.Error, r.Output)
		}
		if r.Trace == nil || r.Trace.Incomplete {
			return fmt.Errorf("%s: missing or incomplete trace", label)
		}
		jobs := 0
		for _, ev := range r.Trace.Events {
			if ev.Category == "worker-pool.completed" {
				jobs++
			}
		}
		if jobs != 8 {
			return fmt.Errorf("%s: expected eight job completions, captured %d", label, jobs)
		}
		views = append(views, captureView{"Worker Pool · " + label, r})
	}
	return showCaptures(*output, views)
}
