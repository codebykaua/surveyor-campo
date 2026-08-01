(() => {
  const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);

  window.SURVEYOR_CAMPO_CONFIG = Object.freeze({
    APP_NAME: "Surveyor Campo",
    APP_VERSION: "3.0.0",
    DEFAULT_CITY: "Amargosa",
    DEFAULT_LATITUDE: -13.0307,
    DEFAULT_LONGITUDE: -39.6047,
    DEFAULT_STATE: "Bahia",
    DEFAULT_STATE_CODE: "BA",

    // Produção: API publicada no Cloudflare Worker.
    // Desenvolvimento local: npx wrangler dev --port 8787.
    API_BASE_URL: local
      ? "http://localhost:8787"
      : "https://surveyor-campo-api.kaualucasfrancasantos.workers.dev",

    WEATHER_TIMEOUT_MS: 18000,
    MARKET_TIMEOUT_MS: 15000,
    SEARCH_DEBOUNCE_MS: 280,
    RADAR_DEFAULT_ZOOM: 7,
    RADAR_MIN_ZOOM: 4,
    RADAR_MAX_ZOOM: 7,
    SUPPORT_EMAIL: "suporte@surveyorr.com.br",
    SURVEYOR_URL: "https://surveyorr.com.br/"
  });
})();
