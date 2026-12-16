import { z } from 'zod';

/**
 * Shared username validation rules matching POST /api/mobile/onboarding.
 */
export const mobileUsernameSchema = z
  .string()
  .trim()
  .transform((value) => value.toLowerCase())
  .refine(
    (value) => value.length >= 3 && value.length <= 30,
    'Username must be 3–30 characters'
  )
  .refine(
    (value) => /^[a-z0-9._-]+$/.test(value),
    'Use only letters, numbers, dots, underscores, or hyphens'
  );

export function sanitizeUsernameDraft(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 30);
}
