import { mockDatabase } from '../';
import { Database } from '../../database';
import { Repository } from '../../repository';

describe('date-field', () => {
  let db: Database;
  let repository: Repository;

  beforeEach(async () => {
    db = mockDatabase();
    await db.clean({ drop: true });
    db.collection({
      name: 'tests',
      fields: [{ name: 'date1', type: 'date' }],
    });
    await db.sync();
    repository = db.getRepository('tests');
  });

  afterEach(async () => {
    await db.close();
  });

  const createExpectToBe = async (key, actual, expected) => {
    const instance = await repository.create({
      values: {
        [key]: actual,
      },
    });
    return expect(instance.get(key).toISOString()).toEqual(expected);
  };

  test('create', async () => {
    await createExpectToBe('date1', '2023-03-24', '2023-03-24T00:00:00.000Z');
    await createExpectToBe('date1', '2023-03-24T16:00:00.000Z', '2023-03-24T16:00:00.000Z');
  });

  describe('dateOn', () => {
    test('dateOn operator', async () => {
      console.log('timezone', db.options.timezone);
      await repository.find({
        filter: {
          date1: {
            $dateOn: '2023-03-24',
          },
        },
      });

      await repository.find({
        filter: {
          date1: {
            $dateOn: '2023-03-24+06:00',
          },
        },
      });

      await repository.find({
        filter: {
          date1: {
            $dateOn: '2023-03-23T20:00:00+08:00',
          },
        },
      });
    });
  });
});
