# Turn on the extra features

Lessons, words and progress work straight away. Each feature below needs your own free or paid
account. Put the values in `.env`, then run `docker compose --profile app up -d`. Buttons for features
that are not set up stay hidden.

| Feature | You need | Cost |
| --- | --- | --- |
| Tutor and live voice calls | Gemini API key | Has a free tier |
| Realistic video teacher | LiveAvatar API key, plus the Gemini key | Free sandbox, then paid |
| Google login | Google OAuth client | Free |
| Password reset | An email account that allows SMTP | Usually free |

Prices and limits change, so check each provider's site.

## Tutor and live voice calls

1. Create a key at [Google AI Studio](https://aistudio.google.com/apikey).
2. Set `AI_API_KEY` in `.env`. The other `AI_` and `LIVE_` lines already have working values.
3. Open a conversation and choose **Switch to a live call**.

A call lasts up to 15 minutes. On the free tier, Google may use the content to improve its products.

## Realistic video teacher

1. Create an account and API key at [LiveAvatar](https://app.liveavatar.com).
2. Set `LIVEAVATAR_API_KEY`. Keep `LIVEAVATAR_SANDBOX=true` to try it free: one fixed avatar, about
   one minute per call. When the video ends, the call continues with voice.
3. Start a live call with **Show a realistic video teacher** ticked.

For longer calls and your choice of teacher, set `LIVEAVATAR_SANDBOX=false`, put an avatar's ID in
`LIVEAVATAR_AVATAR_ID`, and raise `LIVEAVATAR_MAX_SECONDS` up to your plan's limit. This uses credits.
This command lists avatars:

```powershell
curl.exe -H "X-API-KEY: YOUR_KEY" "https://api.liveavatar.com/v1/avatars/public"
```

## Google login

1. Open [Google Cloud clients](https://console.developers.google.com/auth/clients). Create a project
   and fill in the branding page if asked.
2. Choose **Create Client**, then **Web application**.
3. Under *Authorized redirect URIs*, add exactly:
   - on your computer: `http://localhost:3000/api/v1/auth/google/callback`
   - on your website: `https://your-domain.example/api/v1/auth/google/callback`
4. Copy the client ID and secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Google shows the
   secret only once.

While the Google app is in testing mode, only the test users you add there may be able to log in.

If someone registered with a password but never proved they own the email, the first Google login turns
that password off. This stops a stranger from keeping access to an account made with your address.
**Forgot your password?** sets a new one.

## Password reset emails

With Gmail:

1. Turn on 2-Step Verification for the account that will send the emails.
2. Create an [app password](https://myaccount.google.com/apppasswords). Work and school accounts may
   not offer this.
3. In `.env`:

   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=your-address@gmail.com
   SMTP_PASSWORD=your-16-character-app-password
   EMAIL_FROM=your-address@gmail.com
   ```

Any other SMTP service works too. Links work once, for 30 minutes, and signing in with a new password
signs out every other device.
