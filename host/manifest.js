// Lynxtron routes native bundles through protocol.handle, but manifest
// fetches use its HTTP service. Only ask the shell for this known manifest.
export default () => ({
  name: 'lynxtron-manifest',
  fetch(url) {
    if (url !== 'mf://local/catalog/mf-manifest.json') return;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Manifest bridge timed out')),
        5000,
      );
      NativeModules.bridge.call('catalog-manifest', {}, (json) => {
        clearTimeout(timer);
        if (!json)
          return reject(
            new Error('Build the catalog before starting the host.'),
          );
        resolve(new Response(json, { status: 200 }));
      });
    });
  },
  afterResolve(args) {
    // The pinned snapshot plugin prefixes non-HTTP entries with "https:"
    // outside browsers. Leave other URLs and future corrected entries alone.
    const { remoteInfo } = args;
    if (
      remoteInfo.type === 'lynx' &&
      remoteInfo.entry === 'https:mf://local/catalog/catalog.lynx.bundle'
    ) {
      remoteInfo.entry = remoteInfo.entry.slice('https:'.length);
    }
    return args;
  },
});
