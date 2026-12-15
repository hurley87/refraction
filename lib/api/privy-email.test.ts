import { describe, it, expect, vi } from 'vitest';
import {
  extractPrivyClientEmail,
  getPrivyAuthHeaders,
  optionalPrivyEmailBody,
} from './privy-email';

describe('privy-email helpers', () => {
  describe('optionalPrivyEmailBody', () => {
    it('omits undefined and blank strings', () => {
      expect(optionalPrivyEmailBody(undefined)).toEqual({});
      expect(optionalPrivyEmailBody('   ')).toEqual({});
    });

    it('returns trimmed email when present', () => {
      expect(optionalPrivyEmailBody('  user@example.com  ')).toEqual({
        email: 'user@example.com',
      });
    });
  });

  describe('extractPrivyClientEmail', () => {
    it('prefers direct user.email.address', () => {
      expect(
        extractPrivyClientEmail({
          email: { address: '  direct@example.com ' },
          linkedAccounts: [{ type: 'google_oauth', email: 'other@example.com' }],
        })
      ).toBe('direct@example.com');
    });

    it('falls back to email-type linkedAccounts entry', () => {
      expect(
        extractPrivyClientEmail({
          email: null,
          linkedAccounts: [{ type: 'email', address: 'linked@example.com' }],
        })
      ).toBe('linked@example.com');
    });

    it('falls back to social linkedAccounts entry with email field', () => {
      expect(
        extractPrivyClientEmail({
          linkedAccounts: [{ type: 'google_oauth', email: 'social@example.com' }],
        })
      ).toBe('social@example.com');
    });

    it('returns undefined when no email is present', () => {
      expect(extractPrivyClientEmail(null)).toBeUndefined();
      expect(
        extractPrivyClientEmail({
          linkedAccounts: [{ type: 'wallet', address: '0x123' }],
        })
      ).toBeUndefined();
    });
  });

  describe('getPrivyAuthHeaders', () => {
    it('returns Authorization Bearer header when token is available', async () => {
      const getAccessToken = vi.fn().mockResolvedValue('tok_123');
      await expect(getPrivyAuthHeaders(getAccessToken)).resolves.toEqual({
        Authorization: 'Bearer tok_123',
      });
    });

    it('returns empty object when getter is missing, null, or throws', async () => {
      await expect(getPrivyAuthHeaders(undefined)).resolves.toEqual({});
      await expect(
        getPrivyAuthHeaders(vi.fn().mockResolvedValue(null))
      ).resolves.toEqual({});
      await expect(
        getPrivyAuthHeaders(vi.fn().mockRejectedValue(new Error('nope')))
      ).resolves.toEqual({});
    });
  });
});
