# API

All paths start with `/api/v1`, except `GET /health`. Bodies are JSON. Login is an HttpOnly cookie.
Errors look like `{ "code": "invalid", "message": "Please check: email." }`.

| Method and path | Body | Purpose |
| --- | --- | --- |
| `POST /auth/register` | `name`, `email`, `password` (10+) | Create an account and log in |
| `POST /auth/login` | `email`, `password` | Log in |
| `POST /auth/logout` | | Log out |
| `POST /auth/forgot` * | `email` | Send a reset link. The answer never reveals if the account exists |
| `POST /auth/reset` * | `token`, `password` | Set a new password and log in |
| `GET /auth/google`, `GET /auth/google/callback` * | | Google login |
| `GET /features` * | | Which optional features are on |
| `GET /me` | | Account and preferences |
| `POST /me/delete` | `confirmation`: the password, or the email for Google-only accounts | Delete the account and all its data |
| `GET /languages` * | | Native languages |
| `GET /placement` * | | Placement questions |
| `POST /placement` * | `answers` | Suggested level |
| `PUT /preferences` | `nativeLanguage`, `level`, `goal`, `dailyMinutes`, `timezone` | Save settings |
| `GET /dashboard` | | Progress summary |
| `GET /lessons`, `GET /lessons/:slug` | | Lessons, without quiz answers |
| `POST /lessons/:slug/quiz` | `answers` | Grade a quiz |
| `GET /vocabulary` | | Word list |
| `POST /vocabulary/:id/review` | `known` | Schedule the next review |
| `GET /scenarios` * | | Conversation situations |
| `GET /conversations` | | Latest 50 conversations |
| `POST /conversations` | `scenario` | Start a conversation |
| `GET /conversations/:id` | | Messages and report |
| `POST /conversations/:id/messages` | `content` | Send a message, get the reply |
| `POST /conversations/:id/end` | | End it and create the report |
| `POST /conversations/:id/live` | | Short-lived access for a live call |
| `POST /conversations/:id/transcript` | `messages` | Save what was said in a live call |
| `POST /live-calls/:callId/avatar` | | Start the video teacher |
| `POST /live-calls/:callId/end` | | End the call and stop the video |
| `DELETE /conversations/:id` | | Delete it |

\* Works without logging in.

| Status | Meaning |
| --- | --- |
| 400 | Something in the request is not valid |
| 401 | Not logged in, or wrong login |
| 403 | Wrong password for deletion, or a request from another website |
| 404 | Does not exist, or belongs to someone else |
| 409 | Email taken, setup unfinished, or conversation ended |
| 429 | Too many requests, or the daily limit |
| 502 | An outside service failed; nothing was saved |
| 503 | The feature is not set up, or the database is down |
