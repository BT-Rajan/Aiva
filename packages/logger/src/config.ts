import path from 'node:path';
import AivaGlobal from '@aiva/globals';

export const getLoggerLevel = () => AivaGlobal.settings?.logger?.level ?? 'info';

export const getLoggerFilePath = (...paths: string[]): string => {
  return path.resolve(
    path.resolve(process.env.AIVA_RUNTIME_HOME, AivaGlobal.settings?.logger?.basePath ?? 'storage/logs'),
    ...paths,
  );
};

export const getLoggerTransport = (): ('console' | 'file' | 'dailyRotateFile')[] =>
  AivaGlobal.settings?.logger?.transport ?? ['console', 'dailyRotateFile'];

export const getLoggerFormat = (): 'logfmt' | 'json' | 'delimiter' | 'console' =>
  AivaGlobal.settings?.logger?.format ?? 'console';
