# Setup guide

For anyone starting from the zip or from GitHub, on their own computer and with their own accounts.
Nothing here depends on the original author's accounts.

## 1. Install Docker Desktop

Get it from [docker.com](https://www.docker.com/products/docker-desktop/), open it, and wait until it
says it is running. On Windows, accept WSL 2 if asked and restart the computer.

## 2. Get the project

- **Zip:** right-click it, choose *Extract All*, and open the `bolsathi` folder.
- **GitHub:** `git clone https://github.com/<account>/bolsathi.git`

Open a terminal in the folder that contains `docker-compose.yml`. In Windows File Explorer, type
`powershell` in the address bar and press Enter.

## 3. Create your settings

| Windows PowerShell | macOS or Linux |
| --- | --- |
| `Copy-Item .env.example .env` | `cp .env.example .env` |

## 4. Add your own AI key (optional)

Lessons, words and progress work without a key. The tutor needs one.

1. Sign in at [Google AI Studio](https://aistudio.google.com/apikey) with your own Google account.
2. Create an API key.
3. Open `.env` in a text editor and set `AI_API_KEY=your_key`.

Each person should use their own key. Free limits change, so check them in AI Studio. On the free
tier, Google may use the content to improve its products.

For live calls, the video teacher, Google login and password reset, see [Features](features.md).

## 5. Start

```powershell
docker compose --profile app up --build -d
```

The first start takes a few minutes. Open <http://localhost:3000> in **Chrome or Edge**, create an
account, and allow the microphone when asked.

## Everyday commands

| To do this | Run |
| --- | --- |
| Start, or apply a changed `.env` | `docker compose --profile app up -d` |
| Stop, keeping progress | `docker compose --profile app down` |
| See errors | `docker compose logs api web --tail 50` |
| Update after new code | `git pull`, then the start command from step 5 |

`docker compose --profile app down -v` also **permanently deletes every account and all progress**.

## Problems

| What you see | What to do |
| --- | --- |
| `failed to connect to the docker API` | Open Docker Desktop and wait until it is running |
| `copy .env.example to .env` | Do step 3 |
| `port is already allocated` | Close the other program that uses port 3000 or 5433 |
| "The tutor needs an AI key" | Do step 4, then run the start command again |
| "The tutor is not answering" | Run `docker compose logs api --tail 20`. HTTP 400, 401 or 403 usually means a wrong key, 404 a wrong model name, 429 a used-up limit |
| No "Tap to speak" button | Use Chrome or Edge |
| Google says `redirect_uri_mismatch` | The address in Google must match `APP_URL` exactly, see [Features](features.md#google-login) |
| No reset email | Check spam, then `docker compose logs api --tail 50` for "reset email failed" |
| "Switch to a live call" is missing | Set `AI_API_KEY` to a Gemini key and keep the Gemini `AI_BASE_URL` |
| "The microphone is blocked" | Click the icon left of the address, allow the microphone, reload |
| No Marathi or Hindi voice | Install that language's speech pack in your system settings |
| Database login fails after changing `POSTGRES_PASSWORD` | The password is fixed when the database is first created. Restore the old one |
| Login works, but you are signed out at once | Over plain HTTP, `COOKIE_SECURE` must be `false` |
