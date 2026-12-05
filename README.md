# WASSCE Robotics Practice

An offline-capable Robotics learning site for learners at Koase STEM SHS on tablets: lessons and materials for **STEM 1, STEM 2 and STEM 3** (organised by the NaCCA SHS Robotics curriculum), plus WASSCE practice (Paper 1 objectives and Paper 2 essay).

- **Vite + vanilla TypeScript**, no framework. About 35 kB of gzipped JavaScript on first load; each activity loads on demand.
- **Tablet first**: 48px minimum tap targets, portrait and landscape, touch drag-and-drop with Pointer Events (plus tap-to-place as a fallback).
- **Offline PWA**: the service worker precaches the whole site, so it keeps working when the Wi-Fi drops. It can be installed to the home screen.
- **Firebase accounts**: learners sign in with name, class and a 6-digit PIN, so progress follows them to any device; teachers see the whole class. All storage goes through a `StorageAdapter` interface, and an on-device (`localStorage`) mode remains available.

## Contents

| Page | Route |
|---|---|
| Home: today's circuit, your year's units, linked practice topics | `/` |
| Learn: units for STEM 1, 2 and 3 grouped by strand, year books and resources | `/learn` |
| Unit page: summary, what you will be able to do, lessons, materials, linked WASSCE topics | `/learn/u1-1-1` ... |
| WASSCE Prep: Paper 1 mock, Paper 2, the 10 practice topics | `/wassce` |
| Topic page: summary, key ideas, activities, that topic's Paper 1 questions | `/topic/1` to `/topic/10` |
| Full Paper 1 mock: 40 questions, optional timer, shuffle, review with explanations and score per topic | `/mock` |
| Paper 2 practice: parts, model answers, self-mark checklists, embedded step checker and activities | `/paper2`, `/paper2/Q1` ... |
| My Progress: scores per topic, weakest topics, mock history, reset | `/progress` |
| Teacher page (hidden, PIN protected): timer, shuffle, progress on this tablet, CSV export | `/teacher` |

Activities: logic gate simulator, truth table builder (Q4 and random expressions), gate identifier, flowchart builder and symbol quiz, step-by-step calculation checker with random practice, PID tuner, open vs closed loop sorter, sensor calibration lab, ADC converter, potentiometer wiring puzzle, and matching or sorting games for topics 1, 2, 4, 9 and 10.

## Requirements

- Node.js 20 or newer (`node -v`)
- npm (comes with Node)

## Local development

```bash
npm install
npm run dev          # http://localhost:5173
```

Open the address shown in the terminal. To try it on a tablet on the same Wi-Fi, run `npm run dev -- --host` and open the "Network" address on the tablet.

The service worker is only registered in production builds, so offline mode is tested with the build (see below).

## Build

```bash
npm run build        # type-checks, then writes the site to dist/
npm run preview      # serves dist/ at http://localhost:4173
```

`dist/` is the complete static site. The build also writes `dist/sw.js` with a list of every file to precache.

### Test offline mode

1. `npm run build && npm run preview`, open http://localhost:4173 in Chrome.
2. Wait a second for "Ready to work offline", or check DevTools > Application > Service workers.
3. DevTools > Network > set throttling to **Offline** (or Application > Service workers > Offline).
4. Reload and visit any page. Everything, including activities, should still work. An "Offline" pill appears in the top bar.

## Deploy to Cloudflare Pages

### Option A: Git-connected (automatic deploys)

1. Push this repository to GitHub (or GitLab).
2. In the Cloudflare dashboard go to **Workers & Pages > Create > Pages > Connect to Git**.
3. Choose the repository and the branch to deploy (for example `main`).
4. Build settings:
   - **Framework preset**: None (or Vite)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Environment variable** (optional): `NODE_VERSION` = `22`
5. Click **Save and Deploy**. You get a URL such as `https://wassce-robotics.pages.dev`.
6. Every push to that branch redeploys. Other branches get preview URLs.

### Option B: Direct upload with Wrangler

```bash
npm run build
npx wrangler login                                    # first time only, opens the browser
npx wrangler pages deploy dist --project-name kostechrobotics
```

The first run asks to create the project. After that, `npm run deploy` does the build and upload in one step.

### Notes for Cloudflare

- **Single-page app routing**: there is no `404.html`, so Cloudflare Pages serves `index.html` for routes like `/topic/7` and `/teacher`. Nothing else is needed.
- **Caching**: `public/_headers` makes `sw.js` always revalidate and lets hashed files in `/assets/` cache forever. After a new deploy, tablets download the update in the background and show "A new version of the site is ready. Reload".
- **Custom domain**: Pages project > Custom domains.

### If new pushes stop deploying

If the Cloudflare **Deployments** tab shows "This project is disconnected from your Git account" (or new commits never appear there):

1. On GitHub open **Settings > Applications > Installed GitHub Apps > Cloudflare Workers and Pages > Configure** and make sure **WASSCE-Prep** is included under **Repository access**. Save.
2. In Cloudflare open the project > **Settings > Build > Git repository > Manage** and reconnect if asked.
3. Push any new commit. Retrying an old deployment only rebuilds that old commit.

## Editing questions and content

All content is JSON in `src/data/`. Edit, then rebuild or redeploy. No code changes are needed.

| File | What it holds |
|---|---|
| `topics.json` | The 10 topics: title, summary, key ideas, Paper 1 and Paper 2 mapping, which activities appear |
| `paper1.json` | The 40 objective questions: `topic`, `question`, `options` A to D, `answer`, `explanation` |
| `paper2.json` | Paper 2 questions and parts: `marks`, `type` (`written`, `calc`, `activity`), `model` answer and marking `points` |
| `calculations.json` | Calculation types (formula choices, variables, units, hints) and the fixed problems |
| `activities.json` | Matching sets, sorting sets and the flowchart puzzle |

Rules to keep in mind:
- A Paper 1 question's `topic` must match a topic whose `paper1` list contains its number.
- To show an activity on a topic page, add its id to that topic's `activities` list. Ids are listed in `src/activities/index.ts` (matching and sorting sets use their key in `activities.json`).
- In `calculations.json`, each variable accepts any value in its list (for example `"g": [9.8, 10]`), and `altAnswers` lists other accepted final answers. Answers within plus or minus 1% (set in `src/config.ts`) or correctly rounded to 2 decimal places are accepted.
- Avoid em dashes in UI text.

## Configuration

`src/config.ts`:

- `STORAGE`: `'firebase'` (current: sign-in, progress in the cloud; see "Firebase" below) or `'local'` (no sign-in, progress stays on each device).
- `TEACHER_PIN`: PIN for `/teacher` in `'local'` mode (currently `5454`).
- `DEFAULT_MOCK_MINUTES`, `DEFAULT_SHUFFLE`: defaults until a teacher changes them.
- `CALC_TOLERANCE`: accepted error in the calculation checker.

- `WASSCE_DATE`, `WASSCE_LABEL`: the countdown on the home page. The date is an estimate: set it to the first Robotics paper on the official WAEC timetable.

### Changing the teacher PIN

1. Open `src/config.ts` and change `TEACHER_PIN: '5454'` to the new PIN (keep the quotes).
2. Commit and push. Cloudflare Pages rebuilds and redeploys automatically.
3. Tablets pick up the new version the next time they are online (they show "A new version of the site is ready", tap Reload).

**The PIN is not real security.** It is part of the JavaScript sent to every browser, so anyone who opens the browser's developer tools or reads the repository can find it. It only discourages learners from wandering into the teacher page. Do not reuse a PIN that protects anything else. For real teacher accounts, switch to Firebase mode, where `/teacher` uses a proper sign-in and the database rules decide who can see class data.

## Teacher page

Go to `/teacher` and enter the PIN (in Firebase mode: sign in with the teacher account). You can:

- set the Paper 1 mock timer in minutes (0 = no timer) and turn shuffle on or off (per device in local mode, for the whole class in Firebase mode);
- see every learner, their best mock and topic scores (under 50% in red);
- export a **summary CSV** (one row per learner) and an **all attempts CSV** (one row per quiz answer, activity, mock or Paper 2 part), which open in Excel or Google Sheets;
- delete all learner results.

### How topic scores are calculated

Each topic's score (the rings on the home page, My Progress and the T1 to T10 columns on the teacher page) is the average of:

- the **topic quiz**: the share of that topic's Paper 1 questions the learner has answered correctly on the topic page (saved after every answer);
- the **Paper 1 mock**: the learner's best mock result on that topic's questions;
- each of the topic's **activities**: the learner's best score.

Anything not tried yet counts as 0.

## Classes

On `/teacher` > **Classes** the teacher adds the school's classes (for example `2 Sci A`), each in a STEM year. Learners then **choose their class from a list** when they sign up and sign in, and their STEM year comes from the class (they cannot change it themselves; the teacher moves them). Until any classes exist, learners type their class as before.

- **Rename or change year**: at the start of a school year, rename `2 Sci A` (STEM 2) to `3 Sci A` (STEM 3). Its learners move with it and still sign in as before: a class keeps the short code (`2scia`) that is part of its learners' logins.
- **Learners to place in a class**: learners who signed up by typing their class are listed with a suggested class; **Place** (or **Place all with a suggestion**) puts them in a fixed class. They keep their name and PIN and from then on sign in by choosing that class (their old login code is kept as an alias of the class).
- **Retire** hides a class from sign-up; nothing is deleted.

Lessons, tests and assignments have a **Who is it for?** choice: all classes, all of a STEM year, or particular classes (ready-made items start as "All STEM n"). Learners see work for their class under **Classwork** (To do, Lessons, Done). Work set for other classes is under the **Explore tests for other classes** button, grouped by class: learners may try it for extra practice, with a notice, and the teacher sees it marked "From 2 Sci B, not this class" in marking and results, and listed under **Work from other classes** on the Overview. The Lessons, Tests and Assignments lists can be filtered by STEM year or class.

Data: `classes/{id}` `{ name, year, retired, aliases, createdAt }` (anyone can read; teachers write). Items store `classIds` (class ids and `year:N`; empty = all classes); older items with a single `classKey` are read the same way. Learners store `classId` and `loginKey`. Helpers: `src/lib/audience.ts`.

## Staying on the free plans (Firebase reads)

Cloudflare's free plan is not the limit (the whole site is about 150 files, 26 MB; learners' uploads go to R2's free 10 GB). The limit to watch is **Firebase's 50,000 document reads a day** for the whole school. Every document a page fetches is one read, so learner pages are built to read almost nothing:

- **The catalog** (`catalog/public`, `src/firebase/catalog.ts`): one document listing everything published (lessons without their text, tests, assignments, units, learner materials, class names). Learners keep one live copy while the site is open: one read when it opens, then one read each time the teacher changes something, so new work appears within seconds. The teacher's device updates the one item after every save or delete, and rebuilds the whole catalog once each time the Teacher page opens (so it repairs itself).
- **A learner's own work** (`src/firebase/mywork.ts`): hand-ins, marks, test starts, answers and results are kept on the device; only records newer than the newest one kept are fetched (about five reads), with a full re-read every six hours.
- **Practice results**: shown from the device, and only results newer than the newest one kept are fetched; a full re-check once a week.
- **Lesson text** is kept on the device until the teacher changes the lesson; "am I a teacher?" is remembered for the browser session.

Measured with the emulator (`tests/e2e/reads.cjs`, a learner with 60 practice results, 8 lessons, 9 tests and 9 assignments published): **before, about 270 reads every time the learner opened the site and looked around; after, about 5** (the first visit on a new device downloads that learner's history once). In emulator builds the running count is in `window.__fsReads`, and every read goes through `src/firebase/reads.ts`. When adding a learner page, read from the catalog and `myWork()`, not from the collections.

## Notifications and notices

A **bell** in the top bar shows how many notifications are new; it opens **Notifications** (`/notifications`).

- **Learners** see: notices from the teacher for their class, new lessons, tests and assignments for their class, assignments due and tests closing within two days (or overdue in the last week), marks and test results. Deadlines come first, under *Needs your attention*. Everything is worked out on the device from the catalog and the learner's own work (`src/lib/notes.ts`), so the bell costs **no extra reads**; which ones are read is remembered on the device.
- **The teacher** sees what needs attention: hand-ins to mark, test answers to release, profile photos to approve, learners to place in a class (each links to that Teacher section).
- **Teacher page > Notices**: send a short notice (title, message, optional link to a page or file) to all classes, a STEM year or chosen classes. It reaches learners within seconds (it travels in the catalog: `notices/{id}`, newest 40 in `catalog/public`). Delete removes it for learners. Learners see notices from the last 30 days.

### Phone alerts (when the site is closed)

Learners can turn on **Phone alerts** at the top of Notifications. Then their phone shows an alert, even with the site closed, when the teacher sends a notice for their class, publishes a lesson, test or assignment for them, marks their assignment or releases a test result. Tapping the alert opens the right page.

- **Cost: nothing.** The phones' push services (Google, Apple, Mozilla) are free; sending runs in the site's Cloudflare Functions (`functions/api/push/`); which phones get alerts is kept in a free Cloudflare **D1** database, so it costs **no Firebase reads**. The site makes its own push keys the first time (they never leave Cloudflare). Alerts go out in batches of 40 phones (the free plan allows 50 outside requests per run).
- **Works on:** Android (Chrome, Edge) and computers. **iPhone:** iOS 16.4 or later, and only after *Add to Home Screen* (the card explains this). Shared tablets: signing out turns alerts off on that tablet.
- **Not yet:** timed reminders ("due tomorrow") need a separate scheduled Worker (step 2).

**One-time setup (5 minutes):**
1. Cloudflare dashboard > **Storage & Databases** > **D1** > **Create database**. Name it `wassce-push`; keep the defaults.
2. Copy its **Database ID**.
3. In `wrangler.toml`, remove the `#` in front of the four `[[d1_databases]]` lines at the bottom and paste the ID. Commit; the next deploy turns alerts on.

Until then, phone alerts stay off and the Notices page says so; everything else works. Local testing: `wrangler pages dev dist --d1 PUSH_DB` with `PUSH_ALLOW_LOCAL=1` in `.dev.vars`, then `node tests/e2e/push.cjs` (it stands in for the push service and decrypts each alert like a phone).

## Ask the teacher

Learners ask questions on **Ask the teacher** (`/questions`): about a lesson (every lesson page and the lesson player have *Ask the teacher*, with the lesson already chosen) or a general question. Only the teacher sees a question. Learners can take a question back until it is answered (at most 10 waiting at a time).

On Teacher > **Questions** (with a "waiting" count in the menu and on the bell), the teacher answers and chooses who sees the answer: only the learner, the learner's class, or their whole STEM year. A shared answer never shows who asked. It appears under *Questions about this lesson* on that lesson and under *Answered for your class*, and can be changed or un-shared later. The learner sees "Your teacher answered" under the bell (and on their phone, if alerts are on).

Data: `learners/{uid}/questions/{id}` (the learner reads their own with the rest of their work, `src/firebase/mywork.ts`; the teacher reads all). Shared answers travel in the catalog (`faq`), so they cost no extra reads. Rules: learners create, read and take back only their own, and cannot answer or share.

## Adding learners from a class list

**Teacher > Classes > Add learners from a class list** (on each class): choose the class list (PDF, text or CSV) or paste the names. The names are read on the teacher's device (numbers, index numbers, genders and headings are dropped; ALL-CAPS names are written normally; **Surname first? Move it to the end** reorders them). The teacher checks and edits the list; learners already on the site are left out. **Make accounts** gives each learner a random 6-digit PIN, with the same sign-in as if they had signed up themselves (class, name, PIN). Then **Print PIN slips** (`/teacher/slips/:classId`) or download the names and PINs as CSV.

- Accounts are made with a second, temporary Firebase sign-in in memory (`src/firebase/bulkLearners.ts`), so the teacher stays signed in and no admin key is needed. Firebase limits new accounts per hour (about 100): if it stops, run the same list again later; accounts already made are skipped.
- The first PINs are kept in `pinSlips/{classId}`, readable only by teachers (`firestore.rules`). Learners can change their PIN in My profile.
- A scanned PDF (a picture of a list) has no text to read: type or paste the names instead.

## Group work

**Teacher > Groups**: make groups for a class (random groups of a chosen size, then rename groups and move learners), and keep them as a set to reuse. On an assignment, choose **Group work** and the set.

- **Learners** in a group see the group and its members on the assignment page, with:
  - **One shared hand-in**: any member hands in or updates it for everyone until it is marked. It is saved for every member (`learners/{uid}/submissions/{aid}`, with `groupId`), so Classwork, marking, portfolios and learner profiles work as for any hand-in. Group-mates can open each other's files (`/api/file?...&group=`).
  - **Tasks and roles**, **group notes** and **messages**, live while the page is open (`groupWork/{aid}__{gid}` and its `messages`). Only members and teachers can read them.
- **Marking**: one card per group (hand-in, who handed it in, and the group's notes, tasks and messages). One group mark (tap-to-score rubric or a mark box) goes to every member; **Adjust a learner's mark** gives one learner more or fewer marks, with a note only they see.
- **Class gallery**: once a group has handed in, any member can **Ask to share our work with the class**. The teacher approves (or declines) on the group's marking card; the bell shows waiting requests. Approved work is copied to `gallery/{aid}__{gid}` and classmates in the same class see it on the assignment page from the due date (or, with no due date, once it is marked); the group and teachers always can. Gallery files open through `/api/file?...&gallery=`, which asks Firestore as the viewer, so the same rules apply.
- Rules: `groupSets` (teacher writes, signed-in reads), `gallery` (teachers write; same class from `visibleFrom`; members always), `groupWork` (members and teachers; members cannot change who is in the group), and group-mates may write each other's submission for that assignment until it is marked. Publish the latest `firestore.rules` after updating.

## Unit lesson player

From a unit page, **Start the lesson player** (`/study/:unitId`) opens the unit's running order on the left: each lesson, followed by the quick test and practical set with it (Teacher Manual key assessments after those), then any unit assessments, with ticks and progress rings. The right shows the current step: a lesson's slides (the slide pictures, so no video data), its text and quick checks, or a test or assignment to open. **Previous** and **Next** walk the order; the place is remembered. On phones the running order folds into a bar at the top.

Tests and assignments have **Where it appears in the lesson player** (after a lesson, or at the end of a unit). Ready-made ones are placed automatically after the lesson they belong to, if that lesson has been added.

## Assignments (file uploads with Cloudflare R2)

Teachers set assignments on `/teacher` > **Assignments** (title, instructions, class, due date, marks, typed answer and/or files). Learners see them on **Assignments** (only those for their class), type an answer and/or attach up to 5 files (photos, PDF, Word, PowerPoint, Excel, text; 10 MB each; large photos are shrunk on the device first), and submit. They can change their work until it is marked. The teacher opens each learner's files, gives a mark and a comment, and the learner sees it straight away.

How it fits together:

- Records (assignments, submissions, marks) are in Firestore: `assignments/{id}`, `learners/{uid}/submissions/{assignmentId}`, `learners/{uid}/feedback/{assignmentId}`.
- Files are in the Cloudflare R2 bucket `wassce-submissions`, under `submissions/{uid}/{assignmentId}/`.
- `functions/api/upload.ts` and `functions/api/file.ts` are Cloudflare Pages Functions. Every request must carry the learner's Firebase sign-in token, which the function checks against Google's public keys (`functions/_lib/auth.ts`). Learners can only upload, open and delete their own files; teachers (accounts in `teachers`) can open everyone's.
- `wrangler.toml` binds the bucket to the site as `SUBMISSIONS`.

### One-time setup

1. Cloudflare dashboard > **R2 Object Storage**. If asked, add a payment method and activate the free R2 plan (10 GB storage free each month).
2. **Create bucket**, name `wassce-submissions`, location **Automatic**. Leave public access off.
3. Firebase console > Firestore > **Rules**: paste `firestore.rules` and **Publish** (it adds the assignment rules).
4. Push to GitHub. The Pages build reads `wrangler.toml` and connects the bucket.

### Testing locally

```bash
npx firebase-tools emulators:start --only auth,firestore          # terminal 1
VITE_FIREBASE_EMULATOR=1 npm run build
printf 'FIREBASE_AUTH_EMULATOR=1\nFIRESTORE_EMULATOR_HOST=127.0.0.1:8080\n' > .dev.vars
npx wrangler pages dev dist                                         # terminal 2: site + functions + local R2
```

`.dev.vars` is for local testing only and is ignored by git. Never set `FIREBASE_AUTH_EMULATOR` on the live site.

## Tests (teacher-made assessments)

On `/teacher` > **Tests** the teacher builds a test from multiple-choice questions (auto-marked), calculation questions (auto-marked, accepts answers within a set percentage, fractions and `pi`) and short written answers (teacher-marked). **From Paper 1 questions** adds any of the 40 Paper 1 questions with their answers and explanations in one tap. Each test has a class, an optional opening and closing time, an optional time limit, and a results setting: straight after submitting, after it closes, or only when the teacher releases them. Leave **Published** off while building.

Learners find tests on **Classwork**. They take each test once; answers are kept on the device as they go, and a timed test submits itself when time runs out. The **Results** view shows who has started and submitted, time taken, auto-marked scores and a per-question success rate; the teacher marks written answers, adds a comment and releases results (or **Release all** for fully auto-marked tests), exports a CSV, or uses **Allow retake**.

Protection against cheating, enforced by `firestore.rules` rather than the browser:

- Questions are stored apart from the test settings and cannot be read before the test opens. The answer key is stored separately again and a learner can read it only after submitting, and only if the results setting allows it.
- The start time is stamped by Firebase's server clock. A submission is accepted only within the time limit (plus 2 minutes' grace for slow connections) and before the closing time (plus 2 minutes).
- Answers can be submitted once and never changed; only teachers can write results or allow a retake.

Data: `assessments/{id}`, `assessments/{id}/content/questions`, `assessments/{id}/content/key`, and per learner `assessmentStarts`, `assessmentAttempts`, `assessmentResults` under `learners/{uid}/`.

## Design ("circuit ink")

- **Colours** (tokens at the top of `src/styles.css`): green `#006B3F` for anything you can act on, gold `#F5B700` for "energised" things (progress, lit wires, mastery), red `#CE1126` only for urgent items, navy ink `#13233A` for text and panel outlines on a cool off-white `#F4F6F1`. Dark mode redefines the same tokens.
- **Type**: Atkinson Hyperlegible (designed for legibility) for all reading, Barlow Condensed only for big numbers. Both are bundled with the site (`@fontsource`), so they work offline.
- **Icons**: line icons in `src/lib/icons.ts` (no emoji, which look different on every tablet).
- **Navigation**: a top menu on wide screens; a bottom tab bar under 1024 px wide, with a badge on Classwork for work still to do.
- **Home**: WASSCE countdown, "Today's circuit" (three suggested steps joined by a trace that lights up as they are done), due work, and topic tiles whose LED bar shows mastery (Not started, Learning, Practising, Nearly there, Mastered).

## Activity screens

Each activity opens on its own screen at `/topic/<id>/<activity>` (the topic page lists them as cards). The screen has a back button, steps across the top when the activity has stages, the activity itself, and an action bar fixed to the bottom with its main buttons and **Next activity** (or **Topic questions** after the last one). The tab bar is hidden there to give the activity room. Inside Paper 2 questions the same activities appear inline, with the bar at the bottom of the card.

The shell (`mountActivity` in `src/activities/index.ts`) keeps activities simple. An activity only marks things in its own HTML:

- `data-bar` on a button that belongs in the action bar (Check, Try again, Next round...). The shell shows it in the bar and hides the original; tapping the bar button clicks the original.
- `data-bar-status` on an element whose text should show on the left of the bar (for example "Round 3 of 6").
- `<span data-steps="Read|Offset|Verify" data-step="1" hidden></span>` for a step indicator; change `data-step` as the learner moves on.

## Lessons

On `/teacher` > **Lessons** the teacher writes lessons from blocks: **Text** (with simple formatting: `# Heading`, `**bold**`, `*italic*`, `- bullet`, `1. numbered`, `[link](https://...)`), **Image** (uploaded to R2 under `lessons/`, shrunk on the device first), **YouTube video** (learners tap to play, so it only uses data when they choose), **Activity** (opens one of the 13 activities), **Quick check** (multiple choice with an explanation) and **Link**. Each lesson has a topic (or General), a class (or all classes) and a **Published** switch; the list shows how many learners have finished each lesson.

Learners find lessons on **Classwork**, on the matching **topic page**, and as the first step of **Today's circuit** when a lesson is new and nothing is due. **Mark as finished** saves an attempt of kind `lesson` (item `lesson:<id>`) with the quick-check score, so it appears in the teacher's CSV. Lesson text is escaped before formatting, so a lesson can never run code on a learner's tablet. Lessons and their images stay readable offline once opened.

- Firestore: `lessons/{id}` (readable when signed in, written by teachers).
- Functions: `POST /api/lesson-upload` (teachers only: images up to 5 MB, documents up to 40 MB, videos up to 95 MB) and `GET /api/lesson-file/lessons/...` (public, cached forever: addresses are unguessable and never reused).

## STEM 1 to 3: units and materials

Each learner picks their year (STEM 1, 2 or 3) when they create an account. Accounts made before this existed are asked once; learners can change it on **My Progress**. The year decides what **Home** shows: STEM 1 and 2 see their units and the WASSCE topics linked to them; STEM 3 also sees the WASSCE countdown. Every learner can browse the other years on **Learn**.

### Setting up the curriculum (teacher, one time)

1. Publish the latest `firestore.rules` (it adds `units` and `materials`).
2. `/teacher` > **Curriculum** > **Load the 21 NaCCA units as drafts**. This creates 8 units for STEM 1, 8 for STEM 2 and 5 for STEM 3 from `src/data/curriculum.json`, with the official learning outcomes and indicators, and a short draft summary.
3. Open each unit, check the title and summary, tick the linked WASSCE practice topics, and switch on **Published** (or use **Publish all STEM n drafts**). Learners see only published units. Use the arrows to change the order.

### Adding materials

Inside a unit (or under **Books and resources for the whole of STEM n**):

- **Upload files**: PDF, Word, PowerPoint, Excel and text up to 40 MB, MP4 or WebM videos up to 95 MB, images up to 5 MB. Files go to R2 under `lessons/`.
- **+ YouTube video** and **+ Website link**.
- **+ Section of a book**: points at a PDF already uploaded for that year and opens it at a page. Upload a whole book once as a year resource, then add a section to each unit.
- **Who sees it**: Learners, **Teachers only** (for teacher manuals and TV versions) or Hidden. Tick **New uploads are for teachers only** before uploading a teacher version.

Learners can read PDFs, Word files and slides they have opened once without internet (files up to 30 MB; videos are not kept).

### Which Ministry book goes with which unit

| Book | Units |
|---|---|
| Year 1 "Robotics Section 1 to 8" (LV = learner, TV = teacher) | Sections 1 to 8 = 1.1.1, 1.1.2, 1.1.3, 1.2.1, 1.2.2, 1.3.1, 1.3.2, 1.3.3 |
| Year 2 Learner Edition and Teacher Manual | Sections 1 to 8 = 2.1.1 to 2.3.3. Learner Edition section starts at PDF pages 7, 27, 58, 88, 146, 167, 181, 231 |
| Year 3 Teacher Manual | Sections 1 to 5 = 3.1.1, 3.1.2, 3.1.3, 3.2.1, 3.3.2 |

Upload LV files and Learner Editions for learners, and TV files and Teacher Manuals as **Teachers only**.

### Lessons in units

In the lesson editor choose a **Year** and a **Curriculum unit**, or tap **Write a lesson for this unit** on the unit page. Lessons appear on the unit page and on Home as **Your unit**.

### Data

```
units/{id}       code, year, strand, subStrand, title, summary, outcomes, indicators, wassceTopics, section, order, published
materials/{id}   unitId ('' = whole-year resource), year, title, kind (file, video, youtube, link), url, page, audience, published
```

Learners can read units and only the materials with audience `learners`; only teachers can write either.

## Portfolio (Ministry portfolio assessment)

Built from Appendix A of the Year 2 Robotics Teacher Manual: one portfolio per learner per STEM year, in the Ministry's sections, marked out of 40.

| Section (marks) | Added automatically | Learners add |
|---|---|---|
| Assignments and exercises (10) | Assignments they hand in, with your mark once marked | Photos of class exercises |
| Projects and case studies (10) | Assignments you set as **Portfolio section: Project** | Photos of builds, with a description |
| Quizzes and tests (10) | Your tests (the score appears once results are released), every Paper 1 mock and Paper 2 practice, and one "Practice record" for topic quizzes and activities | Photos of paper quizzes |
| Reflective pieces (5) | | Written reflections |
| Semester papers (5) | Tests you set as **Portfolio section: Semester paper** | Photos of marked scripts |
| Certificates and other documents (not marked) | | Certificates, awards, testimonials |

**Learners** (`/portfolio`): add items with **Take a photo** or **Choose files** (photos are shrunk on the tablet; up to 10 MB each), describe every item, add a note to or hide automatic items (their scores cannot be changed), write the **Final reflection**, then **Hand in my portfolio**. Handing in locks it. **Print or save as PDF** (`/portfolio/print`) gives a cover page (name, class, subject, period), a numbered table of contents and every item with its photos, for paper submission or a single PDF file.

**Teachers** (`/teacher` > **Portfolios**): set the due date for each STEM year and the period printed on the cover; see every learner's status and mark; open a portfolio to add **check-in feedback** (the Ministry asks for one every 3 to 4 weeks), enter the **mark** in the five sections (the total out of 40 is worked out for you; the learner sees it), **Return for changes** (unlocks it for revisions), or print it.

When a learner changes STEM year they start a new portfolio; the previous year's stays available on a STEM tab.

- Firestore: `learners/{uid}/portfolio/y{year}` (hidden items, notes, final reflection, status), `learners/{uid}/portfolioItems/{id}`, `learners/{uid}/portfolioReviews/{id}`, `learners/{uid}/portfolioMark/y{year}`, `settings/portfolio`. Automatic items are worked out from results each time (`src/lib/portfolioCore.ts`), never copied, so they always match.
- Photos use the private assignment upload (`/api/upload`, assignment id `portfolio`): only the learner and teachers can open them.
- Rules: publish the latest `firestore.rules`. Learners can only set their own portfolio to building or handed in, cannot change it once handed in or marked, and cannot write marks or feedback.
- Unit tests for the sorting and marking logic: `npm test`.

## Learner profile and photos

Tapping their name at the top opens **My profile** (`/profile`). It holds the learner's photo, name, class and STEM year (older accounts not yet in a fixed class can **Change my year**; otherwise the teacher moves them), this year's portfolio status, **Change my PIN** and **Sign out**.

**My details** (on My profile):
- **My name**: the name classmates and the teacher see. A learner can *ask* for a new name; it changes only when the teacher approves it on Teacher > **Photos & names** (or rejects it, with a reason the learner sees). The learner keeps signing in with the name they signed up with (`signInName`), which the profile always shows ("To sign in, always type: ..."), because that name is part of their login.
- **My birthday**: date of birth, private (only the learner and teachers can read it). A tick box, *Tell my classmates on my birthday*, adds only the day and month (never the year or age) to their class's birthday list, `birthdays/{classId}`. On the day, classmates see "It is Ama's birthday today" under the bell and the learner sees "Happy birthday"; the teacher's Notifications list everyone's birthdays today. The list is read at most once a day per learner (one read). Learners can only read their own class's list and only add, change or remove their own entry, under their approved name (firestore.rules). Moving a learner to another class moves their entry; approving a new name updates it.

- **Photo:** **Take a photo** or **Choose a photo**. The tablet crops it to a square and shrinks it to 256 by 256 pixels (well under 60 KB) before sending. It waits for approval. On `/teacher` > **Photos** (the menu shows how many are waiting, and so does Overview) you **Approve** or **Reject** with a reason the learner sees. An approved photo stays until a new one is approved, and you can **Take down** any approved photo. Only the learner and teachers can ever see photos; they appear on the learner's name button and beside their name in your Portfolios and assignment marking lists.
- **Change my PIN:** the learner types their current PIN and the new 6-digit PIN twice. A forgotten PIN still needs the console steps above.
- Firestore: `learners/{uid}/profile/photo` (`pending`, `approved`, `rejectedReason`, times). The rules let a learner set only a pending JPEG under 90,000 characters; they cannot approve their own photo or read anyone else's. Publish the latest `firestore.rules`.

## Python practice page

`/python` (linked from **Learn**) lets anyone write and run Python on a tablet or computer with no install. It uses [Pyodide](https://pyodide.org) 314.0.7 (Python compiled to WebAssembly), served from this site at `/pyodide/` (copied from `node_modules/pyodide` at build time).

- **Run**, **Stop** (ends a loop that never finishes), **Clear output**, **Save as .py** (for VS Code), and an **Input** box for programs that use `input()`.
- Errors show only the learner's own lines, for example `Your code, line 2 ... NameError`.
- Examples come from the Python 1 lesson files in `teaching/python-1/vscode-files/`, so the page and VS Code match.
- The first visit downloads about 13 MB. It is kept in its own offline cache (`pyodide-314.0.7`), which survives site updates. When upgrading Pyodide, change the version in `package.json` and the cache name in `scripts/sw-template.js`.

## File viewer

Materials and lesson buttons open files inside the site at `/view` instead of downloading them. A **Download** button is always there too.

| File | How it is shown | Offline |
|---|---|---|
| PDF (books, notes, a "section of a book") | Rendered in the page with PDF.js (`pdfjs-dist` 5.7.284, legacy build for older tablets); opens at the section's page; page box, zoom | Yes, once opened (files up to 30 MB are kept) |
| Ready-made decks (Python 1 slides) | Slide pictures from `public/teaching/<lesson>/slides/`, listed in `src/data/slideDecks.ts`; tap, swipe or arrow keys; full screen | Yes, for slides already viewed |
| PowerPoint, Word, Excel uploads | Microsoft's free online viewer (`view.officeapps.live.com`) in a frame | No (needs internet) |

Teacher-only Office files are never sent to Microsoft's viewer; they stay plain downloads. To add slide pictures for a new deck: convert it to PDF (`soffice --headless --convert-to pdf deck.pptx`), then run `pdftoppm -jpeg -jpegopt quality=80 -scale-to-x 1600 -scale-to-y -1 deck.pdf public/teaching/<lesson>/slides/slide`, and add the deck to `src/data/slideDecks.ts`.

## Handing in code from Python practice

- **Learners:** on an assignment that takes files, **Write it in Python practice** opens the editor linked to that assignment, with its own saved draft. **Hand in** (also available from the plain practice page) saves the code as a `.py` file and, if ticked, what the program printed as `<name>_output.txt`. The file name comes from the instructions (e.g. `status_reporter.py`). Handing in again replaces those two files and keeps everything else (photos, typed answer). Learners can do this until the work is marked.
- **Teachers:** in marking, `.py` and `.txt` files show inline. **Run it** opens a copy of the code in Python practice in a new tab; changes there are not saved.
- `.py` files uploaded from VS Code are stored as plain text, so they work whatever type the computer reports.

## Teaching materials

`teaching/` holds lesson materials that are not part of the site:

- `teaching/python-1/`: the 2-hour lesson "Python for robots: variables, data types and operations" (STEM 3, Section 5). It has `vscode-files/` (the starter files for learners' computers) and `answers/` (for the teacher only, never published). The detailed lesson plan is a separate document.
- `public/teaching/python-1/`: what learners download: the slide deck (timings and notes in the speaker notes), `python-1-starter-files.zip` and the book figures. After changing the starter files, run `python3 scripts/zip-teaching.py`. These files are not precached; a tablet keeps a copy once it is opened.

### Ready-made lessons

How to add a lesson (content file, slide deck, starter files): see `scripts/decks/README.md`. In the pickers, ready-made items are grouped by STEM year and unit.

Teacher > Lessons > **+ Add ready-made lesson** adds a finished lesson as a draft (defined in `src/data/readyLessons.ts`), with its year, unit, text, code, book figures, quick checks and download links. It also adds the slides and files to the unit's materials. Check it, choose a class if you want to, and switch on Published. Lesson text supports code boxes: put the code between two lines of three backticks (```).

### Ready-made tests and assignments

Teacher > Tests > **+ Add ready-made test** and Teacher > Assignments > **+ Add ready-made assignment** add these as drafts (defined in `src/data/readyAssessments.ts`). Choose a class and dates, check them, then publish.

| Item | Where | When to set it | Marks |
|---|---|---|---|
| Python 1 check: variables, data types and operations | Tests | Straight after the Python 1 lesson | 30: 14 auto-marked, 16 written, marked against model answers |
| Python 1 practical: Robot System Status Reporter | Assignments | Straight after the Python 1 lesson | 20, rubric in the instructions |
| Key assessment: data management strategy for a humanitarian robot | Tests | After the Lists lesson | 20 (Teacher Manual DoK 3 task and rubric) |
| Key assessment: Advanced Robot Data Analyser | Assignments | After the Lists lesson | 18 + 2 bonus (Teacher Manual DoK 4 task and rubric) |

Tests with written answers are set to show results only when you release them, so mark the written answers first.

## Project structure

```
src/
  main.ts               boot: routes, theme, learner prompt, PWA
  router.ts             tiny History API router
  config.ts             PIN and defaults
  types.ts              shared types (Attempt, Progress, ...)
  storage/
    StorageAdapter.ts   the interface all app code uses
    LocalStorageAdapter.ts
    FirebaseAdapter.ts  Firestore implementation (default)
    progress.ts         computeProgress(): same logic for every adapter
    index.ts            picks the adapter (one line to change)
  firebase/             Firebase setup, sign-in helpers, class settings, assignments
  data/                 all question content (JSON)
  pages/                home, learn (units), topic, mock, paper2, progress, teacher (+ teacherCurriculum, teacherLessons, ...)
  quiz/quiz.ts          Paper 1 engine (practice and mock modes)
  activities/           one file per interactive activity
  lib/                  dom helpers, drag and drop, gates, maths parser, UI bits
scripts/
  sw-template.js        service worker template (filled in at build time)
  make-icons.cjs        regenerates PNG icons from public/icons/icon.svg
public/                 manifest, icons, Cloudflare _headers
firestore.rules         Firestore security rules (publish in the Firebase console)
functions/              Cloudflare Pages Functions: uploads and files (R2), lesson images
wrangler.toml           Cloudflare Pages config: R2 bucket binding
```

## Firebase (learner and teacher accounts)

Project: `roboticsclass-b0eaf`. Firestore location: europe-west1.

**Status: switched on** (`STORAGE: 'firebase'`). Rules published, `kostechrobotics.pages.dev` added to Authorized domains. Results saved on devices before the switch stay on those devices and are not moved to Firebase.

### How sign-in works

- **Learners** choose "I'm new here" once and enter their full name, class and a 6-digit PIN. Behind the scenes this becomes a Firebase email/password account with a made-up address such as `ama-mensah.2scia@learners.wassce-prep.app` (never emailed). Spaces and capitals in the class do not matter ("2 Sci A" = "2sci a"), but the name must be typed the same way each time.
- **Shared tablets**: learners tap their name at the top and choose **Sign out** when they finish.
- **Offline**: after the first sign-in on a device, everything works offline. Results are kept on the device and uploaded when the connection returns. The first sign-in on a new device needs internet.
- **Teachers** use `/teacher` with a real email and password.

### Approving a teacher account (one time)

1. Open `/teacher`, choose **Create teacher account**, and sign up. The page then shows your **user ID**.
2. In the Firebase console open **Firestore Database > Data**, tap **+ Start collection**, Collection ID `teachers`.
3. Document ID: paste your user ID. Add a field `name` (string) with your name. Save.
4. Back on `/teacher`, tap **Check again**.

### A learner forgot their PIN

Learners have no real email, so a PIN cannot be reset by email. In the Firebase console go to **Authentication > Users**, find the learner (their address starts with their name and class), open the menu and **Delete account**. The learner then signs up again with a new PIN. Their old results stay in the teacher's CSV export but are not linked to the new account.

### Security rules

`firestore.rules` is the source of truth. After changing it, paste it into **Firestore Database > Rules** and tap **Publish** (or run `npx firebase-tools deploy --only firestore:rules`). The rules make sure:

- learners can read and write only their own profile and results, and cannot change past results;
- only accounts listed in `teachers` can read the whole class, change class settings or delete other learners' results;
- nobody can make themselves a teacher from the website.

### Data layout

```
learners/{uid}                  name, className, year, createdAt (prevYear, yearSetAt after a year change)
learners/{uid}/attempts/{id}    one Attempt (see src/types.ts)
teachers/{uid}                  added by hand in the console
settings/global                 mockMinutes, shuffle (set from /teacher)
```

### Code

- `src/storage/FirebaseAdapter.ts` implements the same `StorageAdapter` interface as `LocalStorageAdapter`, so no page talks to Firebase directly.
- `src/firebase/` holds the app setup (with the offline cache), sign-in helpers and class settings.
- To go back to on-device storage, set `STORAGE: 'local'` in `src/config.ts`.

### Testing with the Firebase emulators

```bash
npx firebase-tools emulators:start --only auth,firestore     # terminal 1 (needs Java)
VITE_FIREBASE_EMULATOR=1 npm run dev                         # terminal 2
```

The emulators use `firestore.rules`, so the security rules are tested too, and nothing touches the real project.

### Testing on phones

`tests/e2e/phone-audit.cjs` sets up a class (units, the Python 1 lesson, a test and an assignment), then opens every learner and teacher screen at phone size (360 by 740 by default) as a touch device. It reports sideways scrolling, buttons or boxes smaller than 40 px, anything wider than the screen, and inputs with text under 16 px (iPhones zoom in on those). It also saves a screenshot of each screen.

```bash
VITE_FIREBASE_EMULATOR=1 npm run build
npx wrangler pages dev dist --port 8788 --ip 127.0.0.1      # with the emulators running and .dev.vars set
node tests/e2e/phone-audit.cjs                               # W=390 H=844 for a larger phone
```

How the site adapts on phones (under 600 px wide):

- Data tables become one card per row.
- The teacher's section menu becomes one row that scrolls sideways.
- Teachers' Progress link makes room for Teacher in the bottom menu.
- Wide drawings in activities scroll sideways, with a hint under them.

### Costs

The free Spark plan allows 50,000 reads and 20,000 writes per day, which is plenty for a class. Each finished quiz or activity is one write. Opening the teacher page reads every result once (cached for a minute), so a class of 100 with a few hundred results each stays well within the limit.
