# Go Architecture, God-Package Refactoring, Modern Idioms & Testing Reference

## 1. Measuring & Dismantling God Packages

### Spot Compile & Cache Bottlenecks

Run this command in any Go module to rank packages by production file count and transitive dependency fan-in:

```bash
go list -f '{{printf "%4d files  %3d deps  %s" (len .GoFiles) (len .Deps) .ImportPath}}' ./... \
  | sort -rn | head -n 20
```

Thresholds requiring attention:

- **More than 30 production `.go` files** or **more than 15,000 LOC** in one package: incremental build and `GOCACHE` write hotspot.
- **More than 100 transitive deps** in a domain leaf package: domain logic is coupled directly to concrete DB/SDK/transport packages instead of consumer interfaces.

### Zero-Breakage Strangler Split Playbook

Splitting a 70k-600k LOC package all at once typically fails with `import cycle not allowed` because files share unexported struct fields and package globals. Dismantle incrementally:

1. **Carve out leaf contracts & value objects first**:
   - Move pure structs, enums, protocol DTOs, and sentinel errors (zero internal imports) into `internal/<domain>/model` or `internal/<domain>/protocol`.
   - Keep backward compatibility in the original package using **Go Type Aliases**:
     ```go
     package runtime
     import "example.com/app/internal/runtime/protocol"

     // Zero-cost alias: existing callers of runtime.Envelope compile without edits
     type Envelope = protocol.Envelope
     ```
2. **Break unexported field coupling before moving behavior**:
   - Replace direct access to sibling struct private fields with narrow methods or constructor configs inside the monolith first; verify `go test -trimpath ./<pkg>` passes.
3. **Extract vertical capabilities behind consumer-defined interfaces**:
   - Move one cohesive capability (`internal/auth`, `internal/ratelimit`, `internal/checkpoint`) at a time.
   - Define a 1-3 method interface in the package that **calls** a dependency rather than importing the monolith back (preventing import cycles).
4. **Isolate codegen packages**:
   - Keep `ent/`, `sqlc/`, protobuf, and OpenAPI generated files in dedicated packages with **zero hand-edited business logic**. Even if a generated package is 200k LOC, Go compiles it once and reuses its `.a` from `GOCACHE` indefinitely.
5. **Single composition root**:
   - Wire concrete implementations together only in `cmd/<binary>/main.go` or `internal/app`.

---

## 2. Idiomatic Modern Go (1.24-1.27+)

### Error Wrapping & Boundary Discipline

```go
var ErrQuotaExceeded = errors.New("quota exceeded")

// Wrap once with actionable context at boundaries
if err != nil {
    return fmt.Errorf("reserve budget for tenant %q: %w", tenantID, err)
}

// Inspect across wrapped chains
if errors.Is(err, ErrQuotaExceeded) {
    return http.StatusTooManyRequests
}

// Combine primary and deferred close/rollback errors
err = errors.Join(err, rows.Close())
```

- Use `%w` when callers inspect error causes; use `%v` at public library boundaries when intentionally hiding internal dependency error types.
- **Handle OR return**: never log an error and also return it up the stack; log structured context once at top-level handlers/schedulers.

### Context, Structured Concurrency & Lifecycle

```go
// Go 1.25+: sync.WaitGroup.Go removes Add(1)/defer Done() mismatch bugs
var wg sync.WaitGroup
for _, shard := range shards {
    wg.Go(func() {
        compactShard(ctx, shard)
    })
}
wg.Wait()

// Bounded cancellable fan-out with error propagation
g, gctx := errgroup.WithContext(ctx)
g.SetLimit(8)
for _, job := range jobs {
    g.Go(func() error {
        return runJob(gctx, job)
    })
}
if err := g.Wait(); err != nil {
    return err
}
```

- Always bound fan-out concurrency (`g.SetLimit(n)`).
- Use `signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)` in daemons/agents to trigger ordered graceful shutdown (stop intake -> drain workers with deadline -> flush buffers -> close DB/sockets).
- Use `context.WithCancelCause` / `context.Cause(ctx)` to record why a tree was canceled.

### Symlink-Safe Filesystem Confinement (`os.Root`, Go 1.24+)

Never rely on `strings.HasPrefix(filepath.Clean(...))` to sandbox untrusted paths (vulnerable to intermediate symlinks). Use `os.Root`:

```go
root, err := os.OpenRoot(workspaceDir)
if err != nil {
    return err
}
defer root.Close()

f, err := root.Open(userRelPath) // kernel-enforced confinement against ".." and symlink escape
```

### Tooling & Standard Library Defaults

- **Structured logging**: `log/slog` with typed attributes (`slog.String`, `slog.Int64`, `slog.Duration`) on hot paths.
- **Tool pinning (Go 1.24+)**: declare repo linters/generators via `go get -tool <pkg>@<ver>` (`tool` directive in `go.mod`) and run via `go tool <name>` for reproducible builds.
- **Memory & GC control**: preallocate known capacities (`make([]T, 0, len(src))`), pool hot byte buffers with `sync.Pool`, and set `GOMEMLIMIT` (for example 85-90% of container memory limit) on memory-constrained agents.

---

## 3. Fast, Deterministic, `-trimpath`-Compatible Testing

### Never Use `runtime.Caller(0)` for Test Fixtures

`go test` sets the process working directory to the package directory under test. `runtime.Caller(0)` breaks under `-trimpath` because `file` becomes a module-relative path instead of an absolute filesystem path.

```go
// GOOD: works with -trimpath, across 100+ git worktrees, and in sandboxes
raw, err := os.ReadFile(filepath.Join("testdata", "fixture.json"))

// ALSO GOOD: compile-time embed inside *_test.go
//go:embed testdata/fixture.json
var fixtureJSON []byte

// BAD: breaks as soon as -trimpath is enabled
_, file, _, _ := runtime.Caller(0)
raw, err := os.ReadFile(filepath.Join(filepath.Dir(file), "testdata", "fixture.json"))
```

### Modern Testing & Benchmarking Primitives (Go 1.24+)

```go
func TestSessionLifecycle(t *testing.T) {
    t.Parallel()
    ctx := t.Context() // Go 1.24+: canceled automatically right before t.Cleanup runs
    tmp := t.TempDir() // cleaned up automatically
    _ = ctx
    _ = tmp
}

func BenchmarkCodec(b *testing.B) {
    payload := buildFixture()
    // Go 1.24+: b.Loop() excludes setup from timing and prevents dead-code elimination
    for b.Loop() {
        _, _ = Decode(payload)
    }
}
```

- **Avoid `time.Sleep` synchronization**: use channels, injected fake clocks, `net.Pipe()`, `httptest.NewServer`, or bounded condition polling.
- **Separate unit vs slow integration suites**: guard external/network/container tests with `if testing.Short() { t.Skip("skipping in short mode") }` or `//go:build integration` so `go test -trimpath ./...` finishes in seconds.
- **Goroutine leak detection**: in daemon/agent packages, assert background loops exit cleanly when `t.Context()` cancels (or use `goleak` / Go 1.26+ `goroutineleak` pprof profiles in integration gates).

---

## 4. High-Signal `.golangci.yml` (v2 Schema)

```yaml
version: "2"
linters:
  default: standard
  enable:
    - bodyclose      # unclosed http.Response.Body
    - contextcheck   # dropped or background context in request chains
    - errcheck       # unchecked error returns
    - errorlint      # proper %w wrapping and errors.Is / errors.As usage
    - govet
    - ineffassign
    - nilerr         # returning nil error when err != nil
    - staticcheck
    - unconvert
    - unused
issues:
  max-issues-per-linter: 0
  max-same-issues: 0
```
