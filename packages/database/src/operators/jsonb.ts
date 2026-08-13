import { Op } from 'sequelize';

import { isPg } from './utils';

function escapeLike(value: string) {
  return value.replace(/[_%]/g, '\\$&');
}

export default {
  $containsJsonbValue(value, ctx) {
    if (Array.isArray(value)) {
      const conditions = value.map((item) => ({
        ['::text']: {
          [isPg(ctx) ? Op.iLike : Op.like]: `%${escapeLike(item)}%`,
        },
      }));
      return {
        [Op.or]: conditions,
      };
    }

    return {
      ['::text']: {
        [isPg(ctx) ? Op.iLike : Op.like]: `%${escapeLike(value)}%`,
      },
    };
  },
} as Record<string, any>;
