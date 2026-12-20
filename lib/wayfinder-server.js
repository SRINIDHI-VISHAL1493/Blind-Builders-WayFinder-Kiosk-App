const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const publicDir = path.join(root, 'public');
loadEnv(path.join(root, '.env'));

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.gz': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };
const transliterationCache = new Map();

async function readBody(request) {
  if (request.body && typeof request.body === 'object' && !Buffer.isBuffer(request.body)) return request.body;
  if (typeof request.body === 'string') return JSON.parse(request.body || '{}');
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 30000) throw new Error('Request too large');
  }
  return JSON.parse(body || '{}');
}

async function handle(request, response) {
  const url = new URL(request.url, 'http://localhost');
  if (request.method === 'GET' && url.pathname === '/api/status') {
    return sendJson(response, 200, { llm: Boolean(process.env.OPENAI_API_KEY), voice: Boolean(process.env.ELEVENLABS_API_KEY) });
  }
  if (request.method === 'POST' && url.pathname === '/api/explain') {
    if (!process.env.OPENAI_API_KEY) return sendJson(response, 503, { error: 'Add OPENAI_API_KEY to your local .env file to enable the AI guide.' });
    try {
      const { journey, language = 'English', speech = false } = await readBody(request);
      const stopList = journey && (journey.stops || journey.steps);
      if (!journey || !Array.isArray(stopList) || stopList.length > 30) return sendJson(response, 400, { error: 'A valid journey is required.' });
      const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
      const requestHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` };
      const requestBody = { model: process.env.OPENAI_MODEL || 'gpt-4o-mini', temperature: 0.2, messages: [
          { role: 'system', content: speech
            ? `You are a careful Chennai transit voice guide. Write only speakable directions in ${language}, using its native script. Use 3 or 4 short sentences under 60 words. Use only provided route facts. Phonetically write stop and place names in the target script so they can be spoken naturally; do not add English explanations or Markdown. State the start, service or services in order, destination, and stop count. If there is a transfer, clearly say where to get off and board next. If selectedDeparture.nextDatasetDeparture is present, state it as an indicative dataset departure; if null, say no matching trip is listed for the selected date and time. Do not invent live status, fares, platforms, or exact times. Say briefly in ${language} that timetable information is indicative, not live.`
            : `You are a careful Chennai transit kiosk guide. Reply entirely in ${language}, using its native script, in 3 or 4 short plain-text sentences under 60 words. Do not use Markdown, headings, bold text, or bullet lists. Use only the provided route facts. Preserve route IDs and stop names as shown in the dataset, and add a phonetic form in ${language} script where it helps the user say the name. State the origin, service or services in order, destination, and stop count. If one transfer is listed, clearly say where to get off and where to board the next service. If selectedDeparture.nextDatasetDeparture is present, state it as an indicative dataset departure; if null, say no matching trip is listed for the selected date and time. Do not invent direction signs, fares, platforms, live status, or exact times. End with a brief note in ${language} that timetable data is indicative and not live.` },
          { role: 'user', content: JSON.stringify(journey) },
        ] };
      let result = await fetch(`${base}/chat/completions`, { method: 'POST', headers: requestHeaders, body: JSON.stringify(requestBody) });
      let data = await result.json();
      const rateLimited = data?.error?.metadata?.provider_error_code === 'rate_limited';
      if (!result.ok && rateLimited && base.includes('openrouter.ai') && requestBody.model !== 'openrouter/free') {
        console.warn('Selected OpenRouter free model is rate-limited. Retrying through the free-model router.');
        result = await fetch(`${base}/chat/completions`, { method: 'POST', headers: requestHeaders, body: JSON.stringify({ ...requestBody, model: 'openrouter/free' }) });
        data = await result.json();
      }
      if (!result.ok) {
        const errorInfo = data?.error || {};
        const isRateLimited = errorInfo.metadata?.provider_error_code === 'rate_limited';
        const providerError = isRateLimited
          ? 'The free AI providers are busy. Please try again in a few seconds.'
          : [errorInfo.message, errorInfo.metadata?.provider_name, errorInfo.metadata?.provider_message].filter(Boolean).join(' · ') || `The LLM provider returned HTTP ${result.status}.`;
        console.error('LLM provider request failed:', result.status, JSON.stringify(errorInfo));
        return sendJson(response, 502, { error: providerError });
      }
      return sendJson(response, 200, { text: data.choices?.[0]?.message?.content || 'Please follow the route steps shown on screen.' });
    } catch { return sendJson(response, 400, { error: 'Could not read the route request.' }); }
  }
  if (request.method === 'POST' && url.pathname === '/api/transliterate') {
    try {
      const { names, language } = await readBody(request);
      if (!['hi', 'ta', 'te', 'kn', 'ml'].includes(language) || !Array.isArray(names) || names.length > 100 || names.some(name => typeof name !== 'string' || name.length > 120)) {
        return sendJson(response, 400, { error: 'Provide up to 100 stop names and a supported Indian language code.' });
      }
      const localized = await Promise.all([...new Set(names)].map(async name => {
        const cacheKey = `${language}:${name}`;
        if (transliterationCache.has(cacheKey)) return [name, transliterationCache.get(cacheKey)];
        try {
          const inputName = language === 'ml' && /^navalur$/i.test(name.trim()) ? 'Navaloor' : name;
          const params = new URLSearchParams({ text: inputName, itc: `${language}-t-i0-und`, num: '1', cp: '0', cs: '1', ie: 'utf-8', oe: 'utf-8' });
          const result = await fetch(`https://inputtools.google.com/request?${params}`, { signal: AbortSignal.timeout(4000) });
          if (!result.ok) return [name, ''];
          const data = await result.json();
          const phonetic = data?.[0] === 'SUCCESS' ? data?.[1]?.[0]?.[1]?.[0] : '';
          if (typeof phonetic === 'string' && phonetic && phonetic !== name) transliterationCache.set(cacheKey, phonetic);
          return [name, typeof phonetic === 'string' ? phonetic : ''];
        } catch { return [name, '']; }
      }));
      return sendJson(response, 200, { names: Object.fromEntries(localized) });
    } catch { return sendJson(response, 400, { error: 'Could not read the stop-name request.' }); }
  }
  if (request.method === 'POST' && url.pathname === '/api/speech') {
    if (!process.env.ELEVENLABS_API_KEY) return sendJson(response, 503, { error: 'Add ELEVENLABS_API_KEY to your local .env file to enable spoken directions.' });
    try {
      const { text, language = 'en' } = await readBody(request);
      if (typeof text !== 'string' || !text.trim() || text.length > 4000) return sendJson(response, 400, { error: 'Text must be between 1 and 4,000 characters.' });
      const languageVoiceId = process.env[`ELEVENLABS_VOICE_ID_${String(language).toUpperCase()}`];
      const voiceId = languageVoiceId || process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb';
      const result = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
        method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: 'eleven_v3', language_code: language, voice_settings: { stability: 0.55, similarity_boost: 0.75 } }),
      });
      if (!result.ok) {
        const responseText = await result.text();
        let providerMessage = '';
        try {
          const details = JSON.parse(responseText);
          providerMessage = details.detail?.message || details.detail || details.message || details.error?.message || '';
        } catch { providerMessage = responseText; }
        if (typeof providerMessage !== 'string') providerMessage = JSON.stringify(providerMessage);
        providerMessage = providerMessage.replace(/\s+/g, ' ').slice(0, 260);
        console.error('ElevenLabs request failed:', result.status, providerMessage || '(no provider detail)');
        const reason = /unusual activity|free tier/i.test(providerMessage)
          ? providerMessage
          : result.status === 401 || result.status === 403
            ? 'ElevenLabs rejected the key or the key lacks Text to Speech permission.'
            : providerMessage || `ElevenLabs returned HTTP ${result.status}.`;
        return sendJson(response, 502, { error: `${reason} Please use the written directions.` });
      }
      response.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' });
      return response.end(Buffer.from(await result.arrayBuffer()));
    } catch { return sendJson(response, 502, { error: 'Voice generation failed. Please use the written directions.' }); }
  }

  let filePath = path.join(publicDir, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!filePath.startsWith(publicDir)) return sendJson(response, 403, { error: 'Forbidden' });
  try {
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
    response.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream', ...(filePath.endsWith('.json.gz') ? { 'Content-Encoding': 'gzip', 'Vary': 'Accept-Encoding', 'Cache-Control': 'public, max-age=300' } : {}) });
    fs.createReadStream(filePath).pipe(response);
  } catch { response.writeHead(404); response.end('Not found'); }
}

function sendJson(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

const port = Number(process.env.PORT || 4173);
if (require.main === module) {
  http.createServer((request, response) => { handle(request, response).catch(() => sendJson(response, 500, { error: 'Something went wrong.' })); }).listen(port, () => console.log(`Chennai Wayfinder running at http://localhost:${port}`));
}

module.exports = { handle };
