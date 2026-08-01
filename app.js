(() => {
  "use strict";

  const CONFIG = window.SURVEYOR_CAMPO_CONFIG || {};
  const API_BASE = String(CONFIG.API_BASE_URL || "").replace(/\/$/, "");
  const apiUrl = (path) => `${API_BASE}${path}`;

  const state = {
    latitude: Number(CONFIG.DEFAULT_LATITUDE) || -13.0307,
    longitude: Number(CONFIG.DEFAULT_LONGITUDE) || -39.6047,
    city: CONFIG.DEFAULT_CITY || "Amargosa",
    state: CONFIG.DEFAULT_STATE || "Bahia",
    stateCode: CONFIG.DEFAULT_STATE_CODE || "BA",
    timezone: "America/Bahia",
    utcOffsetSeconds: -10800,
    weather: null,
    quote: null,
    moon: null,
    suggestions: [],
    selectedSuggestionIndex: -1,
    searchAbortController: null,
    isLoading: false,
    radar: { host: "", frames: [], index: 0, zoom: Number(CONFIG.RADAR_DEFAULT_ZOOM) || 7, timer: null }
  };

  const $ = (id) => document.getElementById(id);
  const elements = {
    form: $("locationForm"), cityInput: $("cityInput"), citySuggestions: $("citySuggestions"), citySearchLoading: $("citySearchLoading"),
    geolocationButton: $("geolocationButton"), refreshButton: $("refreshButton"), lastUpdate: $("lastUpdate"), toast: $("toast"),
    locationName: $("locationName"), weatherStatus: $("weatherStatus"), currentTemperature: $("currentTemperature"), apparentTemperature: $("apparentTemperature"),
    humidity: $("humidity"), currentRain: $("currentRain"), windSpeed: $("windSpeed"), windGust: $("windGust"), surfacePressure: $("surfacePressure"),
    weatherDescription: $("weatherDescription"), weatherSymbol: $("weatherSymbol"), rainNext6h: $("rainNext6h"), rainChanceNext6h: $("rainChanceNext6h"),
    maxRainChance: $("maxRainChance"), rainNext7d: $("rainNext7d"), maxGust24h: $("maxGust24h"), hourlyForecast: $("hourlyForecast"), dailyForecast: $("dailyForecast"),
    hourlyPrev: $("hourlyPrev"), hourlyNext: $("hourlyNext"), technicalTime: $("technicalTime"), dewPoint: $("dewPoint"), visibility: $("visibility"), cloudCover: $("cloudCover"),
    uvIndex: $("uvIndex"), et0: $("et0"), vpd: $("vpd"), soilMoisture: $("soilMoisture"), soilTemperature: $("soilTemperature"),
    guidanceState: $("guidanceState"), guidanceList: $("guidanceList"), moonPhase: $("moonPhase"), moonIllumination: $("moonIllumination"), moonrise: $("moonrise"), moonset: $("moonset"),
    nextMoonPhase: $("nextMoonPhase"), moonVisual: $("moonVisual"), moonStatus: $("moonStatus"), moonSourceLabel: $("moonSourceLabel"),
    radarStatus: $("radarStatus"), radarMap: $("radarMap"), baseTiles: $("baseTiles"), radarTiles: $("radarTiles"), radarEmpty: $("radarEmpty"),
    radarFrameTime: $("radarFrameTime"), radarSlider: $("radarSlider"), radarPlayButton: $("radarPlayButton"), radarLatestButton: $("radarLatestButton"), radarZoomIn: $("radarZoomIn"), radarZoomOut: $("radarZoomOut"),
    marketStatus: $("marketStatus"), quoteScope: $("quoteScope"), quoteTitle: $("quoteTitle"), quoteVariation: $("quoteVariation"), quoteValue: $("quoteValue"), quoteDate: $("quoteDate"),
    quoteKg: $("quoteKg"), quoteSack: $("quoteSack"), quoteTon: $("quoteTon"), marketSummary: $("marketSummary"), quoteSource: $("quoteSource"), quoteLocation: $("quoteLocation"),
    quoteUpdatedAt: $("quoteUpdatedAt"), quoteReliability: $("quoteReliability"), sourceLink: $("sourceLink"), marketSourceMenuLink: $("marketSourceMenuLink"), budgetButton: $("budgetButton"),
    marketMenuButton: $("marketMenuButton"), marketMenu: $("marketMenu"), copySourceButton: $("copySourceButton"), refreshMarketButton: $("refreshMarketButton"),
    globalMenuButton: $("globalMenuButton"), globalMenu: $("globalMenu"), mobileMoreButton: $("mobileMoreButton"), currentYear: $("currentYear"), appVersion: $("appVersion"),
    budgetModal: $("budgetModal"), budgetCloseButton: $("budgetCloseButton"), budgetDoneButton: $("budgetDoneButton"), budgetForm: $("budgetForm"), budgetQuantity: $("budgetQuantity"),
    budgetUnit: $("budgetUnit"), budgetAdjustment: $("budgetAdjustment"), budgetNote: $("budgetNote"), budgetQuoteValue: $("budgetQuoteValue"), budgetLocation: $("budgetLocation"),
    budgetDate: $("budgetDate"), budgetUnitPrice: $("budgetUnitPrice"), budgetSubtotal: $("budgetSubtotal"), budgetTotal: $("budgetTotal"), copyBudgetButton: $("copyBudgetButton"), printBudgetButton: $("printBudgetButton")
  };

  const weatherCodes = {
    0:["Céu limpo","sun"],1:["Predominantemente limpo","sun"],2:["Parcialmente nublado","cloudSun"],3:["Nublado","cloud"],
    45:["Neblina","fog"],48:["Neblina com geada","fog"],51:["Garoa fraca","drizzle"],53:["Garoa moderada","drizzle"],55:["Garoa intensa","drizzle"],
    56:["Garoa congelante","drizzle"],57:["Garoa congelante intensa","drizzle"],61:["Chuva fraca","rain"],63:["Chuva moderada","rain"],65:["Chuva forte","rain"],
    66:["Chuva congelante","rain"],67:["Chuva congelante forte","rain"],71:["Neve fraca","snow"],73:["Neve moderada","snow"],75:["Neve forte","snow"],77:["Grãos de neve","snow"],
    80:["Pancadas fracas","rain"],81:["Pancadas moderadas","rain"],82:["Pancadas fortes","rain"],85:["Neve em pancadas","snow"],86:["Neve forte em pancadas","snow"],
    95:["Trovoadas","storm"],96:["Trovoadas com granizo","storm"],99:["Trovoadas fortes com granizo","storm"]
  };

  const icons = {
    sun:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="8"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M9.9 9.9l4.2 4.2M33.9 33.9l4.2 4.2M38.1 9.9l-4.2 4.2M14.1 33.9l-4.2 4.2"/></svg>',
    cloudSun:'<svg viewBox="0 0 48 48"><path d="M15 17a9 9 0 0 1 17-4M25 6v4M11 9l3 3M38 9l-3 3"/><path d="M14 37h22a8 8 0 0 0 1-16 12 12 0 0 0-23-3 9 9 0 0 0 0 19Z"/></svg>',
    cloud:'<svg viewBox="0 0 48 48"><path d="M12 37h25a9 9 0 0 0 1-18 13 13 0 0 0-25-3 10 10 0 0 0-1 21Z"/></svg>',
    fog:'<svg viewBox="0 0 48 48"><path d="M11 27h26M7 34h27M16 41h25"/><path d="M13 21h22a7 7 0 0 0 1-14 10 10 0 0 0-19-2 8 8 0 0 0-4 16Z"/></svg>',
    drizzle:'<svg viewBox="0 0 48 48"><path d="M12 27h25a9 9 0 0 0 1-18 13 13 0 0 0-25-3 10 10 0 0 0-1 21Z"/><path d="m16 33-2 5M25 33l-2 5M34 33l-2 5"/></svg>',
    rain:'<svg viewBox="0 0 48 48"><path d="M12 26h25a9 9 0 0 0 1-18 13 13 0 0 0-25-3 10 10 0 0 0-1 21Z"/><path d="m16 32-3 8M26 32l-3 8M36 32l-3 8"/></svg>',
    storm:'<svg viewBox="0 0 48 48"><path d="M12 25h25a9 9 0 0 0 1-18 13 13 0 0 0-25-3 10 10 0 0 0-1 21Z"/><path d="m27 28-8 11h7l-4 7 12-13h-8l1-5Z"/></svg>',
    snow:'<svg viewBox="0 0 48 48"><path d="M12 25h25a9 9 0 0 0 1-18 13 13 0 0 0-25-3 10 10 0 0 0-1 21Z"/><path d="M15 35h.01M24 39h.01M34 34h.01"/></svg>'
  };

  const guidanceIcons = {
    rain:'<svg viewBox="0 0 24 24"><path d="M6 14h12a4 4 0 0 0 0-8 6 6 0 0 0-11-2A5 5 0 0 0 6 14Z"/><path d="m8 17-1 3M13 17l-1 3M18 17l-1 3"/></svg>',
    wind:'<svg viewBox="0 0 24 24"><path d="M3 8h12a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/></svg>',
    sun:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
    field:'<svg viewBox="0 0 24 24"><path d="M3 19c4-5 8-7 18-8M3 14c5-3 9-4 18-4M8 21c2-6 6-11 13-15"/></svg>',
    spray:'<svg viewBox="0 0 24 24"><path d="M5 20h8V9H5v11ZM7 9V5h5M12 6h5M17 4v4M17 6h4"/><path d="M15 11c3 0 5 2 6 4"/></svg>',
    check:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>'
  };

  function iconFor(code) { return icons[(weatherCodes[code] || ["Condição variável", "cloud"])[1]] || icons.cloud; }
  function guidanceIcon(name) { return guidanceIcons[name] || guidanceIcons.check; }
  function formatNumber(value, digits = 0) { return Number.isFinite(Number(value)) ? Number(value).toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits }) : "--"; }
  function formatMoney(value) { return Number.isFinite(Number(value)) ? Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "R$ --"; }
  function titleCase(text = "") { return String(text).toLocaleLowerCase("pt-BR").replace(/(^|[\s-])\p{L}/gu, (m) => m.toLocaleUpperCase("pt-BR")); }
  function escapeHtml(value = "") { return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char])); }
  function sum(values) { return values.reduce((total, value) => total + (Number(value) || 0), 0); }
  function max(values) { const finite = values.map(Number).filter(Number.isFinite); return finite.length ? Math.max(...finite) : NaN; }
  function debounce(fn, delay) { let timer; return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); }; }
  function dateOnlyLocal() { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; }
  function normalizeStateCode(value = "") {
    const normalized = String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim();
    const map = { BAHIA: "BA", PARA: "PA", "ESPIRITO SANTO": "ES", MINAS: "MG", "MINAS GERAIS": "MG", "SAO PAULO": "SP", PERNAMBUCO: "PE", SERGIPE: "SE", ALAGOAS: "AL", CEARA: "CE", MARANHAO: "MA", PIAUI: "PI", TOCANTINS: "TO", GOIAS: "GO", PARANA: "PR", "RIO GRANDE DO SUL": "RS", "SANTA CATARINA": "SC", "RIO DE JANEIRO": "RJ" };
    return normalized.length === 2 ? normalized : (map[normalized] || normalized.slice(0, 2));
  }

  function showToast(message, type = "info") {
    elements.toast.textContent = message;
    elements.toast.className = `toast show${type === "error" ? " error" : ""}`;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => { elements.toast.className = "toast"; }, 4300);
  }

  async function fetchJson(url, timeoutMs = 15000, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...options, headers: { Accept: "application/json", ...(options.headers || {}) }, signal: controller.signal });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error || `Falha HTTP ${response.status}`);
      return body;
    } finally { clearTimeout(timeout); }
  }

  function setLoading(active) {
    state.isLoading = active;
    elements.refreshButton.classList.toggle("is-loading", active);
    elements.refreshButton.disabled = active;
    elements.weatherStatus.textContent = active ? "Consultando" : "Atualizado";
    elements.weatherStatus.classList.toggle("ready", !active);
  }

  function updateLocationCopy() {
    const label = [state.city, state.state].filter(Boolean).join(", ");
    elements.locationName.textContent = label;
    elements.quoteLocation.textContent = label;
    elements.quoteTitle.textContent = `Preço do cacau em ${state.city} hoje`;
    document.title = `${state.city} — Surveyor Campo`;
  }

  function setSuggestionVisibility(visible) {
    elements.citySuggestions.hidden = !visible;
    elements.cityInput.setAttribute("aria-expanded", String(visible));
  }

  async function searchSuggestions(query) {
    const term = query.trim();
    if (term.length < 2) { state.suggestions = []; setSuggestionVisibility(false); return; }
    state.searchAbortController?.abort();
    const controller = new AbortController();
    state.searchAbortController = controller;
    elements.citySearchLoading.hidden = false;
    try {
      const url = new URL(apiUrl("/api/search"), window.location.href);
      url.search = new URLSearchParams({ q: term });
      const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Busca indisponível");
      const data = await response.json();
      state.suggestions = (data.results || []).filter((item) => item.country_code === "BR").slice(0, 7);
      state.selectedSuggestionIndex = -1;
      renderSuggestions();
    } catch (error) {
      if (error.name !== "AbortError") setSuggestionVisibility(false);
    } finally {
      if (state.searchAbortController === controller) elements.citySearchLoading.hidden = true;
    }
  }

  function renderSuggestions() {
    if (!state.suggestions.length) {
      elements.citySuggestions.innerHTML = '<div class="suggestion-item"><div><strong>Nenhuma cidade encontrada</strong><span>Confira a grafia e tente novamente.</span></div></div>';
      setSuggestionVisibility(true);
      return;
    }
    elements.citySuggestions.innerHTML = state.suggestions.map((item, index) => `
      <button class="suggestion-item${index === state.selectedSuggestionIndex ? " active" : ""}" type="button" role="option" data-index="${index}" aria-selected="${index === state.selectedSuggestionIndex}">
        <span><strong>${escapeHtml(titleCase(item.name || ""))}</strong><span>${escapeHtml([item.admin2, item.admin1].filter(Boolean).map(titleCase).join(" · "))}</span></span>
        <small>${escapeHtml(item.country_code || "BR")}</small>
      </button>`).join("");
    setSuggestionVisibility(true);
  }

  function applySuggestion(item) {
    if (!item) return;
    state.latitude = Number(item.latitude);
    state.longitude = Number(item.longitude);
    state.city = titleCase(item.name || state.city);
    state.state = titleCase(item.admin1 || item.admin2 || "");
    state.stateCode = normalizeStateCode(item.admin1 || "");
    state.timezone = item.timezone || state.timezone;
    elements.cityInput.value = [state.city, state.stateCode].filter(Boolean).join(", ");
    setSuggestionVisibility(false);
  }

  async function resolveLocation(query) {
    const selected = state.suggestions.find((item) => `${titleCase(item.name || "")}, ${normalizeStateCode(item.admin1 || "")}`.toLocaleLowerCase("pt-BR") === query.toLocaleLowerCase("pt-BR"));
    if (selected) { applySuggestion(selected); return; }
    const url = new URL(apiUrl("/api/search"), window.location.href);
    url.search = new URLSearchParams({ q: query });
    const data = await fetchJson(url, CONFIG.WEATHER_TIMEOUT_MS || 18000);
    const results = (data.results || []).filter((item) => item.country_code === "BR");
    if (!results.length) throw new Error("Cidade não encontrada. Confira o nome e tente novamente.");
    const searchName = query.split(",")[0].trim().toLocaleLowerCase("pt-BR");
    const exact = results.find((item) => String(item.name || "").toLocaleLowerCase("pt-BR") === searchName) || results[0];
    applySuggestion(exact);
  }

  async function reverseLocation(latitude, longitude) {
    const url = new URL(apiUrl("/api/reverse"), window.location.href);
    url.searchParams.set("lat", String(latitude));
    url.searchParams.set("lon", String(longitude));
    const data = await fetchJson(url, 12000);
    if (!data?.ok) throw new Error("Não foi possível identificar o município.");
    state.city = titleCase(data.location?.city || "Sua localização");
    state.state = titleCase(data.location?.state || "");
    state.stateCode = normalizeStateCode(data.location?.stateCode || state.state);
    elements.cityInput.value = [state.city, state.stateCode].filter(Boolean).join(", ");
  }

  async function fetchWeather() {
    const url = new URL(apiUrl("/api/weather"), window.location.href);
    url.search = new URLSearchParams({
      lat: String(state.latitude),
      lon: String(state.longitude)
    });
    state.weather = await fetchJson(url, CONFIG.WEATHER_TIMEOUT_MS || 18000);
    state.timezone = state.weather.timezone || state.timezone;
    state.utcOffsetSeconds = Number(state.weather.utc_offset_seconds) || state.utcOffsetSeconds;
  }

  function getHourlyStartIndex() {
    const times = state.weather?.hourly?.time || [];
    const currentTime = state.weather?.current?.time;
    const exact = times.indexOf(currentTime);
    if (exact >= 0) return exact;
    const now = Date.now();
    const future = times.findIndex((item) => new Date(item).getTime() >= now);
    return future >= 0 ? future : 0;
  }

  function hourlySlice(key, hours = 24) {
    const h = state.weather?.hourly;
    if (!h?.[key]) return [];
    const start = getHourlyStartIndex();
    return h[key].slice(start, start + hours);
  }

  function renderCurrent() {
    const current = state.weather?.current || {};
    const [description] = weatherCodes[current.weather_code] || ["Condição variável"];
    elements.currentTemperature.textContent = `${formatNumber(current.temperature_2m)}°`;
    elements.apparentTemperature.textContent = `${formatNumber(current.apparent_temperature)}°`;
    elements.humidity.textContent = `${formatNumber(current.relative_humidity_2m)}%`;
    elements.currentRain.textContent = `${formatNumber(current.rain ?? current.precipitation, 1)} mm`;
    elements.windSpeed.textContent = `${formatNumber(current.wind_speed_10m)} km/h`;
    elements.windGust.textContent = `${formatNumber(current.wind_gusts_10m)} km/h`;
    elements.surfacePressure.textContent = `${formatNumber(current.surface_pressure)} hPa`;
    elements.weatherDescription.textContent = description;
    elements.weatherSymbol.innerHTML = iconFor(current.weather_code);
  }

  function renderSummary() {
    const rain6 = sum(hourlySlice("precipitation", 6));
    const chance6 = max(hourlySlice("precipitation_probability", 6));
    const chance24 = max(hourlySlice("precipitation_probability", 24));
    const gust24 = max(hourlySlice("wind_gusts_10m", 24));
    const rain7 = sum((state.weather?.daily?.precipitation_sum || []).slice(0, 7));
    elements.rainNext6h.textContent = `${formatNumber(rain6, 1)} mm`;
    elements.rainChanceNext6h.textContent = `Probabilidade: ${formatNumber(chance6)}%`;
    elements.maxRainChance.textContent = `${formatNumber(chance24)}%`;
    elements.rainNext7d.textContent = `${formatNumber(rain7, 1)} mm`;
    elements.maxGust24h.textContent = `${formatNumber(gust24)} km/h`;
  }

  function renderHourly() {
    const h = state.weather?.hourly;
    if (!h?.time?.length) { elements.hourlyForecast.textContent = "Previsão horária indisponível."; return; }
    const start = getHourlyStartIndex();
    const end = Math.min(start + 24, h.time.length);
    const rows = [];
    for (let i = start; i < end; i += 1) {
      const date = new Date(h.time[i]);
      const isNow = i === start;
      const [description] = weatherCodes[h.weather_code[i]] || ["Condição variável"];
      rows.push(`<article class="hour-card${isNow ? " now" : ""}">
        <time>${isNow ? "Agora" : date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</time>
        <div class="hour-icon" aria-hidden="true">${iconFor(h.weather_code[i])}</div>
        <strong class="hour-temp">${formatNumber(h.temperature_2m[i])}°</strong>
        <span class="hour-desc">${escapeHtml(description)}</span>
        <div class="hour-metrics">
          <span>Chuva <b>${formatNumber(h.precipitation_probability[i])}%</b></span>
          <span>Volume <b>${formatNumber(h.precipitation[i], 1)} mm</b></span>
          <span>Vento <b>${formatNumber(h.wind_speed_10m[i])} km/h</b></span>
          <span>Umidade <b>${formatNumber(h.relative_humidity_2m[i])}%</b></span>
        </div>
      </article>`);
    }
    elements.hourlyForecast.innerHTML = rows.join("");
  }

  function renderDaily() {
    const d = state.weather?.daily;
    if (!d?.time?.length) { elements.dailyForecast.textContent = "Previsão diária indisponível."; return; }
    elements.dailyForecast.innerHTML = d.time.slice(0, 7).map((time, index) => {
      const date = new Date(`${time}T12:00:00`);
      const [description] = weatherCodes[d.weather_code[index]] || ["Condição variável"];
      return `<article class="day-row">
        <div class="day-name"><strong>${index === 0 ? "Hoje" : date.toLocaleDateString("pt-BR", { weekday: "long" })}</strong><span>${date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</span></div>
        <div class="day-icon" aria-hidden="true">${iconFor(d.weather_code[index])}</div>
        <div class="day-temp"><strong>${formatNumber(d.temperature_2m_max[index])}°</strong> <span>${formatNumber(d.temperature_2m_min[index])}°</span></div>
        <div class="day-details">
          <div><span>Condição</span><strong>${escapeHtml(description)}</strong></div>
          <div><span>Chance de chuva</span><strong>${formatNumber(d.precipitation_probability_max[index])}%</strong></div>
          <div><span>Acumulado</span><strong>${formatNumber(d.precipitation_sum[index], 1)} mm</strong></div>
          <div><span>Rajada máxima</span><strong>${formatNumber(d.wind_gusts_10m_max[index])} km/h</strong></div>
        </div>
      </article>`;
    }).join("");
  }

  function renderTechnical() {
    const h = state.weather?.hourly || {};
    const d = state.weather?.daily || {};
    const index = getHourlyStartIndex();
    elements.technicalTime.textContent = `Hora de referência: ${h.time?.[index] ? new Date(h.time[index]).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "--"}`;
    elements.dewPoint.textContent = `${formatNumber(h.dew_point_2m?.[index], 1)}°C`;
    elements.visibility.textContent = `${formatNumber((Number(h.visibility?.[index]) || 0) / 1000, 1)} km`;
    elements.cloudCover.textContent = `${formatNumber(h.cloud_cover?.[index])}%`;
    elements.uvIndex.textContent = formatNumber(d.uv_index_max?.[0], 1);
    elements.et0.textContent = `${formatNumber(d.et0_fao_evapotranspiration?.[0], 1)} mm`;
    elements.vpd.textContent = `${formatNumber(h.vapour_pressure_deficit?.[index], 2)} kPa`;
    elements.soilMoisture.textContent = `${formatNumber(h.soil_moisture_0_to_1cm?.[index], 3)} m³/m³`;
    elements.soilTemperature.textContent = `${formatNumber(h.soil_temperature_0cm?.[index], 1)}°C`;
  }

  function renderGuidance() {
    const h = state.weather?.hourly || {};
    const d = state.weather?.daily || {};
    const start = getHourlyStartIndex();
    const rainChance6 = max((h.precipitation_probability || []).slice(start, start + 6));
    const rainVolume6 = sum((h.precipitation || []).slice(start, start + 6));
    const wind = Number(state.weather?.current?.wind_speed_10m) || 0;
    const gust = max((h.wind_gusts_10m || []).slice(start, start + 12));
    const humidity = Number(state.weather?.current?.relative_humidity_2m) || 0;
    const temperature = Number(state.weather?.current?.temperature_2m) || 0;
    const uv = Number(d.uv_index_max?.[0]) || 0;
    const weekRain = sum((d.precipitation_sum || []).slice(0, 7));
    const vpd = Number(h.vapour_pressure_deficit?.[start]);
    const soil = Number(h.soil_moisture_0_to_1cm?.[start]);
    const items = [];

    if (rainChance6 >= 70 || rainVolume6 >= 5) items.push(["danger", "rain", "Janela de chuva próxima", `Nas próximas seis horas, a chance chega a ${formatNumber(rainChance6)}% e o volume previsto soma ${formatNumber(rainVolume6, 1)} mm. Planeje atividades sensíveis à chuva com cautela.`]);
    else if (rainChance6 >= 35) items.push(["warning", "rain", "Possibilidade de chuva", `A chance máxima nas próximas seis horas é de ${formatNumber(rainChance6)}%. Acompanhe o radar e reavalie antes de iniciar atividades externas.`]);
    else items.push(["good", "check", "Baixa chance de chuva no curto prazo", `A probabilidade máxima nas próximas seis horas está em ${formatNumber(rainChance6)}%, com ${formatNumber(rainVolume6, 1)} mm previstos.`]);

    const sprayUnsafe = gust >= 25 || wind >= 15 || rainChance6 >= 35 || humidity < 50 || temperature > 32;
    if (sprayUnsafe) items.push(["warning", "spray", "Condição desfavorável para pulverização", `Triagem meteorológica: vento atual ${formatNumber(wind)} km/h, rajadas até ${formatNumber(gust)} km/h, umidade ${formatNumber(humidity)}% e chance de chuva ${formatNumber(rainChance6)}%. Confirme os limites do produto e a condição no talhão.`]);
    else items.push(["good", "spray", "Condição meteorológica mais favorável", `Os indicadores atuais não mostram alerta forte de vento, calor, baixa umidade ou chuva. Ainda assim, confirme os limites técnicos do produto e observe o talhão.`]);

    if (uv >= 8 || temperature >= 32) items.push(["warning", "sun", "Exposição elevada ao calor ou UV", `O UV máximo previsto é ${formatNumber(uv, 1)} e a temperatura atual é ${formatNumber(temperature)}°C. Priorize proteção, hidratação e horários menos intensos.`]);
    else items.push(["good", "sun", "Condição térmica sem alerta elevado", `O UV máximo previsto é ${formatNumber(uv, 1)} e a temperatura atual é ${formatNumber(temperature)}°C. Mantenha proteção durante atividades externas.`]);

    if (weekRain >= 80) items.push(["warning", "field", "Acúmulo elevado de chuva na semana", `A previsão soma ${formatNumber(weekRain, 1)} mm em sete dias. Observe drenagem, erosão, acessos e condições de tráfego de máquinas.`]);
    else if (weekRain <= 8 && Number.isFinite(vpd) && vpd > 1.6) items.push(["warning", "field", "Tendência de maior demanda hídrica", `A semana soma apenas ${formatNumber(weekRain, 1)} mm e o déficit de pressão de vapor está em ${formatNumber(vpd, 2)} kPa. Verifique umidade real do solo e necessidade de irrigação.`]);
    else items.push(["good", "field", "Sem extremo semanal evidente", `A previsão soma ${formatNumber(weekRain, 1)} mm em sete dias. A umidade superficial modelada está em ${formatNumber(soil, 3)} m³/m³.`]);

    elements.guidanceList.innerHTML = items.map(([level, icon, title, text]) => `<div class="guidance-item ${level}"><span class="guidance-icon">${guidanceIcon(icon)}</span><div><strong>${escapeHtml(title)}</strong><p>${escapeHtml(text)}</p></div></div>`).join("");
    elements.guidanceState.textContent = "Análise pronta";
    elements.guidanceState.classList.add("ready");
  }

  function localMoonFallback(date = new Date()) {
    const synodic = 29.53058867;
    const known = Date.UTC(2000, 0, 6, 18, 14);
    const days = (date.getTime() - known) / 86400000;
    const age = ((days % synodic) + synodic) % synodic;
    const fraction = age / synodic;
    const illumination = (1 - Math.cos(2 * Math.PI * fraction)) / 2;
    const phases = [[.0625,"Lua nova"],[.1875,"Crescente"],[.3125,"Quarto crescente"],[.4375,"Gibosa crescente"],[.5625,"Lua cheia"],[.6875,"Gibosa minguante"],[.8125,"Quarto minguante"],[.9375,"Minguante"],[1,"Lua nova"]];
    const phase = phases.find(([limit]) => fraction < limit)?.[1] || "Lua nova";
    const principal = [{f:.25,n:"Quarto crescente"},{f:.5,n:"Lua cheia"},{f:.75,n:"Quarto minguante"},{f:1,n:"Lua nova"}];
    const next = principal.find((item) => item.f > fraction) || principal[0];
    const delta = ((next.f - fraction + 1) % 1) * synodic;
    return { phase, illumination: Math.round(illumination * 100), fraction, moonrise: "Não disponível", moonset: "Não disponível", nextPhase: `${next.n} em ${Math.max(1, Math.round(delta))} dias`, source: "Cálculo astronômico local de contingência", fallback: true };
  }

  function moonFractionFromPhase(phase, illumination) {
    const p = String(phase).toLocaleLowerCase("pt-BR");
    const illum = Math.max(0, Math.min(100, Number(illumination) || 0)) / 100;
    const angle = Math.acos(1 - 2 * illum) / (2 * Math.PI);
    return p.includes("mingu") || p.includes("último") || p.includes("quarto minguante") ? 1 - angle : angle;
  }

  async function fetchMoon() {
    const url = new URL(apiUrl("/api/moon"), window.location.href);
    url.searchParams.set("lat", String(state.latitude));
    url.searchParams.set("lon", String(state.longitude));
    url.searchParams.set("date", dateOnlyLocal());
    url.searchParams.set("tz", String(state.utcOffsetSeconds / 3600));
    try {
      const data = await fetchJson(url, 15000);
      if (!data?.ok || !data.moon) throw new Error("Dados lunares inválidos");
      state.moon = data.moon;
      renderMoon(false);
    } catch (error) {
      state.moon = localMoonFallback();
      renderMoon(true);
    }
  }

  function renderMoon(fallback = false) {
    const moon = state.moon || localMoonFallback();
    elements.moonPhase.textContent = moon.phase || "--";
    elements.moonIllumination.textContent = `${formatNumber(moon.illumination)}%`;
    elements.moonrise.textContent = moon.moonrise || "--";
    elements.moonset.textContent = moon.moonset || "--";
    elements.nextMoonPhase.textContent = moon.nextPhase || "--";
    elements.moonSourceLabel.textContent = moon.source || "Fonte astronômica";
    elements.moonStatus.className = `source-status compact ${fallback ? "error" : "ready"}`;
    elements.moonStatus.innerHTML = `<i></i> ${fallback ? "Contingência" : "Fonte pública"}`;
    const fraction = Number.isFinite(Number(moon.fraction)) ? Number(moon.fraction) : moonFractionFromPhase(moon.phase, moon.illumination);
    const translate = fraction <= .5 ? 100 - (fraction * 200) : -((fraction - .5) * 200);
    const layer = elements.moonVisual.querySelector("span");
    layer.style.transform = `translateX(${translate}%)`;
    layer.style.opacity = String(.72 + (Number(moon.illumination) || 0) / 360);
  }

  async function fetchRadar() {
    try {
      elements.radarStatus.className = "source-status";
      elements.radarStatus.innerHTML = "<i></i> Consultando radar";
      const data = await fetchJson(apiUrl("/api/radar"), 12000);
      if (!data?.ok || !Array.isArray(data.frames) || !data.frames.length) throw new Error("Radar sem imagens");
      state.radar.host = data.host;
      state.radar.frames = data.frames;
      state.radar.index = data.frames.length - 1;
      elements.radarSlider.min = "0";
      elements.radarSlider.max = String(data.frames.length - 1);
      elements.radarSlider.value = String(state.radar.index);
      elements.radarEmpty.hidden = true;
      elements.radarStatus.className = "source-status ready";
      elements.radarStatus.innerHTML = "<i></i> Radar atualizado";
      renderRadarMap();
    } catch (error) {
      state.radar.frames = [];
      elements.radarStatus.className = "source-status error";
      elements.radarStatus.innerHTML = "<i></i> Radar indisponível";
      elements.radarEmpty.hidden = false;
      renderBaseMapOnly();
    }
  }

  function latLonToTile(lat, lon, zoom) {
    const n = 2 ** zoom;
    const x = ((lon + 180) / 360) * n;
    const latRad = Math.max(-85.05112878, Math.min(85.05112878, lat)) * Math.PI / 180;
    const y = (1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2 * n;
    return { x, y, n };
  }

  function renderTileGrid(layer, urlFactory) {
    const width = elements.radarMap.clientWidth || 700;
    const height = elements.radarMap.clientHeight || 500;
    const tileSize = 256;
    const { x, y, n } = latLonToTile(state.latitude, state.longitude, state.radar.zoom);
    const centerPxX = x * tileSize;
    const centerPxY = y * tileSize;
    const minTileX = Math.floor((centerPxX - width / 2) / tileSize) - 1;
    const maxTileX = Math.floor((centerPxX + width / 2) / tileSize) + 1;
    const minTileY = Math.floor((centerPxY - height / 2) / tileSize) - 1;
    const maxTileY = Math.floor((centerPxY + height / 2) / tileSize) + 1;
    const fragment = document.createDocumentFragment();
    layer.innerHTML = "";
    for (let tileY = minTileY; tileY <= maxTileY; tileY += 1) {
      if (tileY < 0 || tileY >= n) continue;
      for (let tileX = minTileX; tileX <= maxTileX; tileX += 1) {
        const wrappedX = ((tileX % n) + n) % n;
        const img = new Image();
        img.alt = "";
        img.decoding = "async";
        img.loading = "eager";
        img.src = urlFactory(wrappedX, tileY, state.radar.zoom);
        img.style.left = `${tileX * tileSize - centerPxX + width / 2}px`;
        img.style.top = `${tileY * tileSize - centerPxY + height / 2}px`;
        fragment.appendChild(img);
      }
    }
    layer.appendChild(fragment);
  }

  function renderBaseMapOnly() {
    renderTileGrid(elements.baseTiles, (x, y, z) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`);
    elements.radarTiles.innerHTML = "";
  }

  function renderRadarMap() {
    renderBaseMapOnly();
    const frame = state.radar.frames[state.radar.index];
    if (!frame || !state.radar.host) return;
    renderTileGrid(elements.radarTiles, (x, y, z) => `${state.radar.host}${frame.path}/256/${z}/${x}/${y}/2/1_1.png`);
    const date = new Date(Number(frame.time) * 1000);
    elements.radarFrameTime.textContent = date.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: state.timezone || undefined });
  }

  function stopRadarAnimation() {
    clearInterval(state.radar.timer);
    state.radar.timer = null;
    elements.radarPlayButton.textContent = "Reproduzir animação";
  }

  function toggleRadarAnimation() {
    if (!state.radar.frames.length) return;
    if (state.radar.timer) { stopRadarAnimation(); return; }
    elements.radarPlayButton.textContent = "Pausar animação";
    state.radar.timer = setInterval(() => {
      state.radar.index = (state.radar.index + 1) % state.radar.frames.length;
      elements.radarSlider.value = String(state.radar.index);
      renderRadarMap();
    }, 800);
  }

  function resetMarket(message) {
    state.quote = null;
    elements.marketStatus.className = "source-status error";
    elements.marketStatus.innerHTML = "<i></i> Fonte indisponível";
    elements.quoteVariation.className = "variation neutral";
    elements.quoteVariation.textContent = "Indisponível";
    elements.quoteValue.textContent = "R$ --";
    elements.quoteDate.textContent = "por arroba de 15 kg";
    elements.quoteKg.textContent = "R$ --";
    elements.quoteSack.textContent = "R$ --";
    elements.quoteTon.textContent = "R$ --";
    elements.quoteUpdatedAt.textContent = "--";
    elements.quoteReliability.textContent = "Sem consulta automática";
    elements.marketSummary.textContent = message;
    elements.budgetButton.disabled = true;
  }

  async function fetchMarket() {
    try {
      elements.marketStatus.className = "source-status";
      elements.marketStatus.innerHTML = "<i></i> Consultando fonte";
      const url = new URL(apiUrl("/api/cacau"), window.location.href);
      url.searchParams.set("city", state.city);
      url.searchParams.set("state", state.stateCode || state.state);
      const data = await fetchJson(url, CONFIG.MARKET_TIMEOUT_MS || 15000);
      if (!data?.ok || !Number.isFinite(Number(data.quote?.arroba))) throw new Error(data?.error || "Cotação inválida");
      const q = data.quote;
      state.quote = q;
      const variation = Number(q.variation);
      const location = q.location || [state.city, state.state].filter(Boolean).join(", ");
      const sourceUrl = data.source?.url || q.sourceUrl || "https://www.precodocacau.com.br/cotacao/";
      elements.marketStatus.className = "source-status ready";
      elements.marketStatus.innerHTML = "<i></i> Cotação atualizada";
      elements.quoteScope.textContent = q.granularity === "city" ? "Preço municipal" : "Referência estadual";
      elements.quoteTitle.textContent = `Preço do cacau em ${location} hoje`;
      elements.quoteVariation.className = `variation ${variation > 0 ? "positive" : variation < 0 ? "negative" : "neutral"}`;
      elements.quoteVariation.textContent = Number.isFinite(variation) ? `${variation > 0 ? "+" : ""}${formatNumber(variation, 2)}%` : "Variação não informada";
      elements.quoteValue.textContent = formatMoney(q.arroba);
      elements.quoteDate.textContent = `por arroba de 15 kg • ${q.date || "data da fonte"}`;
      elements.quoteKg.textContent = formatMoney(q.kg ?? q.arroba / 15);
      elements.quoteSack.textContent = formatMoney(q.sack ?? q.arroba * 4);
      elements.quoteTon.textContent = formatMoney(q.ton ?? q.arroba / 15 * 1000);
      elements.quoteSource.textContent = data.source?.name || "Preço do Cacau";
      elements.quoteLocation.textContent = location;
      elements.quoteUpdatedAt.textContent = q.updatedTime ? `${q.date || ""} ${q.updatedTime}`.trim() : (q.date || (data.fetchedAt ? new Date(data.fetchedAt).toLocaleString("pt-BR") : "--"));
      elements.quoteReliability.textContent = q.granularity === "city" ? "Cotação municipal publicada" : "Referência estadual publicada";
      elements.marketSummary.textContent = q.granularity === "city" ? `A fonte pública possui uma cotação específica para ${location}. O valor é informativo e deve ser confirmado antes da negociação.` : `Não foi encontrada cotação municipal específica. O sistema está exibindo a referência pública de ${q.state || state.state}.`;
      elements.sourceLink.href = sourceUrl;
      elements.marketSourceMenuLink.href = sourceUrl;
      elements.budgetButton.disabled = false;
      updateBudgetPreview();
    } catch (error) {
      resetMarket("Não foi possível consultar a fonte pública agora. O sistema não exibe valores estimados ou inventados quando a cotação real está indisponível.");
    }
  }

  function quoteUnitPrice(unit) {
    const q = state.quote;
    if (!q) return NaN;
    if (unit === "kg") return Number(q.kg ?? q.arroba / 15);
    if (unit === "sack") return Number(q.sack ?? q.arroba * 4);
    if (unit === "ton") return Number(q.ton ?? q.arroba / 15 * 1000);
    return Number(q.arroba);
  }

  function updateBudgetPreview() {
    if (!state.quote) return;
    const quantity = Math.max(0, Number(elements.budgetQuantity.value) || 0);
    const unitPrice = quoteUnitPrice(elements.budgetUnit.value);
    const adjustment = Number(elements.budgetAdjustment.value) || 0;
    const subtotal = quantity * unitPrice;
    const total = subtotal * (1 + adjustment / 100);
    elements.budgetUnitPrice.textContent = formatMoney(unitPrice);
    elements.budgetSubtotal.textContent = formatMoney(subtotal);
    elements.budgetTotal.textContent = formatMoney(total);
    elements.budgetQuoteValue.textContent = `${formatMoney(state.quote.arroba)} / arroba`;
    elements.budgetLocation.textContent = state.quote.location || [state.city, state.state].filter(Boolean).join(", ");
    elements.budgetDate.textContent = state.quote.date || "Data informada pela fonte";
  }

  function openBudgetModal() {
    if (!state.quote) { showToast("A cotação precisa estar disponível para calcular o orçamento.", "error"); return; }
    updateBudgetPreview();
    elements.budgetModal.hidden = false;
    document.body.classList.add("modal-open");
    setTimeout(() => elements.budgetQuantity.focus(), 30);
  }

  function closeBudgetModal() {
    elements.budgetModal.hidden = true;
    document.body.classList.remove("modal-open");
    elements.budgetButton.focus();
  }

  async function copyText(text) {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }

  async function copyBudget() {
    if (!state.quote) return;
    const quantity = Number(elements.budgetQuantity.value) || 0;
    const unit = elements.budgetUnit.options[elements.budgetUnit.selectedIndex].text;
    const adjustment = Number(elements.budgetAdjustment.value) || 0;
    const unitPrice = quoteUnitPrice(elements.budgetUnit.value);
    const subtotal = quantity * unitPrice;
    const total = subtotal * (1 + adjustment / 100);
    const text = [
      "ORÇAMENTO ESTIMADO — SURVEYOR CAMPO",
      `Localidade da cotação: ${state.quote.location || state.city}`,
      `Data da fonte: ${state.quote.date || "não informada"}`,
      `Quantidade: ${formatNumber(quantity, 2)} ${unit}`,
      `Preço por unidade: ${formatMoney(unitPrice)}`,
      `Subtotal: ${formatMoney(subtotal)}`,
      `Ajuste comercial: ${formatNumber(adjustment, 2)}%`,
      `Total estimado: ${formatMoney(total)}`,
      elements.budgetNote.value.trim() ? `Observação: ${elements.budgetNote.value.trim()}` : "",
      "Valor informativo. Frete, qualidade, umidade, classificação, impostos e negociação podem alterar o total."
    ].filter(Boolean).join("\n");
    await copyText(text);
    showToast("Orçamento copiado.");
  }

  function renderUpdateTime() {
    const now = new Date();
    elements.lastUpdate.textContent = `Atualizado às ${now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  }

  async function loadAll({ market = true, radar = true, moon = true } = {}) {
    if (state.isLoading) return;
    setLoading(true);
    updateLocationCopy();
    try {
      await fetchWeather();
      renderCurrent(); renderSummary(); renderHourly(); renderDaily(); renderTechnical(); renderGuidance(); renderUpdateTime();
      await Promise.allSettled([
        market ? fetchMarket() : Promise.resolve(),
        radar ? fetchRadar() : Promise.resolve(),
        moon ? fetchMoon() : Promise.resolve()
      ]);
    } catch (error) {
      elements.weatherStatus.textContent = "Falha na consulta";
      elements.weatherStatus.classList.remove("ready");
      showToast(error.name === "AbortError" ? "A consulta demorou demais. Tente novamente." : (error.message || "Não foi possível atualizar os dados."), "error");
    } finally { setLoading(false); }
  }

  function toggleMenu(button, menu, force) {
    const open = typeof force === "boolean" ? force : menu.hidden;
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  }

  const debouncedSearch = debounce((value) => searchSuggestions(value), Number(CONFIG.SEARCH_DEBOUNCE_MS) || 280);

  elements.cityInput.addEventListener("input", (event) => debouncedSearch(event.target.value));
  elements.cityInput.addEventListener("keydown", (event) => {
    if (elements.citySuggestions.hidden || !state.suggestions.length) return;
    if (event.key === "ArrowDown") { event.preventDefault(); state.selectedSuggestionIndex = Math.min(state.selectedSuggestionIndex + 1, state.suggestions.length - 1); renderSuggestions(); }
    else if (event.key === "ArrowUp") { event.preventDefault(); state.selectedSuggestionIndex = Math.max(state.selectedSuggestionIndex - 1, 0); renderSuggestions(); }
    else if (event.key === "Enter" && state.selectedSuggestionIndex >= 0) { event.preventDefault(); applySuggestion(state.suggestions[state.selectedSuggestionIndex]); elements.form.requestSubmit(); }
    else if (event.key === "Escape") setSuggestionVisibility(false);
  });

  elements.citySuggestions.addEventListener("mousedown", (event) => {
    const button = event.target.closest("[data-index]");
    if (!button) return;
    event.preventDefault();
    applySuggestion(state.suggestions[Number(button.dataset.index)]);
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".search-combobox")) setSuggestionVisibility(false);
    if (!event.target.closest(".menu-wrap")) {
      toggleMenu(elements.globalMenuButton, elements.globalMenu, false);
      toggleMenu(elements.marketMenuButton, elements.marketMenu, false);
    }
  });

  elements.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const query = elements.cityInput.value.trim();
    if (!query) return;
    setSuggestionVisibility(false);
    setLoading(true);
    try {
      await resolveLocation(query);
      updateLocationCopy();
      await fetchWeather();
      renderCurrent(); renderSummary(); renderHourly(); renderDaily(); renderTechnical(); renderGuidance(); renderUpdateTime();
      await Promise.allSettled([fetchMarket(), fetchMoon(), fetchRadar()]);
      showToast(`Dados atualizados para ${state.city}.`);
    } catch (error) {
      showToast(error.message || "Não foi possível localizar a cidade.", "error");
    } finally { setLoading(false); }
  });

  elements.geolocationButton.addEventListener("click", () => {
    if (!navigator.geolocation) { showToast("Seu navegador não oferece geolocalização.", "error"); return; }
    elements.geolocationButton.disabled = true;
    elements.geolocationButton.textContent = "Obtendo localização...";
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        state.latitude = position.coords.latitude;
        state.longitude = position.coords.longitude;
        await reverseLocation(state.latitude, state.longitude);
        await loadAll();
        showToast("Localização atual aplicada.");
      } catch (error) { showToast(error.message || "Não foi possível identificar a localização.", "error"); }
      finally {
        elements.geolocationButton.disabled = false;
        elements.geolocationButton.innerHTML = `${guidanceIcon("field")} Usar minha localização`;
      }
    }, (error) => {
      elements.geolocationButton.disabled = false;
      elements.geolocationButton.innerHTML = `${guidanceIcon("field")} Usar minha localização`;
      showToast(error.code === 1 ? "Permissão de localização negada." : "Não foi possível obter sua localização.", "error");
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  });

  elements.refreshButton.addEventListener("click", () => loadAll());
  elements.hourlyPrev.addEventListener("click", () => elements.hourlyForecast.scrollBy({ left: -400, behavior: "smooth" }));
  elements.hourlyNext.addEventListener("click", () => elements.hourlyForecast.scrollBy({ left: 400, behavior: "smooth" }));

  elements.radarSlider.addEventListener("input", () => { stopRadarAnimation(); state.radar.index = Number(elements.radarSlider.value); renderRadarMap(); });
  elements.radarPlayButton.addEventListener("click", toggleRadarAnimation);
  elements.radarLatestButton.addEventListener("click", () => { stopRadarAnimation(); if (!state.radar.frames.length) return; state.radar.index = state.radar.frames.length - 1; elements.radarSlider.value = String(state.radar.index); renderRadarMap(); });
  elements.radarZoomIn.addEventListener("click", () => { state.radar.zoom = Math.min(Number(CONFIG.RADAR_MAX_ZOOM) || 7, state.radar.zoom + 1); renderRadarMap(); });
  elements.radarZoomOut.addEventListener("click", () => { state.radar.zoom = Math.max(Number(CONFIG.RADAR_MIN_ZOOM) || 4, state.radar.zoom - 1); renderRadarMap(); });
  window.addEventListener("resize", debounce(() => { if (state.radar.frames.length) renderRadarMap(); else renderBaseMapOnly(); }, 180));

  elements.globalMenuButton.addEventListener("click", (event) => { event.stopPropagation(); toggleMenu(elements.globalMenuButton, elements.globalMenu); });
  elements.mobileMoreButton.addEventListener("click", (event) => { event.stopPropagation(); toggleMenu(elements.globalMenuButton, elements.globalMenu, true); elements.globalMenuButton.focus(); });
  elements.marketMenuButton.addEventListener("click", (event) => { event.stopPropagation(); toggleMenu(elements.marketMenuButton, elements.marketMenu); });
  elements.refreshMarketButton.addEventListener("click", () => { toggleMenu(elements.marketMenuButton, elements.marketMenu, false); fetchMarket(); });
  elements.copySourceButton.addEventListener("click", async () => { await copyText(elements.sourceLink.href); toggleMenu(elements.marketMenuButton, elements.marketMenu, false); showToast("Link da fonte copiado."); });

  elements.budgetButton.addEventListener("click", openBudgetModal);
  elements.budgetCloseButton.addEventListener("click", closeBudgetModal);
  elements.budgetDoneButton.addEventListener("click", closeBudgetModal);
  elements.budgetModal.addEventListener("click", (event) => { if (event.target === elements.budgetModal) closeBudgetModal(); });
  elements.budgetForm.addEventListener("input", updateBudgetPreview);
  elements.copyBudgetButton.addEventListener("click", copyBudget);
  elements.printBudgetButton.addEventListener("click", () => window.print());
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !elements.budgetModal.hidden) closeBudgetModal(); });

  elements.currentYear.textContent = String(new Date().getFullYear());
  elements.appVersion.textContent = CONFIG.APP_VERSION || "3.0.0";
  elements.weatherSymbol.innerHTML = iconFor(2);
  renderBaseMapOnly();
  loadAll();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
