# BolSathi · बोलसाथी

An English speaking coach that explains things in the learner's own language.
*Bol* = speak, *sathi* = companion.

- Talk with Sathi, an AI tutor, in 15 situations, by voice or by typing
- Live voice calls you can interrupt, with an optional realistic video teacher
- Corrections explained in Marathi, Hindi, Telugu, Tamil, Bengali, Gujarati, Kannada or Malayalam
- A report after each conversation: mistakes, better sentences, new words, what to practise next
- 20 lessons from A1 to C2 with listening, speaking and a quiz
- A word list that brings words back just before you forget them
- Placement test, daily goal, streak and progress
- Email or Google login, and password reset

## Set it up

New laptop? Follow **[SETUP.md](SETUP.md)** from step 1. If Docker is already installed:

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/), open and running.

1. In this folder, copy the settings file:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Turn on the tutor (optional; everything else works without it). Create a key at
   [Google AI Studio](https://aistudio.google.com/apikey) and put it in `.env` as `AI_API_KEY=your_key`.
3. Start it. The first time takes a few minutes:
   ```powershell
   docker compose --profile app up --build -d
   ```
4. Open <http://localhost:3000> in Chrome or Edge.

Stop it with `docker compose --profile app down`. Your progress is kept.

**Privacy:** on Gemini's free tier, Google may use the content to improve its products. Do not share
private details with the tutor, or use a paid key. Never commit `.env` or share your key.

**Other AI providers:** any service with an OpenAI-compatible `/chat/completions` endpoint works.
Change `AI_BASE_URL`, `AI_MODEL` and `AI_API_KEY`. Live calls work only with Gemini.

## Change the code

Install [Node.js](https://nodejs.org) 24 or newer, then:

```powershell
npm ci
npm run db:up
npm run db:migrate
npm run dev:api   # terminal 1
npm run dev:web   # terminal 2, then open http://localhost:3000
```

Stop the Docker version of the app first; both use port 3000.

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Strict TypeScript in both apps |
| `npm test` | Unit tests |
| `npm run test:integration` | The API against PostgreSQL, in a separate test database |
| `npm run build` | Production web build |

After changing `apps/api/src/db/schema.ts`, run `npm run db:generate`, then `npm run db:migrate`.
Lessons are in `apps/api/src/content/lessons.ts`; situations are in `scenarios.ts` beside it.

## Before putting it on the internet

Read [Deployment](docs/deployment.md). In short: HTTPS, your real `APP_URL`, `COOKIE_SECURE=true`, a
strong `POSTGRES_PASSWORD`, password reset emails turned on, and backups.

## Guides

| Guide | For |
| --- | --- |
| [Setup](SETUP.md) | A new laptop from start to finish, step by step, with fixes for common problems |
| [Features](docs/features.md) | Turning on live calls, video, Google login and reset emails |
| [GitHub](docs/github.md) | Putting it on your own GitHub account and sharing it |
| [Configuration](docs/configuration.md) | Every setting, and other AI providers |
| [Architecture](docs/architecture.md) | How it works, why, and what is not built yet |
| [Database](docs/database.md) | Tables, migrations and backups |
| [API](docs/api.md) | Every endpoint |
| [Deployment](docs/deployment.md) | Putting it on the internet |
