export const APP_NAME = 'aiva';
export const DEFAULT_PLUGIN_STORAGE_PATH = 'storage/plugins';
export const DEFAULT_PLUGIN_PATH = 'packages/';
export const pluginPrefix = (process.env.PLUGIN_PACKAGE_PREFIX || '@aiva/plugin-,@aiva/module-').split(',');
export const requireRegex = /require\s*\(['"`](.*?)['"`]\)/g;
export const importRegex = /^import(?:['"\s]*([\w*${}\s,]+)from\s*)?['"\s]['"\s](.*[@\w_-]+)['"\s].*/gm;
export const EXTERNAL = [
  // aiva
  '@aiva/acl',
  '@aiva/actions',
  '@aiva/auth',
  '@aiva/cache',
  '@aiva/client',
  '@aiva/database',
  '@aiva/evaluators',
  '@aiva/logger',
  '@aiva/resourcer',
  '@aiva/sdk',
  '@aiva/core',
  '@aiva/test',
  '@aiva/utils',
  '@aiva/globals',
  '@aiva/loader',
  '@aiva/client',
  '@aiva/server',

  // @aiva/auth
  'jsonwebtoken',

  // @aiva/cache
  'cache-manager',

  // @aiva/database
  'sequelize',
  'umzug',
  'async-mutex',

  // @aiva/evaluators
  '@formulajs/formulajs',

  // @aiva/logger
  'winston',
  'winston-daily-rotate-file',

  // koa
  'koa',
  '@koa/cors',
  'multer',
  '@koa/multer',
  'koa-bodyparser',

  // react
  'react',
  'react-dom',
  'react/jsx-runtime',

  // react-router
  'react-router',
  'react-router-dom',

  // antd
  'antd',
  'antd-style',
  '@ant-design/icons',
  '@ant-design/cssinjs',

  // i18next
  'i18next',
  'react-i18next',

  // dnd-kit 相关
  '@dnd-kit/accessibility',
  '@dnd-kit/core',
  '@dnd-kit/modifiers',
  '@dnd-kit/sortable',
  '@dnd-kit/utilities',

  // 内置类库 相关
  '@aiva/components',
  '@aiva/requirejs',
  '@aiva/schema',

  // utils
  'dayjs',
  'mysql2',
  'pg',
  'pg-hstore',
  'sqlite3',
  'supertest',
  'axios',
  '@emotion/css',
  'ahooks',
  'lodash',
  'china-division',
];
