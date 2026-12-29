# Continuous integration linting

The repository uses independent, language-aware checks alongside Super-Linter.
All workflows run on pushes to `main`, pull requests and manual dispatches.
They are read-only: they report issues and never auto-format or rewrite source.

| Workflow | Toolchain | Scope | Behaviour |
| --- | --- | --- | --- |
| Super-Linter | v9.0.0, immutable commit pin | Markdown, YAML, JSON, HTML, Bash, EditorConfig and GitHub Actions | Changed-file validation |
| ESLint | ESLint 10.17.0, @eslint/js 10.0.1, typescript-eslint 8.79.0 | JavaScript and TypeScript | Recommended rules |
| Clippy | Current stable Rust via rustup | Cargo workspaces | All targets/features; warnings are errors |
| Ruff | 0.17.8 | Python | Lint and format checks |
| ShellCheck | 0.12.0 | Standalone shell scripts | Warning-level findings fail CI; downloaded archive is SHA-256 verified |

GitHub Actions are pinned to immutable commit SHAs. The Clippy workflow intentionally
tracks the stable Rust channel so it receives the current supported compiler and
Clippy together. At the time this workflow was introduced, stable Rust is 1.101.0.

Clippy, Ruff and ShellCheck detect whether their language has source files before
installing tools. They report a successful skip when the repository has no files
for that language; this keeps the CI ready for future components without pretending
that a language implementation already exists.

ESLint runs against the existing JavaScript and TypeScript code. Its tool versions
are exact in the workflow; no project dependency manifest or lockfile is changed
by the lint job.

## Updating versions

Review upstream release notes and compatibility requirements before changing
versions. Update immutable action SHAs and their human-readable version comments
together. Keep tool versions exact, preserve lockfile reproducibility, and run the
complete CI suite before treating a new linter as a merge gate.
