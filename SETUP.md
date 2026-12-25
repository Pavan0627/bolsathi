# Set up BolSathi on a new laptop

Start here with an empty laptop and go in order. Each step ends with a check, so do not move on until
the check passes. Plan about 30 to 60 minutes, mostly waiting for downloads.

**Must do:** steps 1 to 6. **Optional:** steps 7 to 11.

You need Windows 10 or 11, administrator access, internet, about 10 GB of free space, and Chrome or
Edge. For a Mac or Linux, see [the notes below](#mac-or-linux).

---

## Step 1. Turn on WSL

Docker needs this part of Windows.

1. Click **Start**, type `powershell`, right-click **Windows PowerShell**, choose **Run as administrator**.
2. Run:

   ```powershell
   wsl --install --no-distribution
   ```

3. Restart the laptop, even if it does not ask.

**Check:** open PowerShell again and run `wsl --status`. It should show no error.

## Step 2. Install Docker Desktop

1. In PowerShell, run:

   ```powershell
   winget install -e --id Docker.DockerDesktop
   ```

   If `winget` is not found, download it from [docker.com](https://www.docker.com/products/docker-desktop/).
2. Open **Docker Desktop** from the Start menu and accept the terms. You can skip signing in.
3. Wait until it says the engine is running.

**Check:** open a **new** PowerShell window and run:

```powershell
docker run --rm hello-world
```

It should print "Hello from Docker!".

## Step 3. Get the project

Choose **one** way.

**A. From the zip.** Copy `bolsathi.zip` to the laptop, right-click it, choose **Extract All**, and
type `C:\` as the place. You should get the folder `C:\bolsathi`.

**B. From GitHub.** This makes updates easier.

```powershell
winget install -e --id Git.Git
```

Close PowerShell, open it again, then:

```powershell
cd C:\
git clone https://github.com/Pavan0627/bolsathi.git
```

If Windows does not let you write to `C:\`, use `cd $HOME` instead, and use that folder below.

**Check:** this should print `True`.

```powershell
cd C:\bolsathi
Test-Path docker-compose.yml
```

If it prints `False`, you may have a folder inside a folder. Run `cd bolsathi` and check again.

## Step 4. Create your private settings file

```powershell
Copy-Item .env.example .env
```

All your keys and passwords go in `.env`. Git ignores this file, so it is never uploaded. It is also
not in the zip, so every laptop needs its own.

**Check:** `Test-Path .env` prints `True`.

## Step 5. Start BolSathi

```powershell
docker compose --profile app up --build -d
```

The first time takes several minutes. Later starts take seconds.

**Check:**

```powershell
docker compose ps
```

`postgres`, `api` and `web` should all say `Up`.

## Step 6. Open it and create an account

1. Open <http://localhost:3000> in Chrome or Edge.
2. Choose **Start learning**, enter your name, email and a password of at least 10 characters.
3. Choose your language and level, or take the 2-minute test.
4. Open a lesson and finish its quiz.

**Check:** the **Today** page shows 1 lesson done. The basic app now works.

---

## Step 7. Turn on the AI tutor and live calls

1. Sign in at [Google AI Studio](https://aistudio.google.com/apikey) with a personal Google account.
2. Create an API key and copy it. Treat it like a password.
3. Open the settings file:

   ```powershell
   notepad .env
   ```

4. Find `AI_API_KEY=` and paste the key straight after `=`, with no spaces or quotes. Save and close.
5. Apply the change:

   ```powershell
   docker compose --profile app up -d
   ```

**Check:**

1. Refresh the page and open **Tutor**, then **Free conversation**.
2. Type "Yesterday I go to office". Sathi should reply with a correction.
3. Choose **Tap to speak**, allow the microphone, speak, then choose **I'm done, send**.
4. Choose **Switch to a live call**, then **Start live call**, and talk. Headphones work best.
5. Choose **End and get report**.

On the free tier, Google may use these chats to improve its products.

## Step 8. Turn on password reset emails

This example uses Gmail.

1. Turn on [2-Step Verification](https://myaccount.google.com/security).
2. Create an [app password](https://myaccount.google.com/apppasswords) and copy it. It is shown once.
3. Run `notepad .env` and fill in:

   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=your-address@gmail.com
   SMTP_PASSWORD=yourapppasswordwithoutspaces
   EMAIL_FROM=your-address@gmail.com
   ```

4. Run `docker compose --profile app up -d`.

**Check:** log out in **Settings**, choose **Log in**, then **Forgot your password?**. The email should
arrive within a few minutes. Look in spam too.

## Step 9. Turn on Google login

1. Open [Google Cloud clients](https://console.developers.google.com/auth/clients). Create a project
   and fill in the branding page if asked.
2. Choose **Create Client**, then **Web application**.
3. Under **Authorized redirect URIs**, add exactly this:

   ```text
   http://localhost:3000/api/v1/auth/google/callback
   ```

4. Create it, and copy the client ID and secret. The secret is shown once.
5. Run `notepad .env` and fill in `GOOGLE_CLIENT_ID=` and `GOOGLE_CLIENT_SECRET=`.
6. Run `docker compose --profile app up -d`.

**Check:** the log in page shows **Continue with Google**, and it works. If Google refuses, add your
email as a test user in the same Google project.

## Step 10. Turn on the realistic video teacher

Do step 7 first.

1. Create an account and an API key at [LiveAvatar](https://app.liveavatar.com).
2. Run `notepad .env`, fill in `LIVEAVATAR_API_KEY=`, and keep `LIVEAVATAR_SANDBOX=true`.
3. Run `docker compose --profile app up -d`.

**Check:** start a live call with **Show a realistic video teacher** ticked. In the free sandbox the
video lasts about a minute, then the call continues with voice. Longer video needs paid credits; see
[Features](docs/features.md#realistic-video-teacher).

## Step 11. Bring your accounts and progress from the old laptop

Skip this to start fresh. It **replaces everything** in BolSathi on the new laptop.

**On the old laptop**, in its `bolsathi` folder:

```powershell
docker compose exec postgres pg_dump -U bolsathi -Fc -f /tmp/backup.dump bolsathi
docker compose cp postgres:/tmp/backup.dump ./backup.dump
```

Copy `backup.dump` to the new laptop's `bolsathi` folder with a USB drive. It holds private
conversations, so do not upload it or email it.

**On the new laptop**, after step 6:

```powershell
docker compose stop api web
docker compose cp ./backup.dump postgres:/tmp/backup.dump
docker compose exec postgres pg_restore -U bolsathi -d bolsathi --clean --if-exists --single-transaction /tmp/backup.dump
docker compose --profile app up -d
```

**Check:** log in with your old email and password. Then delete `backup.dump` from both laptops.

---

## Every day

Open Docker Desktop first, then PowerShell, then `cd C:\bolsathi`.

| To do this | Run |
| --- | --- |
| Start, or apply a changed `.env` | `docker compose --profile app up -d` |
| Stop, keeping progress | `docker compose --profile app down` |
| See errors | `docker compose logs api web --tail 50` |
| Update (GitHub copy only) | `git pull`, then `docker compose --profile app up --build -d` |

**Careful:** adding `-v` to the stop command permanently deletes every account and all progress.

## Problems

| What you see | What to do |
| --- | --- |
| `wsl` or Docker says virtualization is off | Turn on virtualization (Intel VT-x or AMD-V) in the laptop's BIOS. Search for your model's steps |
| `failed to connect to the docker API` | Open Docker Desktop and wait until the engine is running |
| `no configuration file provided` | You are in the wrong folder. Run `cd C:\bolsathi` |
| `.env not found` or `copy .env.example to .env` | Do step 4 |
| `port is already allocated` | Close the other program that uses port 3000 or 5433 |
| The page does not open | Wait a minute, then run `docker compose logs api web --tail 50` |
| "The tutor needs an AI key" | Do step 7, including its last command |
| "The tutor is not answering" | Run `docker compose logs api --tail 20`. HTTP 400, 401 or 403 usually means a wrong key, 404 a wrong model name, 429 a used-up limit |
| "Switch to a live call" is missing | Set `AI_API_KEY` to a Gemini key and keep the Gemini `AI_BASE_URL` |
| No "Tap to speak" button | Use Chrome or Edge |
| "The microphone is blocked" | Click the icon left of the address, allow the microphone, reload |
| No Marathi or Hindi voice | Add that language's speech pack in Windows *Settings > Time & language* |
| Google says `redirect_uri_mismatch` | The address in Google must match step 9 exactly |
| No reset email | Check spam, then `docker compose logs api --tail 50` for "reset email failed" |
| Database login fails after changing `POSTGRES_PASSWORD` | The password is fixed when the database is first created. Restore the old one |
| Login works, but you are signed out at once | Set `COOKIE_SECURE=false` when using plain HTTP |

## Mac or Linux

- Skip step 1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/), or Docker
  Engine with the Compose plugin on Linux.
- In step 4, use `cp .env.example .env`. Edit it with any text editor.
- All `docker compose` commands are the same.

## More guides

[Change the code](README.md#change-the-code) · [All settings](docs/configuration.md) ·
[Your own GitHub](docs/github.md) · [Put it online](docs/deployment.md)
