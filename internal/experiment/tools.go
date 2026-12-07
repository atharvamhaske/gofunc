package experiment

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"time"

	"github.com/atharvamhaske/gofunc/internal/runner"
)

// toolWrapper builds the collector using the same bounded, disposable runner.
func toolWrapper(ctx context.Context, goBin string, env []string) ([]byte, error) {
	dir, err := os.MkdirTemp("", "gofunc-wrapper-*")
	if err != nil {
		return nil, err
	}
	defer func() { _ = os.RemoveAll(dir) }()
	if err := os.WriteFile(filepath.Join(dir, "main.go"), []byte(wrapperSource), 0600); err != nil {
		return nil, err
	}
	result, err := runner.Run(ctx, runner.Options{Dir: dir, Args: []string{goBin, "build", "-o", "tool-wrapper", "main.go"}, Env: append(append([]string{}, env...), "GOFLAGS=", "GOWORK=off"), Timeout: 30 * time.Second, MaxCopyBytes: 1 << 20, MaxCopyEntries: 10, MaxOutputBytes: 1 << 20, MaxArtifactBytes: 16 << 20, Artifacts: []string{"tool-wrapper"}})
	if err != nil {
		return nil, fmt.Errorf("build toolexec collector: %w: %s", err, result.Output)
	}
	return result.Artifacts["tool-wrapper"], nil
}

const wrapperSource = `package main
import("encoding/json";"fmt";"os";"os/exec";"path/filepath";"time")
func main(){
 if len(os.Args)<2{fmt.Fprintln(os.Stderr,"missing tool executable");os.Exit(2)}
 start:=time.Now()
 command:=exec.Command(os.Args[1],os.Args[2:]...)
 command.Stdin,command.Stdout,command.Stderr=os.Stdin,os.Stdout,os.Stderr
 err:=command.Run();code:=0
 if err!=nil{code=1;if exit,ok:=err.(*exec.ExitError);ok{code=exit.ExitCode()};if code<0{code=1}}
 executable,pathErr:=os.Executable()
 if pathErr!=nil{fmt.Fprintln(os.Stderr,pathErr);os.Exit(1)}
 row:=map[string]any{"tool":filepath.Base(os.Args[1]),"args":os.Args[2:],"importPath":os.Getenv("TOOLEXEC_IMPORTPATH"),"startedAt":start.UTC().Format(time.RFC3339Nano),"durationNs":time.Since(start).Nanoseconds(),"exitCode":code}
 data,jsonErr:=json.Marshal(row)
 file,openErr:=os.OpenFile(filepath.Join(filepath.Dir(executable),"toolexec.jsonl"),os.O_APPEND|os.O_WRONLY,0600)
 if jsonErr!=nil||openErr!=nil{fmt.Fprintln(os.Stderr,"cannot record tool invocation",jsonErr,openErr);os.Exit(1)}
 _,writeErr:=file.Write(append(data,'\n'));closeErr:=file.Close()
 if writeErr!=nil||closeErr!=nil{fmt.Fprintln(os.Stderr,"cannot finish tool record",writeErr,closeErr);os.Exit(1)}
 os.Exit(code)
}
`
