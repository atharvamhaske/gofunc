// Package analysis converts tooling artifacts to evidence-bearing view models.
package analysis

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"sort"
	"strings"

	"golang.org/x/exp/trace"
)

const MaxArtifactBytes = 64 << 20
const MaxEvents = 200000

type Frame struct {
	Function string `json:"function"`
	File     string `json:"file"`
	Line     uint64 `json:"line"`
}
type Event struct {
	ID            int     `json:"id"`
	Time          int64   `json:"time"`
	Kind          string  `json:"kind"`
	G             int64   `json:"g"`
	Actor         int64   `json:"actor"`
	P             int64   `json:"p"`
	M             int64   `json:"m"`
	From          string  `json:"from,omitempty"`
	To            string  `json:"to,omitempty"`
	Reason        string  `json:"reason,omitempty"`
	Detail        string  `json:"detail"`
	Explanation   string  `json:"explanation"`
	Evidence      string  `json:"evidence"`
	Stack         []Frame `json:"stack"`
	ResourceStack []Frame `json:"resourceStack,omitempty"`
	Category      string  `json:"category,omitempty"`
	Message       string  `json:"message,omitempty"`
	Value         uint64  `json:"value,omitempty"`
}
type Segment struct {
	Start int64  `json:"start"`
	End   int64  `json:"end"`
	State string `json:"state"`
	Event int    `json:"event"`
	P     int64  `json:"p"`
	M     int64  `json:"m"`
	Open  bool   `json:"open,omitempty"`
}
type Goroutine struct {
	ID       int64     `json:"id"`
	Parent   int64     `json:"parent"`
	Name     string    `json:"name"`
	Segments []Segment `json:"segments"`
}
type Trace struct {
	Duration   int64        `json:"duration"`
	Events     []Event      `json:"events"`
	Goroutines []*Goroutine `json:"goroutines"`
	Warnings   []string     `json:"warnings"`
	Incomplete bool         `json:"incomplete"`
}

func ParseTrace(data []byte) (result *Trace, err error) {
	if len(data) > MaxArtifactBytes {
		return nil, errors.New("trace exceeds 64 MiB limit")
	}
	defer func() {
		if p := recover(); p != nil {
			result = nil
			err = fmt.Errorf("trace parser rejected input: %v", p)
		}
	}()
	reader, err := trace.NewReader(bytes.NewReader(data))
	if err != nil {
		return nil, fmt.Errorf("open trace: %w", err)
	}
	result = &Trace{Events: []Event{}, Goroutines: []*Goroutine{}, Warnings: []string{
		"G-M-P identifiers describe the event's executing context, not a permanent assignment.",
		"Channel identities, message values, and exact work-stealing decisions are not supplied by ordinary traces. No communication arrows are inferred.",
	}}
	groups := map[int64]*Goroutine{}
	named := map[int64]bool{}
	var origin trace.Time
	for {
		e, readErr := reader.ReadEvent()
		if errors.Is(readErr, io.EOF) {
			break
		}
		if readErr != nil {
			result.Incomplete = true
			result.Warnings = append(result.Warnings, "Incomplete trace: "+readErr.Error())
			break
		}
		if len(result.Events) == MaxEvents {
			result.Incomplete = true
			result.Warnings = append(result.Warnings, fmt.Sprintf("Incomplete trace: kept the first %d events. Capture a shorter interval to see the rest.", MaxEvents))
			break
		}
		if len(result.Events) == 0 {
			origin = e.Time()
		}
		ev := Event{ID: len(result.Events), Time: int64(e.Time() - origin), Kind: e.Kind().String(), G: int64(e.Goroutine()), Actor: int64(e.Goroutine()), P: int64(e.Proc()), M: int64(e.Thread()), Detail: e.String(), Evidence: "runtime/trace", Stack: frames(e.Stack())}
		ev.Explanation = "Recorded by the Go runtime. Inspect the event details and stack; additional causality is not established."
		switch e.Kind() {
		case trace.EventStateTransition:
			st := e.StateTransition()
			ev.Reason, ev.ResourceStack = st.Reason, frames(st.Stack)
			if st.Resource.Kind == trace.ResourceGoroutine {
				ev.G = int64(st.Resource.Goroutine())
				from, to := st.Goroutine()
				ev.From, ev.To = from.String(), to.String()
				ev.Explanation = explain(ev)
				g := groups[ev.G]
				if g == nil {
					g = &Goroutine{ID: ev.G, Parent: -1, Name: fmt.Sprintf("G%d", ev.G), Segments: []Segment{}}
					groups[ev.G] = g
				}
				if from == trace.GoNotExist && to == trace.GoRunnable {
					g.Parent = ev.Actor
				}
				if !named[ev.G] && len(ev.ResourceStack) > 0 {
					g.Name, named[ev.G] = entryFunction(ev.ResourceStack), true
				}
				if len(g.Segments) > 0 {
					g.Segments[len(g.Segments)-1].End = ev.Time
					g.Segments[len(g.Segments)-1].Open = false
				}
				p, m := int64(-1), int64(-1)
				if to == trace.GoRunning {
					p, m = ev.P, ev.M
				}
				g.Segments = append(g.Segments, Segment{Start: ev.Time, End: ev.Time, State: ev.To, Event: ev.ID, P: p, M: m, Open: true})
			} else {
				ev.G = -1
			}
		case trace.EventLog:
			log := e.Log()
			ev.Category, ev.Message = log.Category, log.Message
			ev.Evidence = "application annotation"
			ev.Explanation = "Application code recorded this annotation. Its meaning is defined by the instrumented application, not guaranteed by the runtime."
		case trace.EventMetric:
			metric := e.Metric()
			ev.Category = metric.Name
			if metric.Value.Kind() == trace.ValueUint64 {
				ev.Value = metric.Value.Uint64()
			}
			ev.Explanation = "Runtime metric sample: " + ev.Category + ". This is a sampled measurement, not an individual allocation."
		}
		result.Events = append(result.Events, ev)
		result.Duration = max(result.Duration, ev.Time)
	}
	if len(result.Events) == 0 {
		return nil, errors.New("trace contains no readable events")
	}
	for _, g := range groups {
		if len(g.Segments) > 0 {
			g.Segments[len(g.Segments)-1].End = result.Duration
		}
		result.Goroutines = append(result.Goroutines, g)
	}
	sort.Slice(result.Goroutines, func(i, j int) bool { return result.Goroutines[i].ID < result.Goroutines[j].ID })
	return result, nil
}

// entryFunction names a goroutine after the outermost non-runtime frame of
// its stack, which is the function it started in, so the name stays stable
// while the goroutine blocks in runtime code.
func entryFunction(stack []Frame) string {
	for i := len(stack) - 1; i >= 0; i-- {
		if !strings.HasPrefix(stack[i].Function, "runtime.") {
			return stack[i].Function
		}
	}
	return stack[len(stack)-1].Function
}

func frames(stack trace.Stack) []Frame {
	result := []Frame{}
	for f := range stack.Frames() {
		result = append(result, Frame{f.Func, f.File, f.Line})
	}
	return result
}
func explain(e Event) string {
	prefix := fmt.Sprintf("G%d changed from %s to %s.", e.G, e.From, e.To)
	switch e.To {
	case "Running":
		return prefix + " It received execution time. A runnable goroutine is not guaranteed to run immediately."
	case "Runnable":
		return prefix + " It is eligible to run; this does not mean it has started executing."
	case "Waiting":
		if strings.Contains(e.Reason, "chan") {
			return prefix + " The runtime reports " + e.Reason + ". It could not complete that channel operation immediately. The trace does not identify a message or prove which peer will unblock it."
		}
		return prefix + " Runtime reason: " + e.Reason + ". Waiting at the end of a capture alone does not prove a deadlock or leak."
	case "Syscall":
		return prefix + " It entered a system call. This does not prove that the call blocked for the entire interval."
	case "NotExist":
		return prefix + " The runtime recorded the end of this goroutine."
	default:
		return prefix + " Runtime reason: " + e.Reason
	}
}
