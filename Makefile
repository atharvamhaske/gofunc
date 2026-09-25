.PHONY: test integration check build wasm web dev tui sandbox
build:
	go build -o bin/go-xray ./cmd/go-xray
wasm:
	mkdir -p web/public
	GOOS=js GOARCH=wasm go build -o web/public/trace.wasm ./cmd/tracewasm
	cp "$$(go env GOROOT)/lib/wasm/wasm_exec.js" web/public/wasm_exec.js
web: wasm
	bun run build
dev: build web
	./bin/go-xray serve
tui: build
	bun run tui
sandbox:
	docker build -f Dockerfile.sandbox -t go-xray-sandbox:local .
test:
	go test -race ./...
integration:
	go test -tags=integration -v ./...
check: test integration
	go vet ./...
	bun run check:tui
	bun test tui/app.test.tsx web/src/model.test.ts
	bun run build
