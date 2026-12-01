// seasons.js — the 4-season calendar, the daily weather and the year.
// A year is 4 seasons x 7 days = 28 days. The calendar strip on screen
// always shows the season, the day and today's weather, because the
// season decides what grows and the weather decides what gets watered.
import { makeRng, pickFrom } from './random.js';

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8ac926', sky: '#bfe8ff', ground: '#7ec850' },
  { id: 'summer', name: 'Summer', color: '#ffb703', sky: '#ffe9a8', ground: '#a3b86b' },
  { id: 'autumn', name: 'Autumn', color: '#e85d04', sky: '#ffd6a5', ground: '#b08968' },
  { id: 'winter', name: 'Winter', color: '#4cc9f0', sky: '#dbeafe', ground: '#e8f1f8' },
];

export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = SEASONS.length * DAYS_PER_SEASON;

export function seasonOfDay(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];

// Weather chances shift with the season: winter rains most, summer least.
const WEATHER_TABLE = {
  spring: ['sunny', 'sunny', 'cloudy', 'rainy', 'rainy'],
  summer: ['sunny', 'sunny', 'sunny', 'cloudy', 'rainy'],
  autumn: ['sunny', 'cloudy', 'cloudy', 'rainy', 'rainy'],
  winter: ['sunny', 'cloudy', 'rainy', 'rainy', 'rainy'],
};

export function weatherForDay(day, seed) {
  const rng = makeRng(seed * 7919 + day * 104729);
  const season = seasonOfDay(day);
  return pickFrom(rng, WEATHER_TABLE[season.id]);
}

export function weatherLabel(weather) {
  if (weather === 'rainy') return 'Rain — free watering!';
  if (weather === 'cloudy') return 'Cloudy';
  return 'Sunny';
}

export function marketMultiplier(cropId, day, seed) {
  const rng = makeRng(seed * 31 + day * 17 + cropId.length * 101 + cropId.charCodeAt(0));
  return 0.8 + rng() * 0.5;
}
