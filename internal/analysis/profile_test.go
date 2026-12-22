package analysis

import (
	"bytes"
	"slices"
	"testing"

	"github.com/google/pprof/profile"
)

// encodeProfile builds a CPU-style profile where each stack lists its frames
// leaf first, as pprof does, and values[i] belongs to stacks[i].
func encodeProfile(t *testing.T, stacks [][]string, values [][]int64) []byte {
	t.Helper()
	p := &profile.Profile{
		SampleType: []*profile.ValueType{{Type: "samples", Unit: "count"}, {Type: "cpu", Unit: "nanoseconds"}},
	}
	locations := map[string]*profile.Location{}
	for i, stack := range stacks {
		sample := &profile.Sample{Value: values[i]}
		for _, name := range stack {
			loc := locations[name]
			if loc == nil {
				id := uint64(len(locations) + 1)
				fn := &profile.Function{ID: id, Name: name, Filename: name + ".go"}
				loc = &profile.Location{ID: id, Line: []profile.Line{{Function: fn, Line: 1}}}
				locations[name] = loc
				p.Function = append(p.Function, fn)
				p.Location = append(p.Location, loc)
			}
			sample.Location = append(sample.Location, loc)
		}
		p.Sample = append(p.Sample, sample)
	}
	var b bytes.Buffer
	if err := p.Write(&b); err != nil {
		t.Fatal(err)
	}
	return b.Bytes()
}

func checkFunctions(t *testing.T, p *Profile, want []Function) {
	t.Helper()
	if len(p.Functions) != len(want) {
		t.Fatalf("functions=%d want %d", len(p.Functions), len(want))
	}
	for i, w := range want {
		got := p.Functions[i]
		if got.Name != w.Name || got.File != w.File || !slices.Equal(got.Flat, w.Flat) || !slices.Equal(got.Cumulative, w.Cumulative) {
			t.Errorf("function %d = %+v want %+v", i, *got, w)
		}
	}
}

func TestParseProfileTotals(t *testing.T) {
	p, err := ParseProfile(encodeProfile(t,
		[][]string{{"leaf", "main"}, {"main"}, {"leaf", "other", "main"}},
		[][]int64{{1, 10}, {2, 20}, {4, 40}},
	))
	if err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(p.Types, []string{"samples", "cpu"}) || !slices.Equal(p.Units, []string{"count", "nanoseconds"}) {
		t.Fatalf("types=%v units=%v", p.Types, p.Units)
	}
	if !slices.Equal(p.Total, []int64{7, 70}) {
		t.Fatalf("total=%v", p.Total)
	}
	checkFunctions(t, p, []Function{
		{Name: "leaf", File: "leaf.go", Flat: []int64{5, 50}, Cumulative: []int64{5, 50}},
		{Name: "main", File: "main.go", Flat: []int64{2, 20}, Cumulative: []int64{7, 70}},
		{Name: "other", File: "other.go", Flat: []int64{0, 0}, Cumulative: []int64{4, 40}},
	})
	if len(p.Samples) != 3 || !slices.Equal(p.Samples[2].Stack, []string{"leaf", "other", "main"}) || !slices.Equal(p.Samples[2].Values, []int64{4, 40}) {
		t.Fatalf("samples=%+v", p.Samples)
	}
}

func TestParseProfileCountsRecursionOncePerSample(t *testing.T) {
	p, err := ParseProfile(encodeProfile(t,
		[][]string{{"walk", "walk", "walk", "main"}, {"leaf", "walk", "walk", "main"}},
		[][]int64{{1, 10}, {2, 20}},
	))
	if err != nil {
		t.Fatal(err)
	}
	checkFunctions(t, p, []Function{
		{Name: "leaf", File: "leaf.go", Flat: []int64{2, 20}, Cumulative: []int64{2, 20}},
		{Name: "main", File: "main.go", Flat: []int64{0, 0}, Cumulative: []int64{3, 30}},
		{Name: "walk", File: "walk.go", Flat: []int64{1, 10}, Cumulative: []int64{3, 30}},
	})
}

func TestParseProfileRejectsInvalidData(t *testing.T) {
	if _, err := ParseProfile([]byte("not a profile")); err == nil {
		t.Fatal("invalid profile accepted")
	}
}
