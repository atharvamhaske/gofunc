package analysis

import (
	"errors"
	"fmt"
	"sort"

	"github.com/google/pprof/profile"
)

type Function struct {
	Name       string  `json:"name"`
	File       string  `json:"file"`
	Flat       []int64 `json:"flat"`
	Cumulative []int64 `json:"cumulative"`
}
type Sample struct {
	Stack  []string `json:"stack"`
	Values []int64  `json:"values"`
}
type Profile struct {
	Types     []string    `json:"types"`
	Units     []string    `json:"units"`
	Functions []*Function `json:"functions"`
	Samples   []Sample    `json:"samples"`
	Total     []int64     `json:"total"`
}

func ParseProfile(data []byte) (*Profile, error) {
	if len(data) > MaxArtifactBytes {
		return nil, errors.New("profile exceeds 64 MiB limit")
	}
	p, err := profile.ParseData(data)
	if err != nil {
		return nil, err
	}
	if err := p.CheckValid(); err != nil {
		return nil, err
	}
	if len(p.Sample) > MaxEvents {
		return nil, errors.New("profile sample limit exceeded")
	}
	out := &Profile{Types: []string{}, Units: []string{}, Functions: []*Function{}, Samples: []Sample{}, Total: make([]int64, len(p.SampleType))}
	for _, typ := range p.SampleType {
		out.Types = append(out.Types, typ.Type)
		out.Units = append(out.Units, typ.Unit)
	}
	functions := map[string]*Function{}
	for _, s := range p.Sample {
		stack := []string{}
		seen := map[string]bool{}
		addFrame := func(name, file string) {
			key := name + "\x00" + file
			stack = append(stack, name)
			f := functions[key]
			if f == nil {
				f = &Function{Name: name, File: file, Flat: make([]int64, len(s.Value)), Cumulative: make([]int64, len(s.Value))}
				functions[key] = f
			}
			for i, v := range s.Value {
				if len(stack) == 1 {
					f.Flat[i] += v
				}
				if !seen[key] {
					f.Cumulative[i] += v
				}
			}
			seen[key] = true
		}
		for _, loc := range s.Location {
			if len(loc.Line) == 0 {
				var file string
				if loc.Mapping != nil {
					file = loc.Mapping.File
				}
				addFrame(fmt.Sprintf("%#x", loc.Address), file)
			}
			for _, line := range loc.Line {
				if line.Function != nil {
					addFrame(line.Function.Name, line.Function.Filename)
				}
			}
		}
		for i, v := range s.Value {
			out.Total[i] += v
		}
		out.Samples = append(out.Samples, Sample{stack, s.Value})
	}
	for _, f := range functions {
		out.Functions = append(out.Functions, f)
	}
	sort.Slice(out.Functions, func(i, j int) bool { return out.Functions[i].Name < out.Functions[j].Name })
	return out, nil
}
