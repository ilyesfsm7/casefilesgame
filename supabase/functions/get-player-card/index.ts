import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

type ReleaseRequest = {
  roomId: string;
  caseId: string;
  playerSlot: number;
};

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const allowedOrigin = Deno.env.get('CASE_FILES_APP_ORIGIN');

if (!supabaseUrl || !serviceRoleKey || !allowedOrigin) {
  throw new Error('Supabase function environment is not configured.');
}

const admin = createClient(supabaseUrl, serviceRoleKey);

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405);
  }

  const authorization = request.headers.get('Authorization');
  const token = authorization?.replace(/^Bearer\s+/i, '');
  if (!token) {
    return json({ error: 'Authentication is required.' }, 401);
  }

  const {
    data: { user },
    error: userError
  } = await admin.auth.getUser(token);
  if (userError || !user) {
    return json({ error: 'Authentication failed.' }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Request body must be valid JSON.' }, 400);
  }
  if (!isReleaseRequest(body)) {
    return json({ error: 'Invalid card-release request.' }, 400);
  }

  const { data: membership, error: membershipError } = await admin
    .from('room_players')
    .select('room_id, user_id, player_slot')
    .eq('room_id', body.roomId)
    .eq('user_id', user.id)
    .eq('player_slot', body.playerSlot)
    .maybeSingle();

  if (membershipError) {
    return json({ error: 'Unable to verify room membership.' }, 500);
  }

  if (!membership) {
    return json({ error: 'You are not authorized to reveal this player card.' }, 403);
  }

  const { data: room, error: roomError } = await admin
    .from('case_rooms')
    .select('case_id, status')
    .eq('id', body.roomId)
    .maybeSingle();

  if (roomError) {
    return json({ error: 'Unable to verify room state.' }, 500);
  }

  if (!room || room.case_id !== body.caseId) {
    return json({ error: 'The requested case is not assigned to this room.' }, 403);
  }

  if (!['assignment', 'investigation'].includes(room.status)) {
    return json({ error: 'Player cards are not available in this phase.' }, 409);
  }

  const { data: card, error: cardError } = await admin
    .from('case_cards')
    .select('case_id, character_id, name, public_role, public_relation, secret_truth, is_killer, oath')
    .eq('case_id', body.caseId)
    .eq('character_id', membership.character_id)
    .maybeSingle();

  if (cardError) {
    return json({ error: 'Unable to load the player card.' }, 500);
  }

  if (!card) {
    return json({ error: 'Player card not found.' }, 404);
  }

  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + 5 * 60 * 1000);
  return json({
    card: {
      caseId: card.case_id,
      playerSlot: body.playerSlot,
      characterId: card.character_id,
      name: card.name,
      publicRole: card.public_role,
      publicRelation: card.public_relation,
      secretTruth: card.secret_truth,
      isKiller: card.is_killer,
      oath: card.oath
    },
    issuedAt: issuedAt.toISOString(),
    expiresAt: expiresAt.toISOString()
  }, 200, { 'Cache-Control': 'no-store' });
});

function isReleaseRequest(value: unknown): value is ReleaseRequest {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.roomId === 'string' &&
    typeof candidate.caseId === 'string' &&
    Number.isInteger(candidate.playerSlot) &&
    Number(candidate.playerSlot) >= 1 &&
    Number(candidate.playerSlot) <= 8
  );
}

function json(
  body: Record<string, unknown>,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      ...extraHeaders,
      'Content-Type': 'application/json'
    }
  });
}

const corsHeaders = {
  'Access-Control-Allow-Origin': allowedOrigin,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store'
};
