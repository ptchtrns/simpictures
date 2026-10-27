[![SimPictures - The Perfect Place for Your Screenshots](https://github.com/user-attachments/assets/81f42cba-97f1-4fca-bcb3-7548c767ec16)](https://www.simpictures.com/)

### Website for sharing flight simulator screenshots. Repository of aircraft, airlines and addons.

## Local development

### Prerequisites

- Node 24 (what CI and the Lambdas run)
- pnpm, the version pinned in `package.json` (`corepack enable` picks it up)
- Docker with Compose
- Terraform >= 1.10 (OpenTofu works too)

### First run

```bash
pnpm install
pnpm env:init              # .env from every .env.example, never overwrites

pnpm local:up              # Postgres, MiniStack, Mailpit
pnpm ministack:bootstrap   # buckets, queues, SSM parameters and Lambdas in MiniStack
pnpm db:migrate
pnpm db:airports           # OurAirports data with patches and carriers
pnpm db:aircraft-types     # aircraft types fetched and parsed from JO 7360.1
pnpm db:seed               # seed users, catalog and pictures
pnpm dev
```

Open http://localhost:3000.

In `apps/web/.env`, `AWS_ENDPOINT_URL` is what keeps the app local: without it
the AWS SDK calls real AWS. Other empty values fall back to the development
defaults in `apps/web/src/lib/config.schema.ts`, and
`terraform -chdir=terraform/local output env` prints the MiniStack values.

Third-party integrations (Patreon, Discord connections, IVAO, Brevo, ZeptoMail,
Edge Config) are optional in development. Without their keys the feature is
disabled, and the dev server lists which ones at startup. Add keys only for the
integration you work on. Deployed environments require all of them.

### Seed data

`pnpm db:seed` loads the accounts (with their logins and roles), catalog and
pictures from the JSON files in `packages/db/scripts/data/seed/`. Run
`pnpm db:airports` before it, otherwise seeded pictures lose their airport
links. Both are re-runnable.

All seeded accounts use the password `simpictures`.

| username     | email                           | roles                              |
| ------------ | ------------------------------- | ---------------------------------- |
| SeedAdmin    | admin@seed.simpictures.local    | email_verified, screener, admin    |
| SeedScreener | screener@seed.simpictures.local | email_verified, screener           |
| SeedPilot    | pilot@seed.simpictures.local    | email_verified, patreon_supporter  |
| SeedSpotter  | spotter@seed.simpictures.local  | email_verified                     |

### Ports

| port      | service                                                      |
| --------- | ------------------------------------------------------------ |
| 3000      | web                                                          |
| 3001      | Postgres (`user` / `password`, database `simpictures`)       |
| 4566      | MiniStack                                                    |
| 8025      | Mailpit inbox                                                |
| 9001-9003 | Lambda dev servers (image-process, gdpr-export, maintenance) |

### Discord bot

The bot needs a real bot token and server IDs in `apps/discord-bot/.env`.
Without them, run everything else:

```bash
pnpm turbo dev --filter='!@simpictures/discord-bot'
```

### Runs differently locally

- **Rekognition** has no emulator, uploads skip it.
- **Scheduled jobs**, run them by hand, e.g.
  `pnpm --filter @simpictures/maintenance invoke -- --job hourly`.
- **Screening queue**: with `APP_ENV=development`, screeners can also pull
  their own submissions.

### Useful commands

```bash
pnpm local:reset       # wipe Postgres and MiniStack, then bootstrap, migrate and seed again
pnpm ministack:reset   # recreate MiniStack resources only
pnpm db:generate       # new migration after a schema change
pnpm format            # Prettier
```

### Before shutting down

```bash
pnpm local:down
```

MiniStack saves its resources only when the container stops cleanly. Docker
Desktop on Linux does not stop containers on logout or shutdown, systemd kills
its VM directly, so MiniStack comes back empty and the app fails with errors
like `QueueDoesNotExist`. Postgres survives either way.

What MiniStack contains, and why Lambdas run as host dev servers, is commented
in [terraform/local/main.tf](terraform/local/main.tf).
