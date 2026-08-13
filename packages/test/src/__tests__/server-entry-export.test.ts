import { setupServerTestEnvironment } from '@aiva/test/setup-server';

import { describe, expect, it } from 'vitest';

describe('@aiva/test/setup-server export', () => {
  it('exports setupServerTestEnvironment from the setup server entry', () => {
    expect(setupServerTestEnvironment).toEqual(expect.any(Function));
  });
});
