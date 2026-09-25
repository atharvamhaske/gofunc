package labs

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"strconv"
	"strings"
)

//go:embed catalog.json
var catalog []byte

type Lab struct {
	ID             string            `json:"id"`
	Title          string            `json:"title"`
	Category       string            `json:"category"`
	Description    string            `json:"description"`
	Variants       map[string]string `json:"variants"`
	Question       string            `json:"question"`
	Answer         string            `json:"answer"`
	Diagram        string            `json:"diagram"`
	Prerequisites  []string          `json:"prerequisites"`
	ProductionNote string            `json:"productionNote"`
	Experiments    []string          `json:"experiments"`
	Exercise       string            `json:"exercise"`
	References     []string          `json:"references"`
}

func All() ([]Lab, error) {
	var result []Lab
	err := json.Unmarshal(catalog, &result)
	return result, err
}
func Source(id, variant string, params map[string]int) (string, error) {
	all, err := All()
	if err != nil {
		return "", err
	}
	if variant == "" {
		variant = "minimal"
	}
	for _, lab := range all {
		if lab.ID == id {
			source, ok := lab.Variants[variant]
			if !ok {
				return "", fmt.Errorf("unknown variant %q", variant)
			}
			defaults := map[string]int{"jobs": 8, "workers": 3, "buffer": 2, "delayMS": 8}
			for key, value := range params {
				old, ok := defaults[key]
				if !ok {
					return "", fmt.Errorf("unknown parameter %q", key)
				}
				maxValue := 64
				if key == "delayMS" {
					maxValue = 100
				}
				if value < 0 || value > maxValue || ((key == "workers" || key == "jobs") && value == 0) {
					return "", fmt.Errorf("parameter %s out of range", key)
				}
				source = strings.Replace(source, "const "+key+" = "+strconv.Itoa(old), "const "+key+" = "+strconv.Itoa(value), 1)
			}
			return source, nil
		}
	}
	return "", fmt.Errorf("unknown lab %q", id)
}
