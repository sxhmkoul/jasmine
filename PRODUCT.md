# Jasmine — private period, cycle and contraception tracker

## Users

Jasmine is for anyone who has periods, takes hormonal contraception, or both. People are grouped below by what changes a design decision, not by demographics.

**On a scheduled hormonal method**
- **Pill:** combined pills on any schedule (21/7, 24/4, 26/2, 84/7 extended, continuous, or flexible extended use), or the progestogen-only pill with no break and a strict late window.
- **Patch:** a weekly change for 3 weeks, then a week off.
- **Ring:** 3 weeks in and 1 out, or continuous.
- **Injection:** every 12–13 weeks.
- **Implant or IUD:** a replacement date years ahead.

What these users have in common:
- They open the app to confirm today's dose, or to check when the next change is due.
- Their bleeding follows the method's schedule, or stops altogether, rather than their own cycle.
- Other trackers predict their bleeds from cycle history. Those predictions reset when a new pack starts and can't be corrected [[Fitbit community](https://community.fitbit.com/t5/Female-Health-Tracking/Pill-control-changing-my-period-prediction/td-p/2881994); [Epstein et al., CHI 2017](https://homes.cs.washington.edu/~jfogarty/publications/chi2017-menstrualtracking.pdf)].
- When Clue relaunched, its pill tracking was missing for months [[Clue relaunch FAQ](https://helloclue.com/articles/about-clue/your-clue-relaunch-questions-answered)].

**With irregular cycles**
- Includes PCOS, perimenopause, the months after stopping hormonal contraception, postpartum, and the first years of menstruation.
- A single predicted date is wrong for them most months.
- Inaccurate predictions for irregular cycles are linked to frustration, anxiety and people abandoning the app [[JMIR mHealth, 2026](https://mhealth.jmir.org/2026/1/e92968/PDF)].
- Apps assume regular cycles and offer no way to correct them [[Washington.edu, 2017](https://washington.edu/news/2017/05/02/period-tracking-apps-failing-users-in-basic-ways-study-finds)].

**After a pregnancy or a pregnancy loss**
- Other apps keep predicting a period on schedule after a miscarriage. Users ask for a way to pause predictions until the next period [[Apple Community](https://discussions.apple.com/thread/255402108)].
- In a study of 166 pregnancy apps, 72% ignored pregnancy loss entirely [[University of Michigan](https://si.umich.edu/about-umsi/news/pregnancy-apps-and-online-spaces-fail-support-individuals-grieving-pregnancy-loss)].
- Clue, after pregnancy mode ends, asks why no period was logged for 10 months [[Clue App Store reviews](https://apps.apple.com/app/id657189652)].

**Trying to conceive**
- They log basal body temperature each morning, ovulation (LH) test results and cervical fluid, and want to know their likely fertile days.
- They move on to a pregnancy, or keep trying for months, and the app has to support both without assumptions.
- Fertility features are often paid: Clue, for example, has placed features behind a subscription [[Clue App Store reviews](https://apps.apple.com/gb/app/id657189652)].

**Who don't identify as women, or who find the "pink and flowery" look embarrassing**
- Women interviewed in the 2017 UW study said pink, flowery apps were embarrassing to open [[Washington.edu, 2017](https://washington.edu/news/2017/05/02/period-tracking-apps-failing-users-in-basic-ways-study-finds)].
- Trans men, nonbinary people and intersex people who menstruate are left out by imagery that is only feminine and by assumptions about partners' gender [[Inclusive Android Apps #6](https://buttondown.com/inclusive-android-apps/archive/inclusive-android-apps-6-the-problem-of-gendered-language-in-period-trackers/)].

**Where reproductive health data carries legal risk**
- Period apps are not covered by HIPAA. Data stored on a company's servers can be subpoenaed or sold [[Consumer Reports](https://www.consumerreports.org/health/health-privacy/period-tracker-apps-privacy-a2278134145/)].
- Storing data only on the phone removes the company as a source, but does not protect against the device being searched or seized [[Privacy International](https://privacyinternational.org/long-read/5593/all-eyes-my-period-period-tracking-apps-and-future-privacy-post-roe-world)].
- A lock-screen notification can reveal what the app is for, to anyone holding the phone.

**Leaving another app**
- Flo shared users' health data with Meta, Google and others from 2016 to 2019 [[TechCrunch, 2025-08-05](https://techcrunch.com/2025/08/05/jury-rules-meta-violated-california-privacy-laws-by-collecting-menstrual-health-data-from-flo)].
- Flo users report paywalls, being charged after cancelling and upsell ads [[Trustpilot](https://www.trustpilot.com/review/flo.health?page=7)].
- Clue users report features moving behind a paywall, offline use being removed, and no way to export their data [[Clue App Store reviews](https://apps.apple.com/gb/app/id657189652)].
- Years of history are often stuck in the app they are leaving.

## Product

- A new public app for Android and iOS, built with Expo SDK 58, React Native and Expo Router.
- All data stays on the device, in a SQLCipher-encrypted SQLite database. The key is kept in the Android Keystore or iOS Keychain.
- There is no server, no account and no sync.
- The current data model in `app/src/db/schema.ts` covers only the pill.
- Free: no ads, no subscription and no paid tier.
- Open source under GPL-3.0, so anyone can read the code and check that no data leaves the device.
- The look is the familiar period-tracker layout people already know (a week strip, a central cycle circle, quick-log cards and grouped detail rows), finished to the standard of Flo and Apple Health, in the cycle-phase colours instead of pink.

## Constraints

- **Medical-device regulation:** the app makes no contraceptive or diagnostic claim.
  - Software that gives fertility information for preventing pregnancy is a Class II medical device in the US [[FDA, 2018](https://www.fda.gov/NewsEvents/Newsroom/PressAnnouncements/ucm616511.htm); [Federal Register, 2019](https://www.federalregister.gov/documents/2019/03/06/2019-04028/medical-devices-obstetrical-and-gynecological-devices-classification-of-the-software-application-for)].
  - The EU has an equivalent rule under MDR.
  - Any fertility estimate is labelled "Estimate — not for contraception".
- **No network code, and no third-party code that can send data:** no analytics, no crash reporting, no remote config and no ad SDK.
  - Production Android builds remove the INTERNET permission, so the no-network claim can be checked from the store listing.
  - iOS has no equivalent permission.
- **Store declarations:**
  - Google Play: the Data safety form declares "No data collected", and the Health apps declaration is filled in.
  - App Store: the privacy label says "Data Not Collected".
  - A privacy policy states that nothing is collected.
- **Medical content:** nothing beyond what the pill's leaflet or published national guidance states. Every statement names its document and page, and only shows for the pills that document covers. Nothing is written by an AI at the time of asking, and nothing is worked out from the person's own log.
- **Notifications on Android 12 and later** can be delayed by exact-alarm restrictions and battery optimisation.
- **The Android reminder** keeps its time, its words and any answer the app has not read yet in a small file outside the encrypted database, because it must work while the app is closed. It holds no history. Some phone brands also block pop-ups over the lock screen until the person allows them in the phone's own settings.
- **Google Play** takes the full-screen permission away from apps that are not alarm or calling apps. The person can give it back in the phone's settings; without it the reminder is a notification that still beeps.
- **Builds:** SQLCipher requires development or production builds made with EAS, so Expo Go cannot run the app. iOS builds need a paid Apple Developer account.
- **Localisation:** the app launches in English only. Every string is externalised so more languages can be added later. Dates, the first day of the week, number formats and temperature units follow the device locale. Layouts support right-to-left languages.
- **Accessibility:** must meet WCAG 2.2 AA, including:
  - screen-reader labels on every control
  - flow levels that never rely on colour alone
  - layouts that work at the largest system font size

## Ethical stance

- **Data:** nothing leaves the device unless the person exports it. Exports are encrypted with a passphrase they choose.
- **Deleting data:** one confirmed action in Settings deletes everything, irreversibly.
- **Notifications:**
  - Every notification is opt-in, set up per reminder.
  - Notification text is always neutral ("Reminder"). The reminder pop-up is neutral too, unless the person chooses to see the pill on it, and that choice says it shows on the lock screen.
  - The app never asks for a notification permission again after it has been refused.
- **No streaks, scores, badges or completion meters.** A missed dose is recorded as a fact, with no loss framing.
- **No rating prompts, upsells or nagging.**
- **No fertile window or ovulation estimate while a hormonal method is active.** Off hormones, the fertile window is off by default. It turns on when the person chooses it or sets the goal "Trying to conceive", and is always labelled as an estimate that is not for contraception.
- **No "avoid pregnancy" mode.**
- **Predictions are labelled as predictions and are always editable.** For irregular cycles they show a date range, never a single date.
- **Language is gender-neutral and assumes nothing about sexuality or partners.** The interface is not pink and has no floral decoration. The app's mark is a jasmine flower, for its name, in pink or white.
- **Pregnancy outcomes are recorded with neutral options and no baby-size content.** Predictions pause until the next period, and ending a pregnancy never deletes history.
- **Nothing is behind a paywall, now or later.**

## Success

- People on any scheduled method take each dose or change on time without having to think about it. A missed or late dose is caught the same day.
- Logging a day takes under 10 seconds from unlocking the phone.
- On a hormonal method, the bleed shown matches the method's schedule.
- With irregular cycles, the next period falls inside the predicted range.
- No one loses their history when they switch phones, leave another app, go through a pregnancy or a loss, or change method.
- People trying to conceive log temperature, tests and fluid in under 15 seconds, and see their estimated fertile days without paying.
- No health data ever leaves a device except in a file the person exports themselves, and anyone can check this in the source code.

## Problems other trackers leave unsolved

| Problem | Answer |
|---|---|
| Health data shared with advertisers or held on company servers | No server and no network code. Encrypted database. No INTERNET permission on Android |
| Paywalls, being charged after cancelling, upsell ads | Free, with no tiers |
| Privacy promises that can't be checked | Open-source code |
| Fertility tools that are paid, or overclaim accuracy | Free temperature, LH test and cervical fluid logging. The fertile window is labelled as an estimate |
| Pill predictions that reset with each new pack | Bleeds on a hormonal method are predicted from the method's schedule |
| A fixed list of pill types | Fully custom schedules: active days, break days (0 for continuous), flexible extended use, and a late window set per product |
| Patch, ring, injection, implant and IUD missing or paywalled | Every method has a schedule and reminders |
| One predicted date that is wrong for irregular cycles | A predicted range taken from the person's own variation, with no prediction until 2 cycles are logged |
| Predictions that can't be corrected | Every predicted day can be edited, and changing method starts a new history entry |
| Predictions continuing after a pregnancy or loss | Pregnancy status pauses predictions, with neutral outcome options. History is kept |
| Lock-screen notifications that reveal the app's purpose | Neutral notification text by default, plus an optional discreet app icon and name |
| Data lost when switching phones | Encrypted export, a reminder of when the last backup was made, and import on the new phone |
| History stuck in Flo, Clue or a spreadsheet | Import from Flo and Clue export files and from CSV |
| Pink, gendered design | A neutral visual system and gender-neutral language |
| No offline use | Fully offline, always |

## Information hierarchy

On the Today screen, the person scans in the first 3 seconds:

1. **Today's action:** the dose to take, the patch or ring to change, or nothing due. The button to mark it is here.
2. **Where they are and what comes next:**
   - On a scheduled method: the day in the schedule ("Day 12 of 28") and the next change ("Break starts Thu 18 Dec").
   - On a long-acting method: the next due date ("Next injection in 23 days").
   - With no method: the cycle day and the predicted range for the next period ("Period likely 20–24 Dec").
   - Trying to conceive: the cycle day and the fertile-window estimate ("Fertile window estimate: 14–19 Dec"). Today's action is the temperature entry, when temperature tracking is on.
3. **Logging today:** flow and symptoms, one tap to open.

Secondary, disclosed on demand:
- the history of past days (Calendar)
- patterns over time (Insights)
- methods, reminders, privacy and backup (Settings)

## Screen inventory and layout skeleton

Navigation is a bottom tab bar with four tabs: **Today**, **Calendar**, **Insights** and **Settings**. The Lock and Onboarding screens sit in front of the tabs.

**Lock**
- Opens with biometric unlock, falling back to the device PIN.
- Shown on launch and after a background timeout the person chooses (default 5 minutes).
- Shows the app mark only. In discreet mode it uses the discreet icon.

**Onboarding (first run only; every step can be skipped and changed later)**
1. Welcome: "Everything stays on this phone. Nothing is sent anywhere." Includes an **Import from another app** link.
2. What to track. Multi-select: periods, a contraceptive method, symptoms, trying to conceive. Choosing both a hormonal method and trying to conceive asks which applies now.
3. Method, if chosen: the country (prefilled from the phone's region, can be skipped, stays on the phone), which pill it is, then its schedule (see Method setup).
4. Last period start, if known.
5. Reminders: each reminder the method needs, with its time. Then the system notification permission prompt.
6. Privacy: the app lock (on by default), the discreet icon and name (off by default), and neutral notification text (on by default).

**Today**
- Primary: the schedule ring.
  - On a scheduled method, the ring shows the active and break days of the current pack or cycle, with today marked.
  - With no method, it shows cycle days, with the predicted range as a dashed band.
  - In the centre: today's action and its button.
- Below the ring: the status line.
- With a pill: the pack drawn as the real strip. Tapping a pill marks today's pill as taken from that pocket, and tapping an empty pocket opens the day it was taken.
- When a new pack is due: the action is "Start a new pack", with a warning once the days without a pill are more than the pack's break.
- From a week before another pack is needed, with none left: a card that says by when.
- A quick log row with a flow chip and a symptoms chip.
- A row for a missed earlier dose, when there is one.
- On a long-acting method, the ring shows cycle days and the status line shows the next due date.
- Trying to conceive:
  - the ring marks the estimated fertile days with a distinct band
  - the quick log row adds a temperature chip and a test chip

**Method setup** (pushed from Onboarding or Settings)
- **Pill:**
  - Choose it from the list kept in the app, or "My pill isn't listed". The app looks nothing up online.
  - Presets: 21/7, 24/4, 26/2, 84/7, continuous, progestogen-only.
  - Custom: number of active days, number of break days (0–7), and flexible extended use (take continuously and start a break when chosen, with a minimum number of active days).
  - Late window in hours, from the leaflet.
  - Start date of the current pack, and the reminder time.
  - Each pack starts on the day its first pill is really taken. Packs are not assumed to follow back to back.
  - Unopened packs left (optional): shows when another one is needed, with a reminder a week before.
- **Patch:** change day and time, the weeks worn, the off-week, and the start date.
- **Ring:** weeks in and weeks out (or continuous), the insert date, and the reminder time.
- **Injection:** interval in weeks, date of the last injection, and how many days before the due date to send a reminder.
- **Implant or IUD:** the date fitted, the replacement date, and how many weeks before replacement to send a reminder.
- **Other or none:** cycle tracking only.

**Calendar**
- A month grid with vertical scrolling between months.
- Each day can show:
  - a flow marker, using both shape and fill so it works for colour-blind users
  - a dose dot, or a missed-dose mark
  - the break band
  - a dashed predicted range
  - a pregnancy band
- Tapping a day opens the Day sheet.

**Day sheet** (a bottom sheet over Today or Calendar)
- The date, flow chips (none, spotting, light, medium, heavy), and symptom chips grouped as Body, Mood and Other, each with an intensity.
- The dose status and time for that day, a note, and Done.
- About that day: what the pill's leaflet says about it, with the page, and what was logged on the same day of earlier packs or cycles. Nothing is predicted.
- Fertility section, shown when trying to conceive or when turned on in Settings:
  - basal temperature, with a time and °C/°F
  - "Disturbed" for a fever, poor sleep or alcohol, which excludes that reading
  - LH test: negative, positive or peak
  - pregnancy test: negative or positive
  - cervical fluid: dry, sticky, creamy, watery or egg-white
  - sex: yes/no, optional and hidden by default

**Questions about the pill** (a sheet over Today, the Day sheet or Settings)
- Common questions in groups: missed or late pills, the 7-day break, strips, side effects and safety. Search takes the person's own words.
- Each answer opens in place, with its source under it. Signs that need urgent help come first.
- Which answers show depends on the pill and the country:
  - Yasmin with 21 pills and 7 days off: everything, from its UK leaflet and UK guidance.
  - Other pills with 21 the same and 7 days off: UK guidance for that type, with a line saying their own leaflet was not read.
  - Yasmin in the US: side effects and safety only, because the steps for missed pills differ there.
  - Other pills with two hormones: the signs of a blood clot only.
  - Pills with one hormone, and pills not in the list: none, and no link.

**Insights**
- Cycle and bleed lengths over time, with the average and range.
- Symptom frequency by cycle or pack day.
- Doses on time, late and missed over the last 3 packs or cycles, shown as counts.
- An opt-in fertile-window estimate, when no hormonal method is active.
- Trying to conceive:
  - a temperature chart for each cycle, with the estimated ovulation day marked once a sustained temperature rise is detected
  - LH test results on the same timeline
  - the number of cycles trying

**Settings**
- **Goal:** track my cycle, or trying to conceive. Changing the goal starts a new history entry.
- **Method:** change the method (starts a new history entry), and edit the schedule.
- **Fertility tracking:** turn temperature, tests, fluid and sex logging on or off individually.
- **Life events:** pregnant (starts a pregnancy entry and pauses predictions), and pregnancy ended (outcome options: birth, loss, termination, prefer not to say).
- **Reminders:** per-reminder time and on/off, neutral text on/off, and a heads-up before an expected bleed.
- **Privacy:** lock on/off and timeout, discreet icon and name, delete all data.
- **Period picture:** a drop, or a rose for someone who wants it to be less obvious.
- **Symptoms:** add, rename, hide or reorder.
- **Backup:**
  - export an encrypted file
  - import a Jasmine backup
  - import from another app (Flo, Clue, CSV)
  - the date of the last export
- **About:** version, privacy policy, and the no-network statement.

## Interaction map

| Control | Where | Transition |
|---|---|---|
| Biometric prompt | Lock | Success → last tab. Cancel → stays on Lock with an Unlock button. Unavailable → falls back to the device PIN |
| Today's action button (Take, Change patch, Insert ring, Remove ring) | Today | Pending → done, with the time recorded. A 5-second Undo appears, a haptic tick plays, and the ring fills today's segment |
| Undo | Today | Done → pending. The record is removed |
| Reminder notification | System | Tap → opens Today. The "Done" action marks the dose without opening the app |
| Reminder pop-up (Android) | System | I took it or Done → marked, with Undo for 6 seconds. In 10 minutes → rings again. Skip today → marked as skipped. Picking up the phone → silent, nothing marked |
| Missed-dose row | Today | Asks about yesterday. Yes → marked as taken. No → marked as skipped. Either way the answer is shown with Undo until the screen is left |
| Flow, feeling, symptom and note cards | Today | Each opens the Day sheet at its own part |
| Flow chip | Day sheet | Selecting a level replaces the one before. Selecting the same level again clears it. Nothing on the sheet is saved before "Save entry" |
| Closing with unsaved changes | Day sheet, Reminder | "Discard your changes?" Keep editing → stays. Discard → closes without saving. With nothing changed it closes without asking |
| Symptom chip | Day sheet | Off → intensity 1 → 2 → 3 with each tap. Long-press clears it |
| Note field | Day sheet | Saved with "Save entry" |
| Temperature entry | Today, Day sheet | A numeric keypad with the last value prefilled and the time set to now. Saves on Done. "Disturbed" toggles whether the reading is excluded |
| LH / pregnancy test chips | Day sheet | Single-select. Tapping the selected value clears it. A positive pregnancy test shows "Mark as pregnant?" with Yes and Not now |
| Cervical fluid chips | Day sheet | Single-select. Tapping the selected value clears it |
| Goal switch | Settings | Confirm sheet. Trying to conceive with a hormonal method active → asks whether to end the method today |
| Calendar day | Calendar | Opens the Day sheet. Future dates show the prediction and accept an edit to it |
| Month swipe / Today button | Calendar | Scrolls months / returns to the current month |
| Day on the ring | Today | Tap → opens that day. Hold and slide → shows each day's date and status in the middle, and lifting opens it. Days to come do not open |
| Time taken | Day sheet | Adds or changes the time of a pill marked as taken. A time later than now cannot be saved |
| Start break now | Today (flexible extended pill only) | Starts the break today, once the minimum number of active days is met |
| Start a new pack | Today | Choose the day its first pill is taken, up to today. One pack comes off the count. No bleed is predicted for a skipped break |
| Pill in the strip | Today | On a pill day: marks today's pill as taken from that pocket. If today's pill is already marked: moves it to that pocket |
| Empty pocket in the strip | Today | Opens the day that pill was taken |
| Change method | Settings | Confirm sheet: "Your current method ends today." Confirm → new history entry, and predictions are recalculated |
| Pregnant | Settings | Confirm → a pregnancy entry starts, predictions and dose reminders pause, and the ring shows the pregnancy week only if the person turns that on |
| Pregnancy ended | Settings | Choose the outcome and date → the entry closes. Predictions stay paused until a period is logged |
| Discreet mode | Settings | On → the app icon and name switch to the discreet versions. Notifications stay neutral |
| Export backup | Settings | Passphrase entered twice → encrypted file → system share sheet. The last-export date updates |
| Import (Jasmine, Flo, Clue, CSV) | Onboarding, Settings | File picker → passphrase if Jasmine → a preview of the counts and date range → merge or replace → confirm |
| Delete all data | Settings | Confirm sheet where the person types DELETE → the database and key are wiped → returns to Onboarding |

## Edge cases

**First run and empty**
- On a scheduled method, predictions start immediately from the schedule.
- With no method and no history, there is no prediction, and Today shows a "Log your last period" prompt.
- Off hormones, predictions appear once 2 cycles are logged, and use a range while variation is high.
- Insights stays empty until there are 2 completed cycles or packs. The empty state says what will appear and when.
- Import finds nothing usable: a message names the file and the expected format, and nothing changes.

**Scheduled methods**
- A dose not marked: the missed-dose row asks the next time the app opens, up to 3 days back.
- A late dose: once past the reminder time plus the method's late window, Today shows the hours late and "Check your leaflet".
- Marked twice: there is one record per dose, so the second tap does nothing.
- Back-to-back packs: no bleed is predicted for the skipped break.
- A pack started late: the days between packs are break days, not missed pills. If there were more of them than the pack allows, Today says how many and points to the leaflet for the first week of the new pack.
- A pack started early: the old pack ends the day before.
- A pack started by mistake can be taken back.
- Breakthrough bleeding on active days: logged and shown, and predictions do not reset.
- The start date is edited: every schedule day is recalculated.
- Patch off-week, ring removed early, or injection overdue: the status line states the change that is due and how many days overdue it is.
- Stopping a hormonal method: cycle predictions wait for 2 logged cycles. The status line states this.

**Cycles and life events**
- Very irregular cycles (variation over 9 days): the range is shown, and the status line says "Irregular — range widened".
- No period for more than 90 days off hormones: the status line says "No period logged for X days", with no alarm and no diagnosis.
- Pregnancy entered by mistake: "Pregnancy ended" with "Entered by mistake" removes the entry.
- A loss logged: the app shows no congratulations, baby content or countdown anywhere.

**Trying to conceive**
- A temperature outside 35.0–38.5 °C (95.0–101.3 °F): the app asks for confirmation and saves it as disturbed.
- Missing temperature days: the chart leaves gaps rather than interpolating. Ovulation is estimated only when 3 valid readings after the rise and 6 before it exist.
- No temperature rise detected in a cycle: the chart says "No rise detected this cycle", with no judgement.
- Positive LH test without temperature tracking: the fertile window estimate uses the LH result.
- Trying for 12 cycles or more: Insights shows the cycle count only, with no alert and no advice.
- Switching the goal back to tracking: the history is kept, and the fertile window follows the opt-in setting.

**Device and system**
- Notification permission denied: each reminder row says it is off, with a button to the system settings.
- Exact alarms denied or the app is battery-restricted (Android): the Reminders section warns that notifications may arrive late and links to the system setting.
- Timezone change: reminders keep their local clock time, and dose dates use the device's local date.
- Daylight-saving change: reminders keep their local time.
- No biometrics enrolled: the lock uses the device PIN. With no screen lock set, the lock option explains it needs one.
- App reinstalled or phone lost: data cannot be recovered without a backup. Onboarding states this, and Settings shows the age of the last export.
- No export for 60 days: a single quiet line in Settings says so, with no notification.
- Encryption unavailable in the build: the app refuses to start and shows a storage error.
- Database migration fails: an error screen with "Export raw backup" and "Retry", and no data is deleted.
- Low storage: a save that fails keeps the open sheet and its contents, and shows "Couldn't save — your phone is out of space".

**Content length and display**
- Custom symptom names are limited to 24 characters, and chips wrap onto multiple lines.
- Notes are limited to 1000 characters, and the sheet scrolls.
- At the largest font size, the ring's centre text scales up and the status line wraps to two lines.
- In right-to-left languages, the ring runs counter-clockwise and the calendar is mirrored.
