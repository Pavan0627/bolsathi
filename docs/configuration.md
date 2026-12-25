# Configuration

Settings live in `.env`, which Git ignores. The API checks them at startup and names any bad value.

| Variable | Default | Meaning |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | required by Docker | Database password. Use letters and digits, because it becomes part of a URL |
| `DATABASE_URL` | required | Used by `npm run` commands. Docker builds its own |
| `COOKIE_SECURE` | `true` | `false` only for plain HTTP on your own computer |
| `AI_BASE_URL` | empty | Provider address, without `/chat/completions` |
| `AI_MODEL` | empty | Model name |
| `AI_API_KEY` | empty | Your secret key. Only the API sees it. The tutor is off unless the address, model and key are all set |
| `AI_DAILY_MESSAGE_LIMIT` | `100` | Messages per learner in 24 hours |
| `APP_URL` | `http://localhost:3000` | Address people open, used in emails and Google login |
| `LIVE_MODEL` | `gemini-live-1` | Voice model for live calls |
| `LIVE_DAILY_CALLS` | `10` | Live calls per learner in 24 hours. `0` turns them off |
| `LIVEAVATAR_API_KEY` | empty | Turns on the video teacher |
| `LIVEAVATAR_SANDBOX` | `true` | Free test mode |
| `LIVEAVATAR_AVATAR_ID` | empty | Required when the sandbox is off |
| `LIVEAVATAR_MAX_SECONDS` | `120` | Longest video per call, which caps the cost |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | empty | Turn on Google login |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | port `465` | Email server for password resets |
| `EMAIL_FROM` | `SMTP_USER` | Sender address |
| `API_HOST`, `API_PORT` | `127.0.0.1`, `4000` | Where the API listens |
| `TRUST_PROXY_HOPS` | `1` | Reverse proxies in front of the API, including the web app |
| `API_URL` | `http://127.0.0.1:4000` | Where the web app finds the API. Read when the web app is **built** |

## Use a local model with Ollama

This keeps tutor messages on your own computer. Quality depends on the model, especially for Indian
languages.

```env
AI_BASE_URL=http://host.docker.internal:11434/v1
AI_MODEL=the-model-you-pulled
AI_API_KEY=ollama
```

Ollama ignores the key, but it must not be empty.

With `npm run dev:api`, use `http://127.0.0.1:11434/v1` instead.
