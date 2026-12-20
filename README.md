# Wayfinder Chennai

**A multilingual, walk-up transit kiosk that turns Chennai bus, metro and suburban rail data into clear, spoken journeys for visitors who do not speak Tamil.**

![Wayfinder Chennai kiosk home screen](public/wayfinder-home.png)

## What it does

- Finds direct and one-transfer bus, metro and suburban rail journeys from the supplied feed.
- Shows ordered stops, recorded schedule ranges and service-calendar coverage, with explicit notes that timetable data is not live.
- Uses a grounded LLM to explain the selected journey in English, Hindi or Tamil.
- Reads spoken directions with pause/resume controls, falling back to a matching device voice when ElevenLabs is unavailable.

**Stack:** Node.js built-in HTTP server and `fetch`; browser JavaScript, HTML and CSS; Python standard-library CSV/ZIP processing for the dataset build; GTFS/CMRL data; OpenAI-compatible chat-completions API; optional ElevenLabs text-to-speech.

## Run it

Requirements are Node.js 18 or newer. Python 3 is only needed when rebuilding the dataset bundle.

```sh
npm start
```

Open `http://localhost:4173`. The compressed dataset bundle is included, so a fresh clone can run without downloading the original ZIP. To rebuild it, run `npm run build:data`. The build reads `~/Downloads/bb-bus-f27be7.zip` by default. To use another path, run `python3 scripts/build_data.py /path/to/bb-bus-f27be7.zip`.

The generated browser bundle is `public/data/transit.json.gz`. It retains all 6,542 stops, route metadata, every trip and its complete ordered arrival/departure times, calendars, fares, transfers, pathways, shapes, and the supplied CMRL ridership tables. It contains MTC buses, Chennai Metro and suburban rail. Search suggestions group platform records under their station name, while route matching still uses the underlying platform records. The browser uses route-specific schedule and service-calendar coverage, matches direct and one-transfer itineraries through shared stops, transfers and station pathways, and shows matching fare and ridership facts when available. The server streams the gzip file so the browser decompresses it directly. Timetables and ridership are historical dataset facts, not live predictions.

## Round 1 design plan

- **Drawn user:** A tourist visiting Chennai who does not speak Tamil and is unfamiliar with local stop names and transfers.
- **Problem:** Existing transit information is spread across route, fare and journey tools; a visitor needs a clear answer to “where do I board, where do I change, and where do I get off?”
- **Dataset:** The supplied Chennai GTFS and CMRL ridership data. Route search uses the stop patterns, trips, calendars, transfer and pathway records; results can show matching fare and station-ridership details.
- **Format:** A large-touch, walk-up kiosk with stop suggestions, direct or one-transfer itineraries, a concise route explanation, and spoken directions in English, Hindi or Tamil.
- **Integration challenge:** Preserve exact stop and service records while turning them into a short, ordered visitor instruction. The LLM explains only the selected route facts; route matching and written directions use the local dataset if the LLM is unavailable.
- **Novelty claim:** The contribution is the kiosk-first, visitor-oriented combination of local Chennai transit data, transfer guidance and spoken instructions. Multimodal route planning itself is not claimed as new, and the project does not claim that existing tools lack a particular feature.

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

## Team

Solo team: **Srinidhi Vishal Chejarla**. All commits in this repository are from the team member who built the project.

## Existing tools and the gap we are testing

Chennai One already combines bus, metro and suburban train journey planning, while MTC and CMRL provide their own route, schedule or fare tools. The design hypothesis to test is whether a walk-up kiosk with a short, spoken transfer explanation is a better fit for a visitor unfamiliar with Chennai than opening a commuter app or separate transit websites. We do not claim that the other tools lack English or voice features.

- [Chennai One app](https://play.google.com/store/apps/details?id=in.mobility.cumta)
- [MTC journey planner and bus tracking](https://mtcbus.tn.gov.in/)
- [CMRL travel planner](https://travelplanner.chennaimetrorail.org/)

## Data notes

The dataset describes Chennai buses, metro and suburban rail in GTFS. The dataset README says MTC timetables were collected in April 2026, metro timetable dates come from 2021 and should be treated as indicative, and the feed has no Tamil stop names or accessibility flags. The app labels service information accordingly. Route search supports direct journeys and one transfer; if neither is found, it says so rather than inventing a route. The feed is transit data, not a directory of attractions or restaurants: visitors can plan to stops such as Marina Beach, but this version does not recommend places to see or eat.

Dataset sources and licences listed in the supplied README are documented separately in [DATA-LICENSES.md](DATA-LICENSES.md). The root [LICENSE](LICENSE) applies to the project source code, not the third-party dataset bundle.

- ChennaiGTFS v0.2.0 unified feed, data under ODbL, from [ChennaiGTFS](https://github.com/ungalsoththu/ChennaiGTFS).
- Chennai Metro ridership from [CMRL public passenger-flow figures](https://www.kaggle.com/datasets/subhashb21022/cmrl-datasets), CC BY-SA 4.0.

## Demo story

1. Show the suburban rail route Chennai Egmore → Tambaram and a Chennai Metro route such as Airport → Central Metro.
2. Show a one-transfer bus journey, then ask the AI guide to explain the handoff and play the directions in the selected language.
3. Explain the data limits honestly. Timetable ranges come from the supplied feed, not live departures; metro data may be especially dated.
4. The AI explanation depends on an external provider. If it is unavailable, the app gives a concise dataset-based route summary. Spoken directions use ElevenLabs when available and a matching device voice as fallback.
