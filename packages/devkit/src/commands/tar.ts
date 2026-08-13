import { Command } from 'commander';

import { AivaBuilder } from '../builder';

export default (cli: Command) => {
  cli
    .command('tar')
    .allowUnknownOption()
    .argument('[packages...]')
    .action(async (pkgs) => {
      const aivaBuilder = new AivaBuilder({
        onlyTar: true,
      });

      await aivaBuilder.build(pkgs);
    });
};
