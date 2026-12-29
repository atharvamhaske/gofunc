---
title: Data Races in Go: Why 8 Goroutines Counting to 1000 Get 4876
description: Eight goroutines each add 1000 to a counter. The answer should be 8000. It was 4876, then 6424, then 5507. Here is why n++ is not one operation, what go run -race actually reports, and the two fixes that give 8000 every time.
image: /blog/data-race/cover.webp
imageAlt: Ink drawing of two pipes meeting at a cracked joint above one tank, blue water spraying from the crack and spilling over both sides of the tank
tags: Go concurrency, Data race, Race detector, sync/atomic, Tutorial
date: 2026-12-29
published: true
---

Eight goroutines. Each one adds 1 to a shared counter a thousand times. `wg.Wait()` makes sure they all finish. The answer is 8000, and you can check it in your head.

I ran it five times:

```text
4876
6424
5507
5912
6549
```

No panic, no error, no warning. Just a different wrong number on every run. That is a data race, and the reason it is so dangerous is visible right there: it does not crash. It quietly loses work, and how much it loses depends on timing you do not control.

## The code

This is the Broken variant of the gofunc Data Race lab:

```go
func run(ctx context.Context) {
	n := 0
	var wg sync.WaitGroup
	for i := 0; i < jobs; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for j := 0; j < 1000; j++ {
				n++
			}
		}()
	}
	wg.Wait()
	fmt.Println(n)
}
```

`jobs` is 8. The `WaitGroup` is used correctly, so this is not a goroutine finishing late. Every increment runs. Some of them just disappear.

## Why n++ loses updates

`n++` looks like one step. The CPU sees three: load `n` from memory into a register, add one, store it back. When two goroutines run on different cores, this can happen:

1. Goroutine A loads `n`, which is 41.
2. Goroutine B loads `n`, which is still 41.
3. A adds one and stores 42.
4. B adds one and stores 42.

Two increments ran and the counter moved by one. Multiply that by eight thousand increments spread over several cores and you lose a few thousand of them.

The Go memory model puts a name on this: two goroutines access the same variable at the same time, at least one access is a write, and nothing orders them. That is a data race. Go does not promise you get a slightly wrong number from a race. A program with a race has no guaranteed behaviour at all, which is why the counter is only the friendliest version of what can go wrong. A racy map write can crash the runtime, and a racy slice or interface can tear into a half-old, half-new value.

## Asking the race detector

Go ships a race detector. Add one flag:

```bash
go run -race main.go
```

```text
==================
WARNING: DATA RACE
Read at 0x00c000012108 by goroutine 11:
  main.run.func1()
      main.go:27 +0x88

Previous write at 0x00c000012108 by goroutine 14:
  main.run.func1()
      main.go:27 +0x98

Goroutine 11 (running) created at:
  main.run()
      main.go:24 +0x6c
  main.main()
      main.go:16 +0x30
==================
...
6972
Found 2 data race(s)
exit status 66
```

Read the report in three parts. The first block says which memory was touched, by which goroutine, and where: a read and an earlier write of the same address, both at line 27, which is `n++`. The second part says where each of those goroutines was started, line 24, the `go func()`. The last lines give a count and a non-zero exit status, 66, so a CI job running `go test -race ./...` fails.

Two things about the detector matter more than the report format.

It only sees races that actually happen while it is watching. It instruments every memory access in the code that runs, so a racy branch your test never executes will never be reported. No report means no race on the paths you exercised, not that the program is race-free. The lab makes the same point: a trace cannot prove race freedom, and neither can a single clean run.

It is not free. The Go documentation puts the cost at roughly 5 to 10 times the memory and 2 to 20 times the run time. That is why `-race` belongs in tests and in a staging canary, not in your production binary.

## Fix one: make the increment atomic

The Minimal variant of the lab uses `sync/atomic`:

```go
var n atomic.Int64
var wg sync.WaitGroup
for i := 0; i < 8; i++ {
	wg.Add(1)
	go func() {
		defer wg.Done()
		for j := 0; j < 1000; j++ {
			n.Add(1)
		}
	}()
}
wg.Wait()
fmt.Println(n.Load())
```

```text
8000
```

Run under `-race`, it prints `8000` and exits with status 0. `n.Add(1)` does the load, add and store as one indivisible instruction, so two goroutines can no longer read the same old value. Atomics are the right tool for exactly this: a single counter, flag or pointer that is read and written on its own.

## Fix two: guard it with a mutex

```go
var (
	mu sync.Mutex
	n  int
	wg sync.WaitGroup
)
for i := 0; i < 8; i++ {
	wg.Add(1)
	go func() {
		defer wg.Done()
		for j := 0; j < 1000; j++ {
			mu.Lock()
			n++
			mu.Unlock()
		}
	}()
}
wg.Wait()
fmt.Println(n)
```

```text
8000
```

Also clean under `-race`. A mutex is slower than an atomic for a lone counter, but it scales to the case atomics cannot handle: several values that must change together. If you update a balance and a transaction log, two separate atomics still let another goroutine see one updated and not the other. One lock around both does not.

A third option is to not share at all. Give each goroutine its own local count and add them up after `wg.Wait()`, or send each result over a channel. When nothing is shared, there is nothing to race on.

## Try it in the lab

You can run all of this in your browser without installing anything.

1. Open the [Data Race lab](/labs/race).
2. Pick Broken, guess the number it will print, then press Run a few times. Note how much it changes between runs.
3. Set the Tool menu next to Run to `race` and run Broken again. Find the line number the report points to and match it to `n++` in the editor.
4. Switch to Minimal and run it with `race`. Check that the report is gone, then change `n.Add(1)` back to a plain variable and `n++` and watch it come back.
5. Lower the P setting to 1 and run Broken. On my machine it printed 8000 every time. Now run it with `race` on P 1: the detector still reports the race. A correct answer on one processor is luck, not safety.

Prefer the terminal? Capture a variant as a trace and import it in the lab:

```bash
gofunc lab race -variant broken > race.gofunc.json
```

When the race makes sense, try the [Atomic lab](/labs/atomic) and the [Mutex lab](/labs/mutex) for the two fixes on their own, and the [Deadlock post](/blog/deadlock) for what happens when locking goes wrong the other way.

gofunc is free and MIT licensed, and the [source is on GitHub](https://github.com/atharvamhaske/gofunc). Stars help other Go developers find it, and issues and pull requests are always welcome.

[Open the lab →](/labs/race)
