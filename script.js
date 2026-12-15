
// ==========================================
// WEATHER WISE — MAIN JAVASCRIPT
// ==========================================

const DEFAULT_LANGUAGE = "en";
const LANGUAGE_STORAGE_KEY = "weatherWiseLanguage";

const LANGUAGE_LIST = [
  { code: "en", name: "English", native: "English", flag: "🇬🇧", file: "en.json" },
  { code: "zh-CN", name: "Chinese", native: "中文（简体）", flag: "🇨🇳", file: "zh-CN.json" },
  { code: "ms-MY", name: "Malay", native: "Bahasa Melayu", flag: "🇲🇾", file: "ms-MY.json" },
  { code: "ja", name: "Japanese", native: "日本語", flag: "🇯🇵", file: "ja.json" },
  { code: "es", name: "Spanish", native: "Español", flag: "🇪🇸", file: "es.json" },
  { code: "fr", name: "French", native: "Français", flag: "🇫🇷", file: "fr.json" },
  { code: "de", name: "German", native: "Deutsch", flag: "🇩🇪", file: "de.json" },
  { code: "ko", name: "Korean", native: "한국어", flag: "🇰🇷", file: "ko.json" },
  { code: "pt", name: "Portuguese", native: "Português", flag: "🇵🇹", file: "pt.json" },
  { code: "it", name: "Italian", native: "Italiano", flag: "🇮🇹", file: "it.json" },
  { code: "ar", name: "Arabic", native: "العربية", flag: "🇸🇦", file: "ar.json" },
  { code: "hi", name: "Hindi", native: "हिन्दी", flag: "🇮🇳", file: "hi.json" },
  { code: "th", name: "Thai", native: "ไทย", flag: "🇹🇭", file: "th.json" },
  { code: "id", name: "Indonesian", native: "Bahasa Indonesia", flag: "🇮🇩", file: "id.json" }
];

const $ = id => document.getElementById(id);

let currentLanguage = DEFAULT_LANGUAGE;
let translations = {};
let englishFallback = {};
let currentWeather = null;
let currentLocation = null;

// ==========================================
// 1. LANGUAGE SYSTEM
// ==========================================

function t(key) {
  return translations[key] ?? englishFallback[key] ?? key;
}

function buildLanguageList(filter = "") {
  const query = filter.trim().toLocaleLowerCase();

  const matching = LANGUAGE_LIST.filter(language => {
    const searchable = [
      language.name,
      language.native,
      language.code
    ].join(" ").toLocaleLowerCase();

    return searchable.includes(query);
  });

  const select = $("languageSelect");
  const previousValue = select.value;

  select.innerHTML = "";
  select.disabled = false;

  matching.forEach(language => {
    const option = document.createElement("option");
    option.value = language.code;
    option.textContent =
      `${language.flag} ${language.native} · ${language.name}`;

    select.appendChild(option);
  });

  if (matching.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No matching language";
    option.disabled = true;
    select.appendChild(option);
    return;
  }

  const selectedLanguage = matching.find(
    language => language.code === previousValue
  );

  const current = matching.find(
    language => language.code === currentLanguage
  );

  select.value = selectedLanguage?.code || current?.code || matching[0].code;
}

function applyTranslations() {
  document.querySelectorAll("[data-i18n]").forEach(element => {
    const key = element.dataset.i18n;
    element.textContent = t(key);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
    const key = element.dataset.i18nPlaceholder;
    element.placeholder = t(key);
  });

  $("cityInput").setAttribute("aria-label", t("cityPlaceholder"));

  if (currentWeather) {
    updateWeatherAdvice(currentWeather);
  }
}

async function loadLanguage(code) {
  const language = LANGUAGE_LIST.find(item => item.code === code);

  if (!language) return false;

  try {
    const response = await fetch(`./languages/${language.file}`);

    if (!response.ok) {
      throw new Error(`Could not load ${language.file}`);
    }

    const newTranslations = await response.json();

    if (!newTranslations.heading) {
      throw new Error("The translation file is missing required keys.");
    }

    if (code === DEFAULT_LANGUAGE) {
      englishFallback = newTranslations;
    }

    translations = newTranslations;
    currentLanguage = code;

    localStorage.setItem(LANGUAGE_STORAGE_KEY, code);

    document.documentElement.lang = code;
    document.documentElement.dir =
      ["ar", "he", "fa", "ur"].includes(code.split("-")[0])
        ? "rtl"
        : "ltr";

    applyTranslations();

    return true;

  } catch (error) {
    console.error("Language error:", error);
    $("statusMessage").textContent =
      `Could not load ${language.native}. Check ${language.file}.`;
    return false;
  }
}

$("languageSelect").addEventListener("change", async () => {
  const selectedCode = $("languageSelect").value;

  if (!selectedCode) return;

  const success = await loadLanguage(selectedCode);

  if (!success) {
    $("languageSelect").value = currentLanguage;
  } else {
    $("languageSearch").value = "";
    buildLanguageList();
  }
});

$("languageSearch").addEventListener("input", event => {
  buildLanguageList(event.target.value);
});

// ==========================================
// 2. WEATHER DESCRIPTIONS
// ==========================================

function weatherDescription(code) {
  const descriptions = {
    0: "sunny",
    1: "mainlyClear",
    2: "partlyCloudy",
    3: "overcast",
    45: "fog",
    48: "fog",
    51: "drizzle",
    53: "drizzle",
    55: "drizzle",
    61: "rain",
    63: "rain",
    65: "rain",
    71: "snow",
    73: "snow",
    75: "snow",
    80: "showers",
    81: "showers",
    82: "showers",
    95: "thunderstorm",
    96: "thunderstorm",
    99: "thunderstorm"
  };

  return t(descriptions[code] || "unknown");
}

function weatherEmoji(code) {
  if (code === 0) return "☀️";
  if ([1, 2].includes(code)) return "🌤️";
  if (code === 3) return "☁️";
  if ([45, 48].includes(code)) return "🌫️";
  if (code >= 51 && code <= 67) return "🌧️";
  if (code >= 71 && code <= 77) return "❄️";
  if (code >= 80 && code <= 82) return "🌦️";
  if (code >= 95) return "⛈️";
  return "🌤️";
}

// ==========================================
// 3. LOCATION NAME
// ==========================================

async function getLocationName(latitude, longitude) {
  try {
    const url = new URL(
      "https://api.bigdatacloud.net/data/reverse-geocode-client"
    );

    url.search = new URLSearchParams({
      latitude,
      longitude,
      localityLanguage: "en"
    });

    const response = await fetch(url);

    if (!response.ok) throw new Error("Location lookup failed");

    const place = await response.json();

    const locality =
      place.locality ||
      place.city ||
      place.localityInfo?.administrative?.[0]?.name;

    const state = place.principalSubdivision;
    const country = place.countryName;

    const parts = [...new Set([locality, state, country].filter(Boolean))];

    return parts.length ? parts.join(", ") : "Location found";

  } catch (error) {
    console.error("Location name error:", error);
    return "Location found";
  }
}

// ==========================================
// 4. WEATHER DISPLAY
// ==========================================

function displayWeather(data) {
  currentWeather = data;

  const current = data.current;

  $("temperature").textContent =
    `${Math.round(current.temperature_2m)}°`;

  $("feelsLike").textContent =
    `${Math.round(current.apparent_temperature)}°`;

  $("weatherDescription").textContent =
    weatherDescription(current.weather_code);

  $("weatherIcon").textContent =
    weatherEmoji(current.weather_code);

  $("humidity").textContent =
    `${current.relative_humidity_2m}%`;

  $("windSpeed").textContent =
    `${Math.round(current.wind_speed_10m)} km/h`;

  const now = new Date();

  const index = data.hourly.time.findIndex(
    time => new Date(time) >= now
  );

  const safeIndex = Math.max(0, index);

  $("rainChance").textContent =
    `${data.hourly.precipitation_probability[safeIndex] ?? 0}%`;

  $("weatherUpdated").textContent =
    `${t("updated")}: ${now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    })}`;

  displayHourlyForecast(data, safeIndex);
  updateWeatherAdvice(data);
}

function displayHourlyForecast(data, startIndex) {
  const container = $("hourlyForecast");
  container.innerHTML = "";

  for (
    let i = startIndex;
    i < Math.min(data.hourly.time.length, startIndex + 8);
    i++
  ) {
    const item = document.createElement("div");
    item.className = "hour-item";

    const time = new Date(data.hourly.time[i]).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit"
    });

    const icon = document.createElement("span");
    icon.textContent = weatherEmoji(data.hourly.weather_code[i]);

    const timeText = document.createElement("p");
    timeText.textContent = time;

    const temperature = document.createElement("strong");
    temperature.textContent =
      `${Math.round(data.hourly.temperature_2m[i])}°`;

    const rain = document.createElement("p");
    rain.textContent =
      `${t("rainLabel")}: ${data.hourly.precipitation_probability[i] ?? 0}%`;

    item.append(timeText, icon, temperature, rain);
    container.appendChild(item);
  }
}

// ==========================================
// 5. CLEAR WEATHER ADVICE
// ==========================================

function updateWeatherAdvice(data) {
  const current = data.current;
  const now = new Date();

  const futureHours = data.hourly.time
    .map((time, index) => ({
      time: new Date(time),
      rain: data.hourly.precipitation_probability[index] ?? 0,
      temperature: data.hourly.temperature_2m[index],
      wind: data.hourly.wind_speed_10m?.[index] ?? current.wind_speed_10m,
      code: data.hourly.weather_code[index]
    }))
    .filter(item => item.time > now)
    .slice(0, 12);

  // WHAT SHOULD I BRING?

  const highRain = futureHours.some(item => item.rain >= 40);
  const hotWeather = current.temperature_2m >= 30;
  const strongWind = current.wind_speed_10m >= 25;
  const coldWeather = current.temperature_2m <= 23;

  let bringKey = "bringNormal";

  if (highRain) {
    bringKey = "bringUmbrella";
  } else if (hotWeather && [0, 1, 2].includes(current.weather_code)) {
    bringKey = "bringSun";
  } else if (
    strongWind ||
    coldWeather ||
    [2, 3, 45, 48].includes(current.weather_code)
  ) {
    bringKey = "bringLight";
  }

  $("bringAdvice").textContent = t(bringKey);

  // BEST RETURN TIME

  const suitableHours = futureHours.filter(
    item => item.rain <= 30
  );

  if (suitableHours.length > 0) {
    const bestHour = suitableHours.reduce((best, item) =>
      item.rain < best.rain ? item : best
    );

    const timeText = bestHour.time.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit"
    });

    $("returnAdvice").textContent =
      t("returnDry").replace("{time}", timeText) +
      ` (${bestHour.rain}% rain chance)`;

  } else {
    $("returnAdvice").textContent = t("returnRain");
  }
}

// ==========================================
// 6. GET WEATHER DATA
// ==========================================

async function getWeather(latitude, longitude) {
  $("statusMessage").textContent = t("loadingWeather");

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");

    url.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current:
        "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
      hourly:
        "temperature_2m,precipitation_probability,weather_code,wind_speed_10m",
      timezone: "auto",
      forecast_days: "2"
    });

    const response = await fetch(url);

    if (!response.ok) throw new Error("Weather request failed");

    const data = await response.json();

    displayWeather(data);

    $("statusMessage").textContent = "";

  } catch (error) {
    console.error("Weather error:", error);
    $("statusMessage").textContent = t("weatherError");
  }
}

// ==========================================
// 7. SEARCH FOR A CITY
// ==========================================

async function searchCity() {
  const city = $("cityInput").value.trim();

  if (!city) return;

  $("statusMessage").textContent = t("searching");

  try {
    const url = new URL(
      "https://geocoding-api.open-meteo.com/v1/search"
    );

    url.search = new URLSearchParams({
      name: city,
      count: "1",
      language: "en",
      format: "json"
    });

    const response = await fetch(url);
    const result = await response.json();

    if (!result.results?.length) {
      throw new Error("City not found");
    }

    const place = result.results[0];

    const placeName = [
      place.name,
      place.admin1,
      place.country
    ].filter(Boolean);

    $("locationName").textContent =
      [...new Set(placeName)].join(", ");

    currentLocation = {
      latitude: place.latitude,
      longitude: place.longitude
    };

    await getWeather(place.latitude, place.longitude);

  } catch (error) {
    console.error(error);
    $("statusMessage").textContent = t("cityNotFound");
  }
}

// ==========================================
// 8. AUTOMATIC LOCATION DETECTION
// ==========================================

function detectLocation() {
  if (!navigator.geolocation) {
    $("statusMessage").textContent = t("locationError");
    return;
  }

  $("statusMessage").textContent = t("loading");

  navigator.geolocation.getCurrentPosition(
    async position => {
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      currentLocation = { latitude, longitude };

      const name = await getLocationName(latitude, longitude);
      $("locationName").textContent = name;

      await getWeather(latitude, longitude);
      $("statusMessage").textContent = t("locationFound");
    },

    error => {
      console.error("Location error:", error);
      $("statusMessage").textContent = t("locationError");
    },

    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 300000
    }
  );
}

// ==========================================
// 9. BUTTON EVENTS
// ==========================================

$("searchButton").addEventListener("click", searchCity);

$("cityInput").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    searchCity();
  }
});

$("detectButton").addEventListener("click", detectLocation);

// ==========================================
// 10. START WEBSITE
// ==========================================

async function startApp() {
  // Load English first for translation fallback.
  await loadLanguage(DEFAULT_LANGUAGE);

  const savedLanguage =
    localStorage.getItem(LANGUAGE_STORAGE_KEY) || DEFAULT_LANGUAGE;

  if (savedLanguage !== DEFAULT_LANGUAGE) {
    await loadLanguage(savedLanguage);
  }

  buildLanguageList();

  $("languageSelect").value = currentLanguage;

  detectLocation();
}

startApp();
