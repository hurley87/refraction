/** Omit blank Privy email strings from API request bodies (matches optionalEmailSchema). */
export function optionalPrivyEmailBody(emailAddress: string | undefined): {
  email?: string;
} {
  const email = emailAddress?.trim();
  return email ? { email } : {};
}

type PrivyUserLike = {
  email?: { address?: string | null } | null;
  linkedAccounts?: ReadonlyArray<unknown> | null;
} | null | undefined;

/**
 * Extract the login email from a client-side Privy `user` object, checking
 * `user.email.address` first and falling back to any email on `linkedAccounts`.
 */
export function extractPrivyClientEmail(
  user: PrivyUserLike
): string | undefined {
  const direct = user?.email?.address?.trim();
  if (direct) return direct;

  for (const account of user?.linkedAccounts ?? []) {
    if (!account || typeof account !== 'object') continue;
    if ('address' in account && 'type' in account) {
      const typed = account as { type?: unknown; address?: unknown };
      if (typed.type === 'email' && typeof typed.address === 'string') {
        const trimmed = typed.address.trim();
        if (trimmed) return trimmed;
      }
    }
    if ('email' in account) {
      const raw = (account as { email?: unknown }).email;
      if (typeof raw === 'string') {
        const trimmed = raw.trim();
        if (trimmed) return trimmed;
      }
    }
  }

  return undefined;
}

/**
 * Build an `Authorization: Bearer <token>` header object from Privy's
 * `getAccessToken` helper when a token is available.
 */
export async function getPrivyAuthHeaders(
  getAccessToken?: (() => Promise<string | null>) | null
): Promise<Record<string, string>> {
  if (!getAccessToken) return {};
  try {
    const token = await getAccessToken();
    const trimmed = token?.trim();
    return trimmed ? { Authorization: `Bearer ${trimmed}` } : {};
  } catch {
    return {};
  }
}
