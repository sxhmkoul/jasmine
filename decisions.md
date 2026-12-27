# Decisions

## 2026-12-14 · Jasmine is a public app for anyone who has periods or uses contraception
- Decided by: the designer
- Why: The goal is to help everyone and to solve problems other trackers leave unsolved.
- Rejected: A private app for one person.
- Rests on: Designer's instruction, 2026-12-14.

## 2026-12-14 · Pill schedules are fully custom, with presets
- Decided by: the designer
- Why: Regimens vary by product and by prescriber (extended, continuous, flexible, progestogen-only); a fixed list leaves people out.
- Rejected: Preset-only pill types.
- Rests on: Designer's instruction, 2026-12-14.

## 2026-12-14 · Free with no tiers, ads or paid features
- Decided by: Claude (default)
- Why: Paywalls and post-cancellation billing are the top complaints about Flo and Clue; a free tier that later shrinks breaks trust.
- Rejected: Freemium; one-off purchase.
- Rests on: [Trustpilot, Flo](https://www.trustpilot.com/review/flo.health?page=7); [Clue App Store reviews](https://apps.apple.com/gb/app/id657189652)

## 2026-12-14 · Bleeds on a scheduled hormonal method are predicted from the method's schedule, not cycle history
- Decided by: Claude (default)
- Why: On these methods bleeding is a withdrawal bleed set by the schedule; cycle-averaging produces the reset-on-new-pack errors pill users report.
- Rejected: Cycle-history averaging for everyone.
- Rests on: [Fitbit community thread](https://community.fitbit.com/t5/Female-Health-Tracking/Pill-control-changing-my-period-prediction/td-p/2881994); [Epstein et al., CHI 2017](https://homes.cs.washington.edu/~jfogarty/publications/chi2017-menstrualtracking.pdf)

## 2026-12-14 · Off hormones, predictions are a date range from personal variation, starting after 2 logged cycles
- Decided by: Claude (default)
- Why: Single-date predictions fail people with irregular cycles and drive anxiety and abandonment.
- Rejected: Population-average 28-day default before data exists.
- Rests on: [JMIR mHealth, 2026](https://mhealth.jmir.org/2026/1/e92968/PDF)

## 2026-12-14 · No fertile window on a hormonal method; off hormones it is opt-in and labelled "Estimate — not for contraception"
- Decided by: Claude (default)
- Why: Combined methods suppress ovulation; and software giving fertility information for contraception is a US Class II device.
- Rejected: Always-on fertile window.
- Rests on: [FDA, 2018](https://www.fda.gov/NewsEvents/Newsroom/PressAnnouncements/ucm616511.htm); [Federal Register, 2019](https://www.federalregister.gov/documents/2019/03/06/2019-04028/medical-devices-obstetrical-and-gynecological-devices-classification-of-the-software-application-for)

## 2026-12-14 · Production Android builds remove the INTERNET permission
- Decided by: Claude (default)
- Why: Makes the no-network claim verifiable from the store listing, without trusting the developer.
- Rejected: A privacy promise alone.
- Rests on: [Consumer Reports on local storage](https://www.consumerreports.org/health/health-privacy/period-tracker-apps-privacy-a2278134145/)

## 2026-12-14 · Notification text is neutral by default; a discreet icon and name are available
- Decided by: Claude (default)
- Why: Local storage does not protect against someone holding the phone; a lock-screen notification naming a pill or period discloses it.
- Rejected: Descriptive notification text by default.
- Rests on: [Privacy International](https://privacyinternational.org/long-read/5593/all-eyes-my-period-period-tracking-apps-and-future-privacy-post-roe-world)

## 2026-12-14 · Pregnancy pauses predictions; outcomes are neutral and never delete history
- Decided by: Claude (default)
- Why: Trackers keep predicting periods after a loss and lose context after pregnancy mode.
- Rejected: A pregnancy mode with week-by-week baby content.
- Rests on: [Apple Community](https://discussions.apple.com/thread/255402108); [University of Michigan](https://si.umich.edu/about-umsi/news/pregnancy-apps-and-online-spaces-fail-support-individuals-grieving-pregnancy-loss)

## 2026-12-14 · Gender-neutral language and no pink or floral default
- Changed on 2026-12-27: the app's mark is a jasmine flower, pink by default. The rest stands.
- Decided by: Claude (default)
- Why: Pink, flowery apps embarrass users and gendered imagery excludes trans, nonbinary and intersex people who menstruate.
- Rejected: Conventional "for women" styling.
- Rests on: [Washington.edu, 2017](https://washington.edu/news/2017/05/02/period-tracking-apps-failing-users-in-basic-ways-study-finds); [Inclusive Android Apps #6](https://buttondown.com/inclusive-android-apps/archive/inclusive-android-apps-6-the-problem-of-gendered-language-in-period-trackers/)

## 2026-12-14 · Import from Flo, Clue and CSV
- Decided by: Claude (default)
- Why: Users cannot leave apps that hold their history; Clue users report no way to export or transfer.
- Rejected: Jasmine-backup import only.
- Rests on: [Clue App Store reviews](https://apps.apple.com/gb/app/id657189652)

## 2026-12-14 · Three tabs (Today, Calendar, Insights); Settings behind an icon on Today [superseded 2026-12-20: four tabs]
- Decided by: Claude (default)
- Why: Daily use is a few seconds on Today; settings change rarely. Flo users report clutter and settings that are hard to find.
- Rejected: A fourth Settings tab; a single scrolling home.
- Rests on: [Trustpilot reviews of Flo](https://uk.trustpilot.com/review/flo.health?page=1)

## 2026-12-14 · App lock on by default in onboarding, biometric with device-PIN fallback, 5-minute timeout
- Decided by: Claude (default)
- Why: Health data on a phone others may pick up; the database key alone does not hide the screen.
- Rejected: Off by default; locking on every background.
- Rests on: Ethical stance in PRODUCT.md.

## 2026-12-14 · Adherence shown as counts, never streaks or scores
- Decided by: Claude (default)
- Why: Streaks turn a missed dose into a loss and invite guilt.
- Rejected: Streak counter; adherence percentage.
- Rests on: Intent anti-pattern catalog, Streak Manipulation.

## 2026-12-14 · Late doses state hours late and point to the leaflet; no dosing instructions
- Decided by: Claude (default)
- Why: Missed-dose rules differ by product, and the app makes no medical claims.
- Rejected: Built-in missed-dose instructions.
- Rests on: Constraints in PRODUCT.md.

## 2026-12-14 · Notification permission is requested at the reminders step only and never re-prompted
- Decided by: Claude (default)
- Why: Re-prompting after refusal is Permission Harassment.
- Rejected: Asking on first launch.
- Rests on: Intent anti-pattern catalog, Permission Harassment.

## 2026-12-14 · Open source under GPL-3.0
- Decided by: the designer (open source); Claude (default) for the licence
- Why: Lets anyone verify that no data leaves the device; GPL-3.0 requires forks to stay open, so a fork cannot quietly add tracking and close the source.
- Rejected: MIT/Apache-2.0 (allow closed forks); closed source.
- Rests on: Designer's instruction, 2026-12-14.

## 2026-12-14 · Trying-to-conceive tools ship in the first release
- Decided by: the designer
- Why: Fertility tools are commonly paid; free, honest ones are part of solving what other apps don't.
- Rejected: Deferring to a later release.
- Rests on: Designer's instruction, 2026-12-14.

## 2026-12-14 · Ovulation is estimated from a sustained temperature rise: 3 valid readings above the previous 6
- Decided by: Claude (default)
- Why: The "3 over 6" rule is the common fertility-awareness convention for a temperature shift and is simple to explain.
- Rejected: Calendar-only estimates; proprietary scoring.
- Rests on: Fertility-awareness method conventions.

## 2026-12-14 · English only at launch, with all strings externalised
- Decided by: the designer
- Why: Ship sooner; externalised strings keep later translation cheap.
- Rejected: Multiple launch languages.
- Rests on: Designer's instruction, 2026-12-14.

## 2026-12-14 · Visual direction: "The Tender Cycle" — flat phase colour families that follow the cycle, Headspace-style soft geometry [superseded 2026-12-20]
- Decided by: the designer
- Why: Living light felt mechanical; the designer wanted the soothing tenderness of the conventional tracker look with colour that changes through the cycle, following Headspace's patterns.
- Rejected: Living light (full-screen gradients, too mechanical); Dyed cloth; the conventional pink tracker look (generic).
- Rests on: Designer's steer, 2026-12-14.

## 2026-12-14 · No idle or looping animation; motion only in response to touch
- Decided by: Claude (default)
- Why: Slow looping motion near one cycle per 5 seconds can trigger vestibular discomfort; a perpetual breathing bloom also competes with the task.
- Rejected: A 6-second breathing bloom.
- Rests on: Apple accessibility guidance on reduced motion (apple-design skill, §14).

## 2026-12-14 · Allo as the app typeface, static OTFs bundled through expo-font
- Decided by: the designer (Allo); Claude (default) for static OTFs over the npm WOFF2 files
- Why: React Native on Android and iOS loads OTF/TTF, not WOFF2; the npm package serves the web build only.
- Rejected: Figtree; system font for body text. Tab labels now use Allo too; if the native iPhone tab bar ignores a custom font, those labels fall back to the system font.
- Rests on: [Allo README](https://raw.githubusercontent.com/joshpuckett/allo/main/README.md); release v1.2.5 zip sha256 301c3bb7…eb5a5 matching GitHub's published digest.

## 2026-12-14 · Familiar tracker layout in cycle-phase colours, at the polish of Flo and Apple Health [layout kept; superseded for look 2026-12-20]
- Decided by: the designer
- Why: The designer chose the familiar layout people already know from other trackers over the novel directions, keeping the colour that follows the cycle and the no-pink rule.
- Rejected: Little stitches (cross-stitch hoop); Sticker diary; the pink Flo look; the pack-grid redesign; The Tender Cycle ring and bloom.
- Rests on: Designer's choice, 2026-12-14.

## 2026-12-20 · Stitch's screens and wording, in phase-tint colours and Allo, with translucent bars on iOS only
- Decided by: the designer (structure and wording from the Stitch design; recolour and font by the designer's earlier steer); Claude (default) for the details below
- Why: the Stitch screens cover Welcome, Today, Calendar, the day sheet, Insights, Settings and a widget, and match PRODUCT.md. Its fixed plum palette and Inter font replace the cycle-following colour and Allo the designer chose earlier.
- Defaults chosen by Claude:
  - Five existing phase families keep their contrast-checked values, renamed by role (background, card, ink, ink2, button, on-button, chip).
  - Taken doses are drawn as filled dots in ink, not sage, so no phase colour can match a status.
  - Pill or ring with no break uses thirds of each 28 days; injection uses thirds of the interval; implant, IUD, pregnancy, after a loss and no history use Still; with no method only Rest (logged period days) and Still appear, so colour cannot read as a fertility signal.
  - Translucent bars on iOS only; solid bars with an outline on Android. Gradients stay banned; the blurred material is the one exception on iOS.
  - Four tabs, with Settings as the fourth, replacing three tabs and a Settings icon.
  - "Prediction" appears only on predicted dates; a scheduled break is not a prediction.
  - "Tender breasts" in the symptom chips becomes "Chest tenderness".
  - The widget shows the day, a Private badge and one Take pill button.
- Rejected: Stitch's plum palette and Inter; translucent bars on Android; The Tender Cycle ring and bloom; the familiar-layout mock's own look.
- Rests on: Stitch project export of 2026-12-20 (`design/stitch/`); contrast check of all ten tint sets.

## 2026-12-21 · Onboarding asks about periods; predictions start from the reported cycle length
- Decided by: the designer (onboarding must ask about periods); Claude (default) for the details below
- Why: the first build jumped straight to pill setup. Choosing "Periods and cycle" must change what Today shows, so the reported last period and usual cycle feed Today from the first day.
- Defaults chosen by Claude:
  - Until two cycles are logged, the next period is a range of the reported cycle length ± 2 days (± 5 if irregular), labelled "Prediction". With no reported length there is no prediction. After two logged cycles the range is the shortest to longest of the last six. This replaces "predictions start after 2 logged cycles" for people who gave a usual length.
  - A reported last period is stored as a period start, not as invented daily flow logs.
  - The start date of a pack comes from "which pill are you on today?", counted from the first pill.
  - Only the pill is offered as a method until Today can show the others.
  - App lock and the late window are left out of onboarding until they do something.
  - The reminder step schedules a real daily local notification, titled "Reminder", hidden on the lock screen; permission is requested on that step only.
  - Trying to conceive is stored and explained, but has no tools yet.
- Rejected: Stitch's reminder time and late-window fields without working behaviour; a native date picker (it needs a new native build).
- Rests on: designer's feedback after first run, 2026-12-21.

## 2026-12-21 · Pack position by start date or pill number; reminder time uses the system picker [rolling forward superseded 2026-12-26]
- Decided by: the designer (a date picker for where she is in the pack, a time picker for the reminder); Claude (default) for the details
- Why: people remember the day they opened a pack more easily than a pill number, and typing hours and minutes is slower than the picker they already know.
- Defaults chosen by Claude:
  - The start date is the first pill of the current pack. A "last pill taken" date is not offered: mid-pack it does not say where she is in the pack.
  - A start date older than one pack rolls forward to the current pack, because packs follow back to back.
  - The reminder uses `@react-native-community/datetimepicker` 9.2.1, the version Expo pins for SDK 58. It is a native module, so it needed a new development build.
- Rejected: a JavaScript time wheel (more code, and it would ignore the phone's 12 or 24-hour setting).
- Rests on: designer's feedback after first run, 2026-12-21.

## 2026-12-21 · Logging flow starts, extends or undoes a period
- Decided by: Claude (default)
- Why: Today reads periods from the list of period starts, and the day sheet writes flow. Without a link between them, logging heavy flow would leave Today saying "No period today".
- Defaults chosen by Claude:
  - Light, medium or heavy flow counts as bleeding. Spotting and none do not.
  - Bleeding logged within 10 days of the latest period's start extends that period. Later than that it starts a new one.
  - A period made this way (source "flow") is removed again if that day's flow is set to none or spotting or the day is cleared. If bleeding is logged within 10 days after it, the period starts on that day instead.
  - Periods from the "Period started today" button and from onboarding are never changed by a flow edit.
  - Flow logged on any date counts, including dates before the latest period: within 10 days before a period's start it moves that start earlier; otherwise it makes a new period.
  - Flow set back to none on a day inside an extended period leaves the longer length as it is.
  - Built-in symptoms are added to the database the first time the day sheet opens. Her own symptoms are added with category "other".
- Rejected: filling in a flow level when she presses "Period started today" (she did not choose one); a Fertility section with no table behind it.
- Rests on: review of the first Log a day build, 2026-12-21.

## 2026-12-21 · Calendar marks, and filling in earlier pills
- Decided by: Claude (default)
- Why: the Calendar had to show the pill, the bleed and the prediction without a second source of truth, and earlier days of a pack needed a way to be filled in.
- Defaults chosen by Claude:
  - A pill day that has passed with no record shows as missed. Today shows nothing until the day is over.
  - A day is bleeding if it is inside a period or has light, medium or heavy flow. Spotting shows no mark.
  - Expected bleeding is shown only without a pill schedule. On the pill, a break day carries the dash and the bleed is not predicted from cycle history.
  - Future days cannot be opened. The day sheet gets a Pill section (Taken, Skipped) on active pill days so earlier days can be filled in; a pill marked taken on a past day has no time.
  - Only the current pill regime is drawn; earlier regimes do not appear.
- Rejected: marking today as missed before the day ends; predicting a bleed for pill users from past periods.
- Rests on: build of the Calendar screen, 2026-12-21.

## 2026-12-21 · Settings, app lock and release hardening [regrouping superseded 2026-12-26]
- Decided by: Claude (default)
- Why: privacy is the product's main promise, so the lock, the reminder control and deleting everything come before the controls that need new data models.
- Defaults chosen by Claude:
  - Settings has Pill (layout, pack start), Reminder, Privacy (app lock) and Delete everything. Life events, changing what is tracked, import and encrypted export are left out until they do something.
  - App lock locks at launch and after 5 minutes in the background, and uses the phone's fingerprint, face or PIN.
  - Deleting everything keeps the database encryption key on the phone and removes all rows, then returns to setup.
  - Release builds (EAS profiles preview and production) block the INTERNET permission. Development builds keep it, because the dev client loads over the network. Backup is off and the shared-storage permissions are blocked in every build.
  - Changing the pack layout keeps logged pills on their dates and regroups them into the new packs.
- Deferred: hiding the app's preview in the recent-apps list (needs expo-screen-capture and a rebuild). With app lock on, that preview still shows the last screen.
  - Rejected: a typed confirmation for deleting everything.
  - Settings can start and stop the pill, so a person is never stuck with a method they cannot change. Stopping keeps all history.
  - Deleting everything rewrites the database file (checkpoint and VACUUM) so deleted rows are gone from it.
  - The Gradle memory settings are on every EAS profile, so a release build does not run out of memory like the first two development builds.
- Rests on: the security and performance audit, and the Settings section of DESIGN.md.

## 2026-12-23 · A very long gap between periods is asked about, not averaged in [cut-off refined 2026-12-27]
- Decided by: the designer (ask about it); Claude (default) for the cut-off and the answers
- Why: one unlogged period turns two cycles into one of double length, and the estimated range stays useless for months.
- Defaults chosen by Claude:
  - A gap is questioned at 1.7 times the usual cycle or more. Usual is the middle value of the other gaps (the lower one when there are two middle values), or the reported length when there are fewer than two, or the single other gap when there is no reported length.
  - It is left out of the estimate until answered. Answers: add the missed period, it was one long cycle, or leave it out (covers not remembering, pregnancy and loss without asking why).
  - No question for irregular cycles, for a gap no longer than one already confirmed, or for a gap that overlaps time on the pill (that one is left out).
  - An added period must be at least 10 days from the starts on either side.
  - A period can be removed from the day sheet on the day it started, so a wrong guess does not stay in the estimate.
- Rejected: a fixed range of accepted cycle lengths, which would throw away true long cycles.
- Rests on: the designer's "Yes please", 2026-12-23.

## 2026-12-24 · The reminder rings like a digital watch and can mark the pill [Android part superseded 2026-12-26]
- Decided by: the designer (watch beep, marking the pill from the reminder); Claude (default) for the details
- Why: a distinct sound is recognised without reading the phone, and marking from the reminder saves opening the app.
- Defaults chosen by Claude:
  - The beep is synthesised by `app/scripts/make-beep.mjs` (4096 Hz, double beep each second, about 7 seconds). It is not a recording, and the app does not use a watch brand's name.
  - The beep is the default, for existing reminders too. The phone's own sound is the alternative. It uses the notification volume, so silent mode and Do Not Disturb are respected.
  - The button says "Done", so it does not name the pill.
  - Exact timing is asked for with Android's "Alarms & reminders" permission. Alarm-clock delivery is not used, because Android then shows the next alarm on the lock screen.
  - The reminder still rings every day, including break days and days already marked.
- Rejected: playing the sound as an alarm that ignores silent mode.
- Rests on: the designer's request, 2026-12-24.

## 2026-12-24 · Siri comes with the first iPhone build; no Google Assistant or Gemini for now
- Decided by: Claude (default)
- Why: Google's page says App Actions are deprecated and accept no new integrations (https://developer.android.com/develop/devices/assistant/overview). The replacement, AppFunctions, is experimental, needs Android 16, and reaches Gemini only through a developer preview (https://developer.android.com/ai/appfunctions). Siri works through `expo-app-intents` (0.5.x), whose intents are written in Swift and need an iPhone build to test.
- Rejected: adding Swift code now with no iPhone build to compile or test it.
- Rests on: the pages above, read 2026-12-24.

## 2026-12-24 · The neutral is a warm cream, and controls have a visible outline
- Decided by: the designer (a warmer neutral); Claude (default) for the values
- Why: the grey neutral read as clinical, and some controls were hard to tell from the page.
- Defaults chosen by Claude:
  - Screens with no pill, setup and the lock screen use the cream. The day sheet uses today's tint.
  - Every tint has an outline colour of at least 3:1 against the page and the card, used on chips, small buttons and switches.
- Rests on: the designer's answers, 2026-12-24.

## 2026-12-24 · Today opens with a ring of days
- Decided by: the designer (a cycle or pack circle); Claude (default) for the form
- Why: the thin progress strip did not show which days were taken or missed, and nothing on the screen led.
- Defaults chosen by Claude:
  - One bead per day like a dial pill pack, one per week for packs over 42 days. Without a pill it runs to the last expected day of the next period, and gives way to plain text when there is no estimate or it passes 60 days.
  - It shows position and records only. There is no percentage, and no fertile days are marked.
  - A pill day before the first recorded pill is blank, not missed, on the ring, in the Calendar and in Insights. Setting up in the middle of a pack used to show the earlier days as missed.
- Rejected: a filling progress ring, because it reads as a score.
- Rests on: the designer's answer, 2026-12-24.

## 2026-12-24 · Insights counts and dates, and does not judge
- Decided by: the designer (build a first version); Claude (default) for the content
- Defaults chosen by Claude:
  - Up to six cycles, four packs, and six symptoms or moods logged at least twice in the last six months.
  - Cycles that overlap time on the pill are left out, and gaps the estimate ignores are labelled "not counted".
  - No averages against other people, scores or streaks.
- Rests on: the designer's answer, 2026-12-24.

## 2026-12-24 · The app icon is the ring, drawn by a script
- Replaced on 2026-12-27 by the jasmine flower.
- Decided by: Claude (default)
- Why: it matches Today and does not show what the app is for.
- Rejected: a jasmine flower or a droplet. The design has no floral imagery, and a droplet gives the subject away.
- Rests on: DESIGN.md.

## 2026-12-26 · Each pack starts on the day its first pill is really taken
- Decided by: the designer (packs are started from any pill, and sometimes on a random day after running out); Claude (default) for the details
- Why: packs were assumed to follow back to back, so one started late put every later day, break and missed pill on the wrong date.
- Defaults chosen by Claude:
  - A pack begins only when the person starts it. Until then Today says a new pack is due, and those days are not marked as missed.
  - More days without a pill than the pack's break gives a note with the number of days and "Check your leaflet, or ask a doctor or pharmacist." It gives no instruction on what to do. The note stays for the first seven days of the new pack.
  - Starting a pack early ends the old one the day before. The newest pack can be moved or taken back.
  - Existing logs are kept. An update writes down the back-to-back packs the app had been showing, so nothing moves.
  - Changing the pill or its layout keeps the pack start dates.
  - "Done" on the reminder when a pack is due starts it that day.
- Rejected: asking which numbered pill was taken first. All 21 Yasmin pills are identical, so only the dates matter.
- Rests on: the designer's request, 2026-12-24; [Yasmin leaflet, UK](https://www.medicines.org.uk/emc/files/pil.1607.pdf?view=pil).

## 2026-12-26 · The pack is drawn as the real strip, and tapping a pill marks it
- Decided by: the designer (a real pill in place of dots, matte and realistic, made with three.js, from a photo of the strip); Claude (default) for the form
- Why: the strip on the screen matches the one in the hand, including pills taken out of order.
- Defaults chosen by Claude:
  - The pictures are rendered once by the scripts in `design/pill-art` and shipped as images. three.js is not in the app.
  - They are the one exception to "no gradients".
  - Pills in the strip are unmarked, because the "DO" mark reads as a face at that size. The marked pill is used where it is large.
- Rejected: live 3D in the app (weight and battery for a picture that does not move).
- Rests on: the designer's request and photo, 2026-12-24.

## 2026-12-26 · Packs left are counted, with a reminder a week before another is needed
- Decided by: the designer (warn before running out); Claude (default) for the details
- Defaults chosen by Claude:
  - Counting is optional. One pack is one strip. Starting a pack takes one off.
  - The reminder comes once, at 10:00, seven days before the first day with no pack. It says only "Reminder".
- Rests on: the designer's request, 2026-12-24.

## 2026-12-26 · The pill is chosen from a list inside the app; the country is asked once
- Decided by: the designer (choose the pill by name, ask the country in setup); Claude (default) for the list in the app
- Why: looking a pill up in a public medicine service would send its name to a server, and the app has no network code.
- Defaults chosen by Claude:
  - The list starts with Yasmin. Any other pill is set up by its layout.
  - The country is prefilled from the phone's time zone and region, can be skipped, and stays on the phone.
  - No pill is chosen in advance.
- Rejected: a live medicine lookup; an AI assistant for now, because it would send health questions to a server. A searchable FAQ with sources comes instead.
- Rests on: the designer's request, 2026-12-24; "Production Android builds remove the INTERNET permission", 2026-12-14.

## 2026-12-26 · A pill taken is drawn as the pill, on the ring and in the calendar
- Decided by: the designer, from mock-ups
- Why: It ties the ring to the strip in the hand, and a pill, an open ring and a dash are easier to tell apart than dots.
- Rejected: The imprint on small pills, because "DO" in a hexagon looks like a face at that size. A 3D engine in the app, because a picture looks the same and costs nothing to run.
- Rests on: design/pill-art; DESIGN.md, "Day states"

## 2026-12-26 · Any day on the ring opens with a tap, and holding slides from day to day
- Decided by: the designer (days that open); Claude (default) for how
- Why: Twenty-eight beads leave about 31 points for each, under the 44 a fingertip needs. Sliding shows the day in words before it opens, so a near miss costs nothing.
- Rejected: Larger beads, because a pack would no longer fit. A label that needs a second tap to open, because it adds a step to every visit.
- Rests on: app/src/components/day-ring.tsx

## 2026-12-26 · The day sheet shows the leaflet and the person's own history, never "typical" symptoms
- Decided by: the designer (the plan); Claude (default) for the wording
- Why: No reliable source says what a person feels on, say, day 12 of a pack. The leaflet and earlier packs are facts.
- Rejected: Day-by-day symptom articles like other trackers, because they would be guesses.
- Rests on: UK Yasmin leaflet, June 2026, pages 9, 11, 12 and 14; app/src/domain/leaflet.ts

## 2026-12-26 · On Android the reminder beeps until the phone is picked up, and pops up over the lock screen
- Decided by: the designer (four beeps, stopping on pick-up, 5 minutes by default, a pop-up like a gate-entry app); Claude (default) for the details
- Why: One short sound is easy to miss, and answering on the pop-up takes one tap.
- Defaults chosen by Claude:
  - Picking up the phone only stops the sound. Marking a pill always takes a tap, so a phone moved by someone else records nothing.
  - The pop-up says only "Reminder" until the person chooses to see the pill on it.
  - It is set as an alarm clock, so it rings at the exact minute and may go on beeping. Android then shows the alarm icon, and on some phones the time of the next alarm, on the lock screen.
  - It uses the alarm volume, and still stays quiet on silent and Do Not Disturb.
  - It stays quiet on break days and on days already marked.
- Rejected: Repeated notifications, because each one adds to the list and none can tell that the phone was picked up. Marking the pill on pick-up. Drawing the pop-up with the app's own screens, because the app would have to start and unlock its database first.
- Rests on: the designer's request, 2026-12-24; app/modules/ring; DESIGN.md, "Reminder pop-up"

## 2026-12-26 · Pills are found in a list inside the app, not looked up online
- Decided by: the designer (the plan)
- Why: A lookup would send the name of a contraceptive to another company, and the app has no network code.
- Defaults chosen by Claude:
  - A pill is in the list only when a published source gives its layout. The source is written next to it in the code.
  - India has six pills. No official Indian leaflet was found for Mala-D, Femilon, Novelon and Loette, so their layout comes from pharmacy listings, and the screen asks the person to check it against the pack.
  - Only Yasmin is drawn in its own colour, because its leaflet describes it.
- Rejected: A public medicines database, because none was found that is free, covers India and gives the layout of a strip.
- Rests on: app/src/domain/pills.ts

## 2026-12-26 · Questions about the pill are answered from documents that were read, not by an AI
- Decided by: the designer (questions instead of an assistant for now); Claude (default) for the scope
- Why: A wrong answer about a missed pill can lead to a pregnancy, so every sentence has to be traceable to a page.
- Defaults chosen by Claude:
  - The leaflet comes first. UK guidance fills in what the leaflet leaves out, such as whether skipping the 7-day break is safe.
  - Where the two differ, both are shown and named.
  - Answers are left out for a pill or country the document does not cover, even if that leaves none.
  - A long break is counted in full days without a pill everywhere, because "days since the last pill" is one more and is easy to mix up near the limit.
- Rejected: An AI assistant, because it would need a network connection or a large model on the phone, and could be wrong without showing it. Advice worked out from the person's own log, because that could make the app a medical device.
- Rests on: UK Yasmin leaflet, June 2026; FSRH, "Recommended Actions after Incorrect Use of Combined Hormonal Contraception", March 2020, amended July 2021; FSRH, "Combined Hormonal Contraception", January 2019, amended October 2023; app/src/domain/help.ts

## 2026-12-27 · A period day is a soft, matte drop, and a rose for anyone who picks it
- Decided by: the designer (a drop made with three.js that is not spooky, a rose as an idea or an option); Claude (default) for which one comes first
- Why: The drop is understood without being explained. A rose is not, but someone who chose it knows what it means, and it says less to a person who sees the screen.
- Defaults chosen by Claude:
  - The drop is the default. The rose is under Settings, Period, Picture. The words next to it stay the same.
  - The pictures are rendered by `design/pill-art/mark.js`, with a brighter pair for dark mode. three.js is not in the app.
  - Amount of flow is shown by the number of drops, not by their size.
  - Expected bleeding stays an outline, so something that has not happened never looks like something that has.
  - On the ring, a break day with bleeding now shows the drop. Before, a person on the pill never saw their bleeding there.
- Rejected: A realistic drop of blood, dark and glossy. The designer found it spooky. The rose for everyone. It reads as decoration, and flowers by default would mark the app as "for women".
- Rests on: the designer's request, 2026-12-27; "A pill taken is drawn as the pill, on the ring and in the calendar", 2026-12-26; PRODUCT.md, "Language is gender-neutral"

## 2026-12-27 · The small pills on the ring and in the calendar have a line across them
- Decided by: the designer (to see how it looks)
- Why: Without it a small pill can pass for a plain dot.
- Defaults chosen by Claude: The real Yasmin has "DO" in a hexagon and no line, so the line is only on the small marks. The large pill and the strip stay true to the real one.
- Rests on: the designer's request, 2026-12-27; "A pill taken is drawn as the pill, on the ring and in the calendar", 2026-12-26

## 2026-12-27 · The licence is GPL version 3 only, and Saksham Koul holds the copyright
- Decided by: the designer (GPL-3.0 and the holder); Claude (default) for "version 3 only"
- Why: "Or any later version" would accept terms that are not written yet, and it can be added later but not taken back.
- Defaults chosen by Claude: The copyright line is in NOTICE.md, because the licence text may not be changed. Expo's MIT notice moved there from `app/LICENSE`, because some template files are still in the app.
- Rests on: "Open source under GPL-3.0", 2026-12-14; LICENSE; NOTICE.md

## 2026-12-27 · The day sheet keeps its Save button, and asks before unsaved changes are dropped
- Decided by: the designer (to fix the entries that were lost without a word); Claude (default) for how
- Why: Back on Android and a swipe down on iPhone closed the sheet and lost what was typed. The interaction map said each choice saved itself, but the sheet was built with "Save entry".
- Defaults chosen by Claude:
  - The question comes only when something is different from what the sheet opened with. Changing it back counts as no change.
  - The day sheet and the reminder screen ask. Screens with a single choice do not, because there is little to lose.
  - The interaction map in PRODUCT.md now says what was built.
- Rejected: Saving each choice as it is tapped. A wrong tap on a health record would then be saved with no sign of it. Asking every time, because people learn to tap it away.
- Rests on: the design review, 2026-12-27; app/src/use-discard-guard.ts

## 2026-12-27 · A screen shows no pill state until all its records are read
- Decided by: the designer (to fix it); Claude (default) for how
- Why: For a moment after opening, Today and Calendar drew every pill taken as missed. That is a false statement about a person's contraception, even if it is short.
- Defaults chosen by Claude: Today stays empty under its header until everything is read. Calendar turns the month at once and adds the marks after. There is no spinner, because reading takes a moment and a spinner would flash.
- Rests on: the design review, 2026-12-27; DESIGN.md, "Motion"

## 2026-12-27 · A gap of 38 days or fewer is never questioned as a missed period
- Decided by: the designer (to fix the wrong question); Claude (default) for the rule
- Why: With two 28-day cycles and a period logged 10 or 14 days later, the short gap was taken as the usual cycle. The app then asked whether a period was missed inside an ordinary cycle, and left both ordinary cycles out of the estimate.
- Defaults chosen by Claude:
  - 38 days is the longest cycle FIGO counts as normal.
  - When the two middle gaps are far apart (1.7 times or more), the reported length is used as the usual one.
- Rejected: Leaving short gaps out of the estimate. They can be real, and the app cannot tell.
- Rests on: [Jain, Munro and Critchley, 2023, FIGO Systems 1 and 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10952771/), "Frequency"; app/src/domain/cycle.test.ts

## 2026-12-27 · The app's mark is a jasmine flower, pink on cream, with a white one to choose
- Decided by: the designer (the flower, both versions, the choice in Settings, pink on the light screen as the default, and the opening at the start); Claude (default) for the details
- Why: The app is named after the flower, and a bud that opens gives the start of the app and a taken pill one shared moment.
- Defaults chosen by Claude:
  - The flower stays in the icon, the header, the start of the app, the pop-up and its setting. The rest of the interface has no pink and no flowers.
  - The flower opens in the reminder pop-up but not on the Take pill button, because that button is used every day.
  - The app lock asks after the flower, so the prompt does not cover it.
  - The home-screen icon changes only once the app is left, because Android can close an app whose icon changes while it is open.
  - Deleting everything sets the flower back to pink.
- Rejected: The ring of beads as the icon. One flower for everyone. The choice on iPhone for now, because it needs an iPhone build to try.
- Risk: Some people find pink, flowery period apps embarrassing to open, and the default icon is now both. The white flower on green is the answer for them, but it has to be found in Settings.
- Rests on: Designer's instruction, 2026-12-27; [Washington.edu, 2017](https://washington.edu/news/2017/05/02/period-tracking-apps-failing-users-in-basic-ways-study-finds); DESIGN.md, "Icons and assets"

## 2026-12-27 · No brown in the interface
- Decided by: the designer (brown goes, and the new colours, after seeing before and after pictures); Claude (default) for the exact shades
- Why: A tester said the brown looks like dried period blood and makes them uncomfortable.
- Defaults chosen by Claude:
  - Still: cream with the leaf green of the white jasmine flower, in place of brown.
  - Rest: berry rose in place of brick red.
  - Glow: sky blue in place of apricot with burnt brown.
  - Bleeding marks and the drop: fresh rose red in place of rust.
  - The dark sets lose their brown tone in the same way.
- Rejected: Only changing Still, because the brick red and rust on period days look the same way. A dark orange for Glow, because a button dark enough for white text still looks like rust.
- Rests on: Contrast checked in all ten sets against the limits in DESIGN.md.
- Risk: Rest is now closer to pink than before, on break and period days only.

## 2026-12-28 · Android builds take Expo's libraries from the installed packages
- Decided by: the designer (to add the fix); Claude (default) for how
- Why: Maven Central refused the build server with "429 Too Many Requests" three times in a row, and Gradle stops there, before it looks at the copies inside the npm packages.
- Defaults chosen by Claude: A small config plugin keeps the two Expo families away from every online site. All other libraries are fetched as before.
- Rejected: Waiting for the limit to pass, because the third try failed the same way 45 minutes later.
- Risk: If a later Expo package comes without its own copy, the build fails with "Could not find". The plugin is then removed.
- Rests on: all 19 libraries found in a test against a server that refuses everything; app/plugins/with-bundled-expo-libraries.js
