# Initial Reference Research

Primary-source README/article review, September 25, 2026. Implementation details
not established by those sources remain unverified. Broader ecosystem and
pattern research is still required before implementing their respective modules.

| Reference | Collection And Strength | Limits And What Not To Copy |
| --- | --- | --- |
| [Lakshya's visualiser](https://github.com/Lakshyasaharan5/go-concurrency-visualiser) | Uploaded traces parsed by Go; React lifecycle timeline, parent-child relations, tooltips. README names Go 1.24 and trace libraries. | Channel edges, blocking colors, and collection CLI are listed as future work; do not assume they already work. |
| [Divan gotrace](https://github.com/divan/gotrace) | Educational 3D trace visualization with a patched runtime. | Patch instructions target Go 1.6.3; small, short examples; buffered channels unsupported, values restricted to integers. Do not adopt the patched-runtime dependency. |
| [Divan's article](https://divan.dev/posts/go_concurrency_visualize/) | Original AST rewriting produced timestamped events and Three.js animations; later updated to tracing with a patched runtime. | Channel aliases and instrumentation timing caused difficulties. Do not present instrumentation as timing-neutral. |
| [Dominic's visualizer](https://github.com/DominicGagne/Go-Concurrency-Visualizer) | Docker-based usability wrapper for Divan's tool, with source input and playback controls. | Does not establish modern arbitrary-repository support; no evidence of an independent collection mechanism. |

The proposed distinction is a stock-Go, evidence-labeled learning and diagnostic
workflow across tools and repositories. This is a product hypothesis, not a
verified novelty claim. Channel identities and values need declared collection
sources; a timeline alone does not justify message arrows.

[Concurrency.rocks](https://www.concurrency.rocks/patterns/boring) is the user's
interaction reference; its execution implementation has not been verified.
[ReUI](https://reui.io/docs) is the requested component direction.

The initial runner uses documented [os/exec](https://pkg.go.dev/os/exec)
cancellation and process I/O behavior. Its integration test captures a trace
using the real [Go test trace flag](https://pkg.go.dev/cmd/go#hdr-Testing_flags),
then asks `go tool trace` to derive a scheduler profile. It does not interpret
trace events yet.
