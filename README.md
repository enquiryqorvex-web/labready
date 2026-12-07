# LabReady — demo

A front-end-only demo of LabReady: lab prep reminders and report alerts on WhatsApp, for diagnostic labs.

- Only lab staff use the website. Doctors and patients get WhatsApp messages.
- **Everything is simulated in the browser.** There is no server, no database and no real WhatsApp. Data is saved in the browser (localStorage), so each person who opens the link gets their own copy.
- Patient messages are in English or Tamil, depending on the patient's language.
- All patients, doctors, phone numbers and the lab name are fictional.

## Run on your computer

You need Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173).

## Deploy to Vercel

**Option A — from GitHub (recommended)**

1. Create a new GitHub repository and push this folder to it.
2. Go to vercel.com → **Add New… → Project** → import the repository.
3. Vercel detects **Vite** automatically. Leave the defaults:
   - Build command: `npm run build`
   - Output directory: `dist`
4. Click **Deploy**. You get a link like `labready-demo.vercel.app`.

**Option B — from the command line**

```bash
npm install -g vercel
vercel        # first time: answer the questions, accept the defaults
vercel --prod # publish the live link
```

## Demo script (about 5 minutes)

Click **Reset demo** (top right) before each meeting.

1. **Patients** — show today's list. Click **Add patient** to show how reception books a patient with the referring doctor.
2. Click **Send prep reminders (8 PM)**, then **Send fasting check (6:30 AM)**.
3. Open **Phone preview**. Choose **Priya Ramasamy** (Tamil) and press **Reply "2"** — her test moves to tomorrow and the slot is offered to **Gokul Raj** from the waitlist. Choose Gokul and press **Reply "YES"**.
4. Choose **Karthik Subramanian** and press **Reply "1"** — he is marked Ready.
5. Back on **Patients**, show the updated statuses. Click **Sample collected** for a ready patient.
6. **Reports** — click **Add report** for **Sneha Venkatesh**, then **Critical** (fills sample values) → **Save and send**. Do the same for **Ravi Chandran** with **Borderline**.
7. Click **Skip 30 min** in the top bar — Sneha's report flashes red: "call the doctor now".
8. **Phone preview** → doctor **Dr. K. Arun Prakash** → **Reply "OK"**. Then choose patient Sneha: she now has her report.
9. On **Reports**, click **Doctor confirmed by phone** for Ravi. Show Ravi's Tamil message in Phone preview.
10. **Settings** — show that prep rules, normal ranges, time limits and message wording can be changed for each lab.

## Where things are

| File | What it does |
| --- | --- |
| `src/lib/actions.ts` | All the automation: prep, fasting check, waitlist, report sorting, doctor OK |
| `src/lib/logic.ts` | Normal/borderline/critical rules and message helpers |
| `src/data/seed.ts` | Demo tests, normal ranges, doctors and patients |
| `src/data/templates.ts` | English and Tamil WhatsApp message wording |
| `src/pages/*` | The five screens |

To connect real WhatsApp later, replace the `send()` function in `src/lib/actions.ts` with a call to a backend that uses the WhatsApp Business API.

> Normal and critical ranges in the demo are typical adult values for illustration. Each lab must set its own ranges before any real use.
