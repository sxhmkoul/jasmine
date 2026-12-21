---
version: 1
slug: "app-src-app-index-tsx"
primary_target: "app/src/app/index.tsx"
related_targets: []
---

## Scope
Today screen (`app/src/app/index.tsx`) and the shell it sets for Calendar, Insights and Settings. Mode: Operate. Native Android and iOS, Expo Router.

## Job
A glance-and-tap check of today's dose or change and where the person is in their schedule, a few seconds at a time, often at bedtime.

## Constraints
PRODUCT.md and DESIGN.md. Expo Go cannot run the app (SQLCipher); verify in a development build. No network requests.

## Direction contract

THESIS: Today is a familiar stack of white cards on a background tinted by the current phase of the schedule. The title says where the person is, the dose card says what to do, and day states are drawn by shape.

OWN-WORLD: Five phase tints (Renew, Glow, Settle, Rest, Still) that blend over two days; white 24px cards; fully rounded buttons and chips; Allo throughout; translucent bars on iOS and solid bars on Android; no gradients or looping motion.

STORY: The person sees "Day 10 of your pill pack" and "Break starts in 11 days", taps "Take pill", sees "Taken at 8:02 pm" with Undo, and leaves.

FIRST VIEWPORT: Header (Jasmine mark, On-device badge); date; title; subtitle; progress strip; the dose card; the start of Log today; floating four-tab bar.

FINISH: build ends with the finish review and DESIGN.md kept in step with the shipped screens.
