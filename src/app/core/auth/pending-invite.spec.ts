import { rememberInvite, takeInvite } from './pending-invite';

const DAY = 24 * 60 * 60 * 1000;

describe('pending invite', () => {
  beforeEach(() => localStorage.clear());

  it('is returned once', () => {
    rememberInvite('/groups/join?code=K7Q2MZ');
    expect(takeInvite()).toBe('/groups/join?code=K7Q2MZ');
    expect(takeInvite()).toBeNull();
  });

  it('ignores other addresses', () => {
    rememberInvite('/profile');
    rememberInvite('/groups/join');
    expect(takeInvite()).toBeNull();
  });

  it('expires after a week', () => {
    rememberInvite('/groups/join?code=K7Q2MZ', 0);
    expect(takeInvite(8 * DAY)).toBeNull();
  });

  it('survives corrupt data', () => {
    localStorage.setItem('fantasy.invite', '{oops');
    expect(takeInvite()).toBeNull();
  });
});
