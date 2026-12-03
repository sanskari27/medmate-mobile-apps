# Getting started

Requirements:

- Node `^20.19.4`, `^22.13.0`, `^24.3.0`, or `^25.0.0`. `.nvmrc` is `24`.
- pnpm 10 (`packageManager` is `pnpm@10.30.1`).

```bash
pnpm install
pnpm quality
```

`pnpm quality` runs lint, then TypeScript, then Jest with 100% coverage, then Prettier. Jest is forced to exit (`--watchAll=false`) so the command does not sit in watch mode.

Other scripts:

- `pnpm create-app -- --name <appName> --display-name "<Display Name>"`
- `pnpm bump:version -- --project <name> --type patch|minor|major`
- `pnpm bump:build -- --project <appName>`
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format`

## Metro ports

Each app starts Metro on a fixed port so both can run at the same time. `nx start`, `nx serve`, `nx run-ios`, and `nx run-android` pass that port.

| App                | Port |
| ------------------ | ---- |
| `pharmacycustomer` | 7071 |
| `pharmacyrider`    | 7072 |

A debug build on a phone asks Metro on that port for its script. Each app reads the Mac address written into the build and uses its own port: 7071 for the customer app, 7072 for the rider app.

## pnpm linker

The workspace uses pnpm's isolated linker. Expo SDK 55 supports isolated installs. If a native module fails to resolve, switch the root `pnpm-workspace.yaml` to:

```yaml
nodeLinker: hoisted
```

Then reinstall. One React and one React Native version are pinned in the pnpm catalog (`expo`, `react`, `react-native`, `nativewind`, `tailwindcss`, `react-test-renderer`).

Nx Cloud is disabled (`neverConnectToCloud`).
