import { z } from 'zod';
import { listActiveCities } from '@/lib/db/cities';
import { listManualEvents } from '@/lib/db/manual-events';
import { fetchEvents, getDiceEventTicketsUrl, type DiceEvent } from '@/lib/dice';
import { PRODUCTION_METADATA_ORIGIN } from '@/lib/metadata/request-base';
import { buildCityMatcher, normalizeCityKey } from '@/lib/utils/normalize-city';

export const dynamic = 'force-dynamic';

const protocolVersions = ['2025-11-25', '2025-06-18', '2025-03-26'];
const sourceUrl = new URL('/events', PRODUCTION_METADATA_ORIGIN).href;
const searchTool = {
  name: 'search_events',
  description: 'Search public IRL event listings by city, time range, and optional keywords. Use explicit time zone offsets for local dates. Cite sourceUrl and distinguish a direct RSVP link from a DICE search link.',
  annotations: { readOnlyHint: true, openWorldHint: true },
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['city', 'start', 'end'],
    properties: {
      city: { type: 'string', minLength: 1, maxLength: 100 },
      start: { type: 'string', format: 'date-time', description: 'Inclusive start with time zone offset.' },
      end: { type: 'string', format: 'date-time', description: 'Exclusive end with time zone offset, at most 31 days after start.' },
      query: { type: 'string', maxLength: 120, description: 'Optional title, venue, or description keywords.' },
      limit: { type: 'integer', minimum: 1, maximum: 25, default: 10 },
    },
  },
};

const searchInput = z.object({
  city: z.string().trim().min(1).max(100),
  start: z.string().datetime({ offset: true }),
  end: z.string().datetime({ offset: true }),
  query: z.string().trim().max(120).optional(),
  limit: z.number().int().min(1).max(25).default(10),
}).strict().refine(({ start, end }) => {
  const duration = Date.parse(end) - Date.parse(start);
  return duration > 0 && duration <= 31 * 86_400_000;
}, 'Choose an increasing time range of at most 31 days.');

function directLink(value: string) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
      ? url.href : null;
  } catch {
    return null;
  }
}

async function diceListings() {
  const events = new Map<string, DiceEvent>();
  let cursor: string | undefined;
  const seen = new Set<string>();
  for (let page = 0; page < 5; page++) {
    const result = await fetchEvents({ first: 50, after: cursor });
    for (const event of result.events) {
      if (!event.hidden && event.state !== 'DRAFT' && event.state !== 'CANCELLED') {
        events.set(event.id, event);
      }
    }
    if (!result.pageInfo.hasNextPage) return { events: [...events.values()], truncated: false };
    const next = result.pageInfo.endCursor;
    if (!next || seen.has(next)) break;
    seen.add(next);
    cursor = next;
  }
  return { events: [...events.values()], truncated: true };
}

async function searchEvents(input: z.infer<typeof searchInput>) {
  const [cities, manual, dice] = await Promise.allSettled([
    listActiveCities(), listManualEvents(), diceListings(),
  ]);
  if (manual.status === 'rejected' && dice.status === 'rejected') {
    throw new Error('Both public event feeds are unavailable.');
  }
  const cityEntries = cities.status === 'fulfilled' ? cities.value : [];
  const matchCity = buildCityMatcher(cityEntries.map(city => ({
    ...city, aliases: [...city.aliases, city.slug],
  })));
  const requestedSlug = matchCity(input.city);
  const cityKey = normalizeCityKey(input.city);
  const matchesCity = (name: string | null, slug?: string | null) =>
    normalizeCityKey(name) === cityKey || Boolean(requestedSlug && (slug ?? matchCity(name)) === requestedSlug);

  const manualEvents = manual.status === 'fulfilled' ? manual.value
    .filter(event => matchesCity(event.city, event.citySlug))
    .map(event => ({
      id: 'irl:' + event.id, title: event.title, description: null,
      venue: null, city: event.city, start: event.date, end: event.endDate,
      sourceUrl, ticketUrl: directLink(event.rsvpLink), ticketSearchUrl: null,
    })) : [];
  const diceEvents = dice.status === 'fulfilled' ? dice.value.events.flatMap(event => {
    const venue = event.venues?.find(item => matchesCity(item.city ?? null));
    if (!venue) return [];
    return [{
      id: 'dice:' + event.id, title: event.name, description: event.description?.slice(0, 600) ?? null,
      venue: venue.name, city: venue.city ?? null, start: event.startDatetime ?? null,
      end: event.endDatetime ?? null, sourceUrl, ticketUrl: null,
      ticketSearchUrl: getDiceEventTicketsUrl(event.name),
    }];
  }) : [];

  const terms = (input.query ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  const start = Date.parse(input.start);
  const end = Date.parse(input.end);
  const matches = [...manualEvents, ...diceEvents].filter(event => {
    const eventStart = Date.parse(event.start ?? '');
    const eventEnd = Date.parse(event.end ?? '');
    const text = [event.title, event.venue, event.description].join(' ').toLowerCase();
    return eventStart < end && (eventStart >= start || eventEnd > start) &&
      terms.every(term => text.includes(term));
  }).sort((left, right) => Date.parse(left.start ?? '') - Date.parse(right.start ?? ''));

  return {
    events: matches.slice(0, input.limit),
    hasMoreMatches: matches.length > input.limit,
    coverage: {
      cityAliasesAvailable: cities.status === 'fulfilled',
      irl: manual.status === 'fulfilled' ? 'available' : 'unavailable',
      dice: dice.status === 'rejected' ? 'unavailable' : dice.value.truncated ? 'partial' : 'available',
    },
  };
}

const envelope = z.object({
  jsonrpc: z.literal('2.0'),
  method: z.string().min(1),
  id: z.union([z.string(), z.number().int()]).optional(),
  params: z.record(z.unknown()).optional(),
});
type RequestId = string | number | null;

function rpcError(id: RequestId, code: number, message: string, status = 200) {
  return Response.json({ jsonrpc: '2.0', id, error: { code, message } }, { status });
}

function originAllowed(request: Request) {
  const origin = request.headers.get('origin');
  return origin === null || origin === new URL(request.url).origin;
}

export function GET(request: Request) {
  return new Response(null, { status: originAllowed(request) ? 405 : 403, headers: { Allow: 'POST' } });
}

export async function POST(request: Request) {
  if (!originAllowed(request)) return rpcError(null, -32600, 'Origin forbidden', 403);
  const version = request.headers.get('mcp-protocol-version');
  if (version && !protocolVersions.includes(version)) {
    return rpcError(null, -32600, 'Unsupported MCP protocol version', 400);
  }
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return rpcError(null, -32600, 'Expected application/json', 415);
  }
  // Bound request bytes even when the client omits Content-Length.
  const reader = request.body?.getReader();
  if (!reader) return rpcError(null, -32700, 'Missing request body', 400);
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 16_384) {
        await reader.cancel();
        return rpcError(null, -32600, 'Request too large', 413);
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } catch {
    return rpcError(null, -32700, 'Unable to read request body', 400);
  } finally {
    reader.releaseLock();
  }
  let message: unknown;
  try {
    message = JSON.parse(body);
  } catch {
    return rpcError(null, -32700, 'Invalid JSON', 400);
  }
  const parsed = envelope.safeParse(message);
  if (!parsed.success) return rpcError(null, -32600, 'Invalid JSON-RPC request', 400);
  const { id, method, params } = parsed.data;
  if (id === undefined) {
    return method.startsWith('notifications/')
      ? new Response(null, { status: 202 })
      : rpcError(null, -32600, 'Request requires an ID', 400);
  }
  const reply = (result: unknown) => Response.json({ jsonrpc: '2.0', id, result });

  switch (method) {
    case 'initialize': {
      const requested = params?.protocolVersion;
      if (typeof requested !== 'string') return rpcError(id, -32602, 'Missing protocol version');
      return reply({
        protocolVersion: protocolVersions.includes(requested) ? requested : protocolVersions[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'irl-events', version: '0.1.0' },
      });
    }
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: [searchTool] });
    case 'tools/call': {
      if (params?.name !== searchTool.name) return rpcError(id, -32602, 'Unknown tool');
      const input = searchInput.safeParse(params.arguments);
      if (!input.success) return reply({
        isError: true,
        content: [{ type: 'text', text: input.error.issues.map(issue => issue.message).join('. ') }],
      });
      try {
        const data = await searchEvents(input.data);
        return reply({ structuredContent: data, content: [{ type: 'text', text: JSON.stringify(data) }] });
      } catch (error) {
        console.error('IRL MCP event search failed', error);
        return reply({
          isError: true,
          content: [{ type: 'text', text: 'IRL event listings are temporarily unavailable.' }],
        });
      }
    }
    default:
      return rpcError(id, -32601, 'Method not found');
  }
}
