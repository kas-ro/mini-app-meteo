// Mini App Météo - Open-Meteo (pas de clé API)
const form = document.getElementById('search-form');
const input = document.getElementById('city-input');
const card = document.getElementById('card');
const cityNameEl = document.getElementById('city-name');
const weatherDescEl = document.getElementById('weather-desc');
const tempEl = document.getElementById('temp');
const humidityEl = document.getElementById('humidity');
const windEl = document.getElementById('wind');

const WMO = {
  0: 'Ciel clair', 1: 'Plutôt clair', 2: 'Partiellement nuageux', 3: 'Nuageux',
  45: 'Brouillard', 48: 'Brouillard givrant',
  51: 'Bruine faible', 53: 'Bruine', 55: 'Bruine forte',
  61: 'Pluie faible', 63: 'Pluie', 65: 'Pluie forte',
  66: 'Pluie verglaçante faible', 67: 'Pluie verglaçante forte',
  71: 'Neige faible', 73: 'Neige', 75: 'Neige forte',
  77: 'Grains de neige',
  80: 'Averses faibles', 81: 'Averses', 82: 'Averses fortes',
  85: 'Averses de neige faibles', 86: 'Averses de neige fortes',
  95: 'Orage', 96: 'Orage avec grêle', 99: 'Orage fort avec grêle'
};

function setBgByCode(code){
  const body = document.body;
  const map = {
    clear: 'linear-gradient(135deg, #091a3a, #113f8a 60%, #0b1530)',
    clouds: 'linear-gradient(135deg, #0d1026, #2a325f 60%, #0d1026)',
    rain: 'linear-gradient(135deg, #0a0f22, #14243f 60%, #0a0f22)',
    snow: 'linear-gradient(135deg, #0b1020, #203a6b 60%, #0b1020)',
    storm: 'linear-gradient(135deg, #1a1020, #4b2a6f 60%, #1a1020)'
  };
  let theme = 'clear';
  if ([1,2,3,45,48].includes(code)) theme = 'clouds';
  if ([51,53,55,61,63,65,66,67,80,81,82].includes(code)) theme = 'rain';
  if ([71,73,75,77,85,86].includes(code)) theme = 'snow';
  if ([95,96,99].includes(code)) theme = 'storm';
  body.style.background = map[theme];
}

async function geocodeCity(name){
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=fr`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Erreur géocodage');
  const data = await res.json();
  if(!data.results || data.results.length === 0) throw new Error('Ville introuvable');
  const r = data.results[0];
  return { name: `${r.name}${r.country ? ', ' + r.country : ''}`, lat: r.latitude, lon: r.longitude };
}

async function fetchWeather(lat, lon){
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&wind_speed_unit=kmh`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Erreur météo');
  const data = await res.json();
  return data.current;
}

async function handleSearch(e){
  e.preventDefault();
  const query = input.value.trim();
  if(!query) return;
  try {
    card.classList.add('hidden');
    const place = await geocodeCity(query);
    const current = await fetchWeather(place.lat, place.lon);
    const code = current.weather_code ?? 0;
    setBgByCode(code);
    cityNameEl.textContent = place.name;
    weatherDescEl.textContent = WMO[code] || 'Météo';
    tempEl.textContent = Math.round(current.temperature_2m) + '°C';
    humidityEl.textContent = (current.relative_humidity_2m ?? '--') + '%';
    windEl.textContent = Math.round(current.wind_speed_10m ?? 0) + ' km/h';
    card.classList.remove('hidden');
  } catch(err){
    cityNameEl.textContent = 'Oups 😅';
    weatherDescEl.textContent = err.message || 'Une erreur est survenue.';
    tempEl.textContent = '--°C';
    humidityEl.textContent = '--%';
    windEl.textContent = '-- km/h';
    card.classList.remove('hidden');
  }
}

form.addEventListener('submit', handleSearch);

// Géolocalisation de confort (si dispo)
// if (navigator.geolocation){
//   navigator.geolocation.getCurrentPosition(async (pos)=>{
//     try{
//       const { latitude, longitude } = pos.coords;
//       const current = await fetchWeather(latitude, longitude);
//       setBgByCode(current.weather_code ?? 0);
//       cityNameEl.textContent = 'Votre position';
//       weatherDescEl.textContent = WMO[current.weather_code] || 'Météo';
//       tempEl.textContent = Math.round(current.temperature_2m) + '°C';
//       humidityEl.textContent = (current.relative_humidity_2m ?? '--') + '%';
//       windEl.textContent = Math.round(current.wind_speed_10m ?? 0) + ' km/h';
//       card.classList.remove('hidden');
//     }catch(e){/* silencieux */}
//   }, ()=>{});
// }


// Géolocalisation automatique avec nom de ville
if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(async (pos) => {
    try {
      const { latitude, longitude } = pos.coords;

      // 1️⃣ Récupération des infos météo
      const current = await fetchWeather(latitude, longitude);

      // 2️⃣ Récupération du nom de la ville
      const resGeo = await fetch(`https://api.open-meteo.com/v1/reverse-geocoding?latitude=${latitude}&longitude=${longitude}&language=fr`);
      const dataGeo = await resGeo.json();
      const ville = dataGeo?.results?.[0]?.name || "Votre position";

      // 3️⃣ Mise à jour de l'affichage
      setBgByCode(current.weather_code ?? 0);
      cityNameEl.textContent = ville;
      weatherDescEl.textContent = WMO[current.weather_code] || 'Météo';
      tempEl.textContent = Math.round(current.temperature_2m) + '°C';
      humidityEl.textContent = (current.relative_humidity_2m ?? '--') + '%';
      windEl.textContent = Math.round(current.wind_speed_10m ?? 0) + ' km/h';
      card.classList.remove('hidden');

    } catch (e) {
      console.error("Erreur géolocalisation :", e);
    }
  });
}