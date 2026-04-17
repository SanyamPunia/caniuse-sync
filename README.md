# caniuse-sync

a tiny cli that checks whether your project's `caniuse-lite` is behind, and updates it if so. wraps `update-browserslist-db` with a proper "is it actually stale?" check so you don't pay the cost on every run.

## install

```bash
npm i -g caniuse-sync
# or, per-project
npm i -D caniuse-sync
```

## commands

```bash
caniuse-sync               # check; update if behind
caniuse-sync --check-only  # check only; exits 1 if behind (useful in ci)
caniuse-sync --force       # skip the check, just update
caniuse-sync --version     # print cli version
caniuse-sync --help        # print usage
```

sample output:

```
caniuse-lite 1.0.30001640 is behind latest 1.0.30001788
updating caniuse-lite...
...
browserslist database updated.
```

## how it works

1. walks up from `cwd`, looking for `node_modules/caniuse-lite/package.json` (checks current, parent, grandparent — handles monorepos).
2. reads the installed version from that `package.json`.
3. `GET https://registry.npmjs.org/caniuse-lite/latest` → compares `version` field against installed.
4. if different → shells out to `npx update-browserslist-db@latest`, which does the actual package-manager-aware update (npm/yarn/pnpm).
5. if the registry request fails (offline, timeout after 3s), falls back to a file-mtime heuristic: stale if `package.json` hasn't been touched in 30 days.

## exit codes

| code | meaning                                              |
| ---- | ---------------------------------------------------- |
| 0    | up to date, or update ran successfully               |
| 1    | `--check-only` and behind, or update/runtime failure |

## requirements

- node 18+
- `caniuse-lite` installed somewhere reachable (usually a transitive dep of `browserslist`)
- network access for the version check (optional; falls back to mtime)

## dev

```bash
npm run build   # tsc → dist/
npm test        # build + node:test smoke tests
npm link        # expose `caniuse-sync` globally for local testing
```

## license

MIT
