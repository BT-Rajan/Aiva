import { createRequire } from 'node:module';
import { resolve } from 'node:path';

type LoaderFunction = (request: string, parent: NodeModule | null, isMain: boolean) => unknown;

export const defineLoader = (
  whitelists: Set<string>,
  originalLoad: LoaderFunction,
  lookingPaths: string[],
): LoaderFunction =>
  function (request, parent, isMain) {
    if (whitelists.has(request) || request.startsWith('@aiva/') || request.startsWith('@aiva/')) {
      try {
        const resolvedFromApp = require.resolve(request, { paths: lookingPaths });
        return originalLoad(resolvedFromApp, parent, isMain);
      } catch (err) {
        for (const basePath of lookingPaths) {
          try {
            const pluginRoot = resolve(basePath, request);
            const fakeRequire = createRequire(pluginRoot + '/index.js');
            const resolved = fakeRequire.resolve(pluginRoot);
            return originalLoad(resolved, parent, isMain);
          } catch {}
        }
        if (err.code === 'MODULE_NOT_FOUND') {
          return originalLoad(request, parent, isMain);
        }
      }
    }

    return originalLoad(request, parent, isMain);
  };

export const defineResolver = (
  whitelists: Set<string>,
  originalResolve: typeof require.resolve,
  lookingPaths: string[],
) => {
  return function resolveRequest(request: string): string {
    if (whitelists.has(request) || request.startsWith('@aiva/') || request.startsWith('@aiva/')) {
      try {
        return originalResolve(request, { paths: lookingPaths });
      } catch (err: any) {
        for (const basePath of lookingPaths) {
          try {
            const pluginRoot = resolve(basePath, request);
            const fakeRequire = createRequire(pluginRoot + '/index.js');
            return fakeRequire.resolve(pluginRoot);
          } catch {}
        }
        if (err.code === 'MODULE_NOT_FOUND') {
          return originalResolve(request);
        }
        throw err;
      }
    }
    return originalResolve(request);
  };
};
