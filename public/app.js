const state = { data: null, selectedFrom: null, selectedTo: null, journey: null, lang: 'en' };
const languageNames = { en: 'English', hi: 'Hindi', ta: 'Tamil' };
const languageCodes = { en: 'en', hi: 'hi', ta: 'ta' };
const fromInput = document.querySelector('#from-stop');
const toInput = document.querySelector('#to-stop');
const results = document.querySelector('#results');

async function boot() {
  const status = document.querySelector('#data-status');
  try {
    const response = await fetch('/data/transit.json.gz');
    if (!response.ok) throw new Error('No route index');
    state.data = await response.json();
    state.data.routesById = Object.fromEntries(state.data.routes.map(route => [route.id, route]));
    state.data.stopsById = Object.fromEntries(state.data.stops.map(stop => [stop.id, stop]));
    state.data.tripCount = state.data.patterns.reduce((sum, pattern) => sum + pattern.trips.length, 0);
    status.textContent = `${state.data.stops.length.toLocaleString()} stops · ${state.data.tripCount.toLocaleString()} trips indexed`;
  } catch {
    status.textContent = 'Dataset setup needed';
    status.style.color = '#b64f32';
    results.classList.remove('hidden');
    results.innerHTML = '<div class="message">The route index is missing. Run <code>npm run build:data</code> to prepare the supplied Chennai transit dataset.</div>';
  }
}

function attachAutocomplete(input, box, key) {
  input.addEventListener('input', () => {
    state[key] = null;
    input.closest('.place-field').classList.remove('selected');
    if (!state.data || input.value.trim().length < 2) { box.classList.remove('open'); return; }
    const matches = matchingStops(input.value).slice(0, 7);
    box.innerHTML = matches.map((stop, index) => `<button class="suggestion" type="button" data-index="${index}"><span>${escapeHtml(stop.name)}</span><small>${escapeHtml(stop.system)}</small></button>`).join('') || '<div class="suggestion">No matching stops found</div>';
    box.classList.add('open');
    box.querySelectorAll('[data-index]').forEach(button => button.addEventListener('click', () => {
      const stop = matches[Number(button.dataset.index)];
      state[key] = stop;
      input.value = stop.name;
      input.closest('.place-field').classList.add('selected');
      box.classList.remove('open');
    }));
  });
  document.addEventListener('click', event => { if (!box.contains(event.target) && event.target !== input) box.classList.remove('open'); });
}

function matchingStops(value) {
  const query = value.trim().toLowerCase();
  const direct = state.data.stops.filter(stop => stop.name.toLowerCase().includes(query));
  if (direct.length) return direct;
  const words = query.split(/[^a-z0-9]+/).filter(word => word.length > 2);
  return state.data.stops.map(stop => {
    const name = stop.name.toLowerCase();
    const score = words.reduce((total, word) => total + (name.includes(word) ? (word === 'airport' ? 3 : 1) : 0), 0);
    return { stop, score };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.stop.name.localeCompare(b.stop.name)).map(item => item.stop);
}

attachAutocomplete(fromInput, document.querySelector('#from-options'), 'selectedFrom');
attachAutocomplete(toInput, document.querySelector('#to-options'), 'selectedTo');

document.querySelector('#swap-button').addEventListener('click', () => {
  const from = state.selectedFrom; state.selectedFrom = state.selectedTo; state.selectedTo = from;
  const text = fromInput.value; fromInput.value = toInput.value; toInput.value = text;
});

document.querySelectorAll('[data-destination]').forEach(button => button.addEventListener('click', () => {
  toInput.value = button.dataset.destination; state.selectedTo = null; toInput.dispatchEvent(new Event('input'));
}));

document.querySelector('#language-select').addEventListener('change', event => { state.lang = event.currentTarget.value; });

document.querySelector('#journey-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!state.data) return;
  const from = state.selectedFrom;
  const to = state.selectedTo;
  if (!from || !to) {
    showMessage('Choose a row from each open suggestion list. For the airport, try “Airport” and select “Chennai Airport Metro”. Navalur has multiple bus stops, so select the one you want.');
    if (!from) { fromInput.dispatchEvent(new Event('input')); fromInput.focus(); }
    if (!to) toInput.dispatchEvent(new Event('input'));
    return;
  }
  if (from.id === to.id) return showMessage('Choose two different stops for your journey.');
  state.selectedFrom = from; state.selectedTo = to;
  const options = findRoutes(from.id, to.id);
  if (!options.length) return renderNoRoute(from, to);
  state.journey = { from, to, options };
  renderRoutes();
});

function findRoutes(fromId, toId) {
  const output = [];
  for (const pattern of state.data.patterns) {
    const start = pattern.stops.findIndex(item => item.id === fromId);
    const end = pattern.stops.findIndex((item, index) => index > start && item.id === toId);
    if (start < 0 || end < 0) continue;
    const route = state.data.routesById?.[pattern.routeId] || state.data.routes.find(item => item.id === pattern.routeId);
    if (!route) continue;
    output.push({ route, pattern, startIndex: start, sequence: pattern.stops.slice(start, end + 1) });
  }
  output.sort((a, b) => a.sequence.length - b.sequence.length || a.route.short.localeCompare(b.route.short));
  return output.slice(0, 3);
}

function renderRoutes() {
  results.classList.remove('hidden');
  const { from, to, options } = state.journey;
  results.innerHTML = `<div class="result-head"><div><span class="section-kicker">YOUR JOURNEY</span><h2>${escapeHtml(from.name)} <span style="color:var(--orange)">→</span> ${escapeHtml(to.name)}</h2></div><span class="result-meta">${options.length} direct option${options.length === 1 ? '' : 's'} from dataset</span></div>` + options.map((option, index) => {
    const names = option.sequence.map(item => state.data.stopsById[item.id]?.name || item.id);
    const departureTimes = option.pattern.trips.map(trip => trip.times[option.startIndex]?.[1]).filter(Boolean).sort();
    const timeSpan = departureTimes.length ? `Dataset departures ${departureTimes[0]}–${departureTimes[departureTimes.length - 1]} · ${departureTimes.length.toLocaleString()} trips` : `${option.pattern.trips.length.toLocaleString()} scheduled trips in dataset`;
    const detail = [timeSpan, fareFor(option.route.id), stationRidership(to.name)].filter(Boolean).join(' · ');
    return `<article class="journey-card" data-route-index="${index}"><div><div class="route-title">${escapeHtml(option.route.system)} · ${escapeHtml(option.route.short || option.route.name)}</div><div class="route-sub">Stay on this service from ${escapeHtml(from.name)} to ${escapeHtml(to.name)} · ${option.sequence.length - 1} stops</div><div class="route-sub">${escapeHtml(detail)}. Times are indicative, not live.</div></div><span class="route-pill">DIRECT ROUTE</span><div class="steps">${names.map((name, i) => `<div class="step"><strong>${escapeHtml(name)}</strong><small>${i === 0 ? 'Board here' : i === names.length - 1 ? 'Get off here' : 'Along the way'}</small></div>`).join('')}</div><div class="ai-actions"><button class="ai-button primary" data-action="explain">✦ AI route guide</button><button class="ai-button" data-action="speak">◖ Play spoken directions</button></div><div class="result-message"></div></article>`;
  }).join('');
  results.querySelectorAll('[data-action="explain"]').forEach(button => button.addEventListener('click', () => explainRoute(Number(button.closest('[data-route-index]').dataset.routeIndex), button)));
  results.querySelectorAll('[data-action="speak"]').forEach(button => button.addEventListener('click', () => speakRoute(Number(button.closest('[data-route-index]').dataset.routeIndex), button)));
  results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function fareFor(routeId) {
  const rules = state.data.tables?.fare_rules || [], attributes = state.data.tables?.fare_attributes || [];
  const ids = new Set(rules.filter(row => row.route_id === routeId).map(row => row.fare_id));
  const fares = attributes.filter(row => ids.has(row.fare_id));
  const prices = [...new Set(fares.map(row => `${row.currency_type || ''} ${row.price}`.trim()))];
  return prices.length ? `Dataset fare ${prices.join('/')}` : '';
}

function stationRidership(name) {
  const summary = state.data.tables?.metro_ridership_station_summary || [];
  const norm = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const record = summary.find(row => norm(row.canonical_station_name || row.cmrl_name) === norm(name));
  return record?.boardings_weekday ? `Metro weekday boardings ${Number(record.boardings_weekday).toLocaleString()} (dataset)` : '';
}

function selectedOption(index) { return state.journey.options[index]; }
function routeText(index) {
  const option = selectedOption(index);
  const first = state.data.stops.find(stop => stop.id === option.sequence[0].id)?.name || option.sequence[0].id;
  const lastItem = option.sequence[option.sequence.length - 1];
  const last = state.data.stops.find(stop => stop.id === lastItem.id)?.name || lastItem.id;
  return `Start at ${first}. Board the ${option.route.system} service ${option.route.short || option.route.name}. Stay on for ${option.sequence.length - 1} stops and get off at ${last}. Timetable information is indicative, not live.`;
}

async function explainRoute(index, button) {
  const card = button.closest('.journey-card'); button.disabled = true; button.textContent = 'Preparing your guide…';
  const option = selectedOption(index);
  try {
    const response = await fetch('/api/explain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language: languageNames[state.lang], journey: { from: state.journey.from.name, to: state.journey.to.name, service: option.route.system, route: option.route.short || option.route.name, stopCount: option.sequence.length - 1, stops: option.sequence.map(item => state.data.stops.find(stop => stop.id === item.id)?.name || item.id), note: 'GTFS route pattern. Timetables may be indicative.' } }) });
    const data = await response.json(); if (!response.ok) throw new Error(data.error);
    card.querySelector('.result-message').innerHTML = `<div class="message ai-response">${formatGuideText(data.text)}</div>`;
  } catch (error) {
    const fallback = routeText(index);
    card.querySelector('.result-message').innerHTML = `<div class="message"><strong>Quick route summary</strong><br>${escapeHtml(fallback)}<br><small>The AI guide is busy. This summary uses the transit data.</small></div>`;
  }
  button.disabled = false; button.textContent = '✦ AI route guide';
}

async function speakRoute(index, button) {
  const card = button.closest('.journey-card'); button.disabled = true; button.textContent = 'Making audio…';
  try {
    let spokenText = routeText(index);
    if (state.lang !== 'en') {
      const option = selectedOption(index);
      const translated = await fetch('/api/explain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language: languageNames[state.lang], journey: { from: state.journey.from.name, to: state.journey.to.name, service: option.route.system, route: option.route.short || option.route.name, stopCount: option.sequence.length - 1, stops: option.sequence.map(item => state.data.stops.find(stop => stop.id === item.id)?.name || item.id), note: 'GTFS route pattern. Timetables may be indicative.' } }) });
      const translatedData = await translated.json(); if (!translated.ok) throw new Error(translatedData.error);
      spokenText = cleanGuideText(translatedData.text);
    }
    const response = await fetch('/api/speech', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: spokenText, language: languageCodes[state.lang] }) });
    if (!response.ok) {
      const data = await response.json();
      if (!playDeviceVoice(spokenText, languageCodes[state.lang])) throw new Error(data.error || 'Voice generation failed.');
      card.querySelector('.result-message').innerHTML = '<div class="message">Using your device’s voice. Written directions remain on screen.</div>';
    } else {
      const audio = new Audio(URL.createObjectURL(await response.blob())); audio.onended = () => URL.revokeObjectURL(audio.src); await audio.play();
      card.querySelector('.result-message').innerHTML = '<div class="message">Playing spoken directions.</div>';
    }
  } catch (error) {
    const fallbackText = routeText(index);
    if (state.lang === 'en' && playDeviceVoice(fallbackText, languageCodes[state.lang])) {
      card.querySelector('.result-message').innerHTML = '<div class="message">Using your device’s voice. Written directions remain on screen.</div>';
    } else {
      card.querySelector('.result-message').innerHTML = state.lang === 'en'
        ? '<div class="message">Audio unavailable. Follow the written directions.</div>'
        : '<div class="message">Translation or audio unavailable. Choose another voice language or follow the written directions.</div>';
    }
  }
  button.disabled = false; button.textContent = '◖ Play spoken directions';
}

function playDeviceVoice(text, language) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
  utterance.rate = 0.92;
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find(voice => voice.lang.toLowerCase().startsWith(language));
  if (language !== 'en' && !match) return false;
  if (match) utterance.voice = match;
  window.speechSynthesis.speak(utterance);
  return true;
}

function cleanGuideText(value) {
  return String(value || '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/^\s{0,3}#{1,6}\s*/gm, '').replace(/^\s*[-*]\s+/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}
function formatGuideText(value) { return escapeHtml(cleanGuideText(value)).replace(/\n/g, '<br>'); }

function renderNoRoute(from, to) {
  results.classList.remove('hidden');
  results.innerHTML = `<div class="result-head"><div><span class="section-kicker">LET’S TRY ANOTHER ROUTE</span><h2>No direct route found</h2></div></div><div class="message">The supplied dataset does not show a single service from <strong>${escapeHtml(from.name)}</strong> to <strong>${escapeHtml(to.name)}</strong>. Try a nearby station or choose a destination with a direct option. Transfer planning is coming next.</div>`;
}
function showMessage(text) { results.classList.remove('hidden'); results.innerHTML = `<div class="message">${escapeHtml(text)}</div>`; }
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }

boot();
