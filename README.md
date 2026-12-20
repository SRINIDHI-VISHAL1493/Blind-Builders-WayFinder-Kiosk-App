# Wayfinder Chennai

**A walk-up transit kiosk that helps visitors who do not understand English plan and follow journeys around Chennai in their regional language.**

![Wayfinder Chennai kiosk home screen](public/wayfinder-home.png)

Public repository: [SRINIDHI-VISHAL1493/Blind-Builders-WayFinder-Kiosk-App](https://github.com/SRINIDHI-VISHAL1493/Blind-Builders-WayFinder-Kiosk-App)

## The idea

The drawn user is a visitor who wants to explore Chennai but may not know local stop names or how to transfer between buses, metro and suburban rail. Wayfinder turns the supplied transit records into a simple kiosk flow: choose two stops, review the route, ask for a concise explanation, and read or hear directions in English, Hindi, Tamil, Telugu, Kannada or Malayalam.

Chennai One already combines bus, metro and suburban train journey planning. MTC and CMRL also provide their own route, schedule or fare tools. Our hypothesis is that a walk-up kiosk with a clear spoken transfer explanation is a useful fit for visitors unfamiliar with Chennai. We do not claim that other tools lack English or voice features.

## Snowball twist and kiosk design

The Snowball twist is that the visitor does not understand English. Wayfinder responds with Hindi, Tamil, Telugu, Kannada and Malayalam controls and route guidance, plus regional-script search aliases for common demo stops. English dataset stop names stay visible beside pronunciation aids so visitors can compare them with station and bus-stop signs. Spoken directions are an optional aid; written route steps remain available when a suitable voice or speech provider is unavailable.

The kiosk format is designed for walk-up use: choose a start and destination, filter bus, Metro or suburban rail, then follow the ordered stops and transfer instructions. Large touch targets, short route explanations, and pause/resume audio keep the main journey flow usable without an account or a long setup.

## Features

- Stop autocomplete groups station platforms under the station name.
- Shows English stop names with on-demand local-script pronunciation aids in Hindi, Tamil, Telugu, Kannada and Malayalam. Curated bilingual search aliases cover common demo stops such as Airport, Central, Egmore, Tambaram, Marina Beach, Valluvar Kottam, Fort St. George Museum and the featured food stops. Other stops remain searchable by their supplied dataset spelling. Pronunciation aids are not official translated station names and need network access.
- Persistent Bus, Metro and Train filters let visitors narrow the route options.
- Localizes kiosk controls, route details and spoken fallback into English, Hindi, Tamil, Telugu, Kannada and Malayalam. The selected language is remembered on the device.
- Finds direct and one-transfer journeys across MTC buses, Chennai Metro and suburban rail.
- Lets visitors choose a date and time, then checks the next supplied departure for each route and the matching scheduled transfer. A missing match is called out; schedules are not live.
- Adds a small Eat/See guide with named destinations linked to supplied transit stops. Cards include links to Chennai District tourism, the Ministry of Tourism's Utsav food-walk listing, or the restaurant's official locations page. Opening hours and current availability are not checked.
- Checks one-transfer options against shared service dates and scheduled arrival/departure times, with a five-minute minimum transfer allowance unless the feed specifies more.
- Shows ordered stops, dataset departure ranges, service calendar, matching fares, and official operator links. Metro options can show historical weekday/weekend station averages, a recent daily sample chart, and network-wide busy-hour context; these are sample observations, not live crowd levels.
- Uses an LLM to explain the selected route facts without inventing live service information.
- Plays spoken directions with pause/resume controls. A language-specific voice status distinguishes a configured hosted speech key from a matching installed device voice. If neither is available, the route text remains visible.
- Keeps route search and written directions available from the local dataset if the LLM provider is unavailable.

## Run it

Requirements: Node.js 18 or newer. Python 3 is only needed to rebuild the dataset. The app has no npm package dependencies.

```sh
npm start
```

Open `http://localhost:4173`. The compressed dataset bundle is included, so a fresh clone starts without downloading the source archive or adding API keys. To rebuild the bundle, run:

```sh
npm run build:data
```

By default, the build reads `~/Downloads/bb-bus-f27be7.zip`. To use another archive:

```sh
python3 scripts/build_data.py /path/to/bb-bus-f27be7.zip
```

## Deploy on Vercel

The `api/[...path].js` Node.js Function handles the app's `/api/status`, `/api/explain`, `/api/speech` and `/api/transliterate` requests. Vercel serves the site files from `public/`. Import the GitHub repository into Vercel with the **Other** framework preset and `public` as the output directory. Add `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL` and `ELEVENLABS_API_KEY` in **Project Settings → Environment Variables** as needed, then deploy again. Keep API keys out of GitHub. The ElevenLabs account must have active Text to Speech access for hosted speech generation; the browser voice fallback depends on voices installed on the visitor's device.

## AI and voice setup

AI services are optional for starting the app. To enable them, copy `.env.example` to `.env` and add your own keys:

```text
OPENAI_API_KEY=your-key
ELEVENLABS_API_KEY=your-key
```

Keys stay on the server and `.env` is ignored by Git. For an OpenRouter-compatible key, set:

```text
OPENAI_BASE_URL=https://openrouter.ai/api/v1
OPENAI_MODEL=prime-intellect/intellect-4:free
```

If that free model is rate-limited, the server retries once with OpenRouter’s `openrouter/free` router. Free providers may still be busy. The guide then falls back to a short route summary in the selected language. Spoken directions use ElevenLabs v3 with a language-specific code, or a matching voice installed on the device. Optional per-language ElevenLabs voices can be configured with `ELEVENLABS_VOICE_ID_HI`, `ELEVENLABS_VOICE_ID_TA`, `ELEVENLABS_VOICE_ID_TE`, `ELEVENLABS_VOICE_ID_KN` and `ELEVENLABS_VOICE_ID_ML`; otherwise the shared `ELEVENLABS_VOICE_ID` is used. Station names remain in the dataset’s original spelling so visitors can match them to signs; generated guides can also provide a phonetic form.

## Dataset and limits

The compressed bundle at `public/data/transit.json.gz` contains 6,542 stops, 5,402 route records and all 48,431 trip schedules with their stop times, plus the supplied calendar, fare, transfer, pathway, shape and CMRL ridership tables. Search uses station/platform relationships, direct and one-transfer patterns, schedules and calendars. Matching fare and official operator information is shown when available. Historical Metro station summaries are displayed when a route endpoint matches a sampled station; they are not live crowd estimates.

Timetables are not live. The supplied dataset README says MTC timetable data was collected in April 2026 and Chennai Metro timetable dates are from 2021. The feed has no official regional-language stop names or accessibility flags. The app keeps supplied English names as canonical labels, shows phonetic spellings, and has curated regional-script search aliases for common demo locations. Eat/See combines transit stop anchors with a small editorial destination list. Its external sources are [Chennai District tourism](https://chennai.nic.in/tourism/places-of-interest/) for Marina Beach, Valluvar Kottam and Fort St. George Museum; the [Ministry of Tourism's Utsav listing](https://utsav.gov.in/view-event/heritage-food-walk-chennai-1) for historic Triplicane food stops; and [Sri Krishna Sweets' official location page](https://srikrishnasweets.com/pages/sri-krishna-sweets-stores). It does not verify opening hours or current availability. MTC source data was collected in April 2026; Metro timetable records date to 2021. Each route labels these source dates, and every displayed timetable remains indicative rather than live.

Dataset attribution and source licences are listed in [DATA-LICENSES.md](DATA-LICENSES.md). The root [MIT license](LICENSE) applies to project code and documentation, not the bundled third-party data.

## Demo flow

1. Enter **Chennai Egmore → Tambaram** to show a suburban rail journey.
2. Enter **Airport → Central Metro** to show a metro journey.
3. Show a one-transfer bus journey, switch the interface to a regional language, then use the AI guide and spoken directions to explain the handoff.
4. Be clear that recorded schedules are indicative, not live. If the AI provider is unavailable, show the dataset-based summary.

## Team

Solo team: **Srinidhi Vishal Chejarla**.

## Technology

Node.js built-in HTTP server and `fetch`; browser JavaScript, HTML and CSS; Python standard-library CSV and ZIP processing for data builds; an OpenAI-compatible chat-completions API; optional ElevenLabs text-to-speech.
