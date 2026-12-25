# Put it online

The app has only been run locally so far. This is the plan for a small server (VPS), not a record of
a finished deployment.

## Before inviting people

- [ ] Turn on [password reset emails](features.md#password-reset-emails) and test one.
- [ ] Consider adding email verification at sign-up, which does not exist yet.
- [ ] Publish a privacy policy: the app stores emails and conversations, and sends chats to an AI provider.
- [ ] Prefer a paid AI key, and set a spending limit with the provider.
- [ ] Schedule [backups](database.md#back-up) and test restoring one.

## Steps

1. Get a Linux server with Docker, and point your domain at it.
2. Clone the repository and create `.env` with:
   - a long random `POSTGRES_PASSWORD` (letters and digits), set **before** the first start
   - `APP_URL=https://your-domain.example` and `COOKIE_SECURE=true`
   - your AI settings
3. Run `docker compose --profile app up --build -d`.
4. Put an HTTPS proxy in front of port 3000. With [Caddy](https://caddyserver.com), the `Caddyfile` is:

   ```text
   your-domain.example {
       reverse_proxy 127.0.0.1:3000
   }
   ```

5. Open only ports 80 and 443, plus SSH, in the firewall. The database and web app listen on
   `127.0.0.1` only, and the API is not published at all.

HTTPS is required: browsers block the microphone on plain HTTP sites other than `localhost`.
The proxy must overwrite `X-Forwarded-For` rather than trust the visitor's value; Caddy does by default.
