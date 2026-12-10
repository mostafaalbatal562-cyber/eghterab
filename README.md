# Eghterab — the real instance

One Node server, one database, real accounts, and the app's own front end served from the same
process. Separate from the demo builds: those stay on mock data and are not part of this repository.

- App: `https://<your-service>.onrender.com/app/`
- Control: `https://<your-service>.onrender.com/control/`

## Requirements

- Node 22 or newer (the server uses `node:sqlite`, which ships with Node 22).
- Nothing else. `npm install` is only needed for the Postgres driver.

## Run it on a machine (local, no accounts)

```bash
git clone <repo> eghterab && cd eghterab
node server.mjs
```

Then open `http://localhost:8787/app/`. With no `DATABASE_URL` the server creates `data/eghterab.db`
(SQLite, one file) and there is nothing to install or configure. The first screen is the setup card:
it asks for the owner's name, phone, email and a password of 10 characters or more, and creates the
single admin account. After that, setup is closed for good because the instance is no longer empty.

On the phone (Android), with the laptop on the same Wi-Fi: open `http://<laptop-ip>:8787/app/` in Chrome
and use Add to home screen. Once the instance is hosted, the same works from anywhere with the https
address. `DEPLOY.md` has the details.

`START.bat` and `CONTROL.bat` do the same thing on Windows: they check for Node, start the server and
open the right page.

## Environment variables

| Name | Required | Secret | What it does |
| --- | --- | --- | --- |
| `DATABASE_URL` | on a host | **yes** | Postgres connection string. Without it the server uses the local SQLite file. On a host whose disk is wiped on redeploy this is what keeps the data. |
| `SETUP_SECRET` | on a host | **yes** | The first-owner key. The setup card refuses to create the admin account without it, so nobody who finds the address first can take the instance. Not needed on a laptop. |
| `PORT` | no | no | Defaults to `8787`. Hosts set it themselves. |
| `MAX_ACCOUNTS` | no | no | The account cap, `20` in the blueprint. Enforced on the server at registration. |
| `PUBLIC_URL` | no | no | The instance's own https address. Render also supplies `RENDER_EXTERNAL_URL`, which the server reads. |
| `SMTP_URL`, `MAIL_FROM` | no | **yes** (`SMTP_URL`) | Gmail app password for verification codes. Nothing emails until these are set, and Control says so. |
| `MAP_TILE_URL`, `MAP_ATTRIBUTION`, `MAP_PROVIDER`, `MAP_MAX_ZOOM` | no | no | Map tiles. Defaults to OpenStreetMap. |

`.env.example` lists the same names with empty values for a local copy. Secrets are typed into the
host's dashboard by the owner. They are never committed and never sent in a
message.

## Deploy (free)

`render.yaml` is a Render blueprint for the web service: `npm install`, then `node server.mjs`, free
plan, Frankfurt. The database is Neon's free Postgres, because Render's free filesystem does not survive
a redeploy. The click path, in order, is in `DEPLOY.md` (section B for Neon, then section C for Render).
After the first deploy the app lives at `https://<service>.onrender.com/app/`.

## Tests

```bash
npm test          # SQLite, 177 checks
npm run test:pg   # the same checks on Postgres (needs DATABASE_URL)
```

## Layout

```
server.mjs          the API, the router, static file serving
db.mjs              one database facade for both drivers (SQLite and Postgres)
sqlite.mjs pgdb.mjs pgddl.mjs   the two drivers and the Postgres translation of schema.sql
schema.sql          the single source of the schema; ADDED_COLUMNS in pgddl.mjs migrates old databases
controller.mjs lock.mjs mail.mjs paths.mjs   smaller pieces: control routes, the account lock, email, paths
public/app/         the app the browser loads (built, committed so a host needs no front-end build)
public/control/     Control, same deal
app-ui/             the source of public/app: the screens, the styles, and build.mjs
DEPLOY.md           the step-by-step hosting run book
```

## Rebuilding the front end

`public/app` is committed, so this is only needed after a change in `app-ui/src`:

```bash
cd app-ui && npm install --no-save esbuild && node build.mjs
# then copy app-ui/dist-ui/* into public/app/
```
