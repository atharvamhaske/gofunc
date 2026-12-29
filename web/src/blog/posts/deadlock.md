---
title: All Goroutines Are Asleep: What the Go Deadlock Error Is Telling You
description: The most famous Go panic is also the most helpful one. Here is what the runtime actually checked before it printed it, the three ways real code gets there, and why the same bug in a server never prints anything at all.
image: /blog/deadlock/cover.webp
imageAlt: Ink drawing of one pipe with two closed valves whose handwheels are chained to each other with a padlock, blue water trapped in the pipe between them
tags: Go concurrency, Deadlock, Channels, sync.Mutex, Tutorial
date: 2026-12-28
published: true
---

Every Go developer meets this one in their first week:

```text
fatal error: all goroutines are asleep - deadlock!
```

It looks like a crash. It is actually the runtime doing you a favour. It looked at every goroutine in your program, found that each one was waiting for something only another goroutine could provide, and concluded that nothing will ever happen again. So it stopped the program instead of letting it hang forever.

The catch is that it only does this when every single goroutine is stuck. Add one background goroutine, a ticker or an HTTP listener, and the same bug hangs silently. That is the version that pages you at night.

## The smallest deadlock

This is the Broken variant of the gofunc Deadlock lab:

```go
func run(ctx context.Context) {
	ch := make(chan int)
	fmt.Println("sending without any receiver")
	ch <- 42
}
```

An unbuffered channel is a rendezvous. A send completes only when a receiver takes the value at the same moment. There is no receiver here and no other goroutine that could become one. Run it:

```text
sending without any receiver
fatal error: all goroutines are asleep - deadlock!

goroutine 1 [chan send]:
main.run({0x100ecc538?, 0x4335973a41e0?})
	main.go:21 +0x70
main.main()
	main.go:15 +0x2c
exit status 2
```

Read the stack, not just the headline. `goroutine 1 [chan send]` names the goroutine, the operation it is blocked on, and the exact line. The text in square brackets is the wait reason, and it is the fastest way to find the bug: `chan send`, `chan receive`, `sync.Mutex.Lock`, `sync.WaitGroup.Wait` and `select` each point to a different mistake.

The fix is to give the send a partner. The Minimal variant starts the sender in its own goroutine so `main` can be the receiver:

```go
func run(ctx context.Context) {
	ch := make(chan int)
	go func() { ch <- 42 }()
	fmt.Println(<-ch)
}
```

```text
42
```

## Three ways real code gets there

Nobody writes `ch <- 42` with no receiver on purpose. In real code the missing partner hides behind a loop, a method call or a counter.

### Ranging over a channel nobody closes

```go
results := make(chan int)
go func() {
	for i := 1; i <= 3; i++ {
		results <- i * i
	}
}()
for r := range results {
	fmt.Println(r)
}
```

```text
1
4
9
fatal error: all goroutines are asleep - deadlock!

goroutine 1 [chan receive]:
main.main()
	main.go:12 +0xc0
```

All three values arrive, then the program dies. `range` over a channel only stops when the channel is closed. The producer finished and returned, so the loop waits for a fourth value that will never come. The fix is one line at the end of the producer: `defer close(results)`. The rule that keeps this straight is that the goroutine that sends is the one that closes.

### Locking a mutex you already hold

```go
func (c *Cache) Len() int {
	c.mu.Lock()
	defer c.mu.Unlock()
	return len(c.data)
}

func (c *Cache) Put(k string, v int) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.data[k] = v
	fmt.Println("size", c.Len())
}
```

```text
fatal error: all goroutines are asleep - deadlock!

goroutine 1 [sync.Mutex.Lock]:
...
main.(*Cache).Len(0x1f243769e020)
	main.go:14 +0x78
main.(*Cache).Put(...)
```

`sync.Mutex` is not reentrant. `Put` holds the lock and calls `Len`, which tries to take it again and waits for `Put` to release it, which it never will because it is waiting for `Len`. The stack shows both frames, `Len` on top of `Put`. The usual fix is an unexported `len()` that assumes the lock is held, called by both.

### A WaitGroup that never reaches zero

If you call `wg.Add(n)` and fewer than `n` goroutines call `wg.Done()`, often because an early `return` skipped it, `wg.Wait()` blocks forever and the stack says `sync.WaitGroup.Wait`. Put `defer wg.Done()` as the first line of the goroutine, or use `wg.Go(func() { ... })` on Go 1.25 and later, which does the `Add` and `Done` for you.

## The deadlock that never prints

Here is the Broken variant again with one extra goroutine, a ticker that does nothing:

```go
func main() {
	go func() {
		for range time.Tick(time.Second) {
		}
	}()
	ch := make(chan int)
	fmt.Println("sending without any receiver")
	ch <- 42
}
```

```text
sending without any receiver
```

That is all. No fatal error, no stack, no exit. It was still running when I killed it after three seconds, and it would have run until the machine restarted.

The detector only fires when no goroutine can make progress. A goroutine sleeping on a timer can wake up, so the runtime cannot prove the program is stuck, even though `main` is. Every real server has goroutines like this: the HTTP listener, signal handlers, metrics flushers, connection pools. So in production, a deadlock looks like a request that never returns, a worker that stops picking up jobs or a pod that fails its readiness check.

This is why a timeout does not prove a deadlock either. The lab asks exactly this question. When a request times out you know the time budget ran out, not why. To find out, look at what the stuck goroutines are waiting on:

- `curl localhost:6060/debug/pprof/goroutine?debug=2` with `net/http/pprof` imported dumps every goroutine with its wait reason and how many minutes it has been blocked.
- `kill -QUIT <pid>` prints the same dump to stderr.
- A gofunc execution trace shows each goroutine's blocked intervals on a timeline, so a goroutine that went to `chan send` and never came back stands out.

## Try it in the lab

You can run all of this in your browser without installing anything.

1. Open the [Deadlock lab](/labs/deadlock).
2. Pick Broken and press Run. Find the wait reason in the output and the line number it points to.
3. Switch to Minimal and run it. Notice which goroutine is the sender and which is the receiver now.
4. Edit Broken: wrap the send in `go func() { ch <- 42 }()` and do not receive. Predict whether it deadlocks before you run it. Then add the ticker goroutine from above to Broken and watch the fatal error disappear.
5. Switch to Production. It adds a two-second timeout and Ctrl-C handling around the same code. Ask yourself what a timeout there would and would not prove.

Prefer the terminal? Capture a variant as a trace and import it in the lab:

```bash
gofunc lab deadlock -variant minimal > deadlock.gofunc.json
```

When channels make sense, try the [Unbuffered Channel lab](/labs/unbuffered), the rendezvous this bug is built on, and the [Goroutine Leak lab](/labs/goroutine-leak), which is what a partial deadlock becomes in a server that runs for weeks.

gofunc is free and MIT licensed, and the [source is on GitHub](https://github.com/atharvamhaske/gofunc). Stars help other Go developers find it, and issues and pull requests are always welcome.

[Open the lab →](/labs/deadlock)
