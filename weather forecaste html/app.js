/**
 * Skyline Weather Dashboard
 * Core JavaScript Logic
 */

// --- GLOBAL APPLICATION STATE ---
let appState = {
    unit: 'celsius', // 'celsius' or 'fahrenheit'
    currentLocation: {
        name: 'London',
        country: 'United Kingdom',
        latitude: 51.5085,
        longitude: -0.1257,
        admin1: 'England'
    },
    weatherData: null,
    favorites: [],
    searchDebounceTimer: null
};

// --- DEFAULT FAVORITES IF LOCAL STORAGE IS EMPTY ---
const DEFAULT_FAVORITES = [
    { name: 'London', country: 'United Kingdom', latitude: 51.5085, longitude: -0.1257, admin1: 'England' },
    { name: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.0060, admin1: 'New York' },
    { name: 'Tokyo', country: 'Japan', latitude: 35.6895, longitude: 139.6917, admin1: 'Tokyo' },
    { name: 'Paris', country: 'France', latitude: 48.8566, longitude: 2.3522, admin1: 'Île-de-France' }
];

// --- WMO WEATHER CODES MAPPER ---
// Maps weather_code to UI text description, Lucide icon, and background class
const WEATHER_CODES = {
    0: { desc: 'Clear Sky', icon: 'sun', iconNight: 'moon', theme: 'weather-clear-day', themeNight: 'weather-clear-night' },
    1: { desc: 'Mainly Clear', icon: 'cloud-sun', iconNight: 'cloud-moon', theme: 'weather-clear-day', themeNight: 'weather-clear-night' },
    2: { desc: 'Partly Cloudy', icon: 'cloud-sun', iconNight: 'cloud-moon', theme: 'weather-cloudy', themeNight: 'weather-cloudy' },
    3: { desc: 'Overcast', icon: 'cloudy', iconNight: 'cloudy', theme: 'weather-cloudy', themeNight: 'weather-cloudy' },
    45: { desc: 'Foggy', icon: 'cloud-fog', iconNight: 'cloud-fog', theme: 'weather-cloudy', themeNight: 'weather-cloudy' },
    48: { desc: 'Depositing Rime Fog', icon: 'cloud-fog', iconNight: 'cloud-fog', theme: 'weather-cloudy', themeNight: 'weather-cloudy' },
    51: { desc: 'Light Drizzle', icon: 'cloud-drizzle', iconNight: 'cloud-drizzle', theme: 'weather-rainy', themeNight: 'weather-rainy' },
    53: { desc: 'Moderate Drizzle', icon: 'cloud-drizzle', iconNight: 'cloud-drizzle', theme: 'weather-rainy', themeNight: 'weather-rainy' },
    55: { desc: 'Dense Drizzle', icon: 'cloud-drizzle', iconNight: 'cloud-drizzle', theme: 'weather-rainy', themeNight: 'weather-rainy' },
    56: { desc: 'Light Freezing Drizzle', icon: 'cloud-snow', iconNight: 'cloud-snow', theme: 'weather-snowy', themeNight: 'weather-snowy' },
    57: { desc: 'Dense Freezing Drizzle', icon: 'cloud-snow', iconNight: 'cloud-snow', theme: 'weather-snowy', themeNight: 'weather-snowy' },
    61: { desc: 'Slight Rain', icon: 'cloud-rain', iconNight: 'cloud-rain', theme: 'weather-rainy', themeNight: 'weather-rainy' },
    63: { desc: 'Moderate Rain', icon: 'cloud-rain', iconNight: 'cloud-rain', theme: 'weather-rainy', themeNight: 'weather-rainy' },
    65: { desc: 'Heavy Rain', icon: 'cloud-showers-heavy', iconNight: 'cloud-showers-heavy', theme: 'weather-rainy', themeNight: 'weather-rainy' },
    66: { desc: 'Light Freezing Rain', icon: 'cloud-snow', iconNight: 'cloud-snow', theme: 'weather-snowy', themeNight: 'weather-snowy' },
    67: { desc: 'Heavy Freezing Rain', icon: 'cloud-snow', iconNight: 'cloud-snow', theme: 'weather-snowy', themeNight: 'weather-snowy' },
    71: { desc: 'Slight Snowfall', icon: 'snowflake', iconNight: 'snowflake', theme: 'weather-snowy', themeNight: 'weather-snowy' },
    73: { desc: 'Moderate Snowfall', icon: 'snowflake', iconNight: 'snowflake', theme: 'weather-snowy', themeNight: 'weather-snowy' },
    75: { desc: 'Heavy Snowfall', icon: 'snowflake', iconNight: 'snowflake', theme: 'weather-snowy', themeNight: 'weather-snowy' },
    77: { desc: 'Snow Grains', icon: 'snowflake', iconNight: 'snowflake', theme: 'weather-snowy', themeNight: 'weather-snowy' },
    80: { desc: 'Slight Rain Showers', icon: 'cloud-rain', iconNight: 'cloud-rain', theme: 'weather-rainy', themeNight: 'weather-rainy' },
    81: { desc: 'Moderate Rain Showers', icon: 'cloud-showers-heavy', iconNight: 'cloud-showers-heavy', theme: 'weather-rainy', themeNight: 'weather-rainy' },
    82: { desc: 'Violent Rain Showers', icon: 'cloud-showers-heavy', iconNight: 'cloud-showers-heavy', theme: 'weather-rainy', themeNight: 'weather-rainy' },
    85: { desc: 'Slight Snow Showers', icon: 'cloud-snow', iconNight: 'cloud-snow', theme: 'weather-snowy', themeNight: 'weather-snowy' },
    86: { desc: 'Heavy Snow Showers', icon: 'cloud-snow', iconNight: 'cloud-snow', theme: 'weather-snowy', themeNight: 'weather-snowy' },
    95: { desc: 'Thunderstorm', icon: 'cloud-lightning', iconNight: 'cloud-lightning', theme: 'weather-stormy', themeNight: 'weather-stormy' },
    96: { desc: 'Thunderstorm with Hail', icon: 'cloud-lightning', iconNight: 'cloud-lightning', theme: 'weather-stormy', themeNight: 'weather-stormy' },
    99: { desc: 'Severe Thunderstorm with Hail', icon: 'cloud-lightning', iconNight: 'cloud-lightning', theme: 'weather-stormy', themeNight: 'weather-stormy' }
};

// --- DOM ELEMENTS ---
const elements = {
    body: document.body,
    citySearchInput: document.getElementById('citySearchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    searchSuggestions: document.getElementById('searchSuggestions'),
    unitMetricBtn: document.getElementById('unitMetricBtn'),
    unitImperialBtn: document.getElementById('unitImperialBtn'),
    savedCitiesToggle: document.getElementById('savedCitiesToggle'),
    favoritesPanel: document.getElementById('favoritesPanel'),
    closeFavoritesBtn: document.getElementById('closeFavoritesBtn'),
    favoritesList: document.getElementById('favoritesList'),
    quickChipsContainer: document.getElementById('quickChipsContainer'),
    errorAlert: document.getElementById('errorAlert'),
    errorMessage: document.getElementById('errorMessage'),
    closeErrorBtn: document.getElementById('closeErrorBtn'),
    
    // Hero Current Weather Details
    currentLocationName: document.getElementById('currentLocationName'),
    currentCountry: document.getElementById('currentCountry'),
    currentDateTime: document.getElementById('currentDateTime'),
    bookmarkCityBtn: document.getElementById('bookmarkCityBtn'),
    bookmarkIcon: document.getElementById('bookmarkIcon'),
    weatherHeroIcon: document.getElementById('weatherHeroIcon'),
    weatherHeroAnimation: document.getElementById('weatherHeroAnimation'),
    currentTemp: document.getElementById('currentTemp'),
    weatherConditionText: document.getElementById('weatherConditionText'),
    currentMinTemp: document.getElementById('currentMinTemp'),
    currentMaxTemp: document.getElementById('currentMaxTemp'),
    currentFeelsLike: document.getElementById('currentFeelsLike'),
    weatherEffects: document.getElementById('weatherEffects'),
    
    // Mid section & details
    hourlyScrollContainer: document.getElementById('hourlyScrollContainer'),
    windSpeed: document.getElementById('windSpeed'),
    windSpeedUnit: document.getElementById('windSpeedUnit'),
    windArrowWrapper: document.getElementById('windArrowWrapper'),
    windDirectionDeg: document.getElementById('windDirectionDeg'),
    humidityValue: document.getElementById('humidityValue'),
    humidityProgress: document.getElementById('humidityProgress'),
    humidityQuality: document.getElementById('humidityQuality'),
    uvValue: document.getElementById('uvValue'),
    uvProgress: document.getElementById('uvProgress'),
    uvQuality: document.getElementById('uvQuality'),
    pressureValue: document.getElementById('pressureValue'),
    pressureQuality: document.getElementById('pressureQuality'),
    cloudCoverValue: document.getElementById('cloudCoverValue'),
    cloudCoverProgress: document.getElementById('cloudCoverProgress'),
    cloudCoverQuality: document.getElementById('cloudCoverQuality'),
    sunriseTime: document.getElementById('sunriseTime'),
    sunsetTime: document.getElementById('sunsetTime'),
    
    // Right section
    forecast7DayList: document.getElementById('forecast7DayList')
};

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    loadAppState();
    setupEventListeners();
    fetchWeatherData(appState.currentLocation);
});

// --- STATE MANAGEMENT (LOCAL STORAGE) ---
function loadAppState() {
    // Load favorites
    const savedFavs = localStorage.getItem('skyline_weather_favs');
    if (savedFavs) {
        appState.favorites = JSON.parse(savedFavs);
    } else {
        appState.favorites = [...DEFAULT_FAVORITES];
        saveFavorites();
    }
    
    // Load unit
    const savedUnit = localStorage.getItem('skyline_weather_unit');
    if (savedUnit) {
        appState.unit = savedUnit;
        updateUnitButtonsUI();
    }
    
    // Load last active city
    const savedActiveCity = localStorage.getItem('skyline_weather_active');
    if (savedActiveCity) {
        appState.currentLocation = JSON.parse(savedActiveCity);
    }
    
    renderFavoritesList();
    renderQuickChips();
}

function saveFavorites() {
    localStorage.setItem('skyline_weather_favs', JSON.stringify(appState.favorites));
}

function saveActiveCity() {
    localStorage.setItem('skyline_weather_active', JSON.stringify(appState.currentLocation));
}

function updateUnitButtonsUI() {
    if (appState.unit === 'celsius') {
        elements.unitMetricBtn.classList.add('active');
        elements.unitImperialBtn.classList.remove('active');
    } else {
        elements.unitMetricBtn.classList.remove('active');
        elements.unitImperialBtn.classList.add('active');
    }
}

// --- API ACTIONS ---

/**
 * Fetches coordinates for city search
 * @param {string} query City name
 */
async function searchCities(query) {
    if (!query || query.trim().length < 2) {
        elements.searchSuggestions.classList.add('hidden');
        return;
    }
    
    try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Search failed');
        
        const data = await res.json();
        renderSearchSuggestions(data.results || []);
    } catch (err) {
        console.error('Geocoding error:', err);
    }
}

/**
 * Fetches full weather forecast data
 * @param {object} loc Location details (name, country, lat, lon)
 */
async function fetchWeatherData(loc) {
    showError(null); // Clear previous errors
    
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m&hourly=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=auto`;
        
        const res = await fetch(url);
        if (!res.ok) throw new Error('Weather fetch failed');
        
        const data = await res.json();
        appState.weatherData = data;
        appState.currentLocation = loc;
        saveActiveCity();
        
        // Update UI
        renderDashboard();
        updateBookmarkButtonUI();
    } catch (err) {
        console.error(err);
        showError('Unable to connect to the weather service. Please check your internet connection and try again.');
    }
}

// --- RENDER METHODS ---

function renderDashboard() {
    const data = appState.weatherData;
    if (!data) return;
    
    const current = data.current;
    const isDay = current.is_day === 1;
    const weatherInfo = WEATHER_CODES[current.weather_code] || { desc: 'Unknown', icon: 'help-circle', theme: 'weather-clear-day' };
    
    // 1. Update Body Theme Class
    const activeTheme = isDay ? weatherInfo.theme : (weatherInfo.themeNight || weatherInfo.theme);
    elements.body.className = '';
    elements.body.classList.add(activeTheme);
    
    // 2. Render Hero Details
    elements.currentLocationName.textContent = appState.currentLocation.name;
    elements.currentCountry.textContent = appState.currentLocation.country + 
        (appState.currentLocation.admin1 ? `, ${appState.currentLocation.admin1}` : '');
    
    // Formatting date and time matching timezone
    const localTimeStr = data.current.time; // Format: "2026-07-02T22:00"
    const localDateObj = new Date(localTimeStr);
    const dateFormatted = localDateObj.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
    });
    const timeFormatted = localDateObj.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
    elements.currentDateTime.textContent = `${dateFormatted} | Local Time: ${timeFormatted}`;
    
    // Temperature and description updates
    const rawTemp = current.temperature_2m;
    const rawFeelsLike = current.apparent_temperature;
    elements.currentTemp.textContent = Math.round(convertTemp(rawTemp));
    elements.currentFeelsLike.textContent = Math.round(convertTemp(rawFeelsLike)) + '°' + (appState.unit === 'celsius' ? 'C' : 'F');
    elements.weatherConditionText.textContent = weatherInfo.desc;
    
    // Min Max temp ranges
    const rawMin = data.daily.temperature_2m_min[0];
    const rawMax = data.daily.temperature_2m_max[0];
    elements.currentMinTemp.textContent = Math.round(convertTemp(rawMin)) + '°';
    elements.currentMaxTemp.textContent = Math.round(convertTemp(rawMax)) + '°';
    
    // Set Weather Icon
    const iconName = isDay ? weatherInfo.icon : (weatherInfo.iconNight || weatherInfo.icon);
    elements.weatherHeroIcon.setAttribute('data-lucide', iconName);
    
    // 3. Render Particles / Animated Weather Elements
    createAmbientWeatherAnimation(activeTheme);
    
    // 4. Render Weather Details Grid
    // Wind Card
    const rawWindSpeed = current.wind_speed_10m; // km/h
    const convertedWind = convertWind(rawWindSpeed);
    elements.windSpeed.textContent = convertedWind.val.toFixed(1);
    elements.windSpeedUnit.textContent = convertedWind.unit;
    elements.windArrowWrapper.style.transform = `rotate(${current.wind_direction_10m}deg)`;
    elements.windDirectionDeg.textContent = `${getWindDirectionText(current.wind_direction_10m)} (${current.wind_direction_10m}°)`;
    
    // Humidity Card
    const hum = current.relative_humidity_2m;
    elements.humidityValue.textContent = hum;
    elements.humidityProgress.style.width = `${hum}%`;
    elements.humidityQuality.textContent = getHumidityComment(hum);
    
    // UV Card
    const uv = data.daily.uv_index_max[0];
    elements.uvValue.textContent = uv.toFixed(1);
    const uvPercent = Math.min((uv / 10) * 100, 100);
    elements.uvProgress.style.width = `${uvPercent}%`;
    elements.uvQuality.textContent = getUVComment(uv);
    
    // Pressure Card
    const pressure = Math.round(current.pressure_msl);
    elements.pressureValue.textContent = pressure;
    elements.pressureQuality.textContent = getPressureComment(pressure);
    
    // Cloud cover Card
    const cloudCover = current.cloud_cover;
    elements.cloudCoverValue.textContent = cloudCover;
    elements.cloudCoverProgress.style.width = `${cloudCover}%`;
    elements.cloudCoverQuality.textContent = getCloudCoverComment(cloudCover);
    
    // Suntimes Card
    const rawSunrise = data.daily.sunrise[0];
    const rawSunset = data.daily.sunset[0];
    elements.sunriseTime.textContent = formatSunTime(rawSunrise);
    elements.sunsetTime.textContent = formatSunTime(rawSunset);
    
    // 5. Render Hourly Timeline
    renderHourlyForecast(data.hourly, localDateObj);
    
    // 6. Render 7-Day List
    render7DayForecast(data.daily);
    
    // Refresh Icons (Lucide replacement)
    lucide.createIcons();
}

/**
 * Creates dynamic particles (rain drops, snow flakes, clouds, electric lightning) based on current theme
 */
function createAmbientWeatherAnimation(theme) {
    // Clear old elements
    elements.weatherHeroAnimation.innerHTML = '';
    elements.weatherEffects.innerHTML = '';
    
    if (theme === 'weather-clear-day') {
        const glow = document.createElement('div');
        glow.className = 'sun-glow';
        elements.weatherHeroAnimation.appendChild(glow);
    } else if (theme === 'weather-clear-night') {
        // We can add simple stars if we want, but keeping it clean
    } else if (theme === 'weather-cloudy') {
        const cloud1 = document.createElement('div');
        cloud1.className = 'cloud-float-1';
        const cloud2 = document.createElement('div');
        cloud2.className = 'cloud-float-2';
        elements.weatherHeroAnimation.appendChild(cloud1);
        elements.weatherHeroAnimation.appendChild(cloud2);
    } else if (theme === 'weather-rainy') {
        // Hero container rain
        for (let i = 0; i < 15; i++) {
            const drop = document.createElement('div');
            drop.className = 'rain-drop';
            drop.style.left = `${Math.random() * 100}%`;
            drop.style.top = `${Math.random() * -30}px`;
            drop.style.animationDelay = `${Math.random() * 1.5}s`;
            drop.style.animationDuration = `${0.6 + Math.random() * 0.6}s`;
            elements.weatherHeroAnimation.appendChild(drop);
        }
        // Body background rain
        for (let i = 0; i < 30; i++) {
            const drop = document.createElement('div');
            drop.className = 'rain-drop';
            drop.style.left = `${Math.random() * 100}vw`;
            drop.style.top = `${Math.random() * -20}px`;
            drop.style.animationDelay = `${Math.random() * 2}s`;
            drop.style.animationDuration = `${0.8 + Math.random() * 0.8}s`;
            drop.style.transform = `scale(${0.5 + Math.random() * 0.8})`;
            elements.weatherEffects.appendChild(drop);
        }
    } else if (theme === 'weather-snowy') {
        // Hero container snowflakes
        for (let i = 0; i < 12; i++) {
            const flake = document.createElement('div');
            flake.className = 'snow-flake';
            flake.style.width = flake.style.height = `${2 + Math.random() * 4}px`;
            flake.style.left = `${Math.random() * 100}%`;
            flake.style.top = `${Math.random() * -20}px`;
            flake.style.animationDelay = `${Math.random() * 3}s`;
            flake.style.animationDuration = `${2 + Math.random() * 2}s`;
            elements.weatherHeroAnimation.appendChild(flake);
        }
        // Background snowflakes
        for (let i = 0; i < 25; i++) {
            const flake = document.createElement('div');
            flake.className = 'snow-flake';
            flake.style.width = flake.style.height = `${3 + Math.random() * 5}px`;
            flake.style.left = `${Math.random() * 100}vw`;
            flake.style.top = `${Math.random() * -20}px`;
            flake.style.animationDelay = `${Math.random() * 4}s`;
            flake.style.animationDuration = `${3 + Math.random() * 3}s`;
            elements.weatherEffects.appendChild(flake);
        }
    } else if (theme === 'weather-stormy') {
        // Rain particles
        for (let i = 0; i < 15; i++) {
            const drop = document.createElement('div');
            drop.className = 'rain-drop';
            drop.style.left = `${Math.random() * 100}%`;
            drop.style.animationDelay = `${Math.random() * 1.5}s`;
            elements.weatherHeroAnimation.appendChild(drop);
        }
        // Thunder flash background
        const flash = document.createElement('div');
        flash.className = 'lightning-flash';
        elements.weatherEffects.appendChild(flash);
        
        // Trigger lightning flashes at random intervals
        const triggerLightning = () => {
            if (!document.body.classList.contains('weather-stormy')) return;
            flash.classList.add('flash-active');
            setTimeout(() => {
                flash.classList.remove('flash-active');
            }, 1500);
            
            // Schedule next lightning
            setTimeout(triggerLightning, 6000 + Math.random() * 12000);
        };
        setTimeout(triggerLightning, 4000);
    }
}

/**
 * Renders hourly scroll container (next 24 items starting from current hour)
 */
function renderHourlyForecast(hourlyData, currentLocalTime) {
    elements.hourlyScrollContainer.innerHTML = '';
    
    // Find index of closest hour to now in API times array
    const times = hourlyData.time;
    const nowTimeMs = currentLocalTime.getTime();
    
    let activeIdx = 0;
    let minDiff = Infinity;
    
    for (let i = 0; i < times.length; i++) {
        const itemTimeMs = new Date(times[i]).getTime();
        const diff = Math.abs(itemTimeMs - nowTimeMs);
        if (diff < minDiff) {
            minDiff = diff;
            activeIdx = i;
        }
    }
    
    // Render 24 hours of data starting from active index
    for (let i = 0; i < 24; i++) {
        const idx = activeIdx + i;
        if (idx >= times.length) break;
        
        const timeStr = times[idx];
        const dateObj = new Date(timeStr);
        const code = hourlyData.weather_code[idx];
        const weatherInfo = WEATHER_CODES[code] || { desc: 'Clear', icon: 'sun' };
        
        const isHourDay = dateObj.getHours() >= 6 && dateObj.getHours() < 20;
        const iconName = isHourDay ? weatherInfo.icon : (weatherInfo.iconNight || weatherInfo.icon);
        const temp = Math.round(convertTemp(hourlyData.temperature_2m[idx]));
        const precipProb = hourlyData.precipitation_probability ? hourlyData.precipitation_probability[idx] : 0;
        
        // Label format: "Now" for first item, "10 PM", "11 PM" etc.
        let timeLabel = '';
        if (i === 0) {
            timeLabel = 'Now';
        } else {
            timeLabel = dateObj.toLocaleTimeString('en-US', {
                hour: 'numeric',
                hour12: true
            });
        }
        
        const card = document.createElement('div');
        card.className = `hourly-item ${i === 0 ? 'now-item' : ''}`;
        
        card.innerHTML = `
            <span class="hourly-time">${timeLabel}</span>
            <i data-lucide="${iconName}" class="hourly-icon"></i>
            <span class="hourly-temp">${temp}°</span>
            ${precipProb > 10 ? `
                <span class="hourly-precip" title="Precipitation Probability">
                    <i data-lucide="droplet" style="width: 8px; height: 8px;"></i>${precipProb}%
                </span>
            ` : ''}
        `;
        
        elements.hourlyScrollContainer.appendChild(card);
    }
}

/**
 * Renders 7 day daily forecast rows
 */
function render7DayForecast(dailyData) {
    elements.forecast7DayList.innerHTML = '';
    
    // We want to calculate the global min and max over the next 7 days 
    // to render the relative temp range slider bar properly.
    const globalMin = Math.min(...dailyData.temperature_2m_min);
    const globalMax = Math.max(...dailyData.temperature_2m_max);
    const globalRange = globalMax - globalMin;
    
    for (let i = 0; i < 7; i++) {
        const timeStr = dailyData.time[i];
        const dateObj = new Date(timeStr);
        
        // Day Label
        let dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
        if (i === 0) dayName = 'Today';
        
        const dayDate = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        const code = dailyData.weather_code[i];
        const weatherInfo = WEATHER_CODES[code] || { desc: 'Clear', icon: 'sun' };
        
        const minTemp = dailyData.temperature_2m_min[i];
        const maxTemp = dailyData.temperature_2m_max[i];
        
        const minValDisp = Math.round(convertTemp(minTemp));
        const maxValDisp = Math.round(convertTemp(maxTemp));
        
        // Calculate relative position percentages for visual slider bars
        const leftPercent = globalRange > 0 ? ((minTemp - globalMin) / globalRange) * 100 : 0;
        const widthPercent = globalRange > 0 ? ((maxTemp - minTemp) / globalRange) * 100 : 100;
        
        const row = document.createElement('div');
        row.className = 'forecast-day-row';
        row.innerHTML = `
            <div class="forecast-date">
                <span class="day-name">${dayName}</span>
                <span class="day-date">${dayDate}</span>
            </div>
            <i data-lucide="${weatherInfo.icon}" class="forecast-icon" title="${weatherInfo.desc}"></i>
            <div class="forecast-temp-slider">
                <div class="slider-track">
                    <div class="slider-fill" style="left: ${leftPercent}%; width: ${widthPercent}%;"></div>
                </div>
            </div>
            <div class="forecast-temps">
                <span class="temp-min">${minValDisp}°</span>
                <span class="temp-max">${maxValDisp}°</span>
            </div>
        `;
        
        elements.forecast7DayList.appendChild(row);
    }
}

/**
 * Populates geocoding list elements into the search suggestion droplist
 */
function renderSearchSuggestions(results) {
    elements.searchSuggestions.innerHTML = '';
    
    if (results.length === 0) {
        const item = document.createElement('div');
        item.className = 'suggestion-no-results';
        item.textContent = 'No matching cities found';
        elements.searchSuggestions.appendChild(item);
        elements.searchSuggestions.classList.remove('hidden');
        return;
    }
    
    results.forEach(city => {
        const item = document.createElement('div');
        item.className = 'suggestion-item';
        
        const adminStr = city.admin1 ? city.admin1 : '';
        
        item.innerHTML = `
            <div class="suggestion-main">
                <span class="suggestion-name">${city.name}</span>
                <span class="suggestion-admin">${adminStr ? `${adminStr}, ` : ''}${city.country}</span>
            </div>
            <span class="suggestion-country">${city.country_code}</span>
        `;
        
        item.addEventListener('click', () => {
            const selectedLocation = {
                name: city.name,
                country: city.country,
                latitude: city.latitude,
                longitude: city.longitude,
                admin1: city.admin1
            };
            
            elements.citySearchInput.value = '';
            elements.clearSearchBtn.style.display = 'none';
            elements.searchSuggestions.classList.add('hidden');
            
            fetchWeatherData(selectedLocation);
        });
        
        elements.searchSuggestions.appendChild(item);
    });
    
    elements.searchSuggestions.classList.remove('hidden');
}

/**
 * Populates saved favorites menu panel drawer
 */
function renderFavoritesList() {
    elements.favoritesList.innerHTML = '';
    
    if (appState.favorites.length === 0) {
        elements.favoritesList.innerHTML = '<p class="empty-state">No saved locations yet.</p>';
        return;
    }
    
    appState.favorites.forEach(city => {
        const div = document.createElement('div');
        div.className = 'fav-item';
        
        div.innerHTML = `
            <div class="fav-info">
                <span class="fav-name">${city.name}</span>
                <span class="fav-country">${city.country}${city.admin1 ? `, ${city.admin1}` : ''}</span>
            </div>
            <div class="fav-meta">
                <button class="remove-fav-btn" title="Remove Location" aria-label="Remove favorite">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;
        
        // Remove button action
        div.querySelector('.remove-fav-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            removeFavorite(city);
        });
        
        // Load weather on clicking saved city
        div.addEventListener('click', () => {
            elements.favoritesPanel.classList.add('hidden');
            fetchWeatherData(city);
        });
        
        elements.favoritesList.appendChild(div);
    });
    
    lucide.createIcons();
}

/**
 * Render quick chips representing top favorites for fast access
 */
function renderQuickChips() {
    elements.quickChipsContainer.innerHTML = '';
    
    // Grab first 4 favorites or use DEFAULT_FAVORITES if list is empty
    const chipsToRender = appState.favorites.length > 0 ? appState.favorites.slice(0, 4) : DEFAULT_FAVORITES.slice(0, 4);
    
    chipsToRender.forEach(city => {
        const chip = document.createElement('button');
        chip.className = 'chip';
        
        // Check if chip matches active city coordinates closely
        const isActive = Math.abs(appState.currentLocation.latitude - city.latitude) < 0.01 && 
                         Math.abs(appState.currentLocation.longitude - city.longitude) < 0.01;
        
        if (isActive) {
            chip.classList.add('active');
        }
        
        chip.innerHTML = `
            <i data-lucide="map-pin"></i>
            <span>${city.name}</span>
        `;
        
        chip.addEventListener('click', () => {
            fetchWeatherData(city);
        });
        
        elements.quickChipsContainer.appendChild(chip);
    });
    
    lucide.createIcons();
}

function updateBookmarkButtonUI() {
    const isSaved = appState.favorites.some(city => 
        Math.abs(city.latitude - appState.currentLocation.latitude) < 0.01 && 
        Math.abs(city.longitude - appState.currentLocation.longitude) < 0.01
    );
    
    if (isSaved) {
        elements.bookmarkIcon.setAttribute('data-lucide', 'bookmark-check');
        elements.bookmarkCityBtn.classList.add('active');
    } else {
        elements.bookmarkIcon.setAttribute('data-lucide', 'bookmark-plus');
        elements.bookmarkCityBtn.classList.remove('active');
    }
    
    lucide.createIcons();
}

// --- CONTROLS AND HELPER METHODS ---

function toggleFavorite() {
    const isSavedIdx = appState.favorites.findIndex(city => 
        Math.abs(city.latitude - appState.currentLocation.latitude) < 0.01 && 
        Math.abs(city.longitude - appState.currentLocation.longitude) < 0.01
    );
    
    if (isSavedIdx >= 0) {
        // Remove from list
        appState.favorites.splice(isSavedIdx, 1);
    } else {
        // Add current location to list
        appState.favorites.push({ ...appState.currentLocation });
    }
    
    saveFavorites();
    renderFavoritesList();
    renderQuickChips();
    updateBookmarkButtonUI();
}

function removeFavorite(cityToRemove) {
    appState.favorites = appState.favorites.filter(city => 
        !(Math.abs(city.latitude - cityToRemove.latitude) < 0.01 && 
          Math.abs(city.longitude - cityToRemove.longitude) < 0.01)
    );
    
    saveFavorites();
    renderFavoritesList();
    renderQuickChips();
    updateBookmarkButtonUI();
}

function convertTemp(celsius) {
    if (appState.unit === 'fahrenheit') {
        return (celsius * 9) / 5 + 32;
    }
    return celsius;
}

function convertWind(kmh) {
    if (appState.unit === 'fahrenheit') {
        // Convert to mph
        return { val: kmh * 0.621371, unit: 'mph' };
    }
    return { val: kmh, unit: 'km/h' };
}

function getWindDirectionText(deg) {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const val = Math.floor((deg / 22.5) + 0.5);
    return directions[val % 16];
}

function getHumidityComment(h) {
    if (h < 30) return 'Dry air, drink water';
    if (h <= 60) return 'Optimal comfort range';
    if (h <= 80) return 'Slightly sticky air';
    return 'Very humid/damp';
}

function getUVComment(uv) {
    if (uv <= 2) return 'Low, safe conditions';
    if (uv <= 5) return 'Moderate, use sunscreen';
    if (uv <= 7) return 'High exposure warning';
    if (uv <= 10) return 'Very high, avoid sun';
    return 'Extreme, seek shade';
}

function getPressureComment(p) {
    if (p < 1009) return 'Low pressure (Rainy/Storm)';
    if (p <= 1020) return 'Normal standard pressure';
    return 'High pressure (Clear skies)';
}

function getCloudCoverComment(cc) {
    if (cc < 10) return 'Completely clear sky';
    if (cc <= 30) return 'Mostly sunny conditions';
    if (cc <= 70) return 'Partly cloudy sky';
    return 'Overcast / high cover';
}

function formatSunTime(isoString) {
    if (!isoString) return '--:--';
    const date = new Date(isoString);
    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function showError(msg) {
    if (msg) {
        elements.errorMessage.textContent = msg;
        elements.errorAlert.classList.remove('hidden');
    } else {
        elements.errorAlert.classList.add('hidden');
    }
}

// --- EVENT LISTENERS ---
function setupEventListeners() {
    // Search Autocomplete Events
    elements.citySearchInput.addEventListener('input', (e) => {
        const val = e.target.value;
        if (val.trim().length > 0) {
            elements.clearSearchBtn.style.display = 'flex';
        } else {
            elements.clearSearchBtn.style.display = 'none';
        }
        
        clearTimeout(appState.searchDebounceTimer);
        appState.searchDebounceTimer = setTimeout(() => {
            searchCities(val);
        }, 300);
    });
    
    elements.clearSearchBtn.addEventListener('click', () => {
        elements.citySearchInput.value = '';
        elements.clearSearchBtn.style.display = 'none';
        elements.searchSuggestions.classList.add('hidden');
        elements.citySearchInput.focus();
    });
    
    // Hide suggestions when clicking outside
    document.addEventListener('click', (e) => {
        if (!elements.citySearchInput.contains(e.target) && !elements.searchSuggestions.contains(e.target)) {
            elements.searchSuggestions.classList.add('hidden');
        }
        
        // Hide Favorites panel drawer if clicking outside drawer and toggle button
        if (!elements.favoritesPanel.contains(e.target) && 
            !elements.savedCitiesToggle.contains(e.target) &&
            !elements.favoritesPanel.classList.contains('hidden')) {
            elements.favoritesPanel.classList.add('hidden');
        }
    });
    
    // Unit conversion switchers
    elements.unitMetricBtn.addEventListener('click', () => {
        if (appState.unit !== 'celsius') {
            appState.unit = 'celsius';
            localStorage.setItem('skyline_weather_unit', 'celsius');
            updateUnitButtonsUI();
            renderDashboard();
            renderFavoritesList();
        }
    });
    
    elements.unitImperialBtn.addEventListener('click', () => {
        if (appState.unit !== 'fahrenheit') {
            appState.unit = 'fahrenheit';
            localStorage.setItem('skyline_weather_unit', 'fahrenheit');
            updateUnitButtonsUI();
            renderDashboard();
            renderFavoritesList();
        }
    });
    
    // Bookmark current location button
    elements.bookmarkCityBtn.addEventListener('click', () => {
        toggleFavorite();
    });
    
    // Favorites Drawer Panel Toggles
    elements.savedCitiesToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        elements.favoritesPanel.classList.toggle('hidden');
    });
    
    elements.closeFavoritesBtn.addEventListener('click', () => {
        elements.favoritesPanel.classList.add('hidden');
    });
    
    elements.closeErrorBtn.addEventListener('click', () => {
        showError(null);
    });
}
