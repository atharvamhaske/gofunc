// Run without arguments to capture a request in two cooperating processes.
package main

import (
	"context"
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/exec"
	"runtime/trace"
	"time"
)

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run() error {
	if len(os.Args) == 3 && os.Args[1] == "client" {
		return client(os.Args[2])
	}
	file, err := os.Create("server.trace")
	if err != nil {
		return err
	}
	defer func() { _ = file.Close() }()
	if err := trace.Start(file); err != nil {
		return err
	}
	defer trace.Stop()
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return err
	}
	server := &http.Server{ReadHeaderTimeout: time.Second, Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ctx, task := trace.NewTask(r.Context(), "serve request")
		defer task.End()
		trace.Log(ctx, "request", r.Header.Get("X-Request-ID"))
		trace.WithRegion(ctx, "downstream work", func() { time.Sleep(20 * time.Millisecond) })
		_, _ = fmt.Fprintln(w, "request complete")
	})}
	served := make(chan error, 1)
	go func() { served <- server.Serve(listener) }()
	executable, err := os.Executable()
	if err != nil {
		return errors.Join(err, stop(server, served))
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	command := exec.CommandContext(ctx, executable, "client", "http://"+listener.Addr().String())
	command.Stdout, command.Stderr = os.Stdout, os.Stderr
	err = command.Run()
	return errors.Join(err, stop(server, served))
}

func stop(server *http.Server, served <-chan error) error {
	err := server.Close()
	if serveErr := <-served; !errors.Is(serveErr, http.ErrServerClosed) {
		err = errors.Join(err, serveErr)
	}
	return err
}

func client(url string) error {
	file, err := os.Create("client.trace")
	if err != nil {
		return err
	}
	defer func() { _ = file.Close() }()
	if err := trace.Start(file); err != nil {
		return err
	}
	defer trace.Stop()
	ctx, task := trace.NewTask(context.Background(), "client request")
	defer task.End()
	requestID := "demo-request-1"
	trace.Log(ctx, "request", requestID)
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return err
	}
	request.Header.Set("X-Request-ID", requestID)
	response, err := (&http.Client{Timeout: 3 * time.Second}).Do(request)
	if err != nil {
		return err
	}
	defer func() { _ = response.Body.Close() }()
	if response.StatusCode != http.StatusOK {
		return fmt.Errorf("server returned %s", response.Status)
	}
	fmt.Println("Import client.trace and server.trace in the Distributed view.")
	return nil
}
