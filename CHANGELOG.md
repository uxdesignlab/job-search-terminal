# Changelog

Every user-visible change to Job Search Terminal, newest first.

The version you are running is shown in the footer of every page, next to the
commit it was built from. See [Versioning](#versioning) at the bottom for what
the numbers mean and when they change.

> **On the entries before 0.11.0.** Job Search Terminal was built for four
> months before it kept a changelog. Those releases were reconstructed from the
> git history on 2026-08-29 and grouped at the points where the product visibly
> changed shape. The dates and the boundary commits are exact; the summaries are
> written after the fact and are deliberately broad rather than falsely precise.
> No release before 0.11.0 was tagged at the time.

---

## 0.27.0 — 2026-12-12 — Brave Search stays free

**Added**

- The app now makes at most 250 Brave Search requests a month, so a free Brave key is never charged. Search for companies, Find posting, and salary research all count toward it.
- A yellow banner on every page warns at 200 searches, and a red one says when Brave is paused until the 1st. Settings → Companies shows how many are used this month.

**Changed**

- When the limit is reached, Search for companies stops early and keeps what it found, Find posting checks the company's job boards only, and salary research uses your AI provider's web search instead.
- A database update runs the next time the app starts.

## 0.26.1 — 2026-12-10 — Improve works with the newest OpenAI models, and honest keyword notes

**Fixed**

- **Improve** and resume writing no longer fail with "OpenAI error (HTTP 400):
  Unsupported value: 'temperature'". With the OpenAI model set to **latest**, the
  app sent a setting that OpenAI's newest models refuse. It now leaves that
  setting out for them. If a future model refuses it too, the app asks once more
  without it instead of failing.
- Tailored resumes no longer copy a job posting's either/or wording. A posting
  that asks for "interaction or product design experience" used to show up in
  bullets word for word, sometimes three times. The writer now sees the two
  choices separately and is told to use the one that is true. If it copies the
  wording anyway, the line goes back for one rewrite.
- The tailoring notes on a resume's preview page now say what really happened to
  the job's top keywords: which were added, which were already in your resume,
  and which are still missing. They used to list the posting's keywords as
  "inserted" even when they were not in the resume at all. Resumes made before
  this update keep their old notes until you generate them again.

## 0.26.0 — 2026-12-09 — Follow-ups you can finish, and notes for every job

**Added**

- **Mark done** on a job's Apply tab. Once you have followed up, write what
  happened (if you like), pick the next follow-up day if you need one, and press
  **Mark done**. The reminder clears and the follow-up is saved to the job's
  Notes. A job at **Follow-up needed** moves back to **Applied**.
- **Move a follow-up to later**: **In 3 days**, **In 1 week**, or **In 2 weeks**
  on the Apply tab, and **Remove follow-up** to drop it.
- **Done** and **Snooze 1 week** buttons on overdue applications on the
  Applications page — in the yellow overdue box, on board cards, and in the
  table.
- **Notes** on every job's Apply tab: a dated list of what happened, who you
  spoke to, and the answers you wrote on an employer's form (choose **My answer**
  and add the question). Edit or delete any entry. Notes stay on your computer
  and are never sent to an AI service.

**Changed**

- The overdue box on the Applications page now lists each overdue application
  with its own buttons, instead of only a count.
- The note under the follow-up date is now called **Follow-up plan**, since it is
  the plan for that day; your lasting notes go in **Notes**.
- The Dashboard's **Follow-ups due** no longer counts Rejected, Skipped, or Offer
  jobs, matching the Applications page.

**Fixed**

- **Save follow-up** no longer changes the job's status. It used to set every job
  to **Follow-up needed**, so saving a date on a job at **Recruiter responded**
  quietly moved it backwards.
- Emptying the follow-up date and saving now removes the follow-up. Before, the
  old date stayed.
- The Applications board now updates after a change made outside a drag, instead
  of showing the old card until you reload.
- A follow-up due today no longer turns overdue in the evening when the UTC date
  rolls over.

The database gains one table the first time the app starts after updating. Your
existing follow-up dates and notes are kept.

## 0.25.0 — 2026-12-03 — Scans you can stop, and that cannot get stuck

**Added**

- A **Stop scan** button in the scan window, next to **Keep working while it
  scans**, and on every scan shown in the Dashboard's **This week** box. That
  includes the automatic scan and a scan you sent to the background.
  The scan stops opening company pages, saves the jobs it found up to that point,
  and ends. Its results say **Stopped early**. Pages it did not reach are checked
  by the next scan. Dice, Himalayas and Adzuna finish the search they are on, so
  stopping can take up to a minute.
- A **Stop background check** button. The jobs it found stay, and the companies
  it had not reached go back to your next scan. Afterwards the box says how many
  were left for it.

**Fixed**

- A scan could stall on its last few company pages and stay "running" for hours.
  One scheduled scan sat at 7,804 of 7,816 pages for 14 hours. The jobs it had
  found were never saved, and the background check for 2,839 Greenhouse pages
  never started. Now the app gives up on a page that has not answered after
  2½ minutes, lists it as timed out, and finishes the scan. The background check
  has the same limit, so one silent page cannot stop it either.
- While a scan is running, the Dashboard now says **Background check waiting ·
  starts when the scan finishes**. Before, it said the check was running, gave a
  time left and showed no progress.
- A scan that runs longer than an hour shows its time as hours and minutes
  ("2 h 14 min"), not "134 min 5 s".

If a scan is stuck right now, restart the app once after updating. Jobs that
earlier scans saved stay saved, and the background check resumes where it
stopped. This release adds one database column, which is added the next time
the app starts.

## 0.24.1 — 2026-11-24 — A long company list opens quickly

**Changed**

- Settings → Companies shows 100 companies at a time, with **Previous** and
  **Next**, and a **Find a company** box to jump to one by name. With about
  8,000 companies the tab used to send a 19 MB page and take over a second to
  load; it is now under 1 MB. Sorting, column filters, the counts and the
  checkbox at the top still cover the whole list, not just the page you see —
  so that checkbox switches every matching company, on every page.
- The other Settings tabs no longer load the company list. AI Provider,
  Integrations, Scanning and Data & Backup open without reading it.

## 0.24.0 — 2026-11-24 — Choose how often the app scans, and a tidier Settings

**Added**

- You can now choose how often automatic scans run: every 6 hours (still the
  default), every 8 hours, every 12 hours, or once a day. Nothing shorter is
  offered: more often would use up Adzuna's free monthly searches and get scans
  slowed down by the job boards. Scanning once a day means Himalayas has a whole
  day of postings to read per keyword, so a very busy keyword is more likely to
  show a "reached the page cap" note.

**Changed**

- Settings is reorganised so each tab says what it holds:
  - **Sources** is now **Scanning**: automatic scans, the Fresh posting window,
    Title filters, and job aggregators — everything about how and when the app
    scans. Automatic scans moved here from Data & Backup.
  - **Scan sources** is now **Companies**, and Add a company moved there, next to
    the list it adds to.
  - The **Preferences** tab is gone. It shared its name with Profile →
    Preferences but held neither: Title filters are on Scanning, and Profile
    supplements are now **Profile → Resumes → Experience not on your resume**.
    Old links to Settings → Preferences open Scanning.
  - The Adzuna and Brave keys stay on AI Provider, under a heading that now
    says what they are: **Job search keys**, not AI.
- Title filters describe themselves with the same words as the controls —
  Include and Exclude — instead of "positive/negative keyword" and a config file
  name.
- The card now says when the next scan is due and when the last one ran
  ("Next scan in 4 hours"), instead of printing a raw timestamp.
- Saving the card, or the Fresh posting window, no longer pushes the next scan
  back. It is counted from the last scan, so saving twice in a row cannot keep
  postponing it.

**Fixed**

- Screen readers can now name the Title filters and experience boxes, and the
  Adzuna and Brave key fields, which had no labels attached.
- Reopening first-run setup and pressing its final button reset your Fresh
  posting window to 72 hours. It now leaves the window and the scan interval as
  you set them.
- Validate sources on the Scan sources tab sent your whole source list back to
  the app with every click. With a few thousand sources that is more than the app
  accepts in one request, so the check could fail before it started. It now
  reads the list itself, and the tab loads about 3 MB lighter.

## 0.23.2 — 2026-11-24 — The background check speeds up as intended

**Fixed**

- The background check stayed at its slowest pace — one company page every two
  seconds — even while Greenhouse answered every request, so 2,800 pages were
  estimated at about 95 minutes. It now speeds up to three pages per step as
  designed, which brings that down to roughly half an hour. It still slows
  right back down if Greenhouse refuses again.

## 0.23.1 — 2026-11-24 — One service slowing down no longer slows the scan

**Fixed**

- When Greenhouse asked the app to slow down, the scan stopped asking it — but
  the speed it had been using sat idle, so Ashby and Lever pages were read more
  slowly and the scan took more than twice as long. All the speed now goes to
  the services still answering, and the scan finishes about as fast as before.
- The Dashboard said **Last scan: 3 minutes ago** while a scan was still
  running. It now says **in progress**.
- The scan's progress bar counted pages that had already been handed to the
  background check, so it stopped short of the end. It now leaves them out,
  and says how many pages moved and why.

## 0.23.0 — 2026-11-24 — Scans that finish when a job board pushes back

**Added**

- When Greenhouse, Ashby, or Lever asks the app to slow down during a scan, the
  scan results now say so in plain words: which service it was, that nothing is
  wrong with your setup or your companies, and that you don't need to disable
  anything.
- The companies the scan could not reach are no longer lost. The app checks them
  slowly in the background while it is open, starting with companies you have
  already shown interest in, and picks up where it left off after a restart.
- The Dashboard's **This week** box now shows every scan running in the
  background, live: the scheduled scan, a scan you stepped away from, and the
  background check. Each has a progress bar and numbers — company pages
  checked, pages left, new jobs so far — and the **from scans** count updates
  when they finish.
- The top of Jobs shows the background check in one line and says when it is
  done, including when it found nothing new.
- The scan window now counts company job pages as it goes ("Checked 3,210 of
  7,816 company job pages") instead of only saying it is checking them.
- New jobs from the background check wait behind a **Show N new jobs** button
  instead of jumping into the list while you read, and carry a **Found after
  scan** label.
- **Keep working while it scans** closes the scan window without stopping the
  scan. A note with **View results** pops up when it is done.

**Changed**

- Each job-board service now has its own lane, so one service slowing down no
  longer holds up the others, and the most promising companies are checked
  first.

**Fixed**

- Since 2026-11-23, about 2,000 company pages per scan came back as *Other
  error — HTTP 429*, with an offer to disable them all. They were never broken,
  and about a third of all listings went unread on every scan. If you disabled
  companies because of those rows, re-enable them from Account → Settings →
  Cleanup → Re-check.
- The Dashboard's latest-scan list no longer offers **Disable source** for those
  rows; it says **Job board busy, not broken** instead.

The database gains two small tables the first time the app starts after updating.

## 0.22.0 — 2026-11-17 — Say it once, save it for next time

**Added**

- An instruction on ✨ Improve or ↻ Regenerate can now state a fact about you —
  "add 8+ years of healthcare experience" — and the AI may use it. Before, the
  app rejected it as a claim your evidence does not show, even though you had
  just told it.
- When a suggestion uses a fact you only stated in the instruction, it says
  **Used what you told it**, warns that the PDF download will flag it until it is
  saved, and offers an **Add to Evidence bank** box with the fact already filled
  in. Check the wording, press the button, and you will not need to say it
  again. Nothing is saved unless you press it.
- When a suggestion kept your earlier wording because of a claim it could not
  back up, you can now add the true fact to your Evidence bank right there,
  instead of being told to go find the page.

- If you press **Accept** before saving, the offer stays under the section as
  **Not saved yet**, so it does not disappear with the suggestion.

**Fixed**

- "8 years" is no longer rejected when your evidence says "8+ years". It is the
  same figure; a bigger one, like "15+ years", still does not back a smaller
  claim.
- A suggestion no longer reports a number from a different section as a claim
  it had to undo.

## 0.21.0 — 2026-11-12 — Adzuna links that go to the right job

**Changed**

- Adzuna jobs now link to their own page on Adzuna, which shows the job you
  found. Before, many of them used a paid-ad link that passed through other job
  sites and could end somewhere else entirely: a design role was seen opening a
  delivery-driver job, others a robot check or a course ad.
- Adzuna is now treated like Himalayas: it never shares the company's own link,
  so an Adzuna job shows an **Adzuna listing** button and a **Find the
  employer's posting** box. Press **Find posting** to look for the same job on
  the company's Greenhouse, Lever, or Ashby board, or paste the company's link.
  **Check live** waits until you have the company's link, because Adzuna's page
  cannot say whether the company is still hiring.

**Fixed**

- The app no longer treats Adzuna's ad link as the company's own posting.

Adzuna jobs you already have use the new link too, with nothing to run and
nothing in your saved data rewritten. Any company link you had already saved is
kept. A few listings had been saved twice, once under each kind of link, so the
same job may appear two times; archive the one you do not need. If you skipped
jobs because their link went to the wrong place, they are worth a second look.

---

## 0.20.2 — 2026-11-07 — Readable status labels

**Fixed**

- Green, yellow, and red status labels, such as Applied, Follow-up needed, and
  Rejected, had text that was slightly too pale on their tinted background
  (4.1–4.3:1). Their text is a shade darker now and meets the WCAG 2.2 AA
  contrast minimum (4.5:1) on both white cards and the grey page background.
  The label colors and tints themselves are unchanged.
- After you pressed an orange Save button, its green "Saved" confirmation showed
  white text on a pale green background, which was very hard to read. It now
  shows the same darker green text as the status labels.

## 0.20.1 — 2026-11-07 — Security update

**Fixed**

- Updated Next.js from 15.5.19 to 15.5.28, React to 19.2.9, and the image
  library behind Next.js (sharp) to 0.35.5. The older versions had published
  security flaws. The worst of them let anyone who could reach the app run code
  on your computer through the image resizer, or knock the app over with
  crafted requests. Job Search Terminal runs only on your own machine, which
  limits who can reach it, but you should still update. Nothing changes in how
  the app looks or works. Run `npm install` after you pull, then restart the
  app.

## 0.20.0 — 2026-11-07 — Cleanup tells you why

**Added**

- Settings → Cleanup now says why each company is there — Board not found,
  Temporary failure, Access refused, App error, Address not recognized, or
  Turned off by you — with the date it failed and the exact error behind a
  click.
- Click a reason at the top of Cleanup to see only those companies, with a
  count for each.
- **Re-check** asks the boards again, for one company or the whole filtered
  group, and marks the ones that answer as **Works again** with their open job
  count. The result is remembered after a reload.
- **Re-enable** puts a company back in your scans, one at a time or all the
  ones that work in one click. Re-check never switches anything on by itself.

**Changed**

- **Remove all** removes only the reason you have selected, so you can clear
  Board not found without touching companies that just timed out once.

The first start after updating adds one small table to your database.

## 0.19.6 — 2026-11-07 — Dice says what went wrong

**Fixed**

- When Dice fails, the scan results now show the reason Dice gave instead of a
  bare "Dice search_jobs returned an error". You can tell when the trouble is on
  Dice's side, such as the login problem inside Dice's service that is
  currently blocking every Dice search.
- A Dice outage now shows up once in the scan results instead of once for every
  job title you search for. The scan stops asking Dice after the same failure
  twice in a row.

## 0.19.5 — 2026-11-05 — Board headers stay in view

**Changed**

- The Applications board now keeps its filters and column names on screen as you
  scroll, the same way the tables do. You no longer lose track of which column
  you are in when a list runs long. In windows narrower than 1024 pixels, where
  the board scrolls sideways, only the filters stay in view.

## 0.19.4 — 2026-11-05 — A board that stays put

**Fixed**

- The Applications page no longer gets wider when you move a card. A long job
  title in a board column used to stretch the whole page past the edge of the
  window, cutting off the cards at the top. The page now keeps the same width as
  every other page, and the board's columns stay equal.
- The columns no longer shift while you drag. The Closed column keeps one width
  instead of growing when a drag starts.

**Changed**

- Job titles on board cards now use up to two lines and the full width of the
  card, because the columns are narrower than the stretched ones were. Hover over
  a title that is still cut off to read all of it.

## 0.19.3 — 2026-10-23 — Easier to see

**Fixed**

- Orange links and buttons, green "good" labels, and yellow warning labels were
  too pale to read comfortably on white. They are a little darker now and meet
  the WCAG 2.2 AA contrast minimum (4.5:1) on both white cards and the grey page
  background. White text on orange buttons meets it too.
- Text boxes, drop-downs, and outlined buttons had a border so faint (1.26:1)
  that the box could be hard to find. Their border is now darker (3.24:1), so
  you can see where to click and type. Dividers between sections are unchanged.
- The highlight that shows which control the keyboard is on was a faint glow
  (about 1.3:1). It is now a solid orange outline with a small gap around the
  control (5.00:1), and the close buttons on dialogs use the same outline.

## 0.19.2 — 2026-10-15 — Keep means keep

**Fixed**

- Pressing **Keep** in the Jobs review list now also protects the job from
  Cleanup, like anything else you do to a job. Before, a kept job could still be
  cleared by the next cleanup if it was old or its posting had closed.
- Help told you to press **Fetch description** for a job whose description is
  short. That button only appears when no description is saved at all; Help now
  says to paste the full description under **Edit job details** instead.
- The privacy notes left out one thing that leaves your computer: when you type
  in a location box, the letters you type are sent to OpenStreetMap to suggest
  places. Both the in-app privacy page and `PRIVACY.md` now say so.

---

## 0.19.1 — 2026-10-15 — Help for every page

**Added**

- Help now covers Analytics, the Evidence bank, and Strategy in a new guide,
  **Learn from your search**. It explains what each Analytics card counts, how to
  answer a gap once so every later resume can use it, and how to read and correct
  your Direct, Adjacent, Selective, and Avoid role directions. It also covers the
  **AI Prompts** tab and what **Reset to default** does.
- Help explains the **Archived** page: **Restore**, **Delete**, and **Delete all
  archived**, and that a restored job is protected from Cleanup.
- Help explains the **Consolidate stories** wizard for tidying old auto-generated
  interview story suggestions.
- A new troubleshooting entry for an Analytics, Strategy, or Evidence bank page
  that shows nothing.

**Changed**

- The privacy page in Help now also says what Brave Search and Clay receive, and
  when. The project's `PRIVACY.md` now lists every service the app can contact —
  job boards, Brave, Clay, Common Crawl, and the daily GitHub update check —
  instead of AI providers only, and mentions Ollama.
- The screenshots in Help and the README now show the app as it is today —
  seven Settings tabs, the provider priority list with Ollama, the Evidence
  bank card on the Dashboard — using a made-up job seeker instead of real data.

**Fixed**

- The "jobs need review" box on the Jobs page could never be cleared. It now
  opens into a list of those jobs, each with the reason it is there and two
  buttons: **Keep** if the job is fine as it is, and **Archive** to move it out of
  the way. Saving a full description also takes a job off the list by itself.
  Jobs already flagged show up in the list straight away; there is nothing to
  re-scan.
- Help told you to press **Resolve posting** on jobs from alert emails. That is
  the box's name; the button is **Find posting**, or paste the link and press
  **Save URL**.

---

## 0.19.0 — 2026-10-02 — Himalayas searches for your keywords

**Changed**

- Himalayas is now searched for each of your title keywords instead of being
  read from the newest posting down. A scan now looks back about twelve hours
  rather than two, so jobs posted between scans are no longer missed. In a test
  with nine design keywords it found 109 matching jobs, where the old way found
  12, and made fewer requests to Himalayas (48 instead of 60).
- What leaves your computer: your include keywords from **Title filters** are
  now sent to Himalayas as search words. If you have none, your target roles are
  sent instead. Nothing else from your profile or resume is sent. The privacy
  page in Help now lists the search words every job board receives.
- The scan window names each keyword as Himalayas searches it.
- If you have no include keywords and no target roles, Himalayas is skipped and
  the scan results say why. Before, it imported every recent Himalayas job that
  passed your other filters.
- Himalayas only reports a problem when a keyword could not be searched back six
  hours, the time between scans. A new Help entry explains each message and what
  to do about it.

## 0.18.0 — 2026-10-02 — Himalayas jobs that lead to the employer

**Added**

- New Himalayas jobs now link to the company's own posting whenever the app can
  find it. Himalayas never shares the company's link, so each scan looks for the
  same job, with exactly the same title, on the company's Greenhouse, Lever, or
  Ashby job board. When the company has posted that title for several places,
  the app only picks one if just one fits where the Himalayas job is open. In a
  test on 80 recent design jobs, it found the right posting for 11 of them and
  never picked a wrong one.
- A **Find the employer's posting** box on Himalayas jobs that still link only
  to Himalayas. **Find posting** checks the company's job boards (and the web,
  if you have a Brave Search key) and lists every posting with that title, with
  where each is based. You check the result and press **Use this posting**, or
  paste a link you found yourself. Saving it brings back **Check live** and
  pulls in the fuller job description from the company's page.
- A **Found on Himalayas ↗** link on resolved jobs, so you can always get back
  to the original listing.
- Help now covers Himalayas: what it is, why its jobs link to Himalayas, and how
  to find the company's posting.

**Changed**

- Himalayas jobs that still link to Himalayas show **Himalayas listing ↗**
  instead of **Job posting ↗**, and no longer offer **Check live**. Himalayas
  blocks automated visits, so that check could only ever answer "uncertain".
- **Find posting** and **Open web search** put the job title in quotes, so
  results must contain that exact title. For Himalayas jobs the search leaves
  out Himalayas' own location wording ("United States (Remote)") and skips
  Himalayas itself, so it no longer leads back to the listing you started from.
- When a scan finds a new Himalayas job, or you press **Find posting**, the app
  asks Greenhouse, Lever, and Ashby for that company's public job list. The
  company's name is part of the web address it asks for; nothing about you is
  sent.

**Fixed**

- The Himalayas scan now pages through results the way Himalayas asks. The old
  method is being retired, and once removed it would have quietly stopped this
  source from finding jobs.
- Scan results and the Dashboard no longer offer **Disable** on Himalayas,
  Dice, or Adzuna. Those sources run on every scan, and the button never
  switched them off — it only made the app claim they would be skipped. The
  row now says the source is part of every scan instead.

Jobs you already have from Himalayas are not looked up again automatically.
Open one and press **Find posting** to resolve it.

---

## 0.17.7 — 2026-09-28 — Clearer feedback on the Outreach tab

**Fixed**

- Draft message, Find email, and Find relevant people now show a progress
  panel while they work, with a moving bar and a clock counting the seconds, so
  you can tell the app is busy rather than stuck. Draft message was meant to
  show one already, but it never appeared until the draft was finished.
- The contact buttons say what they are doing while you wait (Removing…,
  Deleting…, Adding…) instead of a generic "Saving…". Find email used to say
  "Saving…" for up to a minute.

- When Clay failed on the Outreach tab, the app always said "Clay could not be
  reached", whatever the cause. It now tells you which problem you hit: no
  connection to Clay, a problem on Clay's side (with its error code), a request
  Clay turned down, or — for Find email — a routine that was turned down,
  failed, or is still running. Each message says what to do next, and a
  lookup that is still running no longer tells you to press Find email again,
  which would have started a second paid lookup.
- Find email always failed with Clay error 400 ("Social Profile URL: Must be a
  valid URI"), because the app sent LinkedIn links without `https://`. It now
  sends the full link. Automatic email lookup after a search had the same
  problem and now works too.
- When Clay explains why it said no, its own words now appear under the red
  message ("Clay's reply: …"). An account that has run out of Clay credits is
  now reported as that, instead of as a broken routine or a wrong company link.

---

## 0.17.6 — 2026-09-28 — Clear message for a duplicate job link

**Fixed**

- Changing a job's link under Edit job details to one another job already uses
  showed a database error ("UNIQUE constraint failed: jobs.url"). It now says
  which job already has that link and gives you a link to open it. A slash at
  the end of the link no longer counts as a different posting, so it can't be
  used to save a second copy of the same job by accident.

---

## 0.17.5 — 2026-09-24 — Use the full evaluation in resume writing

**Fixed**

- Resume writing now receives every qualification from the saved evaluation,
  including those late in long postings and when separate application preparation
  is unavailable. Match labels guide emphasis but do not authorize unsupported
  candidate claims.
- New evaluations record the posting they assessed. If the title, location, pay
  notes, or description changes, resume generation and section rewrites ask for
  a fresh evaluation. Older evaluations without this record remain usable.

## 0.17.4 — 2026-09-24 — Complete job description evaluation

**Fixed**

- Evaluation now reads the entire saved posting. A 6,000-character cutoff hid
  qualifications and pay near the end of some jobs. Explicit required and
  preferred qualifications are shown as a checklist. Skipped items and matches
  based only on inference are marked unknown and flagged for review.
- Pay shown in a new evaluation comes from the saved posting or a stated scanner
  amount, even if the AI leaves its pay field blank. Re-evaluate existing jobs to
  refresh their saved assessment. Longer postings may use more AI tokens and
  take longer to evaluate.

## 0.17.3 — 2026-09-24 — Resume summaries that connect to the job

**Fixed**

- Resume writing now asks the AI to lead the summary with supported experience
  relevant to the posting while keeping your professional identity and true claims.
  The earlier wording could cause it to copy your approved summary unchanged.
- When a summary or key achievements come back unchanged, the app asks once more
  for job-specific wording. This can add one AI call per unchanged section, so
  generation may take longer or use more paid AI credits. It still flags the
  section if the second attempt does not help. Generate the resume again to apply
  this fix to an existing draft; generating again replaces that draft, including
  your edits.

## 0.17.2 — 2026-09-18 — Politer posting checks

**Changed**

- Checking postings now spaces out its requests to each job site instead of
  sending them as fast as the network allows. A long list takes several minutes
  rather than seconds. The trade is deliberate: bursts are what get an app
  mistaken for a bot and blocked. Stop still ends a run straight away, including
  a request that is waiting its turn.

**Fixed**

- A Work at a Startup listing alone no longer counts as proof that the employer
  is still hiring. The same now applies to We Work Remotely, RemoteOK, Remotive,
  Built In and Otta.

## 0.17.1 — 2026-09-18 — Imported jobs can be reviewed for cleanup

**Fixed**

- Older jobs imported from private pages can appear in cleanup after a fresh
  verification. Their automatic posting-link lookup was mistaken for a manual
  action and kept them protected. Saved reviews and other deliberate work still
  protect jobs. Nothing is archived automatically.
- A Remote Rocketship listing alone no longer counts as proof that the employer
  is still hiring for that role.

## 0.17.0 — 2026-09-18 — Clear old jobs with confidence

**Added**

- Review and bulk archive untouched Found jobs whose postings are unavailable, or
  jobs saved 30+ days ago whose availability cannot be verified. Check progress,
  stop a run, inspect the reasons, and restore archived jobs when needed.
- Select or clear a range of jobs with Shift-click or Shift+Space in Jobs and the
  cleanup preview.

**Changed**

- Deliberate work permanently protects a job from cleanup, even if its status
  returns to Found. A migration runs on next start; existing saved work and
  recorded activity are used to protect older jobs. Unrecorded past actions cannot
  be recovered. Run verification again to get the new evidence checks.
- Cleanup always requires your selection and confirmation. The out-of-scope
  permanent-delete shortcut has been removed from maintenance.

**Fixed**

- A working job-board page or generic Apply button no longer proves that a role
  is still open. Old unverified listings are kept distinct from closed postings.
- Select all now reflects only the displayed rows, including partial selection.

## 0.16.5 — 2026-09-14 — Summaries built on your approved version

**Changed**

- **The AI tailors your summary from the one you approved.** 0.16.4 told it mainly to
  keep your numbers and add none. That was the wrong focus: the real problem was that it
  threw your summary away and wrote a new one. Now your approved summary is the starting
  point. The AI keeps who you are and what you lead with, and moves the focus and wording
  toward the job, following the same resume writing rules as the rest of the resume.
  Generate the resume again to get the new summary.

## 0.16.4 — 2026-09-14 — Summaries that stay yours

**Fixed**

- **A tailored summary stays close to the one you approved.** The AI rebuilt the
  summary from the rest of your resume. So figures you had taken out, like team sizes
  from your experience section, came back in. It is now told to keep your sentences and
  their order, and to add no numbers your approved summary leaves out. This is an
  instruction to the AI, not a hard check, so review the draft. Generate the resume again
  to get the new summary.
- **The summary heading matches your approved resume.** Generated resumes always printed
  "Professional Summary", even when your approved resume called the section "Summary".

## 0.16.3 — 2026-09-13 — Salary research reaches AI answers

**Fixed**

- **AI-drafted application answers now use the salary research.** When a paid AI
  service writes your answers, it never saw the market research the app does for a job
  with no posted range, so drafting again later could not include it. It now does, once
  the research has finished, and it still leads with your own target and quotes no figure
  that is not in your target, the posting, or the research.
- **Salary answers ignore research for a job you have since edited.** If you change a
  job's title, location, or salary notes after making its resume, the saved research
  describes the old role; application answers now leave it out until you make the resume
  again.
- **A local model that runs out of time during a fallback now stops.** When Ollama took
  too long and the app moved on to another service, Ollama kept working in the background
  and made anything else waiting for it wait longer.

---

## 0.16.2 — 2026-09-13 — Tidying up after a stop

**Fixed**

- **Stopping a resume stops your local model too.** Parts waiting for their turn on
  Ollama used to start anyway after the resume had finished or you pressed Stop, keeping
  your computer busy and making the next job wait. They are now skipped, and a part
  already running is cancelled.
- **A late salary result no longer overwrites newer resume preparation.** If you made a
  resume for the same job twice in quick succession — in two tabs, say — the first run's
  salary search could finish last and put back that run's older requirements and
  keywords. It now fills in only the salary details.
- **The salary answer is honest while research is still running.** It used to say market
  research was unavailable when it simply had not finished. It now says so, and Help
  explains how to draft the answer again to include the research.

---

## 0.16.1 — 2026-09-13 — Fixes from review

**Fixed**

- **A slow salary search no longer holds up your resume.** 0.15.0 started the search at
  the same time as reading the posting, but still waited for it to finish, and the search
  has no time limit of its own. The app now waits a few seconds at most; the search
  finishes on its own and is saved for your application answers.
- **If a paid service fails partway through a resume and the app falls back to your local
  model,** the remaining parts now take turns instead of all arriving at once, where your
  local model could drop some of them and leave those sections untailored.
- **A summary your approved resume left blank is now written** from the rest of the
  resume, instead of the draft quietly having no summary. ↻ Regenerate also works on a
  section whose box you have emptied.
- **ATS & recruiter checks ignore sections you removed.** Text in a removed section could
  make a check pass even though it would not appear on the exported resume.
- **Resume writing uses offers your local model only once it is switched on and
  answering.** On a setup with no local model it was offered anyway, and choosing it made
  every resume try it first.
- The help page now says that Awards and recognition has ✨ Improve only.

---

## 0.16.0 — 2026-09-13 — Resumes a recruiter reads twice

**Added**

- **↻ Regenerate on any section.** Next to ✨ Improve on the summary, key
  achievements, skills, custom sections, and each job, Regenerate writes that one part
  again from your approved resume. You no longer have to regenerate the whole resume to
  fix one job's bullets.
- **Add instruction.** Tell Improve or Regenerate what to change — "shorter", "lead with
  the accessibility work" — instead of asking again and hoping.
- **See where each new line came from, and undo.** A suggestion can show each rewritten
  line next to the line it was written from, and **Undo accept** puts back what was
  there before.
- **A warning before a full regenerate replaces your draft.** Generating again for a job
  that already has a draft now says it will replace the draft and your edits, and points
  you to regenerating just the section you want. The progress window also shows how long
  the last draft for that job took.
- **ATS & recruiter checks.** A list in the resume editor shows what a tracking system
  or a recruiter is likely to stumble on: the role you are applying for not named near
  the top, must-have words only in your skills list, a word repeated until it looks
  stuffed, a missing email or phone number, section names those systems do not
  recognise, mixed date formats, and hype, self-rating, first person, over-long bullets,
  or bullets that all start the same way. It updates as you type, and it never asks for
  a skill your evidence does not show.

**Changed**

- **Each part of your resume is written on its own.** Every job, your key
  achievements, and your skills are written separately, and the summary is written last
  from what they became — so it describes the resume you are sending. A part that fails
  keeps your approved wording and is named in the editor; the rest of the resume is
  still tailored. Before, one bad answer left the whole resume untailored.
- **Bullets are ordered by relevance to the job.** The AI puts the lines that matter
  most for this posting first. Nothing is dropped.
- **The writing is held to a standard, not just asked for one.** Each part is checked
  for hype, self-rating, first person, length, and repeated openings, and sent back once
  to be fixed if it breaks a rule.
- **Missing job language goes where it fits, once.** A must-have phrase your evidence
  supports is placed in the one job or section it belongs to, instead of being worked into
  every part — and in ordinary sentence case, never bolted onto the end of a sentence.
- **Your summary leads with the closest title you have actually held** to the one being
  hired for, in the posting's words, without claiming the posting's title itself.
- **✨ Improve now reads the job posting and your evidence**, and its suggestions go
  through the same claim checks as a generated resume. It keeps what you typed yourself.
- A keyword added to a skills list written as *Category: skill, skill* now joins the
  right category line, instead of appearing as a lone word underneath.
- The progress window names each part as it is written.
- On a paid service several parts are written at once. On a local model they are written
  one after another, so a resume with many jobs takes longer locally than in 0.15.0 —
  choose a paid service under **Resume writing uses** if speed matters more.

**Fixed**

- ✨ Improve could invent numbers. It asked for "measurable" bullets and "compelling"
  summaries without seeing your evidence, and nothing checked what came back. In the
  resume builder, where there is no job posting, Improve now keeps existing numbers and
  adds none.

---

## 0.15.0 — 2026-09-13 — Resumes in minutes, not five

**Added**

- **Choose which AI service writes your resumes.** Account → Settings → AI Provider
  now has **Resume writing uses**. Keep scoring jobs on a free local model and have a
  paid service write the resume, which is usually much faster and better. Left on
  *Same as provider priority*, nothing changes. Picking a paid service sends your
  resume text, gap answers, and the job posting to it whenever you generate or improve
  a resume.
- **You can watch a resume being made, and stop it.** The generate window lists each
  step as it happens — reading the posting, writing, checking claims, saving — names the
  AI service doing it, and shows how long it has been running. **Stop** gives up without
  saving anything, and your previous draft stays as it was.
- **The draft says what made it.** The editor header reads, for example, *Generated in
  58s with OpenAI (gpt-5.6)*.
- **When a paid service runs out of credits, the app says so and keeps working.** A bar
  across the top of every page names the service and which one is being used instead. The
  app skips the empty service and moves on to the next one in your list, including Ollama.
  If nothing is left, the bar turns red and AI actions explain exactly what to do. A
  passing **Test connection** clears it.

**Changed**

- **Resumes are much faster on a local model.** The app now switches off the model's
  hidden "thinking" for resume work, which was most of the wait. The same resume that took
  5 minutes 4 seconds took 2 minutes 22 seconds on the same computer, and 46 seconds to
  regenerate. ✨ Improve speeds up the same way.
- The salary search that runs while a posting is read no longer holds up the resume.
- The AI is given the parts of your resume it is not rewriting, and the posting's
  requirements in a short list, instead of a cut-off copy of your PDF. The later
  sections of the PDF — often skills and education — were being cut first.
- Years of experience ("6+ years of experience") and work arrangements ("Remote",
  "Hybrid") are no longer treated as resume keywords. They were steering the rewrite and
  counting against your keyword alignment. Existing jobs are cleaned up automatically, so
  your alignment percentage on some drafts may change.

**Fixed**

- If you use only Ollama, resumes are now actually tailored. The app checked for a paid
  service's key before tailoring, so an Ollama-only setup always got your resume back
  unchanged.
- An empty OpenAI account was reported as "rate limit reached — wait a moment", advice
  that could never work. An empty Anthropic account stopped the app from trying your next
  service at all.
- When a busy local model gave up after five minutes, the app now tries your next
  service instead of quietly returning an untailored resume.

The first start after updating adds a few new columns and a table to your database. It
runs on its own and nothing needs re-running.

---

## 0.14.0 — 2026-09-10 — Adzuna searches for words that exist

**Fixed**

- **Adzuna finds jobs again.** It had returned nothing at all since 17 August. The
  app was searching it with your full job titles, and Adzuna wants every word you
  give it to appear in the job title — so "VP of User Experience and Web
  Management" matched no posting anywhere in the country, and neither did any of
  the others. It now searches using the title keywords from Account → Settings →
  Preferences → Title filters, which are short enough to match. If you have no
  keywords set, it falls back to your target roles as before; adding a few short
  ones is worth doing.
- **A scan that finds nothing now says so.** When Adzuna came back empty the app
  recorded nothing at all — no history entry, no error — so a source that had gone
  dead looked exactly like one that simply had no new jobs that day. That is why
  three weeks passed before anyone noticed. Empty scans are now written to your
  scan history like any other.
- **Scan with Adzuna** in Settings → Sources was skipping your title filters
  entirely, so it imported jobs the Dashboard scan would have ruled out.

**Added**

- Adzuna now also searches the whole country, not only your on-site location.
  Adzuna never labels a job as remote, so a role open from anywhere was
  unreachable — the app searches nationwide and lets your Remote regions setting
  decide what to keep. Expect a modest gain rather than a flood: your own location
  and how many places are hiring still set the ceiling.
- The scan progress window names each Adzuna keyword as it searches and how many
  jobs came back, so a keyword that finds nothing is visible while it happens.
- The scan summary shows **N outside your locations** when jobs were found and
  then ruled out by your location preferences — previously that number was
  counted and thrown away, leaving "47 found, 0 imported, no errors" with no
  explanation.
- A new troubleshooting entry, **Adzuna never finds anything**, in Help →
  Troubleshooting.

**Changed**

- An Adzuna scan now makes 8 searches: your first four title keywords, each run
  once against your location and once nationwide. The previous shape was up to
  five roles across three locations. The cap keeps a free Adzuna key inside its
  2,000 searches a month.

---

## 0.13.3 — 2026-09-08 — Fetch description actually fetches

**Fixed**

- **Fetch description** works on jobs found through a company's Greenhouse board.
  Greenhouse hands back the employer's own careers link rather than a job-board one,
  and the app could not tell which board to ask, so it quietly did nothing. Of the
  jobs saved from Greenhouse, most had no description at all — which also means they
  were scored without one.
- The button says what actually happened. It used to show **Saved ✓** whenever it
  finished, whether or not anything had been saved, so a fetch that came back
  empty-handed looked exactly like one that worked, while the card underneath went on
  saying the description was missing. Now it names the problem: the posting is not on
  a board the app can read, the board had no description for it (usually a job that
  has been taken down), or the board could not be reached just now.
- Fetched Greenhouse descriptions are readable text. They were being saved as a
  jumble of angle brackets and code, and that is what the AI was reading when it
  scored those jobs. Descriptions already saved are not repaired automatically —
  **Troubleshooting** in Help has the two-minute fix for a job worth re-scoring.

## 0.13.2 — 2026-09-08 — A lighter Jobs page

**Fixed**

- The Jobs page no longer sends every job's full posting description and
  evaluation to your browser just to draw a table that shows neither. With 600
  jobs saved the page was a 9.9 MB download; it is now 1.5 MB, and Jobs and
  Archived both become clickable sooner. This is also what was causing the red
  "Hydration failed" box: at 9.9 MB it appeared on roughly half of page loads,
  and after the change it did not come back across eighteen loads in a row.

**Changed**

- On a phone, the Jobs page now lists the 50 strongest matches rather than every
  saved job, with a line underneath saying how many there are in total. Sorting
  and filtering were never available on that list — they live in the table you
  get on a wider screen — and rendering all 600 cards was half the weight of the
  page for everyone, including the people who never saw them.

## 0.13.1 — 2026-09-06 — Whole regions you can actually pick

**Fixed**

- Remote regions now offers regions. Type `Europe`, `EU`, `APAC`, `Latin
  America`, or any of the other fifteen and they appear at the top of the
  suggestions under a **Regions** heading, each with a line saying what it
  covers. Picking one accepts remote roles from every country in it. The app had
  understood these all along and the hint text told you to type one — but the
  only suggestions on offer came from OpenStreetMap, which answers `EU` with a
  French commune and `APAC` with a town in Uganda, and the **Add typed location**
  button you were pointed at sat underneath the dropdown showing them.
- **Add typed location** moved next to the box it belongs to, so a full set of
  map suggestions can no longer cover it.
- Pressing Enter in either location box adds what you typed. It used to do
  nothing.
- A typed shorthand is saved under its full name — `eu` becomes `European
  Union`, `LATAM` becomes `Latin America` — so the list says what it covers.
- Regions already on your list are no longer suggested again, however you first
  spelled them. A list holding `EU` no longer offers you `European Union` as if
  it were a different place.
- `Americas` and `Latin America` now cover every Caribbean country, not the
  largest eight. A remote role in Antigua, Dominica, or the Caymans was being
  ruled out by a setting that said it covered the Caribbean.

**Changed**

- The hint under Remote regions no longer recites all fifteen region names. The
  picker shows them, along with what each one covers, which the hint never did.

Nothing needs re-scanning. Your saved locations are untouched; the change is in
what the picker offers you next time you edit them.

---

## 0.13.0 — 2026-09-03 — Every position at one company

**Added**

- The company name on a job page is now a link to every position the app is
  tracking at that company, in every status. If you have applied there before, the
  number of applications is shown after the name — `Reddit (2)`.
- The Jobs list can be focused on a single company. While it is, your saved column
  filters are set aside so applications and rejections are visible instead of
  hidden. **Show all jobs** puts your own filters back.
- The company name stays plain text when the app is tracking only that one role
  there and you have never applied — there would be nothing to open.

## 0.12.0 — 2026-09-03 — A useful outreach shortlist

**Added**

- **Find relevant people** now builds a five-person outreach shortlist: two likely
  hiring leaders, two leaders close to the function or team, and one recruiter
  targeted to the role. It uses a `Reports to` title from the job description when
  one is available.
- The People card previews every title search and its result count before Clay runs.
  The three searches request no more than five results in total.

**Changed**

- The People card now distinguishes Job Search Terminal's Clay API connection from
  a separate Clay MCP connection in ChatGPT. The job description is used locally to
  prepare the search, while Clay receives only the company identifier and displayed
  title phrases.
- Every generated outreach draft now starts with the organization's or team's need
  and explains how you can help. Candidate background is supporting evidence rather
  than the subject; this framing remains enforced when custom prompts are used.
- If a model returns candidate-first outreach, the app requests one automatic rewrite.
  A second framing failure is explained and is not saved. Regenerating the older
  three-message set also keeps the previous drafts if any replacement fails.

**Fixed**

- The Outreach tab now shows everything **Find relevant people** needs before a
  Clay search: API connection, company, company website or LinkedIn page, and
  role focus. Missing details are labelled where you can fix them, and the button
  stays disabled until the search is ready.
- Company identifiers are checked before a paid search. Employer websites and
  LinkedIn company pages are accepted; job-board links are rejected with a
  clear next step.
- **Draft message** now changes to **Generating message…** and shows which person and
  channel the AI is working on. **Draft saved** appears only after generation finishes,
  and provider or framing failures stay visible with a recovery step.

## 0.11.1 — 2026-09-02 — Accurate source activity

**Fixed**

- The Dashboard's **Last source check** now shows when **Crawl for companies** or
  **Search for companies** last finished. Importing sources no longer leaves the
  misleading impression that the source search never happened.

## 0.11.0 — 2026-08-29 — Knowing what you are running

**Added**

- The footer of every page now shows the version you are running and the commit
  it came from. A star after the commit means you have edited files in your copy.
- A daily update check. Once every 24 hours the app asks GitHub whether newer
  commits exist and shows an **Update available** badge when they do, linking to
  exactly what changed. It sends one commit code that is already published on
  GitHub — never one of your own unpushed commits — does not delay a page,
  caches its answer on your machine, and switches off entirely with
  `JST_UPDATE_CHECK=off`.
- This changelog, and a versioning rule that keeps it current.

**Changed**

- Settings source management split into three tabs — **Sources** (fresh posting
  window, add a company, job aggregators), **Scan sources** (the sources table
  and the two discovery buttons), and **Cleanup**. The sources table had grown
  long enough that everything sharing a page with it was reachable only by
  scrolling past several hundred rows.
- The two discovery buttons were renamed to say what they do: **Crawl for
  companies** (was "Scan for new sources") and **Search for companies** (was
  "Search discover"). Both look for companies you are not tracking yet, and
  neither turns anything on by itself — the card now says so once.
- **Remove all** on the Cleanup tab clears the whole review list, behind a
  two-step confirmation because the removal cannot be undone.
- The footer's privacy note now states the update check in plain sight rather
  than claiming the app never contacts anything.
- **The whole help site rewritten in plain language.** Every guide was written
  for someone who has read a codebase; it is now written for someone looking for
  work. Terms the app borrows from the hiring industry — ATS, API key,
  aggregator, provider, lane — are explained where you first meet them, and
  Getting started opens with a short list of them. Guides now say what things
  cost, what to do when the answer is disappointing, and what the app will never
  do on your behalf.

---

## 0.10.0 — 2026-08-27 — First-run setup and provider control

First-run setup rebuilt around one AI provider at a time, and asking where you
want to work. The provider you pick first stays at the front of the chain, and
switching a provider off no longer erases its place in the order. Job Search
Terminal got its own logo, with UX Design Lab kept in the footer as attribution.
Dialogs hold keyboard focus and close with Escape. Ollama reports a missing
model instead of reporting success, and stops calling itself unreachable when a
check was simply cancelled. Source checks are stored, so the Dashboard can tell
you when one is stale.

---

## 0.9.0 — 2026-08-21 — Evaluation you can audit

AI work staged by pipeline step instead of happening all at once when you press
Evaluate, with the progress steps doubling as navigation. Each job records which
model evaluated it. Providers follow their own newest model rather than a pinned
one that ages out. Mapped evidence became a quotation rather than a claim about
one, readable in any script, and a check that cannot run now fails instead of
passing quietly. Cancelling a run actually stops it and nothing is saved. When
the AI fails, the app says so rather than falling back to a rules-based score.

---

## 0.8.0 — 2026-08-06 — Discovery reliability and remote regions

Common Crawl source discovery returns sources again, and backs off politely
instead of hammering the index. Added the Himalayas remote-board lane, and
rejected Remotive and RemoteOK as sources. Location preferences split into a
commute list and a remote-region list, so a remote role restricted to a region
you cannot work in is filtered out while an unstated region is left alone.
Positive title keywords are anchored. Re-posted requisitions surface instead of
being hidden as duplicates, and resume gaps are answered once globally rather
than per requisition. Live scan progress reporting on the Dashboard.

---

## 0.7.0 — 2026-07-11 — Interview prep overhaul

Interview preparation rebuilt around core stories: a taxonomy lifecycle with a
review queue and blocklist, a consolidation wizard that turns suggestions into
core stories, durable practice attempts with per-question history, and a
coverage panel. Stories are no longer auto-inserted into an evaluation — you
review them per job. Malformed and truncated AI responses are retried instead of
failing the run, and the evaluation's later blocks degrade gracefully rather
than aborting everything.

---

## 0.6.0 — 2026-06-25 — Local models and new scan lanes

Ollama joined as a local AI provider, with an ordered provider chain and model
attribution on generated output — the first configuration in which no job or
resume data leaves the machine at all. Approval-gated email job-alert imports
and the Dice scanner (no login, no API key) were added as new ways in. Behind
the scenes: a test suite, a review queue for low-confidence imports, and a
backlog synced to GitHub Issues.

---

## 0.5.0 — 2026-05-31 — Safe egress and the evidence layer

All outbound requests moved behind an SSRF-safe fetch that resolves hostnames
and re-validates every redirect hop, so a job board cannot redirect a scan into
your local network. Import routes validate caller-supplied paths and stay inside
the import directory. Scan errors gained categories and a detail modal, sources
can be disabled in bulk, and preferred locations accept city, state, and country
formats. Added the evidence audit, keyword resume proposals, and the interactive
story editor.

---

## 0.4.0 — 2026-05-17 — Aggregators and source discovery

Adzuna joined as a direct job aggregator and Brave Search as a discovery method,
alongside Common Crawl. Added source validation, bulk **Import all valid**, and
browser-assisted imports for Indeed, Glassdoor, and Monster — including the
expiry and recency handling Monster's stale listings require. Keyword coverage
analysis gained detail, and manually added jobs are checked for a duplicate URL
before being created.

---

## 0.3.0 — 2026-05-09 — Onboarding, browser boards, and the help site

A guided onboarding wizard for first-run setup. The Claude Desktop browser-board
import pipeline, starting with LinkedIn. The in-app help site at `/help`. The
resume builder, with section-mode generation and AI prompt tuning. Tables
remember their last sort and filter settings. Jobs became editable in place.

---

## 0.2.0 — 2026-05-03 — Job Search Terminal

The project took its name, and its public shape: a rewritten README, a
restructured `docs/` tree, a CC BY-NC 4.0 licence, a security policy, and
screenshots. The profile page gained tabs and resume lanes; the app gained
company research, LinkedIn outreach drafting, a strategy page with role
directions, voice practice for interview answers, and title filters.

---

## 0.1.0 — 2026-04-30 — Foundation

The first working end-to-end app, built in phases: a dashboard shell, the local
SQLite data model, profile intelligence, scanner integration, job evaluation,
resume generation, and the application tracker — then wired to real AI providers
for evaluation and generation. Jobs could be added by hand, evaluated, and
tracked, and resumes could be generated as tagged PDFs.

---

## Versioning

Job Search Terminal uses `MAJOR.MINOR.PATCH` and stays below `1.0.0`.

**The version never reaches 1.0 on its own.** It is released deliberately, when
the product is judged stable enough to promise stability — not by accumulating
enough features. Until then the number keeps climbing in the minor position:
`0.9.0` → `0.10.0` → `0.11.0`.

> `0.10.0` is **newer** than `0.9.0`. The parts are counted separately, not read
> as a decimal — ten is larger than nine.

| Bump | When |
|---|---|
| **Minor** (`0.11.0` → `0.12.0`) | A new capability a user can see: a page, tab, integration, scan source, AI behaviour, or setting. Also any database migration, and any change that alters what leaves the machine. |
| **Patch** (`0.11.0` → `0.11.1`) | A fix or a refinement to something that already exists: a bug, wording, layout, accessibility, or performance. |
| **Neither** | Documentation, tests, comments, and internal refactors with no user-visible effect. These get no entry here. |

The version lives in `package.json` and is read straight from there by the
footer, so bumping it is what makes the app report itself correctly. See
`CLAUDE.md` and `AGENTS.md` for the rule that keeps this file and that number in
step with the code.
