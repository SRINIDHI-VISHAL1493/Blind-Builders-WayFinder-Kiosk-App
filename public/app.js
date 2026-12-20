const state = { data: null, selectedFrom: null, selectedTo: null, journey: null, lang: 'en', playback: null };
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
    state.data.calendarsById = Object.fromEntries((state.data.tables.calendar || []).map(row => [row.service_id, row]));
    state.data.stopIdsByStationId = new Map();
    for (const stop of state.data.stops) {
      const stationId = stop.parent || stop.id;
      if (!state.data.stopIdsByStationId.has(stationId)) state.data.stopIdsByStationId.set(stationId, []);
      state.data.stopIdsByStationId.get(stationId).push(stop.id);
    }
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
    state.journey = null;
    stopPlayback();
    results.classList.add('hidden');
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
  let matches = direct;
  if (!matches.length) {
    const words = query.split(/[^a-z0-9]+/).filter(word => word.length > 2);
    matches = state.data.stops.map(stop => {
      const name = stop.name.toLowerCase();
      const score = words.reduce((total, word) => total + (name.includes(word) ? (word === 'airport' ? 3 : 1) : 0), 0);
      return { stop, score };
    }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.stop.name.localeCompare(b.stop.name)).map(item => item.stop);
  }
  const collapsed = collapsePlatformSuggestions(matches);
  const rank = stop => {
    const name = stop.name.toLowerCase();
    if (name === query) return 0;
    if (name.startsWith(query)) return 1;
    if (name.split(/[^a-z0-9]+/).some(word => word.startsWith(query))) return 2;
    return 3;
  };
  collapsed.sort((a, b) => rank(a) - rank(b) || a.name.length - b.name.length || a.name.localeCompare(b.name));
  const systems = [...new Set(collapsed.map(stop => stop.system))];
  const firstForEachSystem = systems.map(system => collapsed.find(stop => stop.system === system));
  const preferredIds = new Set(firstForEachSystem.map(stop => stop.id));
  return [...firstForEachSystem, ...collapsed.filter(stop => !preferredIds.has(stop.id))];
}

function collapsePlatformSuggestions(stops) {
  const unique = new Map();
  for (const stop of stops) {
    const stationId = stop.parent || stop.id;
    const key = `${stop.system}|${stop.name.toLowerCase()}|${stationId}`;
    const current = unique.get(key);
    if (!current || (current.parent && !stop.parent)) unique.set(key, stop);
  }
  return [...unique.values()];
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
  const fromIds = state.data.stopIdsByStationId?.get(state.data.stopsById[fromId]?.parent || fromId) || [fromId];
  const toIds = state.data.stopIdsByStationId?.get(state.data.stopsById[toId]?.parent || toId) || [toId];
  const all = findRoutesExact(fromIds, toIds);
  const station = id => state.data.stopsById[id]?.parent || id;
  const signature = option => option.legs.map(leg => `${leg.route.id}:${station(leg.sequence[0].id)}:${station(leg.sequence.at(-1).id)}`).join('|');
  const unique = [...new Map(all.map(option => [signature(option), option])).values()];
  unique.sort((a, b) => (a.legs.length - 1) * 4 + a.legs.reduce((n, leg) => n + leg.sequence.length, 0) - ((b.legs.length - 1) * 4 + b.legs.reduce((n, leg) => n + leg.sequence.length, 0)) || a.legs[0].route.short.localeCompare(b.legs[0].route.short));
  return unique.slice(0, 3);
}

function findRoutesExact(fromIds, toIds) {
  const fromSet = new Set(Array.isArray(fromIds) ? fromIds : [fromIds]);
  const toSet = new Set(Array.isArray(toIds) ? toIds : [toIds]);
  const output = [];
  const patternsAtStop = new Map();
  for (const pattern of state.data.patterns) for (const stop of pattern.stops) {
    if (!patternsAtStop.has(stop.id)) patternsAtStop.set(stop.id, []);
    patternsAtStop.get(stop.id).push(pattern);
  }
  const walk = new Map();
  const addWalk = (a, b) => { if (!walk.has(a)) walk.set(a, new Set()); walk.get(a).add(b); };
  for (const row of state.data.tables?.pathways || []) {
    if (!row.from_stop_id || !row.to_stop_id) continue;
    addWalk(row.from_stop_id, row.to_stop_id);
    if (row.is_bidirectional === '1') addWalk(row.to_stop_id, row.from_stop_id);
  }
  const explicit = new Map();
  for (const row of state.data.tables?.transfers || []) {
    if (row.transfer_type === '3' || !row.from_stop_id || !row.to_stop_id) continue;
    if (!explicit.has(row.from_stop_id)) explicit.set(row.from_stop_id, []);
    explicit.get(row.from_stop_id).push(row);
  }
  const walkCache = new Map();
  const walkableFrom = id => {
    if (walkCache.has(id)) return walkCache.get(id);
    const found = new Set([id]), queue = [id];
    while (queue.length) for (const next of walk.get(queue.shift()) || []) if (!found.has(next)) { found.add(next); queue.push(next); }
    walkCache.set(id, found); return found;
  };
  for (const pattern of state.data.patterns) {
    const start = pattern.stops.findIndex(item => fromSet.has(item.id));
    const end = pattern.stops.findIndex((item, index) => index > start && toSet.has(item.id));
    if (start < 0 || end < 0) continue;
    const route = state.data.routesById?.[pattern.routeId] || state.data.routes.find(item => item.id === pattern.routeId);
    if (!route) continue;
    output.push({ legs: [{ route, pattern, startIndex: start, endIndex: end, sequence: pattern.stops.slice(start, end + 1) }] });
  }
  // Search a second service from each reachable alighting stop. Walkway edges
  // connect platforms within a station; GTFS transfer rows connect stations.
  const firstPatterns = state.data.patterns.filter(p => p.stops.some(s => fromSet.has(s.id)));
  for (const first of firstPatterns) {
    const firstStart = first.stops.findIndex(s => fromSet.has(s.id));
    if (firstStart < 0) continue;
    const firstRoute = state.data.routesById[first.routeId];
    if (!firstRoute) continue;
    for (let alight = firstStart + 1; alight < first.stops.length; alight++) {
      const alightId = first.stops[alight].id;
      const transferRows = explicit.get(alightId) || [];
      const targets = new Set(walkableFrom(alightId));
      for (const row of transferRows) {
        if (row.from_route_id && row.from_route_id !== first.routeId) continue;
        targets.add(row.to_stop_id);
      }
      for (const boardId of targets) for (const second of patternsAtStop.get(boardId) || []) {
        const secondStart = second.stops.findIndex(s => s.id === boardId);
        const secondEnd = second.stops.findIndex((s, i) => i > secondStart && toSet.has(s.id));
        if (secondStart < 0 || secondEnd < 0 || second.routeId === first.routeId) continue;
        const matching = transferRows.some(row => row.to_stop_id === boardId && (!row.from_route_id || row.from_route_id === first.routeId) && (!row.to_route_id || row.to_route_id === second.routeId));
        if (boardId !== alightId && !targets.has(boardId)) continue;
        if (boardId !== alightId && !walkableFrom(alightId).has(boardId) && !matching) continue;
        const secondRoute = state.data.routesById[second.routeId];
        if (!secondRoute) continue;
        output.push({ legs: [
          { route: firstRoute, pattern: first, startIndex: firstStart, endIndex: alight, sequence: first.stops.slice(firstStart, alight + 1) },
          { route: secondRoute, pattern: second, startIndex: secondStart, endIndex: secondEnd, sequence: second.stops.slice(secondStart, secondEnd + 1) },
        ], transfer: { fromId: alightId, toId: boardId } });
      }
    }
  }
  const signature = option => option.legs.map(leg => `${leg.route.id}:${leg.sequence[0].id}:${leg.sequence.at(-1).id}`).join('|');
  const unique = [...new Map(output.map(option => [signature(option), option])).values()];
  unique.sort((a, b) => (a.legs.length - 1) * 4 + a.legs.reduce((n, leg) => n + leg.sequence.length, 0) - ((b.legs.length - 1) * 4 + b.legs.reduce((n, leg) => n + leg.sequence.length, 0)) || a.legs[0].route.short.localeCompare(b.legs[0].route.short));
  return unique;
}

function renderRoutes() {
  results.classList.remove('hidden');
  const { from, to, options } = state.journey;
  results.innerHTML = `<div class="result-head"><div><span class="section-kicker">YOUR JOURNEY</span><h2>${escapeHtml(from.name)} <span style="color:var(--orange)">→</span> ${escapeHtml(to.name)}</h2></div><span class="result-meta">${options.length} option${options.length === 1 ? '' : 's'} from dataset</span></div>` + options.map((option, index) => {
    const legsHtml = option.legs.map((leg, legIndex) => {
      const names = leg.sequence.map(item => state.data.stopsById[item.id]?.name || item.id);
      const departureTimes = leg.pattern.trips.map(trip => trip.times[leg.startIndex]?.[1]).filter(Boolean).sort();
      const timeSpan = departureTimes.length ? `Departures recorded: ${displayTime(departureTimes[0])}–${displayTime(departureTimes[departureTimes.length - 1])} · ${departureTimes.length.toLocaleString()} trips` : `${leg.pattern.trips.length.toLocaleString()} scheduled trips in dataset`;
      const detail = [timeSpan, serviceCalendarInfo(leg.pattern), fareFor(leg.route.id, leg.sequence[0].id, leg.sequence.at(-1).id)].filter(Boolean).join(' · ');
      const agency = agencyFor(leg.route.agency);
      const ridership = leg.route.system.toLowerCase().includes('metro') ? stationRidership([names[0], names.at(-1)]) : '';
      const transfer = legIndex ? `<div class="route-sub transfer-note">↳ Walk/transfer at ${escapeHtml(state.data.stopsById[option.transfer.fromId]?.name || option.transfer.fromId)}${option.transfer.toId !== option.transfer.fromId ? ` to ${escapeHtml(state.data.stopsById[option.transfer.toId]?.name || option.transfer.toId)}` : ''}</div>` : '';
      return `${transfer}<div class="route-title">${escapeHtml(leg.route.system)} · ${escapeHtml(leg.route.short || leg.route.name)}</div><div class="route-sub">${escapeHtml(names[0])} to ${escapeHtml(names.at(-1))} · ${names.length - 1} stops${detail ? ` · ${escapeHtml(detail)}` : ''}</div>${agency ? `<a class="agency-link" href="${escapeHtml(agency.agency_url)}" target="_blank" rel="noreferrer">Official ${escapeHtml(agency.agency_name)} website ↗</a>` : ''}${ridership ? `<div class="ridership-note">${escapeHtml(ridership)}</div>` : ''}<div class="steps">${names.map((name, i) => `<div class="step"><strong>${escapeHtml(name)}</strong><small>${i === 0 ? 'Board here' : i === names.length - 1 ? 'Get off here' : 'Along the way'}</small></div>`).join('')}</div>`;
    }).join('');
    return `<article class="journey-card" data-route-index="${index}"><div class="leg-list"><div class="route-summary"><span class="route-sub">${option.legs.length === 1 ? 'Direct route' : 'One transfer'} · ${option.legs.reduce((sum, leg) => sum + leg.sequence.length - 1, 0)} stops in total. Times are indicative, not live.</span><span class="route-pill">${option.legs.length === 1 ? 'DIRECT ROUTE' : '1 TRANSFER'}</span></div>${legsHtml}</div><div class="ai-actions"><button class="ai-button primary" data-action="explain">✦ AI route guide</button><button class="ai-button" data-action="speak">◖ Play spoken directions</button><button class="ai-button" data-action="toggle-playback" disabled aria-pressed="false">⏸ Pause</button></div><div class="result-message"></div></article>`;
  }).join('');
  results.querySelectorAll('[data-action="explain"]').forEach(button => button.addEventListener('click', () => explainRoute(Number(button.closest('[data-route-index]').dataset.routeIndex), button)));
  results.querySelectorAll('[data-action="speak"]').forEach(button => button.addEventListener('click', () => speakRoute(Number(button.closest('[data-route-index]').dataset.routeIndex), button)));
  results.querySelectorAll('[data-action="toggle-playback"]').forEach(button => button.addEventListener('click', () => togglePlayback(button)));
  results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function displayTime(value) { return String(value).replace(/:(\d\d):00$/, ':$1'); }

function serviceCalendarInfo(pattern) {
  const calendarRows = [...new Set(pattern.trips.map(trip => trip.serviceId))].map(id => state.data.calendarsById[id]).filter(Boolean);
  if (!calendarRows.length) return '';
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const active = days.filter(day => calendarRows.some(row => row[day] === '1'));
  const label = active.length === 7 ? 'daily in feed' : active.join(', ');
  const starts = calendarRows.map(row => row.start_date).filter(Boolean).sort();
  const ends = calendarRows.map(row => row.end_date).filter(Boolean).sort();
  const pretty = value => value && value.length === 8 ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6)}` : value;
  const range = starts.length && ends.length ? ` · ${pretty(starts[0])} to ${pretty(ends.at(-1))}` : '';
  return `Calendar: ${label}${range}`;
}

function fareFor(routeId, fromId, toId) {
  const rules = state.data.tables?.fare_rules || [], attributes = state.data.tables?.fare_attributes || [];
  const fromZone = state.data.stopsById[fromId]?.zone;
  const toZone = state.data.stopsById[toId]?.zone;
  const routeRules = rules.filter(row => row.route_id?.trim() === routeId);
  const zoneRules = fromZone && toZone ? rules.filter(row =>
    (row.origin_id === fromZone && row.destination_id === toZone) ||
    (row.origin_id === toZone && row.destination_id === fromZone)
  ) : [];
  const ids = new Set([...(routeRules.length ? routeRules : zoneRules)].map(row => row.fare_id));
  const fares = attributes.filter(row => ids.has(row.fare_id));
  const prices = [...new Set(fares.map(row => `${row.currency_type || ''} ${row.price}`.trim()))];
  return prices.length ? `Dataset fare ${prices.map(price => price.replace(/^INR\s*/, '₹')).join('/')}` : '';
}

function stationRidership(name) {
  const summary = state.data.tables?.metro_ridership_station_summary || [];
  const norm = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const names = Array.isArray(name) ? name : [name];
  const records = names.map(input => {
    const query = norm(input);
    if (!query) return null;
    return summary.find(row => [row.cmrl_name, row.canonical_station_name].some(alias => norm(alias) === query || norm(alias).includes(query) || query.includes(norm(alias))));
  }).filter((row, index, rows) => row && rows.indexOf(row) === index).slice(0, 2);
  if (!records.length) return '';
  const values = records.map(row => `${row.canonical_station_name}: ${Math.round(Number(row.boardings_weekday)).toLocaleString()} weekday / ${Math.round(Number(row.boardings_weekend)).toLocaleString()} weekend average`);
  return `Historical Metro station boardings (${records[0].days_observed} observed days): ${values.join('; ')}. Not live crowd data.`;
}

function agencyFor(id) {
  if (!id) return null;
  const agency = (state.data.tables?.agency || []).find(row => row.agency_id === id);
  return agency?.agency_url ? agency : null;
}

function selectedOption(index) { return state.journey.options[index]; }
function routeFacts(option) {
  const legs = option.legs;
  const stops = [state.data.stopsById[legs[0].sequence[0].id]?.name || legs[0].sequence[0].id];
  if (option.transfer) {
    const a = state.data.stopsById[option.transfer.fromId]?.name || option.transfer.fromId;
    const b = state.data.stopsById[option.transfer.toId]?.name || option.transfer.toId;
    stops.push(a); if (b !== a) stops.push(b);
  }
  const last = legs.at(-1).sequence.at(-1).id;
  stops.push(state.data.stopsById[last]?.name || last);
  return {
    from: state.journey.from.name, to: state.journey.to.name,
    service: [...new Set(legs.map(leg => leg.route.system))].join(' and '),
    route: legs.map(leg => `${leg.route.short || leg.route.name} (${leg.route.system})`).join(' then '),
    stopCount: legs.reduce((sum, leg) => sum + leg.sequence.length - 1, 0), stops,
    transfer: option.transfer ? 'One transfer between the listed services.' : 'Direct route.',
    note: 'GTFS route patterns and historical timetables; not live.'
  };
}
function routeText(index) {
  const option = selectedOption(index);
  if (option.legs.length === 1) {
    const leg = option.legs[0];
    return `Start at ${state.journey.from.name}. Board ${leg.route.system} service ${leg.route.short || leg.route.name}. Stay on for ${leg.sequence.length - 1} stops and get off at ${state.journey.to.name}. Timetable information is indicative, not live.`;
  }
  const [first, second] = option.legs;
  const transferFrom = state.data.stopsById[option.transfer.fromId]?.name || option.transfer.fromId;
  const transferTo = state.data.stopsById[option.transfer.toId]?.name || option.transfer.toId;
  return `Start at ${state.journey.from.name}. Board ${first.route.system} service ${first.route.short || first.route.name}. Ride ${first.sequence.length - 1} stops and get off at ${transferFrom}. ${transferFrom === transferTo ? 'Change service here.' : `Walk to ${transferTo} and change service.`} Board ${second.route.system} service ${second.route.short || second.route.name}. Ride ${second.sequence.length - 1} stops to ${state.journey.to.name}. Timetable information is indicative, not live.`;
}

async function explainRoute(index, button) {
  const card = button.closest('.journey-card'); button.disabled = true; button.textContent = 'Preparing your guide…';
  const option = selectedOption(index);
  try {
      const response = await fetch('/api/explain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language: languageNames[state.lang], journey: routeFacts(option) }) });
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
  stopPlayback();
  try {
    let spokenText = routeText(index);
    if (state.lang !== 'en') {
      const option = selectedOption(index);
      const translated = await fetch('/api/explain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language: languageNames[state.lang], journey: routeFacts(option) }) });
      const translatedData = await translated.json(); if (!translated.ok) throw new Error(translatedData.error);
      spokenText = cleanGuideText(translatedData.text);
    }
    const response = await fetch('/api/speech', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: spokenText, language: languageCodes[state.lang] }) });
    if (!response.ok) {
      const data = await response.json();
      if (!playDeviceVoice(spokenText, languageCodes[state.lang], card)) throw new Error(data.error || 'Voice generation failed.');
      card.querySelector('.result-message').innerHTML = '<div class="message">Using your device’s voice. Written directions remain on screen.</div>';
    } else {
      const audio = new Audio(URL.createObjectURL(await response.blob()));
      state.playback = { type: 'audio', audio, card, paused: false };
      audio.onended = () => { URL.revokeObjectURL(audio.src); finishPlayback(); };
      audio.onerror = finishPlayback;
      await audio.play(); updatePlaybackButton();
      card.querySelector('.result-message').innerHTML = '<div class="message">Playing spoken directions.</div>';
    }
  } catch (error) {
    const fallbackText = routeText(index);
    if (state.lang === 'en' && playDeviceVoice(fallbackText, languageCodes[state.lang], card)) {
      card.querySelector('.result-message').innerHTML = '<div class="message">Using your device’s voice. Written directions remain on screen.</div>';
    } else {
      card.querySelector('.result-message').innerHTML = state.lang === 'en'
        ? '<div class="message">Audio unavailable. Follow the written directions.</div>'
        : '<div class="message">Translation or audio unavailable. Choose another voice language or follow the written directions.</div>';
    }
  }
  button.disabled = false; button.textContent = '◖ Play spoken directions';
}

function playDeviceVoice(text, language, card) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
  utterance.rate = 0.92;
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find(voice => voice.lang.toLowerCase().startsWith(language));
  if (language !== 'en' && !match) return false;
  if (match) utterance.voice = match;
  state.playback = { type: 'browser', utterance, card, paused: false };
  utterance.onend = finishPlayback;
  utterance.onerror = finishPlayback;
  window.speechSynthesis.speak(utterance);
  updatePlaybackButton();
  return true;
}

function updatePlaybackButton() {
  document.querySelectorAll('[data-action="toggle-playback"]').forEach(button => {
    const active = state.playback && state.playback.card === button.closest('.journey-card');
    button.disabled = !active;
    button.textContent = active && state.playback.paused ? '▶ Resume' : '⏸ Pause';
    button.setAttribute('aria-pressed', String(Boolean(active && state.playback.paused)));
  });
}

function togglePlayback(button) {
  const playback = state.playback;
  if (!playback || playback.card !== button.closest('.journey-card')) return;
  if (playback.type === 'audio') {
    if (playback.paused) playback.audio.play().catch(finishPlayback);
    else playback.audio.pause();
  } else if (playback.paused) window.speechSynthesis.resume();
  else window.speechSynthesis.pause();
  playback.paused = !playback.paused;
  updatePlaybackButton();
}

function finishPlayback() { state.playback = null; updatePlaybackButton(); }

function stopPlayback() {
  if (!state.playback) return;
  if (state.playback.type === 'audio') { state.playback.audio.pause(); state.playback.audio.currentTime = 0; }
  else if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  state.playback = null;
  updatePlaybackButton();
}

function cleanGuideText(value) {
  return String(value || '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/^\s{0,3}#{1,6}\s*/gm, '').replace(/^\s*[-*]\s+/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}
function formatGuideText(value) { return escapeHtml(cleanGuideText(value)).replace(/\n/g, '<br>'); }

function renderNoRoute(from, to) {
  results.classList.remove('hidden');
  results.innerHTML = `<div class="result-head"><div><span class="section-kicker">LET’S TRY ANOTHER ROUTE</span><h2>No route found</h2></div></div><div class="message">The supplied dataset does not show a direct or one-transfer route from <strong>${escapeHtml(from.name)}</strong> to <strong>${escapeHtml(to.name)}</strong>. Try a nearby stop or station.</div>`;
}
function showMessage(text) { results.classList.remove('hidden'); results.innerHTML = `<div class="message">${escapeHtml(text)}</div>`; }
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }

boot();
