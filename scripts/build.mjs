import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [, , target, version = 'v1'] = process.argv;
if (!['host', 'catalog'].includes(target) || !['v1', 'v2'].includes(version)) {
  throw new Error('Usage: node scripts/build.mjs host|catalog [v1|v2]');
}
process.env.BUILD_TARGET = target;
process.env.CATALOG_VERSION = version;

// Rspeedy's nested Rsbuild can otherwise load a registry Rspack without
// layered exposes. Pin both tools before importing the CLI, as in core #4907.
const compiler = new Map(
  ['@rspack/core', '@rsbuild/core'].map((name) => [
    name,
    import.meta.resolve(name),
  ]),
);
registerHooks({
  resolve(name, context, next) {
    if (compiler.has(name))
      return { url: compiler.get(name), shortCircuit: true };
    return next(name, context);
  },
});
const root = dirname(
  fileURLToPath(import.meta.resolve('@lynx-js/rspeedy/package.json')),
);
const bin = join(root, 'bin/rspeedy.js');
process.argv = [process.execPath, bin, 'build'];
await import(pathToFileURL(bin).href);
