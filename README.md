# Wayfinder Chennai

A walk-up transit kiosk for visitors who want simple directions across Chennai buses, metro and suburban rail. It searches the supplied GTFS feed and can use a language model to explain a route, with ElevenLabs text-to-speech for spoken directions.

![Wayfinder Chennai kiosk home screen](public/wayfinder-home.png)

## Run it

Requirements are Node.js 18 or newer. Python 3 is only needed when rebuilding the dataset bundle.

```sh
npm start
```

Open `http://localhost:4173`. The compressed dataset bundle is included, so a fresh clone can run without downloading the original ZIP. To rebuild it, run `npm run build:data`. The build reads `~/Downloads/bb-bus-f27be7.zip` by default. To use another path, run `python3 scripts/build_data.py /path/to/bb-bus-f27be7.zip`.

The generated browser bundle is `public/data/transit.json.gz`. It retains all 6,542 stops, route metadata, every trip and its complete ordered arrival/departure times, calendars, fares, transfers, pathways, shapes, and the supplied CMRL ridership tables. The browser uses route-specific schedule and service-calendar coverage, matches direct and one-transfer itineraries through shared stops, transfers and station pathways, and shows matching fare and ridership facts when available. The server streams the gzip file so the browser decompresses it directly. Timetables and ridership are historical dataset facts, not live predictions.

## AI and voice

Route matching uses GTFS records. The LLM receives the selected route and stop names and returns a concise visitor-friendly explanation. The prompt asks it to avoid Markdown, avoid listing every stop, and not invent live status, fares, platforms or exact timings. If the provider is unavailable, the screen shows a short route summary from the dataset.

Copy `.env.example` to `.env`, then add credentials locally:

```text
OPENAI_API_KEY=your-key
ELEVENLABS_API_KEY=your-key
```

The server reads these keys and calls the providers. Browser JavaScript never receives the keys. `.env` is ignored by Git. `OPENAI_BASE_URL` and `OPENAI_MODEL` select an OpenAI-compatible chat-completions provider. The default is OpenAI with `gpt-4o-mini`.

For an OpenRouter key, use these local settings instead:

```text
OPENAI_BASE_URL=https://openrouter.ai/api/v1
OPENAI_MODEL=prime-intellect/intellect-4:free
```

If that free model is temporarily rate-limited, the server retries once with OpenRouter's `openrouter/free` router. Free models can still be busy or rate-limited.

The voice selector offers English, Hindi and Tamil. English speech reads concise route steps directly. Hindi and Tamil speech use the LLM explanation first, then ElevenLabs speaks it. When ElevenLabs is unavailable, the app tries a matching voice installed on the device. It does not read English text in a selected Hindi or Tamil voice. Spoken playback has pause and resume controls for both ElevenLabs audio and supported device speech.

## Existing tools and the gap we are testing

Chennai already has useful journey-planning tools. The Chennai One app covers bus, metro and train journeys, MTC provides a web journey planner and bus tracking, and CMRL provides a metro travel planner. Wayfinder does not claim that multimodal transit planning is new.

Our design hypothesis is that a walk-up kiosk can serve a visitor who does not speak Tamil with a simpler, spoken, step-by-step explanation and no app installation. We have not verified that competing tools lack these features, so treat this as a user-experience gap to test. The first build is narrower than those services. It matches direct service patterns only and does not yet plan transfers.

- [Chennai One app](https://play.google.com/store/apps/details?id=in.mobility.cumta)
- [MTC journey planner and bus tracking](https://mtcbus.tn.gov.in/)
- [CMRL travel planner](https://travelplanner.chennaimetrorail.org/)

## Data notes

The dataset describes Chennai buses, metro and suburban rail in GTFS. The dataset README says MTC timetables were collected in April 2026, metro timetable dates come from 2021 and should be treated as indicative, and the feed has no Tamil stop names or accessibility flags. The app labels service information accordingly. Route search currently returns direct single-service routes. Transfer and pathway records are retained in the bundle for future multi-leg routing; if no direct service is found, the app says so rather than inventing one.

Dataset sources and licences listed in the supplied README:

- ChennaiGTFS v0.2.0 unified feed, data under ODbL, from [ChennaiGTFS](https://github.com/ungalsoththu/ChennaiGTFS).
- Chennai Metro ridership from [CMRL public passenger-flow figures](https://www.kaggle.com/datasets/subhashb21022/cmrl-datasets), CC BY-SA 4.0.

## Demo story

1. Enter two stops from autocomplete and show a direct route or a one-transfer route from the Chennai dataset.
2. Ask the AI guide to explain the route, including where to change service, then play the directions in the selected language.
3. Explain the data limits honestly. The current route finder returns direct-service matches and treats metro times as indicative.
4. For a slow-internet twist, the route index is generated locally and route search remains local. AI explanation and ElevenLabs generation need network access. Written directions remain visible, and browser speech is attempted when ElevenLabs is unavailable.
