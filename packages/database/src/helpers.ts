import fs from 'node:fs';
import AivaGlobal from '@aiva/globals';

import semver from 'semver';

import { Database, IDatabaseOptions } from './database';

function isFilePath(value) {
  return fs.promises
    .stat(value)
    .then((stats) => stats.isFile())
    .catch((err) => {
      if (err.code === 'ENOENT') {
        return false;
      }

      throw err;
    });
}

function getValueOrFileContent(value?: string | boolean) {
  if (!value) {
    return Promise.resolve(null);
  }

  if (typeof value === 'boolean') {
    return Promise.resolve(value);
  }

  return isFilePath(value)
    .then((isFile) => {
      if (isFile) {
        return fs.promises.readFile(value, 'utf8');
      }
      return value;
    })
    .catch((error) => {
      console.error(`Failed to read file content for value.`);
      throw error;
    });
}

function extractSSLOptionsFromEnv() {
  return Promise.all([
    getValueOrFileContent(AivaGlobal.settings.database.ssl?.mode),
    getValueOrFileContent(AivaGlobal.settings.database.ssl?.ca),
    getValueOrFileContent(AivaGlobal.settings.database.ssl?.key),
    getValueOrFileContent(AivaGlobal.settings.database.ssl?.cert),
    getValueOrFileContent(AivaGlobal.settings.database.ssl?.rejectUnauthorized),
  ]).then(([mode, ca, key, cert, rejectUnauthorized]) => {
    const sslOptions = {};

    if (mode) sslOptions['mode'] = mode;
    if (ca) sslOptions['ca'] = ca;
    if (key) sslOptions['key'] = key;
    if (cert) sslOptions['cert'] = cert;
    if (rejectUnauthorized) sslOptions['rejectUnauthorized'] = rejectUnauthorized === 'true';

    return sslOptions;
  });
}

export async function parseDatabaseOptionsFromEnv(): Promise<IDatabaseOptions> {
  const databaseOptions: IDatabaseOptions = {
    logging: AivaGlobal.settings.database.logging ? customLogger : false,
    dialect: AivaGlobal.settings.database.dialect,
    storage: AivaGlobal.settings.database.storage,
    username: AivaGlobal.settings.database.user,
    password: AivaGlobal.settings.database.password,
    database: AivaGlobal.settings.database.database,
    host: AivaGlobal.settings.database.host,
    port: AivaGlobal.settings.database.port,
    timezone: AivaGlobal.settings.database.timezone,
    tablePrefix: AivaGlobal.settings.database.tablePrefix,
    schema: AivaGlobal.settings.database.schema,
    underscored: AivaGlobal.settings.database.underscored,
  };

  const sslOptions = await extractSSLOptionsFromEnv();

  if (Object.keys(sslOptions).length) {
    databaseOptions.dialectOptions = databaseOptions.dialectOptions || {};
    databaseOptions.dialectOptions['ssl'] = sslOptions;
  }

  return databaseOptions;
}

function customLogger(queryString, queryObject) {
  console.log(queryString);
  if (queryObject?.bind) {
    console.log(queryObject.bind);
  }
}

const dialectVersionAccessors = {
  sqlite: {
    sql: 'select sqlite_version() as version',
    get: (v: string) => v,
    version: '3.x',
  },
  mysql: {
    sql: 'select version() as version',
    get: (v: string) => {
      const m = /([\d+.]+)/.exec(v);
      return m[0];
    },
    version: '>=8.0.17',
  },
  mariadb: {
    sql: 'select version() as version',
    get: (v: string) => {
      const m = /([\d+.]+)/.exec(v);
      return m[0];
    },
    version: '>=10.9',
  },
  postgres: {
    sql: 'select version() as version',
    get: (v: string) => {
      const m = /([\d+.]+)/.exec(v);
      return semver.minVersion(m[0]).version;
    },
    version: '>=10',
  },
};

export async function checkDatabaseVersion(db: Database) {
  const dialect = db.sequelize.getDialect();
  const accessor = dialectVersionAccessors[dialect];
  if (!accessor) {
    throw new Error(`unsupported dialect ${dialect}`);
  }

  const result = await db.sequelize.query(accessor.sql, {
    type: 'SELECT',
  });

  // @ts-ignore
  const version = accessor.get(result?.[0]?.version);
  const versionResult = semver.satisfies(version, accessor.version);
  if (!versionResult) {
    throw new Error(`to use ${dialect}, please ensure the version is ${accessor.version}`);
  }

  return true;
}
