import mongoose from 'mongoose';
import TouristPlace from '../models/TouristPlace.js';

const weatherDescriptions = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  56: 'Light freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snowfall',
  73: 'Moderate snowfall',
  75: 'Heavy snowfall',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail'
};

function describeWeather(code) {
  const description = weatherDescriptions[code];
  if (!description) throw new Error(`Open-Meteo returned unsupported weather code ${code}.`);
  return description;
}

export async function getWeatherForPlace(request, response) {
  if (!mongoose.isValidObjectId(request.params.destinationId)) {
    return response.status(400).json({ message: 'Destination ID is invalid.' });
  }

  const place = await TouristPlace.findById(request.params.destinationId);
  if (!place) {
    return response.status(404).json({ message: 'Tourist place was not found.' });
  }
  if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) {
    return response.status(422).json({
      message: 'Add valid latitude and longitude coordinates to this destination first.'
    });
  }

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(place.latitude));
  url.searchParams.set('longitude', String(place.longitude));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min'
  );
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '5');
  url.searchParams.set('temperature_unit', 'celsius');
  url.searchParams.set('wind_speed_unit', 'kmh');
  url.searchParams.set('precipitation_unit', 'mm');

  let upstream;
  try {
    upstream = await fetch(url, { signal: AbortSignal.timeout(8000) });
  } catch (error) {
    const timedOut = error.name === 'TimeoutError' || error.name === 'AbortError';
    return response.status(timedOut ? 504 : 502).json({
      message: timedOut
        ? 'The weather service took too long to respond. Please try again.'
        : 'The weather service is unavailable. Please try again later.'
    });
  }

  if (!upstream.ok) {
    console.error(`Open-Meteo returned HTTP ${upstream.status}.`);
    return response.status(502).json({
      message: 'The weather service could not provide a forecast right now.'
    });
  }

  let forecast;
  try {
    forecast = await upstream.json();
  } catch {
    return response.status(502).json({
      message: 'The weather service returned an unreadable response.'
    });
  }

  const current = forecast.current;
  const daily = forecast.daily;
  if (
    !current ||
    !daily ||
    !Array.isArray(daily.time) ||
    !Array.isArray(daily.weather_code) ||
    !Array.isArray(daily.temperature_2m_max) ||
    !Array.isArray(daily.temperature_2m_min) ||
    daily.time.length === 0
  ) {
    return response.status(502).json({
      message: 'The weather service returned incomplete forecast data.'
    });
  }

  try {
    const data = {
      destination: {
        id: String(place._id),
        name: place.name,
        city: place.city,
        country: place.country
      },
      timezone: forecast.timezone,
      current: {
        time: current.time,
        temperatureC: current.temperature_2m,
        apparentTemperatureC: current.apparent_temperature,
        relativeHumidity: current.relative_humidity_2m,
        precipitationMm: current.precipitation,
        windSpeedKph: current.wind_speed_10m,
        isDay: current.is_day === 1,
        description: describeWeather(current.weather_code)
      },
      forecast: daily.time.slice(0, 5).map((date, index) => ({
        date,
        minimumTemperatureC: daily.temperature_2m_min[index],
        maximumTemperatureC: daily.temperature_2m_max[index],
        description: describeWeather(daily.weather_code[index])
      }))
    };

    return response.json({ data, source: 'Open-Meteo' });
  } catch (error) {
    console.error(error.message);
    return response.status(502).json({
      message: 'The weather service returned unsupported forecast data.'
    });
  }
}
