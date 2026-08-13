const defaultSettings = require('../../aiva/presets/settings');

/** @type {import('@aiva/globals').Settings} */
module.exports = {
  ...defaultSettings,

  logger: {
    ...defaultSettings.logger,
    level: 'error',
  },

  database: {
    dialect: 'postgres',
    host: 'localhost',
    port: 5432,
    database: 'postgres',
    user: 'aiva',
    password: 'aiva',
    underscored: false,
    timezone: '+00:00',
    ssl: {
      // ca: '',
      // key: '',
      // cert: '',
      // rejectUnauthorized: true,
    },
  },
};
