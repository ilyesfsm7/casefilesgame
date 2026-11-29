/* Optional server-authorized card delivery bridge.
 * The legacy client remains offline-compatible until the host supplies:
 * window.CASE_FILES_CONFIDENTIALITY = {
 *   endpoint: 'https://<project>.supabase.co/functions/v1/get-player-card',
 *   getAccessToken: async () => '...'
 * };
 */
(function () {
  'use strict';

  function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function isLocalizedText(value) {
    return isRecord(value) && Object.values(value).every(function (text) {
      return typeof text === 'string' && text.length > 0;
    });
  }

  function isPlayerCard(value) {
    return isRecord(value)
      && typeof value.caseId === 'string'
      && Number.isInteger(value.playerSlot)
      && typeof value.characterId === 'string'
      && isLocalizedText(value.name)
      && isLocalizedText(value.publicRole)
      && isLocalizedText(value.publicRelation)
      && isLocalizedText(value.secretTruth)
      && isLocalizedText(value.oath)
      && typeof value.isKiller === 'boolean';
  }

  function isResponse(value, expectedCaseId, expectedPlayerSlot) {
    var issuedAt = Date.parse(value && value.issuedAt);
    var expiresAt = Date.parse(value && value.expiresAt);
    return isRecord(value)
      && typeof value.issuedAt === 'string'
      && typeof value.expiresAt === 'string'
      && Number.isFinite(issuedAt)
      && Number.isFinite(expiresAt)
      && expiresAt > issuedAt
      && expiresAt > Date.now()
      && isPlayerCard(value.card)
      && value.card.caseId === expectedCaseId
      && value.card.playerSlot === expectedPlayerSlot;
  }

  window.CaseFilesConfidentiality = {
    isConfigured: function () {
      var config = window.CASE_FILES_CONFIDENTIALITY;
      return !!(config
        && typeof config.endpoint === 'string'
        && config.endpoint.length > 0
        && typeof config.getAccessToken === 'function'
        && window.CASE_FILES_SECURE_CONTENT_READY === true);
    },

    releasePlayerCard: async function (request) {
      var config = window.CASE_FILES_CONFIDENTIALITY;
      if (!this.isConfigured()) {
        throw new Error('Server-authorized card delivery is not configured.');
      }
      if (!isRecord(request)
        || typeof request.caseId !== 'string'
        || typeof request.roomId !== 'string'
        || !Number.isInteger(request.playerSlot)
        || request.playerSlot < 1
        || request.playerSlot > 8) {
        throw new Error('A valid room, case, and player slot are required.');
      }

      var token = await config.getAccessToken();
      if (typeof token !== 'string' || token.length === 0) {
        throw new Error('An authenticated session is required to reveal a player card.');
      }

      var response = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store'
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error('Player-card delivery failed with HTTP ' + response.status + '.');
      }

      var payload = await response.json();
      if (!isResponse(payload, request.caseId, request.playerSlot)) {
        throw new Error('Player-card delivery returned an invalid response.');
      }

      return payload;
    }
  };
})();
