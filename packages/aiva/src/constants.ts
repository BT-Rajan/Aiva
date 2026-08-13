import fs from 'node:fs';
import path from 'node:path';
import AivaGlobal from '@aiva/globals';

import _ from 'lodash';

import { convertEnvToSettings, mergeExternalPluginPresets, parseEnvironment } from './utils';

// 解析环境变量
parseEnvironment();

// 读取配置
const defaultSettingsPath = path.join(__dirname, '../presets/settings.js');
if (!fs.existsSync(`${process.env.AIVA_RUNTIME_HOME}/settings.js`)) {
  fs.mkdirSync(`${process.env.AIVA_RUNTIME_HOME}`, { recursive: true });
  fs.copyFileSync(defaultSettingsPath, `${process.env.AIVA_RUNTIME_HOME}/settings.js`);
}
const defaultSettings = require(defaultSettingsPath);
const baseSettings = require(`${process.env.AIVA_RUNTIME_HOME}/settings.js`);
baseSettings.presets.externalPlugins = mergeExternalPluginPresets(
  defaultSettings.presets.externalPlugins,
  baseSettings.presets.externalPlugins,
);

// 用环境变量覆盖 settings.js 的配置 (环境变量优先)
const envSettings = convertEnvToSettings(process.env as any);
AivaGlobal.settings = _.merge({}, baseSettings, envSettings);

for (const key in AivaGlobal.settings.env) {
  if (!process.env[key]) {
    process.env[key] = AivaGlobal.settings.env[key];
  }
}

export const DEFAULT_DEV_PLUGINS_PATH = path.join(process.env.AIVA_RUNTIME_HOME, 'plugins', 'dev');
export const DEFAULT_REMOTE_PLUGINS_PATH = path.join(process.env.AIVA_RUNTIME_HOME, 'plugins', 'remote');
export const DEFAULT_BUILTIN_PLUGINS_PATH = path.join(process.env.AIVA_RUNTIME_HOME, 'plugins', 'builtin');
export const DEFAULT_WEB_PACKAGE_NAME = '@aiva/web';
// TODO: point this at your own private plugin/frontend registry once one exists.
// Left unset intentionally — the old project's registry was removed during rebrand.
export const INDEX_AIVA_URL = '';
export const LAST_UPDATE_FILE_SUFFIX = '.last-update-at';
