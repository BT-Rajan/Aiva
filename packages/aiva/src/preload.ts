import { Module } from 'node:module';
import AivaGlobal from '@aiva/globals';
import { defineLoader } from '@aiva/loader';

import dayjs from 'dayjs';
import advancedFormat from 'dayjs/plugin/advancedFormat';
import calendar from 'dayjs/plugin/calendar';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import IsBetween from 'dayjs/plugin/isBetween';
import isoWeek from 'dayjs/plugin/isoWeek';
import IsSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import localeData from 'dayjs/plugin/localeData';
import quarterOfYear from 'dayjs/plugin/quarterOfYear';
import relativeTime from 'dayjs/plugin/relativeTime';
import tz from 'dayjs/plugin/timezone';
import updateLocale from 'dayjs/plugin/updateLocale';
import utc from 'dayjs/plugin/utc';
import weekday from 'dayjs/plugin/weekday';
import weekOfYear from 'dayjs/plugin/weekOfYear';
import weekYear from 'dayjs/plugin/weekYear';

import { DEFAULT_BUILTIN_PLUGINS_PATH, DEFAULT_DEV_PLUGINS_PATH, DEFAULT_REMOTE_PLUGINS_PATH } from './constants';

if (!process.env.NODE_MODULES_PATH) {
  process.env.NODE_MODULES_PATH = [
    DEFAULT_DEV_PLUGINS_PATH,
    DEFAULT_REMOTE_PLUGINS_PATH,
    DEFAULT_BUILTIN_PLUGINS_PATH,
  ].join(',');
}

const paths = process.env.NODE_MODULES_PATH.split(',');
AivaGlobal.getInstance().set('PLUGIN_PATHS', paths);

declare module 'node:module' {
  export function _load(request: string, parent: NodeModule | null, isMain: boolean): any;
}

const originalLoad = Module._load;
const appRoot = __dirname;

const defaultWhitelists = [
  '@koa/cors',
  '@koa/multer',
  'async-mutex',
  'axios',
  'cache-manager',
  'dayjs',
  'dotenv',
  'i18next',
  'jsonwebtoken',
  'koa',
  'koa-bodyparser',
  'lodash',
  'multer',
  'mysql2',
  'pg',
  'react',
  'sequelize',
  'sqlite3',
  'umzug',
  'winston',
  'winston-daily-rotate-file',
];

const whitelists = new Set(defaultWhitelists);

if (process.env.ENGINE_MODULES) {
  process.env.ENGINE_MODULES.split(',').forEach((item: string) => {
    whitelists.add(item);
  });
}

const lookingPaths = [appRoot, ...AivaGlobal.getInstance().get('PLUGIN_PATHS')];

AivaGlobal.getInstance().set('WORKER_PATHS', lookingPaths);
AivaGlobal.getInstance().set('WORKER_MODULES', [...whitelists]);

Module._load = defineLoader(whitelists, originalLoad, lookingPaths);

dayjs.extend(weekday);
dayjs.extend(localeData);
dayjs.extend(tz);
dayjs.extend(utc);
dayjs.extend(quarterOfYear);
dayjs.extend(isoWeek);
dayjs.extend(IsBetween);
dayjs.extend(IsSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(weekOfYear);
dayjs.extend(weekYear);
dayjs.extend(customParseFormat);
dayjs.extend(advancedFormat);
dayjs.extend(calendar);
dayjs.extend(relativeTime);
dayjs.extend(updateLocale);
