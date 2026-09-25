package analysis

import (
	"errors"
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
		for _, loc := range s.Location {
			for _, line := range loc.Line {
				if line.Function == nil {
					continue
				}
				name := line.Function.Name
				key := name + "\x00" + line.Function.Filename
				stack = append(stack, name)
				f := functions[key]
				if f == nil {
					f = &Function{Name: name, File: line.Function.Filename, Flat: make([]int64, len(s.Value)), Cumulative: make([]int64, len(s.Value))}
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
