/* Transitional persistence boundary.
 * The legacy renderer still owns the in-memory state object, but all persisted
 * data passes through this allowlisted manager before it reaches localStorage.
 */
(function () {
  'use strict';

  var SAVE_KEY = 'caseFilesSave_v1';

  function serialize(state, locks) {
    return {
      screen: state.screen,
      lang: state.lang,
      playerCount: state.playerCount,
      scenarioId: state.scenario ? state.scenario.id : null,
      lastScenarioId: state.lastScenarioId,
      claimed: Array.isArray(state.claimed) ? state.claimed.slice() : [],
      activeIndex: state.activeIndex,
      mode: state.mode,
      caseNumber: state.caseNumber,
      soundOn: state.soundOn !== false,
      accusations: Array.isArray(state.accusations) ? state.accusations.slice() : [],
      accuseIndex: state.accuseIndex,
      startedAt: state.startedAt,
      solvedInSeconds: state.solvedInSeconds,
      history: Array.isArray(state.history) ? state.history.slice() : [],
      solvedRecorded: state.solvedRecorded === true,
      timerMinutes: state.timerMinutes,
      timerEndAt: state.timerEndAt,
      timerWarned: state.timerWarned === true,
      caseFilter: state.caseFilter,
      hintsUsed: Array.isArray(state.hintsUsed) ? state.hintsUsed.slice() : [],
      notebook: state.notebook && typeof state.notebook === 'object'
        ? {
            open: state.notebook.open === true,
            notes: typeof state.notebook.notes === 'string' ? state.notebook.notes : '',
            crossed: Array.isArray(state.notebook.crossed) ? state.notebook.crossed.slice() : [],
            pinned: state.notebook.pinned
          }
        : { open: false, notes: '', crossed: [], pinned: null },
      locks: Array.isArray(locks) ? locks : []
    };
  }

  function save(state, locks) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(serialize(state, locks)));
      return true;
    } catch (error) {
      console.warn('Game save unavailable:', error);
      return false;
    }
  }

  function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      var value = raw ? JSON.parse(raw) : null;
      return isSavedGame(value) ? value : null;
    } catch (error) {
      console.warn('Saved game could not be read:', error);
      return null;
    }
  }

  function isSavedGame(value) {
    return !!(value
      && typeof value === 'object'
      && typeof value.screen === 'string'
      && (value.lang === 'en' || value.lang === 'ar')
      && Number.isInteger(value.playerCount)
      && value.playerCount >= 4
      && value.playerCount <= 8
      && Array.isArray(value.claimed)
      && Array.isArray(value.history)
      && Array.isArray(value.hintsUsed)
      && Array.isArray(value.locks));
  }

  function clear() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (error) {
      console.warn('Saved game could not be cleared:', error);
    }
  }

  window.CaseFilesSaveManager = {
    key: SAVE_KEY,
    serialize: serialize,
    save: save,
    load: load,
    isSavedGame: isSavedGame,
    clear: clear
  };
})();
