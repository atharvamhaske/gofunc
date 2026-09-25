//go:build integration

package labs

import (
	"go-xray/internal/experiment"
	"testing"
)

func TestExecutableCatalog(t *testing.T) {
	all, err := All()
	if err != nil {
		t.Fatal(err)
	}
	for _, lab := range all {
		t.Run(lab.ID, func(t *testing.T) {
			for _, variant := range []string{"minimal", "production", "broken"} {
				source, err := Source(lab.ID, variant, nil)
				if err != nil {
					t.Fatal(err)
				}
				mode := "run"
				var command []string
				if variant == "broken" {
					command = []string{"go", "build", "."}
				}
				r, err := experiment.Run(t.Context(), experiment.Request{Source: source, Mode: mode, Command: command, TimeoutMS: 60000})
				if err != nil {
					t.Fatal(err)
				}
				if r.Error != "" {
					t.Fatalf("%s: %s\n%s", variant, r.Error, r.Output)
				}
			}
		})
	}
}
