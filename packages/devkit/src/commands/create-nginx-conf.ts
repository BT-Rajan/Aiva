import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { URL } from 'node:url';

import { Command } from 'commander';

const __dirname = new URL('.', import.meta.url).pathname;

export default (cli: Command) => {
  cli.command('create-nginx-conf').action(async (name, options) => {
    const file = resolve(__dirname, '../../aiva.conf.tpl');
    const data = readFileSync(file, 'utf-8');
    const replaced = data
      .replace(/\{\{cwd\}\}/g, '/app/aiva')
      .replace(/\{\{publicPath\}\}/g, process.env.APP_PUBLIC_PATH!)
      .replace(/\{\{apiPort\}\}/g, process.env.APP_PORT!);

    const targetFile = resolve(process.env.AIVA_RUNTIME_HOME!, 'storage', 'aiva.conf');
    writeFileSync(targetFile, replaced);
  });
};
