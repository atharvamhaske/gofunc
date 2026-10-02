package experiment

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestInstrumentPreservesLines(t *testing.T) {
	dir := t.TempDir()
	source := "package main\nfunc main() {\n println(42)\n}\n"
	path := filepath.Join(dir, "main.go")
	if err := os.WriteFile(path, []byte(source), 0600); err != nil {
		t.Fatal(err)
	}
	if err := instrument(dir, "."); err != nil {
		t.Fatal(err)
	}
	got, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Count(string(got), "\n") != strings.Count(source, "\n") {
		t.Fatal("instrumentation changed line numbers")
	}
	if !strings.Contains(string(got), "defer gofuncStart()()") {
		t.Fatal("missing collector")
	}
}

func TestRejectModeBeforeExecution(t *testing.T) {
	_, err := Run(context.Background(), Request{Dir: t.TempDir(), Mode: "unknown"})
	if err == nil {
		t.Fatal("invalid mode accepted")
	}
}
