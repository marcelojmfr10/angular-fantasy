import { Match } from '../../core/api/models';
import { matchChanges, toLocalInput } from './match-dates';

const date = new Date(2028, 5, 4, 9, 5, 30).toISOString();
const match = { date, localId: 1, visitorId: 2 } as Match;
const same = { date: '2028-06-04T09:05', localId: 1, visitorId: 2 };

describe('match dates', () => {
  it('shows the local time', () => {
    expect(toLocalInput(date)).toBe('2028-06-04T09:05');
  });

  it('sends everything for a new match, with the date in UTC', () => {
    expect(matchChanges(undefined, same)).toEqual({
      date: new Date(2028, 5, 4, 9, 5).toISOString(),
      localId: 1,
      visitorId: 2,
    });
  });

  it('sends only what changed', () => {
    expect(matchChanges(match, same)).toEqual({});
    expect(matchChanges(match, { ...same, visitorId: 3 })).toEqual({ localId: 1, visitorId: 3 });
    expect(Object.keys(matchChanges(match, { ...same, date: '2028-06-04T10:00' }))).toEqual([
      'date',
    ]);
  });
});
