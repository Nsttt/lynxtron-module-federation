# Module Federation on Lynxtron

A native [Lynxtron](https://github.com/lynx-family/lynxtron) desktop app imports a ReactLynx component from a separately built catalog. Change the catalog, restart the app, and the same host displays a different palette.

## Run it

Tested on Apple Silicon with macOS, Node 24.22.1, pnpm 10.28.0 and Lynxtron 0.0.34. Use a graphical desktop session and keep optional dependencies enabled so pnpm installs the platform runtime.

```sh
git clone https://github.com/Nsttt/lynxtron-module-federation.git
cd lynxtron-module-federation
pnpm install --frozen-lockfile
pnpm demo
```

Look for **Desert sunset** and `catalog/Card · v1`. Pick swatches to add their colors to the host collection. Pick one again to remove it. Close the window, then rebuild only the remote and relaunch.

```sh
pnpm build:catalog v2
pnpm start
```

You should now see **Alpine lake** and `catalog/Card · v2`. Run `pnpm build:catalog v1` to switch back. `pnpm demo` rebuilds both apps and starts at v1.

## Verify the update

```sh
pnpm test
```

The test builds the host once in `dist/test` and launches two hidden native windows in separate processes, one for each catalog build. It checks the manifest request, container load, lazy bundle URL, module export, component mount and native layout of all five swatches and the resized window. It fails if the lazy bundle URL stays the same or the host's SHA-256 changes. The interactive build stays untouched.

## How it works

The [host](host/index.jsx) calls `import('catalog/Card')` and passes a selection callback to the [remote component](catalog/Card.jsx). The [Rspeedy config](lynx.config.mjs) compiles them separately with the native Lynx adapter from [Module Federation core #4907](https://github.com/module-federation/core/pull/4907).

1. The [desktop shell](main.cjs) opens `mf://local/host/main.lynx.bundle`. It serves exact bundle URLs from the two local build directories.
2. The [runtime plugin](host/manifest.js) requests the catalog manifest over the Lynxtron bridge. A renderer fetch for a custom scheme did not reach the native protocol handler in this version. The plugin also corrects the extra `https:` that the preview snapshot loader prepends to the catalog entry.
3. The Lynx adapter loads the catalog container and its content-hashed lazy bundle through the same custom protocol. ReactLynx mounts the component inside the host window.

This proof of concept uses trusted local builds. It has no development server, network deployment, offline cache or hot update mechanism. The second launch is intentional.

The lockfile pins preview builds from [core](https://github.com/module-federation/core/commit/4a3a6209a1939c58ed618aa2113299ffa9eee810), [Lynx Stack](https://github.com/lynx-family/lynx-stack/commit/e353aaa64c82018595c362a6c61d6b6c51a627fc) and [Rspack](https://github.com/web-infra-dev/rspack/commit/12d01ffff687dc14087ef875048249b4bb02c034). Their preview versions can trigger peer dependency warnings. The [build launcher](scripts/build.mjs) follows the [upstream Lynx demo](https://github.com/module-federation/core/tree/4a3a6209a1939c58ed618aa2113299ffa9eee810/apps/lynx-module-federation-demo) to ensure Rspeedy uses the compiler with layered exposes.
