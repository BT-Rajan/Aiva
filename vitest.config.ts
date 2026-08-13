import aivaConfig from '@aiva/test/vitest';

import { defineConfig, mergeConfig, type ViteUserConfig } from 'vitest/config';

export default mergeConfig(aivaConfig as ViteUserConfig, defineConfig({}));
