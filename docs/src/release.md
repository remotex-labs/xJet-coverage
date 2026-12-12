# Release Notes

The current line is `v1.1.x`. Each release of `@remotex-labs/xjet-coverage` in this line is listed below, newest first.

## v1.1.0

The reports can now list the files that no test loaded, as Jest does with `collectCoverageFrom`.

```ts
new CoverageService({ include: [ 'src/**' ], all: true });
```

- **Added**: [`all`](reports#options) - with it, `write` and `render` also report every file that `include` matches but no
  test loaded, at 0%, so an untested file counts against the thresholds. Only the folders that `include` names are searched.
- **Added**: [`addUntested`](api#coverageservice) - adds those files to the collector, for a caller that reads it directly.
- **Added**: [`sourceFiles` and `patternBase`](api#file-search) - the search behind `all`, for a tool of your own.

## Earlier releases

- [v1.0.x](/v1.0.x/release) - the first release: counters on any engine, Jest's reporters, and thresholds.

## See also

- [Getting Started](guide)
- [API](api)
