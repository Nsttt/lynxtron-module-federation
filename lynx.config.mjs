import path from 'node:path';
import { defineConfig } from '@lynx-js/rspeedy';
import { pluginReactLynx } from '@lynx-js/react-rsbuild-plugin';
import { pluginLynxModuleFederation } from '@module-federation/lynx';

const name = process.env.BUILD_TARGET;
const remote = name === 'catalog';
const engineVersion = '3.9';

export default defineConfig({
  plugins: [
    pluginReactLynx({
      engineVersion,
      ...(remote
        ? { experimental_isLazyBundle: true }
        : { firstScreenSyncTiming: 'jsReady' }),
    }),
    pluginLynxModuleFederation(
      {
        name,
        experiments: { asyncStartup: true },
        shareStrategy: 'loaded-first',
        ...(remote
          ? { exposes: { './Card': './catalog/Card.jsx' } }
          : {
              remotes: {
                catalog: 'catalog@mf://local/catalog/mf-manifest.json',
              },
              runtimePlugins: [path.resolve('host/manifest.js')],
            }),
      },
      {
        environment: 'lynx',
        ...(remote && {
          remoteBundle: {
            target: 'lynx',
            engineVersion,
            filename: 'catalog.lynx.bundle',
            preserveSourceEntryBundles: false,
          },
        }),
      },
    ),
  ],
  source: {
    entry: { main: remote ? './catalog/bootstrap.js' : './host/index.jsx' },
    define: remote
      ? { __CATALOG_VERSION__: JSON.stringify(process.env.CATALOG_VERSION) }
      : {},
  },
  environments: { lynx: {} },
  output: {
    assetPrefix: 'mf://local/' + name + '/',
    distPath: {
      root: (process.env.MF_SMOKE === '1' ? 'dist/test/' : 'dist/') + name,
    },
  },
  splitChunks: false,
});
