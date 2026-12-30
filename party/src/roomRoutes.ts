import { GENERATION, isQuickRoom, NUMERIC_ROOM, OLD_ROOM, ROOM_MESSAGES, type Invitation, type RoomIssue } from '../../src/lib/roomProtocol';
import { CLAIM_TRIES, networkKey, type Claim } from './roomDirectory';
import type { GameRoom, RoomDirectory } from './game';

type Services = {
  directory: () => Promise<DurableObjectStub<RoomDirectory>>;
  room: (id: string) => Promise<DurableObjectStub<GameRoom>>;
  route: (request: Request) => Promise<Response | null>;
};
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-MandoMino',
  'Access-Control-Max-Age': '600',
  'Cache-Control': 'no-store',
};

function fail(issue: RoomIssue, socket: boolean) {
  if (!socket) {
    const status = issue === 'busy' ? 429 : issue === 'invalid' ? 400 : issue === 'expired' ? 410 : issue === 'missing' ? 404 : 503;
    return Response.json({ issue }, { status, headers });
  }
  // WebSocket clients cannot read a failed HTTP handshake. Send the reason
  // with a stable issue key so the UI retries only temporary failures.
  const pair = new WebSocketPair();
  pair[1].accept();
  pair[1].send(JSON.stringify({ type: 'unavailable', issue, message: ROOM_MESSAGES[issue] }));
  pair[1].close(4004, issue);
  return new Response(null, {status: 101, webSocket: pair[0]});
}

export async function createTable(services: Services, clientId: string): Promise<Claim | RoomIssue> {
  const directory = await services.directory();
  for (let attempt = 0; attempt < CLAIM_TRIES; attempt++) {
    const claim = await directory.claim();
    if (!claim) return 'capacity';
    // A pre-migration room could itself consist of four digits. Keep its slot
    // on a temporary hold, then re-check the old object on the next draw.
    const legacy = await services.room(claim.code);
    if (await legacy.hasLegacyRoom(await directory.migrating())) continue;
    const room = await services.room('p-' + claim.generation);
    await room.reservePrivate(claim, clientId);
    if (await directory.activate(claim)) return claim;
  }
  return 'create';
}

export async function handleRooms(request: Request, services: Services): Promise<Response> {
  const url = new URL(request.url);
  const socket = request.headers.get('Upgrade')?.toLowerCase() === 'websocket';
  const api = /^\/api\/rooms(?:\/([a-z0-9]{4}))?$/.exec(url.pathname);
  const match = /^\/parties\/game-room\/([a-z0-9-]+)$/.exec(url.pathname);
  const quick = url.pathname === '/parties/quick-queue/lobby' || (match && isQuickRoom(match[1]));
  const missing = () => new Response('Not found', {status: 404});
  if (socket && quick) return await services.route(request) ?? missing();
  // Never expose Directory RPCs or internal p-... room addresses via PartyServer.
  if (socket ? !match : !api) return missing();
  if (!socket && request.method === 'OPTIONS') return new Response(null, {status: 204, headers});
  if (!socket && (request.method !== 'POST' || request.headers.get('X-MandoMino') !== '1')) return missing();
  const code = socket ? match![1] : api![1];
  const creating = !code;
  if (code && !OLD_ROOM.test(code)) return fail('invalid', socket);
  const version = url.searchParams.get('v');
  if (version !== null && (url.searchParams.getAll('v').length !== 1 || !socket || !NUMERIC_ROOM.test(code) || !GENERATION.test(version))) {
    return fail('invalid', socket);
  }
  const routeTo = async (generation: string | null) => {
    if (generation) url.pathname = '/parties/game-room/p-' + generation;
    return await services.route(new Request(url, request)) ?? missing();
  };
  try {
    const directory = await services.directory();
    const ip = networkKey(request.headers.get('CF-Connecting-IP') ?? 'local');
    if (!await directory.allow(ip, creating)) return fail('busy', socket);
    if (creating) {
      if (request.headers.get('Content-Length') !== '36') return fail('invalid', false);
      const clientId = await request.text();
      if (!GENERATION.test(clientId)) return fail('invalid', false);
      const result = await createTable(services, clientId);
      return typeof result === 'string' ? fail(result, false) : Response.json(result, {headers});
    }
    const result = await directory.lookup(code, ip, version !== null);
    if (result.busy) return fail('busy', socket);
    let invitation: Invitation;
    if (version !== null || (!socket && result.current)) {
      if (!result.current || (version !== null && version !== result.current)) return fail('expired', socket);
      invitation = {code, generation: result.current};
    } else {
      // Old sockets never fall through to a new room, even for numeric old codes.
      const old = await services.room(code);
      if (!await old.hasLegacyRoom(await directory.migrating())) {
        return fail(result.expired ? 'expired' : 'missing', socket);
      }
      if (result.chargedAt != null) await directory.confirmLegacy(ip, result.chargedAt);
      invitation = {code, generation: null};
    }
    if (!socket) return Response.json(invitation, {headers});
    return await routeTo(invitation.generation);
  } catch {
    // An already issued invitation can survive a directory outage. Only a
    // matching, unexpired lease in the original room can admit this socket.
    if (socket && version) {
      try {
        const room = await services.room('p-' + version);
        if (await room.acceptsInvitation(code, version)) return await routeTo(version);
      } catch { /* show the same friendly failure */ }
    }
    return fail(creating ? 'create' : 'offline', socket);
  }
}
