import { mobileUsernameSchema, sanitizeUsernameDraft } from '@/lib/username';

describe('mobile username helpers', () => {
  it('sanitizes input to lowercase allowed characters', () => {
    expect(sanitizeUsernameDraft('  Alice_IRL!@# 123 ')).toBe('alice_irl123');
  });

  it('validates and normalizes valid usernames', () => {
    const res = mobileUsernameSchema.safeParse('  Alice.IRL-1 ');
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toBe('alice.irl-1');
    }
  });

  it('rejects usernames shorter than 3 characters', () => {
    const res = mobileUsernameSchema.safeParse('ab');
    expect(res.success).toBe(false);
  });
});
