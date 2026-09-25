//go:build integration

package experiment

import "testing"

func TestRealTooling(t *testing.T) {
	source := `package main
import ("fmt";"time")
func main(){ch:=make(chan int);go func(){time.Sleep(10*time.Millisecond);ch<-42}();fmt.Println(<-ch)}
`
	for _, mode := range []string{"trace", "profile", "race", "escape", "asm", "ssa", "scheduler", "gc"} {
		t.Run(mode, func(t *testing.T) {
			r, err := Run(t.Context(), Request{Source: source, Mode: mode, TimeoutMS: 60000})
			if err != nil {
				t.Fatal(err)
			}
			if r.Error != "" {
				t.Fatalf("%s\n%s", r.Error, r.Output)
			}
			if mode == "trace" {
				if r.Trace == nil || len(r.Trace.Goroutines) == 0 || r.Trace.Incomplete {
					t.Fatalf("invalid trace: %+v", r.Trace)
				}
				found := false
				for _, e := range r.Trace.Events {
					if e.Reason == "chan receive" {
						found = true
					}
				}
				if !found {
					t.Fatal("channel blocking absent")
				}
			}
			if mode == "profile" && len(r.Profiles) != 6 {
				t.Fatalf("profiles=%d", len(r.Profiles))
			}
			if mode == "ssa" && len(r.Artifacts["ssa.html"]) == 0 {
				t.Fatal("SSA absent")
			}
		})
	}
}
