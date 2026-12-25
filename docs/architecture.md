# Architecture

```text
Browser -> apps/web (Next.js) -> /api/* -> apps/api (Fastify) -> PostgreSQL
                                                              -> AI provider (tutor and reports)

Turn by turn: the browser does speech recognition and voices; the server only receives text.
Live call:    browser <-> Gemini Live directly, using a single-use token from our API.
              With video: the browser forwards the tutor's audio to LiveAvatar, which streams the face.
```

## Decisions

- **TypeScript for both apps.** Browsers need JavaScript anyway, so one language covers everything.
- **What makes it fast:** prerendered pages, system fonts, no UI library, and no audio on our server.
- **Modular monolith.** One API, with routes split by feature.
- **Learning works without AI.** Lessons, quizzes, words and progress never call the AI provider.
- **Lessons live in code**, versioned and tested with it. Only learner progress is in the database.
- **One origin.** The web app proxies `/api`, so the session cookie is first-party and needs no CORS.
- **Sessions are random tokens in an HttpOnly cookie.** Only their hash is stored, and logout really
  revokes them. Passwords use scrypt.
- **Every learner query filters by owner.** Someone else's data returns 404.
- **AI output is untrusted.** Reports are validated before saving, and text is never rendered as HTML.
- **No pronunciation score.** The app shows which words the browser recognised, and says so.

- **Keys never reach the browser.** Live calls use single-use tokens that also lock the tutor's
  instructions, so a learner cannot turn the call into a general chatbot at your cost.
- **Video failure never ends a call.** If the avatar stops, the same audio plays in the browser.
- **The browser reports live transcripts**, because our server is not in the call. A learner could fake
  their own transcript, which only affects their own report.
- **Reset links** are single-use, hashed in the database and placed after `#`, so they stay out of logs.
- **Google login takes over unverified accounts** with the same email and turns off the old password,
  so registering someone else's address first gains nothing.

## Not built yet

- Email verification at sign-up.
- Separate reading and listening modules, target languages other than English, and payments.
