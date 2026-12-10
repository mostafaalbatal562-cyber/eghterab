# Getting Eghterab running — the short version

Two modes, one server. With no database setting it runs on SQLite: a single file on the machine, nothing
to install, which is how it runs on his laptop. With `DATABASE_URL` set it runs on Postgres, which is what
a hosted service needs. The app, Control and every rule are the same code in both modes.

## Today, on his laptop (works now, costs nothing)

1. Install Node.js once: open https://nodejs.org/ar and install the **LTS** version like any other program.
   Node 22 or newer is required; the LTS download is 22 or 24.
2. Unzip the archive anywhere (Desktop is fine, spaces in the folder name are fine).
3. Double-click **START.bat**. A black window opens with a few Arabic lines: "Eghterab شغال", the
   address `http://localhost:8787/app/`, and a line under it for the phone. The browser opens on the app
   by itself a second later.
4. Double-click **CONTROL.bat** for Control, or use the second tab at
   `http://localhost:8787/control/`.
5. The first screen is a dark setup card with the wordmark at the top and three fields: name, phone,
   email, then a password. That is his own Control admin account. Once it is created the app opens on an
   empty feed with a banner saying the instance is empty. Control → الحسابات is where he adds people; the
   same screen shows the count as `0 / 20` and the number goes up with every account.
6. Keep the black window open while using it. Closing it stops the app. Nothing leaves the laptop.

If a black window flashes and closes, Node is not installed: START.bat prints the link and waits.

The data lives in `data\eghterab.db` next to the program. Copy that file to back up; delete it to start
empty again.

### On his phone, same Wi-Fi, before any hosting

The console prints the laptop's own network address under "على الموبايل". He types that address into his
phone browser, for example `http://192.168.1.7:8787/app/`. Both devices must be on the same Wi-Fi.

- Windows Firewall asks the first time: tick **Private networks** and press **Allow access**. If he misses
  it, the phone cannot reach the laptop until he allows Node.js in Windows Defender Firewall → Allow an app.
- The map and the pins work over that address. **"حدد موقعي" does not**: browsers only give a page your
  location over HTTPS or on localhost. On the phone he places the pin by tapping the map instead, and the
  real device location starts working once the app is served over HTTPS from the host.

## The online path (Postgres)

This build supports it. The steps are the same as before, with two corrections: the build command is
`npm install` (not empty) so the Postgres driver is installed, and `DATABASE_URL` decides the mode.

### A. Put the code on GitHub (about 5 minutes, no terminal, no token)

He uploads the files through the browser. Nothing is installed and no password to GitHub goes anywhere.

1. github.com → signed in → **+** (top right) → **New repository**.
2. Repository name: `eghterab`. **Public**. Do not tick "Add a README file" (the upload brings its own).
   → **Create repository**.
3. On the empty repository page press the **uploading an existing file** link.
4. Unzip `eghterab-upload.zip`. It contains one folder, `eghterab`. Drag that whole folder into the
   dashed box on the page. The browser fills the list with 76 files and keeps their folders
   (`public/app/`, `app-ui/src/`, ...). Wait until the list stops moving.
5. At the bottom, the first box says `Add files via upload`. Change it to `first upload`. Press
   **Commit changes**.
6. The repository now shows the folders `app-ui`, `public`, and the files `server.mjs`, `README.md`,
   `render.yaml`. Nothing secret is in it: no `.env`, no database file, no `node_modules`.

The uploaded set is exactly what the local copy was checked with: cloned fresh, `npm install`, server
started, setup screen created the owner, app and Control both served. 177 checks pass on it.

### B. Free Postgres (Neon, about 5 minutes)

7. neon.com → **Sign up** with the GitHub account.
8. **Create project** → Name `eghterab` → region **AWS eu-central-1 (Frankfurt)** → **Create**.
9. On the project dashboard press **Connect**. A small panel opens with a dropdown that says
   **Connection string**, a box holding one long line starting `postgresql://`, and a copy icon on the
   right of that box. Press the copy icon. The line looks like
   `postgresql://user:password@ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`.
   That string is a password. He pastes it in one place only, step 13, and does not send it anywhere.

The tables are created by the server on first start; he does not run any SQL. The audit log and the review
decisions are append-only: a Postgres trigger refuses any edit or delete, so the trail cannot be rewritten
even from a database console.

### C. Free web service (Render, about 5 minutes)

10. render.com → **Sign up** with GitHub.
11. **New → Blueprint** → connect the `eghterab` repository → **Connect**. Render reads `render.yaml`
    from the repo and shows one service, `eghterab`, free plan, build `npm install`, start `node server.mjs`.
    It asks for the two values marked secret: paste the Neon string from step 9 into `DATABASE_URL`, and
    type his `SETUP_SECRET` phrase into the other. Press **Apply** and skip to step 14.
    If Blueprint is not offered, use **New → Web Service** instead and follow steps 12 and 13.
12. Fill it exactly like this:
    - Name: `eghterab`
    - Region: **Frankfurt**
    - Branch: `main`
    - Language: **Node**
    - Build command: `npm install`
    - Start command: `node server.mjs`
    - Instance type: **Free**
13. **Environment → Add Environment Variable**, one at a time:
    - `DATABASE_URL` = the Neon string from step 9
    - `PUBLIC_URL` = `https://eghterab.onrender.com` (his real name if it is taken)
    - `MAX_ACCOUNTS` = `20`
    - `SETUP_SECRET` = a long phrase only he knows. This is the key to the first-owner screen. Without
      it, anyone who finds the address before he does could create the owner account and take the
      instance. Make one up: three unrelated words plus a number, at least 12 characters, for example
      something like `hadeed-samak-42-tawila`. Type it once here and keep it somewhere he can find it;
      do not send it in any message.
14. **Create Web Service**. The page turns into a log view that scrolls on its own. When the top badge
   changes from **Deploying** to **Live**, the line above the logs shows the address. Open that address
   with `/app/` on the end. If the badge says **Build failed**, the log's last lines name the reason;
   copy them to me as they are.

The first screen there is the same dark setup card as on the laptop, with one extra field at the bottom:
**كود التنصيب اللي حطيته على السيرفر**. He types the `SETUP_SECRET` phrase there, then his name, phone,
email and a password of 10 characters or more, and presses **أنشئ حساب الأدمن**. Control then shows
`0 / 20`.

What the screen does, so nothing surprises him:
- Wrong or missing code: the button does nothing useful and the app says the code is not right. Nothing is
  created, and the attempt is written in Control's audit log as `instance.setup_refused`.
- If he forgets to set `SETUP_SECRET` on Render: the setup card shows a red box saying the screen is
  locked until the code is set, and the button is disabled. He adds the variable in Render →
  Environment, saves, waits for the redeploy, then reloads the page.
- Once his owner account exists, setup closes for good: any later attempt is refused because the instance
  is no longer empty. That is the second lock, independent of the code.
- On his laptop none of this appears: no code field, no lock, because nobody else can reach that address.

### Installing it on the phone

The consumer app is a PWA: manifest, 192/512 icons plus a maskable one, dark theme colour, standalone
display, start URL at `/app/`, and a service worker. Chrome only offers a **real install** (own icon,
fullscreen, no browser bar) on a secure origin — HTTPS, or localhost on the laptop itself.

- Over `http://192.168.x.x` on the phone, Chrome offers only "Add to Home screen" as a shortcut. It works,
  but it opens with the browser bar.
- Once the hosted HTTPS URL exists, the same page installs properly and behaves like an app.
- That same manifest is what a wrapper service (PWABuilder, Bubblewrap) uses to produce a real APK from
  the hosted URL later. The APK work is not lost; it needs the URL first.

### What to expect afterwards

- The free service sleeps after 15 minutes without visitors. The next visit takes 30–60 seconds to wake.
  That is Render's free tier, not a bug.
- Neon's free plan has a storage cap; check their pricing page for the current number.
- When the Gmail app password exists, two more variables go in: `SMTP_URL` and `MAIL_FROM`. Until then
  nothing emails and Control says so in red.

## Running the tests on his machine (optional)

- `npm test` runs all four suites on SQLite, including the one that proves the first-owner screen
  cannot be taken by a stranger.
- `npm run test:pg` runs the same suites on Postgres, using a small in-process Postgres so nothing
  has to be installed. One check in the mail suite forces a code to expire by writing to the SQLite file;
  it is skipped in the Postgres pass and everything else runs.
- `boundary.test.mjs` is the static check that the controller code only names the two tables it is allowed
  to read.

## After the first deploy

1. Open the address with `/app/`. The setup card should appear, and Control should read `0 / 20`.
2. Create the admin account, then add the first person.
3. When the Gmail app password exists, add `SMTP_URL` and `MAIL_FROM` in Render -> Environment and
   confirm a code reaches an inbox.
4. On the phone: open the same `/app/` address in Chrome -> menu -> **Add to home screen**.
