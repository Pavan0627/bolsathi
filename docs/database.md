# Database

PostgreSQL 17. Tables are defined in `apps/api/src/db/schema.ts`; migrations are in
`apps/api/migrations`. Docker applies them at every start.

| Table | Holds |
| --- | --- |
| `languages` | Supported languages, added automatically |
| `users` | Name, email, password hash, Google ID |
| `sessions` | Hashes of login tokens, with expiry |
| `password_resets` | Hashes of reset links, with expiry |
| `live_calls` | When live calls started, for the daily limit |
| `preferences` | Native language, level, goal, daily minutes, timezone |
| `lesson_progress` | Best score and completion per lesson |
| `vocabulary` | Words, with review step and next due time |
| `conversations` | Situation, start, end and report |
| `messages` | What the learner and tutor said |
| `daily_activity` | Practice time per local day |

Deleting a user deletes all their rows. Practice time counts gaps of up to three minutes between
actions; a longer gap counts as a break.

## Change a table

1. Edit `schema.ts`.
2. Run `npm run db:generate` and read the new SQL file.
3. Run `npm run db:migrate`, then `npm run test:integration`.

Never edit a migration that has already been used. Add a new one.

## Back up

```powershell
docker compose exec postgres pg_dump -U bolsathi -Fc -f /tmp/backup.dump bolsathi
docker compose cp postgres:/tmp/backup.dump ./backup.dump
```

The backup contains private conversations. Keep it safe and out of Git.
