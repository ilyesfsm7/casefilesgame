/* Transitional localization boundary for the legacy renderer. */
(function () {
  'use strict';

  var strings = {};
  var locale = 'en';

  function configure(value) {
    strings = value || {};
  }

  function setLocale(nextLocale) {
    locale = nextLocale === 'ar' ? 'ar' : 'en';
    document.documentElement.setAttribute('lang', locale);
    document.documentElement.setAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
    return locale;
  }

  function getStrings() {
    return strings[locale] || strings.en || {};
  }

  function resolve(value) {
    if (!value || typeof value !== 'object') return '';
    return value[locale] || value.en || value.ar || '';
  }

  window.CaseFilesLocalizationManager = {
    configure: configure,
    setLocale: setLocale,
    getStrings: getStrings,
    resolve: resolve,
    getLocale: function () { return locale; }
  };
})();
