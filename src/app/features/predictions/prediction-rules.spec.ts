import { closesIn, draftAction, nextCheck } from './prediction-rules';

const score = (goalsLocal: number | null, goalsVisitor: number | null) => ({
  goalsLocal,
  goalsVisitor,
});
const MATCH = '2028-06-14T19:00:00.000Z';
const at = (time: string) => new Date(`2028-06-14T${time}Z`).getTime();

describe('draftAction', () => {
  it.each([
    [score(1, 0), undefined, 'none'],
    [score(1, 0), score(1, 0), 'none'],
    [score(null, null), score(0, 0), 'save'],
    [score(null, null), score(2, null), 'incomplete'],
    [score(1, 0), score(null, null), 'clear'],
    [score(1, 0), score(null, 0), 'incomplete'],
  ] as const)('%j to %j is %s', (saved, draft, action) => {
    expect(draftAction(saved, draft)).toBe(action);
  });
});

describe('closesIn', () => {
  it('counts down to 10 minutes before the match', () => {
    expect(closesIn(MATCH, at('18:08:00'))).toEqual({ hours: 0, minutes: 42 });
    expect(closesIn(MATCH, at('16:45:30'))).toEqual({ hours: 2, minutes: 5 });
    expect(closesIn(MATCH, at('18:49:59'))).toEqual({ hours: 0, minutes: 1 });
  });
  it('shows nothing after closing or more than a day before', () => {
    expect(closesIn(MATCH, at('18:50:00'))).toBeNull();
    expect(closesIn(MATCH, at('18:50:00') - 25 * 60 * 60 * 1000)).toBeNull();
  });
});

describe('nextCheck', () => {
  it('waits for the nearest deadline', () => {
    expect(nextCheck(['2028-06-15T19:00:00.000Z', MATCH], at('18:49:00'))).toBe(61_000);
  });
  it('never waits longer than an hour', () => {
    expect(nextCheck([MATCH], at('01:00:00'))).toBe(3_600_000);
  });
  it('insists while the API still says it is open', () => {
    expect(nextCheck([MATCH], at('18:55:00'))).toBe(30_000);
  });
  it('has nothing to check without open matches', () => {
    expect(nextCheck([], 0)).toBeNull();
  });
});
