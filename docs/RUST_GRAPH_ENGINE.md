# Native Rust graph-analysis engine

The native engine is the computational layer for large relationship and
dependency graphs. It is implemented in Rust **1.101.0 stable** (edition
2024), with no third-party runtime dependencies.

## Capabilities

- Weakly connected components for discovering isolated narrative clusters.
- Strongly connected components using iterative Kosaraju traversal, avoiding
  recursive call-stack growth on deep graphs.
- Weighted PageRank with dangling-node redistribution and bounded convergence.
- Deterministic topological ordering, with cyclic nodes reported when a DAG
  order is impossible.
- Weighted Dijkstra shortest paths from a selected canon entity.
- Strict validation for duplicate nodes, dangling endpoints, invalid weights
  and invalid algorithm options.

## Contract and safety

The crate accepts explicit node and edge data; it does not read files, access
the network, infer story facts or mutate canon. Relationship weights are
positive finite traversal costs. PageRank uses edge weights as transition
strengths. Output collections are sorted and stable for equivalent input
graphs. Cycles are surfaced as analysis results, not automatically treated as
story errors.

The crate is dependency-free and exposes a Rust library API. A native CLI or
Node/WASM bridge is a separate integration milestone; neither is claimed to
exist until its transport is independently tested.

## Build and verification

```sh
rustc --version
cargo fmt --all -- --check
cargo test --workspace --locked
cargo clippy --workspace --all-targets --all-features --locked -- -D warnings
```

The exact toolchain is pinned in `rust-toolchain.toml`.
