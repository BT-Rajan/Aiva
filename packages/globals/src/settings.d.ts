export interface Settings {
  env: {
    APP_ENV: string;
    APP_PORT: number;
    APP_KEY: string;
    APP_REQUEST_BODY_LIMIT?: string;
    INIT_APP_LANG: string;
    INIT_ROOT_EMAIL: string;
    INIT_ROOT_USERNAME: string;
    INIT_ROOT_PASSWORD: string;
    INIT_ROOT_NICKNAME: string;
    FORCE_LOCALE_CACHE?: string;
  };
  logger: {
    /** console | file | dailyRotateFile */
    transport: ('console' | 'file' | 'dailyRotateFile')[];
    basePath: string;
    level?: 'error' | 'warn' | 'info' | 'debug';
    maxFiles?: string | number; // e.g. "14d"
    maxSize?: string | number; // e.g. "10m"
    format?: 'logfmt' | 'json' | 'delimiter' | 'console';
  };
  database: {
    dialect: 'sqlite' | 'postgres' | 'mysql' | 'mariadb';
    storage?: string;
    host?: string;
    port?: number;
    database?: string;
    user?: string;
    password?: string;
    logging?: boolean;
    tablePrefix?: string;
    underscored?: boolean;
    schema?: string;
    timezone?: string;
    ssl?: {
      mode?: string;
      ca?: string;
      key?: string;
      cert?: string;
      rejectUnauthorized?: boolean;
    };
  };
  cache: {
    defaultStore: 'memory' | 'redis';
    memoryMax: number;
    redisUrl?: string;
  };
  encryptionField: {
    key?: string;
  };
  presets: {
    builtinPlugins: string[];
    externalPlugins: {
      name: string;
      enabledByDefault: boolean;
    }[];
    runtimePlugins: string[];
  };
  worker: {
    count: number;
    countMax: number;
    // errorRetry?: number;
  };
  export: {
    lengthMax?: number;
    workerPageSize?: number;
  };
  misc: {
    forbidSubAppPlugins: string[];
  };
}

declare const config: Settings;
export default config;
