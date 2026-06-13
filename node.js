const statusEl = document.getElementById('status');
const weatherContent = document.getElementById('weatherContent');
const locBtn = document.getElementById('locBtn');
const searchBtn = document.getElementById('searchBtn');
const cityInput = document.getElementById('cityInput');
const celsiusBtn = document.getElementById('celsiusBtn');
const fahrenheitBtn = document.getElementById('fahrenheitBtn');

const locationName = document.getElementById('locationName');
const locationSub = document.getElementById('locationSub');
const weatherIcon = document.getElementById('weatherIcon');
const tempValue = document.getElementById('tempValue');
const conditionText = document.getElementById('conditionText');
const feelsLike = document.getElementById('feelsLike');
const humidityValue = document.getElementById('humidityValue');
const windValue = document.getElementById('windValue');
const pressureValue = document.getElementById('pressureValue');
const precipValue = document.getElementById('precipValue');
const updatedAt = document.getElementById('updatedAt');

let currentUnit = 'celsius';
let lastWeatherData = null;

const weatherCodeMap = {
  0: { text: 'Clear sky', icon: '☀️' },
  1: { text: 'Mainly clear', icon: '🌤️' },
  2: { text: 'Partly cloudy', icon: '⛅' },
  3: { text: 'Overcast', icon: '☁️' },
  45: { text: 'Fog', icon: '🌫️' },
  48: { text: 'Freezing fog', icon: '🌫️' },
  51: { text: 'Light drizzle', icon: '🌦️' },
  53: { text: 'Drizzle', icon: '🌦️' },
  55: { text: 'Dense drizzle', icon: '🌦️' },
  56: { text: 'Light freezing drizzle', icon: '🌧️' },
  57: { text: 'Freezing drizzle', icon: '🌧️' },
  61: { text: 'Light rain', icon: '🌧️' },
  63: { text: 'Rain', icon: '🌧️' },
  65: { text: 'Heavy rain', icon: '🌧️' },
  66: { text: 'Freezing rain', icon: '🌧️' },
  67: { text: 'Heavy freezing rain', icon: '🌧️' },
  71: { text: 'Light snow', icon: '🌨️' },
  73: { text: 'Snow', icon: '🌨️' },
  75: { text: 'Heavy snow', icon: '❄️' },
  77: { text: 'Snow grains', icon: '❄️' },
  80: { text: 'Light showers', icon: '🌦️' },
  81: { text: 'Showers', icon: '🌦️' },
  82: { text: 'Violent showers', icon: '⛈️' },
  85: { text: 'Snow showers', icon: '🌨️' },
  86: { text: 'Heavy snow showers', icon: '🌨️' },
  95: { text: 'Thunderstorm', icon: '⛈️' },
  96: { text: 'Thunderstorm with hail', icon: '⛈️' },
  99: { text: 'Severe thunderstorm with hail', icon: '⛈️' }
};

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle('error', isError);
}

function showWeather() {
  weatherContent.classList.add('active');
}

function hideWeather() {
  weatherContent.classList.remove('active');
}

function setLoading(isLoading) {
  locBtn.disabled = isLoading;
  searchBtn.disabled = isLoading;
}

async function fetchWeatherByCoords(lat, lon, label, sublabel) {
  setLoading(true);
  try {
    setStatus('Loading weather data...');
    hideWeather();

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m&temperature_unit=celsius&wind_speed_unit=kmh&precipitation_unit=mm`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Weather API returned status ${res.status}`);
    const data = await res.json();

    if (!data.current) throw new Error('Unexpected response format from weather API');

    lastWeatherData = data;
    renderWeather(data, label, sublabel);
    setStatus('');
    showWeather();
  } catch (err) {
    console.error('Weather fetch error:', err);
    setStatus(
      'Could not load weather data.\n' +
      'Error: ' + err.message + '\n' +
      'Check your internet connection, or open the browser console (F12) for details.',
      true
    );
    hideWeather();
  } finally {
    setLoading(false);
  }
}

async function fetchWeatherByCity(city) {
  setLoading(true);
  try {
    setStatus('Looking up location...');
    hideWeather();

    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) throw new Error(`Geocoding API returned status ${geoRes.status}`);
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      setStatus(`No location found for "${city}". Try a different name or spelling.`, true);
      setLoading(false);
      return;
    }

    const place = geoData.results[0];
    const label = place.name;
    const subParts = [place.admin1, place.country].filter(Boolean);
    const sublabel = subParts.join(', ');

    await fetchWeatherByCoords(place.latitude, place.longitude, label, sublabel);
  } catch (err) {
    console.error('Geocoding fetch error:', err);
    setStatus(
      'Could not look up that city.\n' +
      'Error: ' + err.message + '\n' +
      'Check your internet connection, or open the browser console (F12) for details.',
      true
    );
    hideWeather();
  } finally {
    setLoading(false);
  }
}

function renderWeather(data, label, sublabel) {
  const current = data.current;
  const weatherInfo = weatherCodeMap[current.weather_code] || { text: 'Unknown', icon: '🌡️' };

  locationName.textContent = label || 'Your location';
  locationSub.textContent = sublabel || '';

  weatherIcon.textContent = weatherInfo.icon;
  conditionText.textContent = weatherInfo.text;

  humidityValue.textContent = `${Math.round(current.relative_humidity_2m)}%`;
  pressureValue.textContent = `${Math.round(current.surface_pressure)} hPa`;
  precipValue.textContent = `${current.precipitation.toFixed(1)} mm`;

  updateTemperatureDisplay();
  updateWindDisplay();

  const now = new Date();
  updatedAt.textContent = `Updated ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function updateTemperatureDisplay() {
  if (!lastWeatherData) return;
  const current = lastWeatherData.current;
  let temp = current.temperature_2m;
  let feels = current.apparent_temperature;
  let unitLabel = '°C';

  if (currentUnit === 'fahrenheit') {
    temp = (temp * 9 / 5) + 32;
    feels = (feels * 9 / 5) + 32;
    unitLabel = '°F';
  }

  tempValue.textContent = `${Math.round(temp)}${unitLabel}`;
  feelsLike.textContent = `Feels like ${Math.round(feels)}${unitLabel}`;
}

function updateWindDisplay() {
  if (!lastWeatherData) return;
  const windKmh = lastWeatherData.current.wind_speed_10m;

  if (currentUnit === 'fahrenheit') {
    const mph = windKmh * 0.621371;
    windValue.textContent = `${Math.round(mph)} mph`;
  } else {
    windValue.textContent = `${Math.round(windKmh)} km/h`;
  }
}

celsiusBtn.addEventListener('click', () => {
  currentUnit = 'celsius';
  celsiusBtn.classList.add('active');
  fahrenheitBtn.classList.remove('active');
  updateTemperatureDisplay();
  updateWindDisplay();
});

fahrenheitBtn.addEventListener('click', () => {
  currentUnit = 'fahrenheit';
  fahrenheitBtn.classList.add('active');
  celsiusBtn.classList.remove('active');
  updateTemperatureDisplay();
  updateWindDisplay();
});

locBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    setStatus('Geolocation is not supported by your browser.', true);
    return;
  }

  setStatus('Getting your location... (your browser may ask for permission)');

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      fetchWeatherByCoords(latitude, longitude, 'Your location', `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`);
    },
    (error) => {
      console.error('Geolocation error:', error);
      let msg = 'Could not get your location.';
      if (error.code === error.PERMISSION_DENIED) {
        msg += ' You denied location access — please allow it in your browser settings, or search a city instead.';
      } else if (error.code === error.TIMEOUT) {
        msg += ' The request timed out. Please try again or search a city.';
      } else {
        msg += ' ' + error.message + ' Please search a city instead.';
      }
      setStatus(msg, true);
    },
    { timeout: 10000 }
  );
});

searchBtn.addEventListener('click', () => {
  const city = cityInput.value.trim();
  if (!city) {
    setStatus('Please enter a city name.', true);
    return;
  }
  fetchWeatherByCity(city);
});

cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    searchBtn.click();
  }
});