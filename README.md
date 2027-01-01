[![SimPictures - The Perfect Place for Your Screenshots](https://github.com/user-attachments/assets/81f42cba-97f1-4fca-bcb3-7548c767ec16)](https://www.simpictures.com/)

### Website for sharing flight simulator screenshots. Repository of aircraft, airlines and addons.

[SimPictures](https://www.simpictures.com/) is a community for flight
simulation enthusiasts who care about photography, inspired by real-world
spotting sites like JetPhotos and Planespotters. It spans every simulator (MSFS,
X-Plane, DCS and more) rather than just one.

Each upload carries metadata: simulator, aircraft, addon, airline, route,
category and subcategory. Viewers can see exactly what went into a scene and
discover addons for their own setups. Over time this has grown into a database
of airframes and the addons behind them.

Every submission is reviewed by volunteer screeners against the
[guidelines](https://www.simpictures.com/docs/guidelines). A decision stands
only once two screeners independently agree, disagreements are escalated. New
aircraft, addons and airlines are researched by the team before they are added,
so the database matches what is actually available for each simulator. More in
[About](https://www.simpictures.com/docs/about).

## Repository

| path                      | contents                                                 |
| ------------------------- | -------------------------------------------------------- |
| `apps/web`                | Next.js website                                          |
| `apps/discord-bot`        | Discord bot, consumes events from SQS                    |
| `functions/image-process` | Lambda for image cropping and optimization               |
| `functions/gdpr-export`   | Lambda that builds GDPR data export archives             |
| `functions/maintenance`   | Lambda for scheduled backups and clean-up                |
| `packages/db`             | Drizzle schema, migrations, data import and seed scripts |
| `packages/shared`         | Code shared between the apps and functions               |
| `terraform`               | Infrastructure, `prod` for AWS and `local` for MiniStack |

## Local development

The recommended setup is the dev container, which needs only Docker. To run
on the host instead, see [Without the dev container](#without-the-dev-container).

### Dev container

Open the repository in its dev container, in VS Code with the Dev Containers
extension and _Reopen in Container_, or with the CLI:

```bash
devcontainer up --workspace-folder .
devcontainer exec --workspace-folder . bash
```

Postgres, MiniStack and Mailpit start with it. `pnpm install` and
`pnpm env:init` run when the container is created, `pnpm ministack:bootstrap`
on every start. The ports below are published on the host as usual. On the
first run, set up the database and start the app inside the container:

```bash
pnpm db:migrate
pnpm db:airports           # OurAirports data with patches and carriers
pnpm db:aircraft-types     # aircraft types fetched and parsed from JO 7360.1
pnpm db:seed               # seed users, catalog and pictures
pnpm dev
```

Open http://localhost:3000.

Stop the container by closing the editor window, MiniStack saves its state only
on a clean shutdown. If its resources are missing (e.g. `QueueDoesNotExist`),
run `pnpm ministack:bootstrap`, it creates only what is missing.

The container has its own Postgres and MiniStack data, separate from
`pnpm local:up` on the host. The two use the same ports, so run one at a time.
`node_modules` is shared with the host checkout, switching between the two
reinstalls it. The `local:*` and `db:logs` scripts need Docker and do not work
inside the container. To start over, stop it and remove the
`simpictures-devcontainer_*` volumes on the host.

The container also installs caveman, rtk and graphify for Claude Code, with
caveman on by default. Versions are pinned in `.devcontainer/install-ai-tools.sh`,
re-run it after changing them. To turn caveman off, set `CAVEMAN_DEFAULT_MODE` to
`off` under `env` in `~/.claude/settings.json`.

The host ssh-agent is forwarded into the container on Docker Desktop and
OrbStack, so `git` over SSH uses your host keys. With native Docker on Linux,
set `HOST_SSH_AUTH_SOCK` to your `SSH_AUTH_SOCK` before opening the editor, your
user ID must match the container's `node` user (1000). Otherwise the container
has no agent.

The container sees only the keys loaded into the host agent, check with
`ssh-add -l`. On macOS, add the key once with
`ssh-add --apple-use-keychain ~/.ssh/id_ed25519` and keep it loaded after
reboots with this in the host's `~/.ssh/config`:

```
Host *
  AddKeysToAgent yes
  UseKeychain yes
  IdentityFile ~/.ssh/id_ed25519
```

If `ssh-add -l` in the container fails with `Permission denied`, Docker Desktop
has recreated the socket as root-only, which happens when it restarts while the
container is running. Reopen the container, or run
`sudo chown node:node /run/host-services/ssh-auth.sock`.

### Without the dev container

Prerequisites:

- Node 26 (what CI and the Lambdas run)
- pnpm, the version pinned in `package.json` (`npm install -g corepack && corepack enable` picks it up)
- Docker with Compose
- Terraform >= 1.10 (OpenTofu works too)

```bash
pnpm install
pnpm env:init              # .env from every .env.example, never overwrites

pnpm local:up              # Postgres, MiniStack, Mailpit
pnpm ministack:bootstrap   # buckets, queues, SSM parameters and Lambdas in MiniStack
pnpm db:migrate
pnpm db:airports
pnpm db:aircraft-types
pnpm db:seed
pnpm dev
```

Open http://localhost:3000.

### Configuration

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

All seeded accounts use the password `simpictures`. The admin role needs
two-factor authentication, so add a passkey to SeedAdmin in the account settings
before using the admin tools.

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
pnpm db:generate       # new migration after a schema change, new columns need a verdict in functions/gdpr-export/src/exportPlan.ts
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

## License

SimPictures is source-available under the
[PolyForm Noncommercial License 1.0.0 with an additional condition](LICENSE.md).
In short, the license text decides:

- You can use, change and share the code for noncommercial purposes.
- Services based on it must show a visible "Based on SimPictures" credit that
  links to https://www.simpictures.com.
- Commercial use needs separate written permission, contact
  [nikolai@simpictures.com](mailto:nikolai@simpictures.com).
- The SimPictures name, logo and members' pictures are not covered.

To contribute, see [CONTRIBUTING.md](CONTRIBUTING.md).
