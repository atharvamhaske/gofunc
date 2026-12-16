package analysis

import (
	"bytes"
	"slices"
	"testing"

	"github.com/google/pprof/profile"
)

func TestParseProfileUnsymbolizedLeaf(t *testing.T) {
	caller := &profile.Function{ID: 1, Name: "main.work"}
	leaf := &profile.Location{ID: 1, Address: 0x1234}
	parent := &profile.Location{ID: 2, Line: []profile.Line{{Function: caller}}}
	p := &profile.Profile{
		SampleType: []*profile.ValueType{{Type: "samples", Unit: "count"}},
		Function:   []*profile.Function{caller},
		Location:   []*profile.Location{leaf, parent},
		Sample:     []*profile.Sample{{Location: []*profile.Location{leaf, parent}, Value: []int64{7}}},
	}
	var data bytes.Buffer
	if err := p.Write(&data); err != nil {
		t.Fatal(err)
	}
	got, err := ParseProfile(data.Bytes())
	if err != nil {
		t.Fatal(err)
	}
	if stack := got.Samples[0].Stack; !slices.Equal(stack, []string{"0x1234", "main.work"}) {
		t.Fatalf("sample stack = %v", stack)
	}
	if len(got.Functions) != 2 {
		t.Fatalf("got %d function rows, want 2", len(got.Functions))
	}
	for _, f := range got.Functions {
		var wantFlat int64
		if f.Name == "0x1234" {
			wantFlat = 7
		}
		if f.Flat[0] != wantFlat || f.Cumulative[0] != 7 {
			t.Errorf("%s: flat = %d, cumulative = %d", f.Name, f.Flat[0], f.Cumulative[0])
		}
	}
}
