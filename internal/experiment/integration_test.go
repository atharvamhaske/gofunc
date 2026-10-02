//go:build integration

package experiment

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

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
			if mode == "profile" && len(r.Profiles) != 7 {
				t.Fatalf("profiles=%d", len(r.Profiles))
			}
			if mode == "ssa" && len(r.Artifacts["ssa.html"]) == 0 {
				t.Fatal("SSA absent")
			}
		})
	}
}

func TestEngineeringTools(t *testing.T) {
	dir := t.TempDir()
	files := map[string]string{
		"go.mod":  "module fixture\n\ngo 1.26.0\n",
		"main.go": "package main\nfunc twice(v int)int{return v*2}\nfunc main(){println(twice(21))}\n",
		"main_test.go": `package main
import "testing"
func TestTwice(t *testing.T){if twice(2)!=4{t.Fatal("wrong")}}
func BenchmarkTwice(b *testing.B){for b.Loop(){_ = twice(2)}}
func FuzzTwice(f *testing.F){f.Add(2);f.Fuzz(func(t *testing.T,v int){if twice(v)!=v+v{t.Fatal("wrong")}})}
`,
	}
	for name, data := range files {
		if err := os.WriteFile(filepath.Join(dir, name), []byte(data), 0600); err != nil {
			t.Fatal(err)
		}
	}
	for _, mode := range []string{"test", "bench", "coverage", "vet", "packages", "build", "tools", "metrics", "toolexec", "checkptr", "pgo", "fuzz", "pprof"} {
		t.Run(mode, func(t *testing.T) {
			r, err := Run(t.Context(), Request{Dir: dir, Mode: mode, Function: "FuzzTwice", TimeoutMS: 120000})
			if err != nil {
				t.Fatal(err)
			}
			if r.Error != "" {
				t.Fatalf("%s: %s", r.Error, r.Output)
			}
			switch mode {
			case "test":
				if !strings.Contains(r.Output, `"Action":"pass"`) {
					t.Fatal("test result absent")
				}
			case "bench":
				if !strings.Contains(r.Output, "ns/op") {
					t.Fatal("benchmark absent")
				}
			case "coverage":
				if !strings.HasPrefix(string(r.Artifacts["coverage.out"]), "mode: atomic") {
					t.Fatal("coverage absent")
				}
			case "metrics":
				var rows []map[string]any
				if err := json.Unmarshal(r.Artifacts["metrics.json"], &rows); err != nil {
					t.Fatal(err)
				}
				if len(rows) == 0 {
					t.Fatal("metrics absent")
				}
			case "toolexec":
				lines := strings.Split(strings.TrimSpace(string(r.Artifacts[".gofunc-tools/toolexec.jsonl"])), "\n")
				found := false
				for _, line := range lines {
					var row map[string]any
					if err := json.Unmarshal([]byte(line), &row); err != nil {
						t.Fatal(err)
					}
					if row["tool"] == "compile" {
						found = true
					}
				}
				if !found {
					t.Fatal("compiler invocation absent")
				}
			case "pprof":
				if len(r.Profiles) != 7 {
					t.Fatal("profile family incomplete")
				}
			}
		})
	}
	original, _ := os.ReadFile(filepath.Join(dir, "main.go"))
	if string(original) != files["main.go"] {
		t.Fatal("original changed")
	}
}
