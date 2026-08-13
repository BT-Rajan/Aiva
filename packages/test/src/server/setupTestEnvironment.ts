import fs from 'node:fs';
import { createRequire, Module } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import AivaGlobalModule from '@aiva/globals';

import { require as tsxRequire } from 'tsx/cjs/api';

import { moduleNotFound } from './errors';

export interface ServerTestEnvironmentOptions {
  workspaceRoot?: string;
  pluginPaths?: string[];
  packageDirByPluginName?: Record<string, string>;
  disableRuntimePlugins?: boolean;
  disableOtherPlugins?: boolean;
}

const runtimeRequire = createRequire(path.resolve(process.cwd(), 'package.json'));
const selfRequire = createRequire(require.resolve('@aiva/test/package.json'));
const workspacePluginNameAliases: Record<string, string> = {
  map: 'block-map',
};
const ImportedAivaGlobal = (AivaGlobalModule as any).getInstance
  ? AivaGlobalModule
  : (AivaGlobalModule as any).default;
const testUnsafeBuiltinPlugins = new Set(['event-source', 'worker-thread']);
const cjsResolverPatched = Symbol.for('aiva.test.server-env-cjs-resolver-patched');

function patchSlowBuffer() {
  try {
    const buffer = runtimeRequire('node:buffer');
    buffer.SlowBuffer ??= buffer.Buffer;
  } catch {
    // ignore if buffer is not available
  }
}

/**
 * Patch CJS _resolveFilename so that @aiva/server and @aiva/core always resolve
 * to the copy used by @aiva/test. Call this at module level in your setup
 * file (before setupServerTestEnvironment) to prevent dual-instance bugs.
 */
export function patchCjsResolverForTestRuntime(workspaceRoot?: string) {
  if ((globalThis as any)[cjsResolverPatched]) {
    return;
  }

  const resolvedWorkspaceRoot = workspaceRoot || process.cwd();
  const workspaceRequire = createRequire(path.resolve(resolvedWorkspaceRoot, 'package.json'));
  let testServerPath: string | undefined;
  let testCorePath: string | undefined;
  try {
    testServerPath = selfRequire.resolve('@aiva/server');
  } catch {
    // @aiva/server not available through selfRequire
  }
  try {
    testCorePath = selfRequire.resolve('@aiva/core');
  } catch {
    // @aiva/core not available through selfRequire
  }

  if (!testServerPath && !testCorePath) {
    return;
  }

  const runtimeResolutions = new Map<string, string>();
  if (testServerPath) {
    runtimeResolutions.set('@aiva/server', testServerPath);
    try {
      runtimeResolutions.set('@aiva/server/package.json', selfRequire.resolve('@aiva/server/package.json'));
    } catch {
      // ignore
    }
  }
  if (testCorePath) {
    runtimeResolutions.set('@aiva/core', testCorePath);
    try {
      runtimeResolutions.set('@aiva/core/package.json', selfRequire.resolve('@aiva/core/package.json'));
    } catch {
      // ignore
    }
  }

  const ModuleWithResolver = Module as typeof Module & {
    _resolveFilename: (request: string, ...args: unknown[]) => string;
  };
  const originalResolveFilename = ModuleWithResolver._resolveFilename;
  ModuleWithResolver._resolveFilename = function resolveTestRuntime(
    this: unknown,
    request: string,
    ...args: unknown[]
  ) {
    return runtimeResolutions.get(request) || originalResolveFilename.call(this, request, ...args);
  };

  (globalThis as any)[cjsResolverPatched] = true;
}

function configureWorkerGlobalsForContexts(workspaceRoot: string, pluginPaths: string[]) {
  const workspaceRequire = createRequire(path.resolve(workspaceRoot, 'package.json'));
  const contexts = [runtimeRequire, selfRequire, workspaceRequire];

  // Collect additional require contexts from @aiva/core and @aiva/server resolutions
  for (const packageName of ['@aiva/core', '@aiva/server']) {
    for (const req of [selfRequire, workspaceRequire]) {
      try {
        contexts.push(createRequire(req.resolve(`${packageName}/package.json`)));
      } catch {
        // ignore if package is not resolvable
      }
    }
  }

  const workerPaths = [workspaceRoot, ...pluginPaths];
  const uniqueContexts = [...new Set(contexts)];
  for (const req of uniqueContexts) {
    try {
      const aivaGlobal = getAivaGlobal(req);
      aivaGlobal.getInstance().set('PLUGIN_PATHS', pluginPaths);
      aivaGlobal.getInstance().set('WORKER_PATHS', workerPaths);
      aivaGlobal.getInstance().set('WORKER_MODULES', []);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') {
        throw error;
      }
    }
  }
}

function createRuntimeRequire(workspaceRoot: string) {
  const hostPackageJson = path.resolve(workspaceRoot, 'package.json');
  if (fs.existsSync(hostPackageJson)) {
    return createRequire(hostPackageJson);
  }

  return runtimeRequire;
}

function getAivaGlobal(runtimeRequire: NodeJS.Require) {
  try {
    const aivaGlobalModule = runtimeRequire('@aiva/globals');
    return aivaGlobalModule.getInstance ? aivaGlobalModule : aivaGlobalModule.default;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND') {
      return ImportedAivaGlobal;
    }
    throw error;
  }
}

function getCoreModules(workspaceRoot: string, workspaceRequire: NodeJS.Require = runtimeRequire) {
  const cores: any[] = [];
  const addCore = (loader: () => any) => {
    try {
      cores.push(loader());
    } catch (e) {
      if ((e as NodeJS.ErrnoException)?.code !== 'MODULE_NOT_FOUND') throw e;
    }
  };

  addCore(() => selfRequire('@aiva/core'));
  addCore(() => workspaceRequire('@aiva/core'));
  addCore(() => {
    const sourceEntry = path.resolve(workspaceRoot, 'packages/core/src/index.ts');
    if (!fs.existsSync(sourceEntry)) {
      throw moduleNotFound(sourceEntry);
    }
    return tsxRequire(sourceEntry, path.resolve(workspaceRoot, 'package.json'));
  });

  addCore(() => selfRequire('@aiva/server'));
  addCore(() => workspaceRequire('@aiva/server'));
  addCore(() => createRequire(selfRequire.resolve('@aiva/server/package.json'))('@aiva/core'));
  addCore(() => createRequire(workspaceRequire.resolve('@aiva/server/package.json'))('@aiva/core'));

  return [...new Set(cores)];
}

function createTestDbStorage() {
  const testDbName = `test-${Date.now()}-${Math.random().toString(36).slice(2)}.sqlite`;
  const testDbDir = path.join(os.tmpdir(), 'aiva-test');
  fs.mkdirSync(testDbDir, { recursive: true });
  return path.join(testDbDir, testDbName);
}

function workspacePackageNameByShortName(workspaceRoot: string, name: string, map: Record<string, string>) {
  const normalizedName = workspacePluginNameAliases[name] || name;
  const candidates = [map[name], map[normalizedName], `module-${normalizedName}`, `plugin-${normalizedName}`].filter(
    Boolean,
  );
  for (const packageDir of candidates) {
    const packageJsonPath = path.resolve(workspaceRoot, 'packages', packageDir, 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = runtimeRequire(packageJsonPath);
      return packageJson.name;
    }
  }
  return null;
}

function workspacePackageDirByPackageName(
  workspaceRoot: string,
  packageName: string | undefined,
  map: Record<string, string> = {},
) {
  if (!packageName) {
    return null;
  }

  const mappedPackageDir = Object.values(map).find((packageDir) => {
    const packageJsonPath = path.resolve(workspaceRoot, 'packages', packageDir, 'package.json');
    return fs.existsSync(packageJsonPath) && runtimeRequire(packageJsonPath).name === packageName;
  });
  if (mappedPackageDir) {
    return mappedPackageDir;
  }

  const packageDir = packageName.replace('@aiva/', '');
  const packageJsonPath = path.resolve(workspaceRoot, 'packages', packageDir, 'package.json');
  return fs.existsSync(packageJsonPath) ? packageDir : null;
}

function workspaceServerEntry(workspaceRoot: string, packageDir: string) {
  // Node.js native import() cannot handle .ts files (ERR_UNKNOWN_FILE_EXTENSION).
  // Prefer compiled entries to ensure dynamic imports succeed.
  const libEntry = path.resolve(workspaceRoot, 'packages', packageDir, 'lib/server/index.js');
  if (fs.existsSync(libEntry)) {
    return libEntry;
  }

  const distEntry = path.resolve(workspaceRoot, 'packages', packageDir, 'dist/server/index.js');
  if (fs.existsSync(distEntry)) {
    return distEntry;
  }

  const sourceEntry = path.resolve(workspaceRoot, 'packages', packageDir, 'src/server/index.ts');
  if (fs.existsSync(sourceEntry)) {
    return sourceEntry;
  }

  return null;
}

function getModuleDefault(mod: any) {
  return mod?.default?.default || mod?.default || mod;
}

function getServerTestEnvironmentOptions(core: any) {
  return core.Plugin.__serverTestEnvironmentOptions;
}

function patchPluginRuntime(core: any, workspaceRoot: string, packageDirByPluginName: Record<string, string>) {
  core.Plugin.__serverTestEnvironmentOptions = { workspaceRoot, packageDirByPluginName };
  if (core.Plugin.prototype.__serverTestEnvironmentPatched) {
    return;
  }

  const originalLoadCollections = core.Plugin.prototype.loadCollections;
  const originalLoadMigrations = core.Plugin.prototype.loadMigrations;

  core.Plugin.prototype.loadCollections = async function loadWorkspaceCollections() {
    const currentOptions = getServerTestEnvironmentOptions(core);
    const currentWorkspaceRoot = currentOptions?.workspaceRoot || workspaceRoot;
    const currentPackageDirByPluginName = currentOptions?.packageDirByPluginName || packageDirByPluginName;
    const packageDir = this.options?.workspaceSource
      ? workspacePackageDirByPackageName(currentWorkspaceRoot, this.options?.packageName, currentPackageDirByPluginName)
      : null;
    if (!packageDir) {
      return originalLoadCollections.call(this);
    }

    const sourceDirectory = path.resolve(currentWorkspaceRoot, 'packages', packageDir, 'src/server/collections');
    const compiledDirectory = path.resolve(currentWorkspaceRoot, 'packages', packageDir, 'dist/server/collections');
    const directory = fs.existsSync(compiledDirectory) ? compiledDirectory : sourceDirectory;
    if (!fs.existsSync(directory)) {
      return;
    }

    await this.db.import({
      directory,
      from: this.options.packageName,
    });
  };

  core.Plugin.prototype.loadMigrations = async function loadWorkspaceMigrations() {
    const currentOptions = getServerTestEnvironmentOptions(core);
    const currentWorkspaceRoot = currentOptions?.workspaceRoot || workspaceRoot;
    const currentPackageDirByPluginName = currentOptions?.packageDirByPluginName || packageDirByPluginName;
    const packageDir = this.options?.workspaceSource
      ? workspacePackageDirByPackageName(currentWorkspaceRoot, this.options?.packageName, currentPackageDirByPluginName)
      : null;
    if (!packageDir) {
      return originalLoadMigrations.call(this);
    }

    const sourceDirectory = path.resolve(currentWorkspaceRoot, 'packages', packageDir, 'src/server/migrations');
    const compiledDirectory = path.resolve(currentWorkspaceRoot, 'packages', packageDir, 'dist/server/migrations');
    const directory = fs.existsSync(compiledDirectory) ? compiledDirectory : sourceDirectory;
    if (!fs.existsSync(directory)) {
      return { beforeLoad: [], afterSync: [], afterLoad: [] };
    }

    return this.app.loadMigrations({
      directory: directory.replace(/\\/g, '/'),
      namespace: this.options.packageName,
      context: {
        plugin: this,
      },
    });
  };

  core.Plugin.prototype.__serverTestEnvironmentPatched = true;
}

function getPluginManagerOptions(PluginManager: any) {
  return PluginManager.__serverTestEnvironmentOptions;
}

function patchPluginManager(
  core: any,
  options: Required<Pick<ServerTestEnvironmentOptions, 'packageDirByPluginName'>> &
    ServerTestEnvironmentOptions & { settings: any },
) {
  const PluginManager = core.PluginManager;
  PluginManager.__serverTestEnvironmentOptions = options;
  if (PluginManager.__serverTestEnvironmentPatchVersion === 2) {
    return;
  }

  const resolvePlugin = (
    PluginManager.__serverTestEnvironmentOriginalResolvePlugin || PluginManager.resolvePlugin
  ).bind(PluginManager);
  const originalGetPackageName = (
    PluginManager.__serverTestEnvironmentOriginalGetPackageName || PluginManager.getPackageName
  ).bind(PluginManager);
  const originalAdd = PluginManager.__serverTestEnvironmentOriginalAdd || PluginManager.prototype.add;
  const originalEnable = PluginManager.__serverTestEnvironmentOriginalEnable || PluginManager.prototype.enable;
  const originalInitRuntimePlugins =
    PluginManager.__serverTestEnvironmentOriginalInitRuntimePlugins || PluginManager.prototype.initRuntimePlugins;
  const originalInitOtherPlugins =
    PluginManager.__serverTestEnvironmentOriginalInitOtherPlugins || PluginManager.prototype.initOtherPlugins;
  PluginManager.__serverTestEnvironmentOriginalResolvePlugin = resolvePlugin;
  PluginManager.__serverTestEnvironmentOriginalGetPackageName = originalGetPackageName;
  PluginManager.__serverTestEnvironmentOriginalAdd = originalAdd;
  PluginManager.__serverTestEnvironmentOriginalEnable = originalEnable;
  PluginManager.__serverTestEnvironmentOriginalInitRuntimePlugins = originalInitRuntimePlugins;
  PluginManager.__serverTestEnvironmentOriginalInitOtherPlugins = originalInitOtherPlugins;
  const workspaceSourcePackages = new Set<string>();

  PluginManager.getPackageName = async (name: string) => {
    const currentOptions = getPluginManagerOptions(PluginManager);
    const currentWorkspaceRoot = currentOptions?.workspaceRoot || process.cwd();
    const currentPackageDirByPluginName = currentOptions?.packageDirByPluginName || {};
    const workspacePackageName = workspacePackageNameByShortName(
      currentWorkspaceRoot,
      name,
      currentPackageDirByPluginName,
    );
    return workspacePackageName || originalGetPackageName(name);
  };

  PluginManager.getPackageJson = async (packageName: string) => {
    const currentOptions = getPluginManagerOptions(PluginManager);
    const currentWorkspaceRoot = currentOptions?.workspaceRoot || process.cwd();
    const currentPackageDirByPluginName = currentOptions?.packageDirByPluginName || {};
    const packageDir = workspacePackageDirByPackageName(
      currentWorkspaceRoot,
      packageName,
      currentPackageDirByPluginName,
    );
    if (packageDir) {
      return runtimeRequire(path.resolve(currentWorkspaceRoot, 'packages', packageDir, 'package.json'));
    }
    return runtimeRequire(runtimeRequire.resolve(path.join(packageName, 'package.json')));
  };

  PluginManager.resolvePlugin = async (pluginName: any, isUpgrade = false, isPkg = false) => {
    if (typeof pluginName !== 'string') {
      return pluginName;
    }

    const packageName = isPkg ? pluginName : await PluginManager.getPackageName(pluginName);
    if (workspaceSourcePackages.has(packageName)) {
      const currentOptions = getPluginManagerOptions(PluginManager);
      const currentWorkspaceRoot = currentOptions?.workspaceRoot || process.cwd();
      const currentPackageDirByPluginName = currentOptions?.packageDirByPluginName || {};
      const packageDir = workspacePackageDirByPackageName(
        currentWorkspaceRoot,
        packageName,
        currentPackageDirByPluginName,
      );
      const entry = packageDir ? workspaceServerEntry(currentWorkspaceRoot, packageDir) : null;
      if (entry) {
        const mod = await import(pathToFileURL(entry).href);
        return getModuleDefault(mod);
      }
      return resolvePlugin(packageName, isUpgrade, true);
    }

    return resolvePlugin(pluginName, isUpgrade, isPkg);
  };

  PluginManager.prototype.initRuntimePlugins = async function initTestRuntimePlugins() {
    const currentOptions = getPluginManagerOptions(PluginManager);
    if (currentOptions?.disableRuntimePlugins) {
      this['_initRuntimePlugins'] = true;
      return;
    }
    return originalInitRuntimePlugins.call(this);
  };

  PluginManager.prototype.initOtherPlugins = async function initTestOtherPlugins() {
    const currentOptions = getPluginManagerOptions(PluginManager);
    if (currentOptions?.disableOtherPlugins) {
      this['_initOtherPlugins'] = true;
      return;
    }
    return originalInitOtherPlugins.call(this);
  };

  PluginManager.prototype.add = async function addWorkspaceSourcePlugin(
    plugin: any,
    pluginOptions: any = {},
    insert = false,
    isUpgrade = false,
  ) {
    if (typeof plugin === 'string' && pluginOptions?.workspaceSource && pluginOptions?.packageName) {
      const currentOptions = getPluginManagerOptions(PluginManager);
      const currentWorkspaceRoot = currentOptions?.workspaceRoot || process.cwd();
      const currentPackageDirByPluginName = currentOptions?.packageDirByPluginName || {};
      const packageDir = workspacePackageDirByPackageName(
        currentWorkspaceRoot,
        pluginOptions.packageName,
        currentPackageDirByPluginName,
      );
      const entry = packageDir ? workspaceServerEntry(currentWorkspaceRoot, packageDir) : null;
      if (entry) {
        const mod = await import(pathToFileURL(entry).href);
        return originalAdd.call(this, getModuleDefault(mod), pluginOptions, insert, isUpgrade);
      }
    }

    return originalAdd.call(this, plugin, pluginOptions, insert, isUpgrade);
  };

  PluginManager.prototype.enable = async function enableWorkspacePlugin(name: string | string[]) {
    const normalize = (pluginName: string) => workspacePluginNameAliases[pluginName] || pluginName;
    const normalizedName = Array.isArray(name) ? name.map(normalize) : normalize(name);
    return originalEnable.call(this, normalizedName);
  };

  PluginManager.prototype.initPresetPlugins = async function initWorkspacePresetPlugins() {
    if (this['_initPresetPlugins']) {
      return;
    }

    const addWorkspacePlugin = async (pluginName: any, pluginOptions: any = {}) => {
      const normalizedPluginName =
        typeof pluginName === 'string' ? workspacePluginNameAliases[pluginName] || pluginName : pluginName;
      const currentOptions = getPluginManagerOptions(PluginManager);
      const currentWorkspaceRoot = currentOptions?.workspaceRoot || process.cwd();
      const currentPackageDirByPluginName = currentOptions?.packageDirByPluginName || {};
      const packageName =
        typeof pluginName === 'string'
          ? workspacePackageNameByShortName(currentWorkspaceRoot, pluginName, currentPackageDirByPluginName)
          : null;
      if (packageName) {
        workspaceSourcePackages.add(packageName);
        const packageDir = workspacePackageDirByPackageName(
          currentWorkspaceRoot,
          packageName,
          currentPackageDirByPluginName,
        );
        const entry = packageDir ? workspaceServerEntry(currentWorkspaceRoot, packageDir) : null;
        if (entry) {
          const mod = await import(pathToFileURL(entry).href);
          const P = getModuleDefault(mod);
          await this.add(P, {
            name: pluginName,
            ...pluginOptions,
            packageName,
            workspaceSource: true,
          });
        } else {
          await this.add(normalizedPluginName, {
            name: pluginName,
            ...pluginOptions,
            packageName,
            workspaceSource: true,
          });
        }
      } else if (typeof pluginName === 'function') {
        await this.add(pluginName, pluginOptions);
      } else {
        await this.add(normalizedPluginName, { name: pluginName, isPreset: true, ...pluginOptions });
      }
    };

    const addAivaPresetPlugin = async (pluginName: string, pluginOptions: any = {}) => {
      if (testUnsafeBuiltinPlugins.has(pluginName)) {
        return;
      }
      await addWorkspacePlugin(pluginName, { enabled: true, ...pluginOptions });
    };

    const addAivaExternalPlugin = async (plugin: any, pluginOptions: any = {}) => {
      const pluginName = typeof plugin === 'string' ? plugin : plugin?.name;
      if (!pluginName || testUnsafeBuiltinPlugins.has(pluginName)) {
        return;
      }
      await addWorkspacePlugin(pluginName, { enabled: !!plugin?.enabledByDefault, ...pluginOptions });
    };

    for (const plugin of this.options.plugins || []) {
      const [pluginName, pluginOptions = {}] = Array.isArray(plugin) ? plugin : [plugin];
      if (pluginName === 'aiva') {
        const currentOptions = getPluginManagerOptions(PluginManager);
        const currentSettings = currentOptions?.settings || options.settings;
        for (const builtinPlugin of currentSettings?.presets?.builtinPlugins || []) {
          await addAivaPresetPlugin(builtinPlugin, pluginOptions);
        }
        for (const externalPlugin of currentSettings?.presets?.externalPlugins || []) {
          await addAivaExternalPlugin(externalPlugin, pluginOptions);
        }
        continue;
      }

      await addWorkspacePlugin(pluginName, { enabled: true, ...pluginOptions });
    }

    this['_initPresetPlugins'] = true;
  };

  PluginManager.__serverTestEnvironmentPatchVersion = 2;
  PluginManager.__serverTestEnvironmentPatchOptions = options;
  PluginManager.findPackagePatched = true;
}

function patchAppSupervisor(
  core: any,
  options: Required<Pick<ServerTestEnvironmentOptions, 'packageDirByPluginName'>> &
    ServerTestEnvironmentOptions & { settings: any },
) {
  const AppSupervisor = core.AppSupervisor;
  if (!AppSupervisor?.getInstance) {
    return;
  }
  AppSupervisor.__serverTestEnvironmentOptions = options;
  if (AppSupervisor.__serverTestEnvironmentPatchVersion === 1) {
    return;
  }

  const supervisor = AppSupervisor.getInstance();
  const originalAddApp = supervisor.addApp.bind(supervisor);
  supervisor.addApp = (app: any) => {
    if (app?.pm?.constructor) {
      patchPluginManager(
        {
          PluginManager: app.pm.constructor,
        },
        AppSupervisor.__serverTestEnvironmentOptions,
      );
    }
    return originalAddApp(app);
  };

  AppSupervisor.__serverTestEnvironmentPatchVersion = 1;
}

export function setupServerTestEnvironment(options: ServerTestEnvironmentOptions = {}) {
  const workspaceRoot = options.workspaceRoot || process.cwd();
  const pluginPaths = options.pluginPaths || [];
  const packageDirByPluginName = options.packageDirByPluginName || {};
  const runtimeRequire = createRuntimeRequire(workspaceRoot);
  const AivaGlobal = getAivaGlobal(runtimeRequire);
  const settings = runtimeRequire('aiva/presets/settings');
  const testSettings = {
    ...settings,
    env: {
      ...settings.env,
      APP_ENV: 'test',
    },
    logger: {
      ...settings.logger,
      level: 'error',
    },
    database: {
      dialect: settings.database?.dialect || 'sqlite',
      ...settings.database,
      storage: createTestDbStorage(),
    },
    presets: {
      ...settings.presets,
      runtimePlugins: options.disableRuntimePlugins ? [] : settings.presets.runtimePlugins,
    },
  };

  ImportedAivaGlobal.settings = testSettings;
  AivaGlobal.settings = testSettings;

  ImportedAivaGlobal.getInstance().set('PLUGIN_PATHS', pluginPaths);
  AivaGlobal.getInstance().set('PLUGIN_PATHS', pluginPaths);
  const workerPaths = [workspaceRoot, ...pluginPaths];
  ImportedAivaGlobal.getInstance().set('WORKER_PATHS', workerPaths);
  ImportedAivaGlobal.getInstance().set('WORKER_MODULES', []);
  AivaGlobal.getInstance().set('WORKER_PATHS', workerPaths);
  AivaGlobal.getInstance().set('WORKER_MODULES', []);
  process.env.AIVA_RUNTIME_HOME = path.join(os.tmpdir(), 'test-sqlite');
  process.env.APP_ENV_PATH = process.env.APP_ENV_PATH || '.env.test';

  // Node 26 compatibility: jsonwebtoken@8 references SlowBuffer which no longer exists
  patchSlowBuffer();

  // Configure worker globals across all require contexts (workspace, self, core, server)
  if (pluginPaths.length > 0) {
    configureWorkerGlobalsForContexts(workspaceRoot, pluginPaths);
  }

  const coreModules = getCoreModules(workspaceRoot, runtimeRequire);
  for (const core of coreModules) {
    patchPluginRuntime(core, workspaceRoot, packageDirByPluginName);
    patchPluginManager(core, {
      ...options,
      workspaceRoot,
      packageDirByPluginName,
      settings: testSettings,
    });
    patchAppSupervisor(core, {
      ...options,
      workspaceRoot,
      packageDirByPluginName,
      settings: testSettings,
    });
  }
}
