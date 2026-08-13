const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

let PACKAGES_DIR = path.resolve(__dirname, '../../aiva-standard/packages');
const SETTINGS_PATH = path.resolve(__dirname, '../packages/aiva/presets/settings.js');
const ENV_EXAMPLE_PATH = path.resolve(__dirname, '../../aiva-standard/.env.example');

const EXCLUDE_PLUGINS = [
  'action-share',
  'devkit',
  'evaluator-mathjs',
  'mock-collections',
  'print-template',
  'wechat-official-account',
  'workflow-test',
];

const MODULE_AS_PLUGIN = [
  'instrumentation',
  'hera',
  'multi-app',
  'tenant',
];

function log(message, level = 'info') {
  const configs = {
    info: { prefix: '[INFO]', color: colors.cyan },
    warn: { prefix: '[WARN]', color: colors.yellow },
    error: { prefix: '[ERRO]', color: colors.red },
    success: { prefix: '[SUCC]', color: colors.green },
  };

  const config = configs[level] || configs.info;
  console.log(`${config.color}${config.prefix}${colors.reset} ${message}`);
}

function promptForDirectory() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    console.log(
      `\n${colors.yellow}Failed to auto discovery aiva-standard directory, please enter it manually:${colors.reset}`,
    );

    rl.question('> ', (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function getPackagesDirectory() {
  if (fs.existsSync(PACKAGES_DIR)) {
    log(`Using packages directory: ${PACKAGES_DIR}`, 'info');
    return PACKAGES_DIR;
  }

  log(`Default packages directory not found: ${PACKAGES_DIR}`, 'warn');
  log('Please provide the aiva-standard directory path', 'warn');

  while (true) {
    const userInput = await promptForDirectory();

    if (!userInput) {
      log('No path provided, exiting...', 'error');
      process.exit(1);
    }

    let aivaStandardPath = userInput;
    let packagesPath = path.join(aivaStandardPath, 'packages');

    if (aivaStandardPath.endsWith('packages')) {
      packagesPath = aivaStandardPath;
    }

    if (fs.existsSync(packagesPath)) {
      log(`Found packages directory: ${packagesPath}`, 'success');
      PACKAGES_DIR = packagesPath;
      return packagesPath;
    } else {
      log(`Directory not found: ${packagesPath}`, 'error');
      log('Please check the path and try again', 'warn');
    }
  }
}

function readBuiltinPlugins() {
  log('Reading builtin plugins from .env.example...');

  if (!fs.existsSync(ENV_EXAMPLE_PATH)) {
    log(`Warning: .env.example not found at ${ENV_EXAMPLE_PATH}`, 'warn');
    log('Using empty builtin plugins list', 'warn');
    return [];
  }

  try {
    const content = fs.readFileSync(ENV_EXAMPLE_PATH, 'utf-8');
    const match = content.match(/PRESETS_BULTIN_PLUGINS=([^\n]+)/);

    if (!match) {
      log('Warning: PRESETS_BULTIN_PLUGINS not found in .env.example', 'warn');
      return [];
    }

    const pluginsStr = match[1].trim();
    const plugins = pluginsStr
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p);

    log(`Found ${plugins.length} builtin plugins`, 'success');
    return plugins;
  } catch (error) {
    log(`Error reading .env.example: ${error.message}`, 'error');
    return [];
  }
}

function readExternalPlugins() {
  log('Reading external plugins from .env.example...');

  if (!fs.existsSync(ENV_EXAMPLE_PATH)) {
    log(`Warning: .env.example not found at ${ENV_EXAMPLE_PATH}`, 'warn');
    return { enabled: [], disabled: [] };
  }

  try {
    const content = fs.readFileSync(ENV_EXAMPLE_PATH, 'utf-8');
    const match = content.match(/PRESETS_EXTERNAL_PLUGINS=([^\n]+)/);

    if (!match) {
      log('Warning: PRESETS_EXTERNAL_PLUGINS not found in .env.example', 'warn');
      return { enabled: [], disabled: [] };
    }

    const pluginsStr = match[1].trim();
    const pluginItems = pluginsStr
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p);

    const enabled = [];
    const disabled = [];

    for (const item of pluginItems) {
      if (item.startsWith('!')) {
        disabled.push(item.substring(1));
      } else {
        enabled.push(item);
      }
    }

    log(`Found ${enabled.length} enabled external plugins`, 'success');
    log(`Found ${disabled.length} disabled external plugins`, 'info');
    return { enabled, disabled };
  } catch (error) {
    log(`Error reading .env.example: ${error.message}`, 'error');
    return { enabled: [], disabled: [] };
  }
}

async function getAllPluginFolders() {
  log('Reading plugin folders...');

  await getPackagesDirectory();

  const folders = fs
    .readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => dirent.name);

  log(`Found ${folders.length} total folders`, 'info');
  return folders;
}

function preprocessPluginList(folders) {
  log('Preprocessing plugin list...');

  const skippedModules = [];
  const nonPluginFolders = [];
  const specialModules = [];

  const filtered = folders.filter((folder) => {
    if (folder.startsWith('module-')) {
      const moduleName = folder.replace('module-', '');
      if (MODULE_AS_PLUGIN.includes(moduleName)) {
        specialModules.push(folder);
        return true;
      }
      skippedModules.push(folder);
      return false;
    }

    if (!folder.startsWith('plugin-')) {
      nonPluginFolders.push(folder);
      return false;
    }

    return true;
  });

  if (skippedModules.length > 0) {
    log(`Skipped ${skippedModules.length} modules: ${skippedModules.join(', ')}`, 'info');
  }

  if (specialModules.length > 0) {
    log(`Treating ${specialModules.length} modules as plugins: ${specialModules.join(', ')}`, 'info');
  }

  if (nonPluginFolders.length > 0) {
    log(`Warning: Non-plugin folders found: ${nonPluginFolders.join(', ')}`, 'warn');
  }

  log(`After preprocessing: ${filtered.length} plugins remain`);
  return filtered;
}

function processPluginName(folderName) {
  let processedName = folderName;

  if (folderName === 'plugin-prototype-game-runesweeper') {
    processedName = 'plugin-demos-game-runesweeper';
    log(`Special rename: ${folderName} -> ${processedName}`, 'warn');
  }
  else if (folderName.startsWith('plugin-auth-prototype-')) {
    processedName = folderName.replace('plugin-auth-prototype-', 'plugin-auth-');
    log(`Auth prototype rename: ${folderName} -> ${processedName}`, 'warn');
  }
  else if (folderName.startsWith('plugin-prototype-')) {
    processedName = folderName.replace('plugin-prototype-', 'plugin-');
    log(`Prototype rename: ${folderName} -> ${processedName}`, 'warn');
  }

  return processedName;
}

function getPluginShortName(folderName) {
  const processedName = processPluginName(folderName);
  if (processedName.startsWith('plugin-')) {
    return processedName.replace(/^plugin-/, '');
  }
  if (processedName.startsWith('module-')) {
    return processedName.replace(/^module-/, '');
  }
  return processedName;
}

function readPluginInfo(folderName) {
  const packageJsonPath = path.join(PACKAGES_DIR, folderName, 'package.json');

  if (!fs.existsSync(packageJsonPath)) {
    log(`package.json not found for ${folderName}`, 'error');
    return null;
  }

  try {
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
    const shortName = getPluginShortName(folderName);

    return {
      shortName,
      displayName: packageJson.displayName || packageJson.name || shortName,
    };
  } catch (error) {
    log(`Error reading package.json for ${folderName}: ${error.message}`, 'error');
    return null;
  }
}

function buildPluginData(pluginFolders, builtinPlugins, externalPluginsFromEnv) {
  log('Building plugin data...');

  const enabledPlugins = [];
  const disabledPlugins = [];
  const excludedPlugins = [];
  const { enabled: envEnabled, disabled: envDisabled } = externalPluginsFromEnv;

  for (const folder of pluginFolders) {
    const info = readPluginInfo(folder);
    if (info) {
      if (EXCLUDE_PLUGINS.includes(info.shortName)) {
        excludedPlugins.push(info.shortName);
        log(`Excluding plugin: ${info.shortName}`, 'info');
        continue;
      }

      if (builtinPlugins.includes(info.shortName)) {
        log(`Skipping builtin plugin: ${info.shortName}`, 'info');
        continue;
      }

      if (envEnabled.includes(info.shortName)) {
        enabledPlugins.push(info);
      } else if (envDisabled.includes(info.shortName)) {
        disabledPlugins.push(info);
      } else {
        log(`New plugin not in .env.example: ${info.shortName}, setting as disabled`, 'warn');
        disabledPlugins.push(info);
      }
    }
  }

  enabledPlugins.sort((a, b) => a.shortName.localeCompare(b.shortName));
  disabledPlugins.sort((a, b) => a.shortName.localeCompare(b.shortName));

  if (excludedPlugins.length > 0) {
    log(`Excluded ${excludedPlugins.length} plugins: ${excludedPlugins.join(', ')}`, 'warn');
  }
  log(`Skipped ${builtinPlugins.length} builtin plugins`, 'info');
  log(`Found ${enabledPlugins.length} enabled external plugins`, 'success');
  log(`Found ${disabledPlugins.length} disabled external plugins`, 'info');
  return { enabledPlugins, disabledPlugins };
}

function generateSettingsContent(builtinPlugins, enabledPlugins, disabledPlugins) {
  log('Generating settings.js content...');

  let content = `/** @type {import('@aiva/globals').Settings} */
module.exports = {
  /**
   * 如果对应的环境变量没设置，则使用这里面的值，如果有设置，不用这里的值
   */
  env: {
    APP_ENV: 'development',
    APP_PORT: 3000,
    APP_KEY: 'test-key',
    API_BASE_PATH: '/api/',
    INIT_APP_LANG: 'en-US',
    INIT_ROOT_EMAIL: 'admin@aiva.com',
    INIT_ROOT_USERNAME: 'aiva',
    INIT_ROOT_PASSWORD: 'aiva',
    INIT_ROOT_NICKNAME: 'Admin',
    PLUGIN_STORAGE_PATH: 'storage/plugins',
    WS_PATH: '/ws',
    SOCKET_PATH: 'storage/gateway.sock',
    PLUGIN_PACKAGE_PREFIX: '@aiva/plugin-,@aiva/module-',
    SERVER_TSCONFIG_PATH: './tsconfig.server.json',
    PLAYWRIGHT_AUTH_FILE: 'storage/playwright/.auth/admin.json',
    PLUGIN_STATICS_PATH: '/static/plugins/',
    APP_SERVER_BASE_URL: '',
    APP_PUBLIC_PATH: '/',
    // 开发环境测试locale 强制使用 cache
    // FORCE_LOCALE_CACHE: '1',
  },
  logger: {
    /**
     *  console | file | dailyRotateFile
     */
    transport: ['console', 'dailyRotateFile'],

    /**
     *
     */
    basePath: 'storage/logs',
    /**
     *
     *  error | warn | info | debug
     */
    // level: 'warn',

    /**
     * If LOGGER_TRANSPORT is dailyRotateFile and using days, add 'd' as the suffix.
     */
    // maxFiles: '14d',

    /**
     * add 'k', 'm', 'g' as the suffix.
     */
    // maxSize: '10m',

    /**
     * json | splitter, split by '|' character
     */
    // format: '',
  },

  database: {
    /**
     *
     */
    dialect: 'sqlite',

    /**
     *
     */
    storage: 'storage/db/aiva.sqlite',

    /**
     *
     */
    // tablePrefix: '',

    /**
     *
     */
    // host: 'localhost',

    /**
     *
     */
    // port: 5432,

    /**
     *
     */
    // database: 'aiva',

    /**
     *
     */
    // user: 'aiva',

    /**
     *
     */
    // password: 'aiva',

    /**
     *
     */
    // logging: true,

    /**
     *
     */
    underscored: false,

    /**
     * mysql/postgres
     */
    timezone: '+00:00',

    /**
     * ssl config
     */
    ssl: {
      // ca: '',
      // key: '',
      // cert: '',
      // rejectUnauthorized: true,
    },
  },

  cache: {
    /**
     *
     */
    defaultStore: 'memory',

    /**
     * max number of items in memory cache
     */
    memoryMax: 2000,

    /**
     *
     */
    // redisUrl: '',
  },

  encryptionField: {
    /**
     *
     */
    // key: '',
  },

  presets: {
    /**
     * 默认启用，并且不可删除
     */
    builtinPlugins: [
`;

  for (let i = 0; i < builtinPlugins.length; i++) {
    const plugin = builtinPlugins[i];
    content += `      '${plugin}',\n`;
  }

  content += `    ],
    /**
     * 可删除
     */
    externalPlugins: [
`;

  for (const plugin of enabledPlugins) {
    content += `      { name: '${plugin.shortName}', enabledByDefault: true },\n`;
  }

  content += '\n';

  for (const plugin of disabledPlugins) {
    content += `      { name: '${plugin.shortName}', enabledByDefault: false },\n`;
  }

  content += `    ],

    /**
     *
     */
    runtimePlugins: [],
  },

  worker: {
    /**
     * -1 为不限制，自动设置为核心数量
     * 0 禁用 worker
     * 其他值为 worker 数量
     */
    count: -1,

    /**
     * -1 为最大为核心数量
     * 其他值为最大 worker 数量
     */
    countMax: -1,

    /**
     * 错误尝试次数
     */
    // errorRetry: 3,

    /**
     * MB
     */
    // maxMemory: 4096,
  },

  /**
   * export config, max length of export data to use main thread and page size in worker thread
   */
  export: {
    /**
     *
     */
    // lengthMax: 2000,
    /**
     *
     */
    // workerPageSize: 1000,
  },

  misc: {
    forbidSubAppPlugins: ['multi-app', 'manual-notification', 'multi-app-share-collection'],
  },
};
`;

  return content;
}

function writeSettingsFile(filePath, content) {
  try {
    fs.writeFileSync(filePath, content, 'utf-8');
    log(`Successfully wrote to ${filePath}`, 'success');
  } catch (error) {
    log(`Error writing to ${filePath}: ${error.message}`, 'error');
  }
}

async function main() {
  log('=== Starting settings.js update ===', 'info');

  const builtinPlugins = readBuiltinPlugins();

  const externalPluginsFromEnv = readExternalPlugins();

  const allFolders = await getAllPluginFolders();

  const pluginFolders = preprocessPluginList(allFolders);

  const { enabledPlugins, disabledPlugins } = buildPluginData(pluginFolders, builtinPlugins, externalPluginsFromEnv);

  if (enabledPlugins.length === 0 && disabledPlugins.length === 0) {
    log('No external plugin data found!', 'warn');
  }

  const settingsContent = generateSettingsContent(builtinPlugins, enabledPlugins, disabledPlugins);
  writeSettingsFile(SETTINGS_PATH, settingsContent);

  log('=== settings.js update completed ===', 'success');
  log(`Builtin plugins: ${builtinPlugins.length}`, 'info');
  log(`Enabled external plugins: ${enabledPlugins.length}`, 'info');
  log(`Disabled external plugins: ${disabledPlugins.length}`, 'info');
  log(`Total external plugins: ${enabledPlugins.length + disabledPlugins.length}`, 'info');
}

main().catch((error) => {
  log(`Unexpected error: ${error.message}`, 'error');
  process.exit(1);
});
