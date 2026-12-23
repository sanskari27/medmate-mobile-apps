# Quality gates

Local and CI run the same checks.

| Gate             | Command             |
| ---------------- | ------------------- |
| ESLint           | `pnpm lint`         |
| TypeScript       | `pnpm typecheck`    |
| Jest at 100%     | `pnpm test`         |
| Prettier         | `pnpm format:check` |
| All of the above | `pnpm quality`      |

ESLint is flat config (`eslint.config.js`) with `typescript-eslint`, `eslint-plugin-react`, and `eslint-plugin-react-hooks`.

Prettier uses `prettier-plugin-tailwindcss` 0.5 so class names stay sorted for Tailwind 3. Gitignored `google-services.json` and `GoogleService-Info.plist` files are outside `format:check`.

## Git hooks

Husky runs:

- `pre-commit`: lint-staged (Prettier, then ESLint `--fix` on staged JS/TS)
- `commit-msg`: commitlint with Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, …)

`pnpm install` runs `husky`, which points Git at `.husky/`.

## CI

[`.github/workflows/quality.yml`](../.github/workflows/quality.yml) runs on pull requests and on pushes to `main` and `master`. Node comes from `.nvmrc`. pnpm comes from the `packageManager` field in `package.json`.

The workflow does not run `pnpm quality` as one job. That command used to start lint, TypeScript, and every Jest process together, and Jest stayed in watch mode when `CI` was unset, so the run could sit for hours.

1. **Detect affected projects.** `nx show projects --affected` compares the pull request base, or the previous push, to `HEAD`. Shared config (`tsconfig.base.json`, `eslint.config.js`, `package.json`, `pnpm-lock.yaml`, `nx.json`) marks every project. If the base commit is missing, every project runs.
2. **Matrix.** Each affected project runs `lint`, `typecheck`, and `test` as its own job (`nx run <project>:<gate>`). One failure does not cancel the others. Each job stops after 20 minutes.
3. **Prettier.** `pnpm format:check` is a separate job. It covers the whole repo, including docs that do not belong to an Nx project.
4. **Quality.** A final job with that name waits for the jobs above. It fails if detect, Prettier, or any matrix job failed. The matrix job is skipped when no Nx project is affected; that skip still lets **Quality** pass. Pull requests into `main` can merge only after this check succeeds.

`NX_DAEMON` is off in CI. A newer push to the same branch cancels the in-progress run.

`pnpm quality` locally runs the same gates one after another, with `CI=true`, so Jest exits when the suite finishes.

`.nvmrc` is Node 24. Node 22 never finishes the `pharmacycustomer` Jest run: after a native animation, `setImmediate` keeps the worker busy, Testing Library's cleanup waits, and the job hits the 20 minute limit. Node 24 runs the same suite to completion.

Pull requests use [`.github/pull_request_template.md`](../.github/pull_request_template.md). The checklist covers tests, docs, bundle ids, and secrets.
