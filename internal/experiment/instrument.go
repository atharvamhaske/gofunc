package experiment

import (
	"errors"
	"go/ast"
	"go/build"
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"strings"
)

func instrument(dir, entry string) error {
	if !filepath.IsLocal(entry) {
		return errors.New("entry must be a relative package directory")
	}
	dir = filepath.Join(dir, entry)
	files, err := os.ReadDir(dir)
	if err != nil {
		return err
	}
	var target string
	var source []byte
	var offset int
	for _, file := range files {
		if file.IsDir() || !strings.HasSuffix(file.Name(), ".go") || strings.HasSuffix(file.Name(), "_test.go") {
			continue
		}
		match, err := build.Default.MatchFile(dir, file.Name())
		if err != nil {
			return err
		}
		if !match {
			continue
		}
		path := filepath.Join(dir, file.Name())
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		set := token.NewFileSet()
		parsed, err := parser.ParseFile(set, path, data, 0)
		if err != nil {
			return err
		}
		if parsed.Name.Name != "main" {
			continue
		}
		for _, decl := range parsed.Decls {
			fn, ok := decl.(*ast.FuncDecl)
			if !ok {
				continue
			}
			if fn.Name.Name == "gofuncStart" {
				return errors.New("reserved gofuncStart name already exists")
			}
			if fn.Name.Name == "main" && fn.Recv == nil && fn.Body != nil {
				if target != "" {
					return errors.New("multiple main functions; select a single entry package")
				}
				target, source, offset = path, data, set.Position(fn.Body.Lbrace).Offset+1
			}
		}
	}
	if target == "" {
		return errors.New("no main function in entry package; use go test or choose -entry")
	}
	patched := append([]byte{}, source[:offset]...)
	patched = append(patched, []byte(" defer gofuncStart()(); ")...)
	patched = append(patched, source[offset:]...)
	if err := os.WriteFile(target, patched, 0600); err != nil {
		return err
	}
	helper, err := os.OpenFile(filepath.Join(dir, "zz_gofunc_capture.go"), os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		return err
	}
	_, writeErr := helper.WriteString(captureSource)
	return errors.Join(writeErr, helper.Close())
}

const captureSource = `package main
import (
 "encoding/json"
 "fmt"
 "os"
 "runtime"
 "runtime/pprof"
 "runtime/metrics"
 "runtime/trace"
 "time"
)
func gofuncStart() func() {
 mode:=os.Getenv("GOFUNC_CAPTURE");start:=time.Now()
 var before runtime.MemStats;runtime.ReadMemStats(&before)
 var file *os.File
 if mode=="trace" || mode=="profile" {
  name:="execution.trace";if mode=="profile"{name="cpu.pprof";runtime.SetBlockProfileRate(1);runtime.SetMutexProfileFraction(1)}
  var err error;file,err=os.Create(name);if err!=nil{panic(err)}
  if mode=="trace"{err=trace.Start(file)}else{err=pprof.StartCPUProfile(file)}
  if err!=nil{panic(err)}
 }
 return func(){
  elapsed:=time.Since(start)
  if mode=="trace"{trace.Stop()};if mode=="profile"{pprof.StopCPUProfile()}
  if file!=nil{if err:=file.Close();err!=nil{fmt.Fprintln(os.Stderr,err)}}
  if mode=="profile"{for _,name:=range []string{"heap","allocs","goroutine","mutex","block","threadcreate"}{
   f,err:=os.Create(name+".pprof");if err!=nil{panic(err)}
   if err:=pprof.Lookup(name).WriteTo(f,0);err!=nil{panic(err)};if err:=f.Close();err!=nil{panic(err)}
  }}
  if mode=="metrics" {
   descriptions:=metrics.All();samples:=make([]metrics.Sample,len(descriptions))
   for i,d:=range descriptions{samples[i].Name=d.Name};metrics.Read(samples)
   rows:=make([]map[string]any,0,len(samples))
   for i,s:=range samples{
    row:=map[string]any{"name":s.Name,"description":descriptions[i].Description,"cumulative":descriptions[i].Cumulative}
    switch s.Value.Kind(){
    case metrics.KindUint64:row["kind"]="uint64";row["value"]=s.Value.Uint64()
    case metrics.KindFloat64:row["kind"]="float64";row["value"]=s.Value.Float64()
    case metrics.KindFloat64Histogram:
     h:=s.Value.Float64Histogram();bounds:=make([]string,len(h.Buckets));for j,b:=range h.Buckets{bounds[j]=fmt.Sprint(b)}
     row["kind"]="histogram";row["buckets"]=bounds;row["counts"]=h.Counts
    default:row["kind"]="unavailable"
    };rows=append(rows,row)
   }
   f,err:=os.Create("metrics.json");if err!=nil{panic(err)};if err:=json.NewEncoder(f).Encode(rows);err!=nil{panic(err)};if err:=f.Close();err!=nil{panic(err)}
  }
  var after runtime.MemStats;runtime.ReadMemStats(&after)
  stats:=map[string]any{"elapsedNs":elapsed.Nanoseconds(),"allocBytes":after.TotalAlloc-before.TotalAlloc,"allocObjects":after.Mallocs-before.Mallocs,"gcCycles":after.NumGC-before.NumGC,"gcPauseNs":after.PauseTotalNs-before.PauseTotalNs,"heapBytes":after.HeapAlloc,"goroutinesAtEnd":runtime.NumGoroutine(),"goVersion":runtime.Version(),"gomaxprocs":runtime.GOMAXPROCS(0)}
  f,err:=os.Create("stats.json");if err!=nil{panic(err)};if err:=json.NewEncoder(f).Encode(stats);err!=nil{panic(err)};if err:=f.Close();err!=nil{panic(err)}
 }
}
`
