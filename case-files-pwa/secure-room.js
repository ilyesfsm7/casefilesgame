/* Optional Supabase session and room client.
 * Configure before this script loads:
 * window.CASE_FILES_SUPABASE = {
 *   url: 'https://PROJECT.supabase.co',
 *   anonKey: 'PUBLIC_ANON_KEY'
 * };
 */
(function () {
  'use strict';

  var SESSION_KEY = 'caseFilesSecureSession_v1';
  var config = window.CASE_FILES_SUPABASE;
  var session = readSession();

  function isConfigured() {
    return !!(config
      && typeof config.url === 'string'
      && config.url.length > 0
      && typeof config.anonKey === 'string'
      && config.anonKey.length > 0
      && window.CASE_FILES_SECURE_CONTENT_READY === true);
  }

  function readSession() {
    try {
      var raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn('Secure session storage is unavailable:', error);
      return null;
    }
  }

  function writeSession(value) {
    session = value;
    try {
      if (value) sessionStorage.setItem(SESSION_KEY, JSON.stringify(value));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (error) {
      console.warn('Secure session could not be stored:', error);
    }
  }

  async function request(path, options) {
    if (!isConfigured()) throw new Error('Supabase secure mode is not configured.');
    var headers = Object.assign({
      apikey: config.anonKey,
      'Content-Type': 'application/json'
    }, options && options.headers);
    var response = await fetch(config.url.replace(/\/$/, '') + path, Object.assign({}, options, { headers: headers }));
    var payload = await response.json().catch(function () { return null; });
    if (!response.ok) {
      var message = payload && payload.msg ? payload.msg : 'Supabase request failed with HTTP ' + response.status + '.';
      throw new Error(message);
    }
    return payload;
  }

  async function signInAnonymously() {
    var result = await request('/auth/v1/signup', { method: 'POST', body: '{}' });
    if (!result || typeof result.access_token !== 'string' || typeof result.refresh_token !== 'string') {
      throw new Error('Supabase did not return an anonymous session.');
    }
    writeSession(result);
    return result;
  }

  async function getAccessToken() {
    if (!session) return null;
    var expiresAt = Number(session.expires_at || 0) * 1000;
    if (expiresAt > Date.now() + 30000) return session.access_token;
    if (!session.refresh_token) {
      writeSession(null);
      return null;
    }

    var refreshed = await request('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });
    if (!refreshed || typeof refreshed.access_token !== 'string') {
      writeSession(null);
      throw new Error('Supabase session refresh returned no access token.');
    }
    writeSession(refreshed);
    return refreshed.access_token;
  }

  async function authorizedRequest(path, options) {
    var token = await getAccessToken();
    if (!token) throw new Error('Sign in is required for secure rooms.');
    var headers = Object.assign({}, options && options.headers, {
      Authorization: 'Bearer ' + token
    });
    return request(path, Object.assign({}, options, { headers: headers }));
  }

  async function createRoom(caseId, playerCount, characterId) {
    if (!Number.isInteger(playerCount) || playerCount < 4 || playerCount > 8) {
      throw new Error('Secure rooms require between 4 and 8 players.');
    }
    var token = await getAccessToken();
    if (!token) await signInAnonymously();
    token = await getAccessToken();
    var user = await authorizedRequest('/auth/v1/user', { method: 'GET' });
    var rooms = await authorizedRequest('/rest/v1/case_rooms?select=id&limit=1', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        case_id: caseId,
        host_user_id: user.id,
        player_count: playerCount,
        status: 'assignment'
      })
    });
    if (!Array.isArray(rooms) || !rooms[0] || typeof rooms[0].id !== 'string') {
      throw new Error('Secure room creation returned no room ID.');
    }
    var roomId = rooms[0].id;
    await authorizedRequest('/rest/v1/room_players', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        room_id: roomId,
        user_id: user.id,
        player_slot: 1,
        character_id: characterId
      })
    });
    setRoomId(roomId);
    return roomId;
  }

  async function joinRoom(roomId, playerSlot, characterId) {
    var token = await getAccessToken();
    if (!token) await signInAnonymously();
    var user = await authorizedRequest('/auth/v1/user', { method: 'GET' });
    await authorizedRequest('/rest/v1/room_players', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        room_id: roomId,
        user_id: user.id,
        player_slot: playerSlot,
        character_id: characterId
      })
    });
    setRoomId(roomId);
    return roomId;
  }

  async function claimSlot(roomId, playerSlot, characterId) {
    var token = await getAccessToken();
    if (!token) throw new Error('Sign in is required for secure rooms.');
    var user = await authorizedRequest('/auth/v1/user', { method: 'GET' });
    await authorizedRequest('/rest/v1/room_players', {
      method: 'POST',
      headers: {
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({
        room_id: roomId,
        user_id: user.id,
        player_slot: playerSlot,
        character_id: characterId
      })
    });
  }

  function setRoomId(roomId) {
    if (!window.CASE_FILES_CONFIDENTIALITY) window.CASE_FILES_CONFIDENTIALITY = {};
    window.CASE_FILES_CONFIDENTIALITY.roomId = roomId;
  }

  if (isConfigured()) {
    window.CASE_FILES_CONFIDENTIALITY = Object.assign(
      {},
      window.CASE_FILES_CONFIDENTIALITY,
      {
        endpoint: config.url.replace(/\/$/, '') + '/functions/v1/get-player-card',
        getAccessToken: getAccessToken
      }
    );
  }

  window.CaseFilesSecureRooms = {
    isConfigured: isConfigured,
    signInAnonymously: signInAnonymously,
    signOut: function () { writeSession(null); },
    getAccessToken: getAccessToken,
    createRoom: createRoom,
    joinRoom: joinRoom,
    claimSlot: claimSlot,
    getRoomId: function () {
      return window.CASE_FILES_CONFIDENTIALITY && window.CASE_FILES_CONFIDENTIALITY.roomId || null;
    }
  };
})();
