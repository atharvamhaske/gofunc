package server

import (
	"net/http/httptest"
	"strings"
	"testing"
)

func TestLocalBoundary(t *testing.T) {
	h, err := Handler(Config{})
	if err != nil {
		t.Fatal(err)
	}
	for _, test := range []struct {
		name, host, origin, header, body string
		status                           int
	}{
		{"remote host", "attacker.example", "", "1", "{}", 403},
		{"remote origin", "127.0.0.1:7070", "https://attacker.example", "1", "{}", 403},
		{"missing header", "127.0.0.1:7070", "", "", "{}", 403},
		{"unknown JSON field", "127.0.0.1:7070", "", "1", `{"injected":true}`, 400},
		{"trailing JSON", "127.0.0.1:7070", "", "1", `{} {}`, 400},
	} {
		t.Run(test.name, func(t *testing.T) {
			req := httptest.NewRequest("POST", "http://"+test.host+"/api/run", strings.NewReader(test.body))
			req.Header.Set("Origin", test.origin)
			req.Header.Set("X-Xray-Local", test.header)
			req.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			h.ServeHTTP(w, req)
			if w.Code != test.status {
				t.Fatalf("status=%d, want %d", w.Code, test.status)
			}
		})
	}
}
func TestHostedBoundary(t *testing.T) {
	if _, err := Handler(Config{Hosted: true}); err == nil {
		t.Fatal("unconfigured hosted runner accepted")
	}
	h, err := Handler(Config{Hosted: true, Token: "test-invitation-token-long-enough", AllowedOrigin: "https://lab.example", Image: "test"})
	if err != nil {
		t.Fatal(err)
	}
	for _, test := range []struct {
		name, token, body string
		status            int
	}{
		{"unauthenticated", "", `{}`, 401},
		{"source injection", "test-invitation-token-long-enough", `{"lab":"worker-pool","source":"package main"}`, 400},
		{"unknown parameter", "test-invitation-token-long-enough", `{"lab":"worker-pool","params":{"shell":1}}`, 400},
	} {
		t.Run(test.name, func(t *testing.T) {
			req := httptest.NewRequest("POST", "http://localhost/api/run", strings.NewReader(test.body))
			req.Header.Set("Authorization", "Bearer "+test.token)
			req.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			h.ServeHTTP(w, req)
			if w.Code != test.status {
				t.Fatalf("status=%d body=%s", w.Code, w.Body.String())
			}
		})
	}
}
