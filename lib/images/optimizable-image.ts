/**
 * Mirrors `images.remotePatterns` in next.config.mjs (keep in sync).
 * Anything that does not match is rendered unoptimized instead of erroring.
 */
const OPTIMIZABLE_REMOTE_PATTERNS: { hostname: RegExp; pathname?: RegExp }[] = [
  {
    hostname: /^[^.]+\.supabase\.co$/,
    pathname: /^\/storage\/v1\/object\/public\//,
  },
  { hostname: /^gateway\.pinata\.cloud$/, pathname: /^\/ipfs\// },
  { hostname: /^unavatar\.io$/ },
  { hostname: /^dice-media(-test)?\.imgix\.net$/ },
  { hostname: /^imgproxy\.ra\.co$/ },
  { hostname: /^images\.ra\.co$/ },
  { hostname: /^drive\.google\.com$/, pathname: /^\/uc/ },
  { hostname: /^(www\.)?irl\.energy$/ },
];

/**
 * True when `next/image` can optimize this src: local paths and allowlisted HTTPS hosts.
 * CMS-entered URLs (e.g. Wix, Squarespace) return false and should pass `unoptimized`.
 */
export function isOptimizableImageSrc(src: string): boolean {
  if (src.startsWith('/') && !src.startsWith('//')) return true;

  try {
    const url = new URL(src);
    if (url.protocol !== 'https:') return false;
    return OPTIMIZABLE_REMOTE_PATTERNS.some(
      ({ hostname, pathname }) =>
        hostname.test(url.hostname) &&
        (!pathname || pathname.test(url.pathname))
    );
  } catch {
    return false;
  }
}
