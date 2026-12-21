---
name: "Jasmine — Liquid Glass"
description: "A calm, privacy-first mobile design system in Apple's iOS 26 Liquid Glass aesthetic, built on dusty plum, airy off-white surfaces, and crisp Apple-native typography."
---

## Overview

Jasmine is a private, on-device period, cycle, and contraception tracker for iOS and Android. The design system pairs Apple's **iOS 26 Liquid Glass** two-layer hierarchy—floating translucent glass navigation pills and capsule tab bars with crisp specular rim highlights over clean, opaque content cards—with **Dusty Plum** accents, airy off-white surfaces, and crisp sans-serif typography with `tabular-nums`.

## Colors

The palette anchors on **Dusty Plum** (`#61273D`) and **Soft Petal** (`#FFD9E2`) for primary actions and active states, paired with **Warm Terracotta-Rose** (`#9E4039`) for period and flow indicators, and **Botanical Sage** (`#2E5C30`) for confirmed doses. Surfaces step cleanly from `#FAF6F7` (airy off-white canvas) to `#FFFFFF` (elevated cards) and `#F5EFF1` (soft neutral tiles).

- **Primary:** Dusty Plum for primary actions ("Take pill", "Save entry") and active navigation states.
- **Secondary (Terracotta-Rose):** Reserved for period days, flow levels, and cycle predictions.
- **Success (Botanical Sage):** Confirms a logged pill, patch, or ring dose with calm clarity.
- **Neutrals:** Airy off-white surfaces (`#FAF6F7`) and deep neutral ink (`#1D181A`) with secondary text in `#594E52` for crisp contrast.

```yaml
colors:
  success: "#2E5C30"
  on-success: "#FFFFFF"
  success-container: "#E2F3E1"
  on-success-container: "#16441B"
  warning: "#8C5A16"
  on-warning: "#FFFFFF"
  warning-container: "#FDF1DE"
  on-warning-container: "#543305"
  flow-tint: "#FFEDEA"
  on-flow-tint: "#611210"
  light:
    primary: "#61273D"
    on-primary: "#FFFFFF"
    primary-container: "#FFD9E2"
    on-primary-container: "#541D32"
    secondary: "#9E4039"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFDAD6"
    on-secondary-container: "#611210"
    tertiary: "#16441B"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#BBF0B6"
    on-tertiary-container: "#083911"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF6F7"
    on-background: "#1D181A"
    surface: "#FAF6F7"
    surface-dim: "#E8DDE0"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5EFF1"
    surface-container: "#EFE7EA"
    surface-container-high: "#EAE0E3"
    surface-container-highest: "#E4D9DC"
    on-surface: "#1D181A"
    surface-variant: "#F2E6E9"
    on-surface-variant: "#594E52"
    outline: "#7A6D71"
    outline-variant: "#E8DDE0"
    inverse-surface: "#322B2D"
    inverse-on-surface: "#FAF6F7"
    inverse-primary: "#FFB0C8"
  dark:
    primary: "#FFB0C8"
    on-primary: "#541D32"
    primary-container: "#7D3E54"
    on-primary-container: "#FFD9E2"
    secondary: "#FFB4AC"
    on-secondary: "#611210"
    secondary-container: "#822B26"
    on-secondary-container: "#FFDAD6"
    tertiary: "#A0D39C"
    on-tertiary: "#083911"
    tertiary-container: "#2E5C30"
    on-tertiary-container: "#BBF0B6"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#181213"
    on-background: "#ECDFE1"
    surface: "#181213"
    surface-dim: "#181213"
    surface-bright: "#3F3739"
    surface-container-lowest: "#120D0E"
    surface-container-low: "#201A1B"
    surface-container: "#241E1F"
    surface-container-high: "#2F282A"
    surface-container-highest: "#3A3334"
    on-surface: "#ECDFE1"
    surface-variant: "#524347"
    on-surface-variant: "#D6C1C6"
    outline: "#9F8C90"
    outline-variant: "#524347"
    inverse-surface: "#ECDFE1"
    inverse-on-surface: "#362F30"
    inverse-primary: "#8B4A60"
```

## Typography

**Inter** provides crisp, Apple-native SF Pro–inspired geometry across display headlines, section titles, body copy, and controls, paired with `tabular-nums` for dates, cycle counts, and timestamps.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.6px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Inter"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 31px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile-first single-column fluid layout sized for `390px` viewports with `16px` horizontal page margins and `12px`–`16px` vertical rhythm between cards. All spacing steps sit on a `4px` base grid so icons, chips, and card baselines align cleanly. Top controls and bottom tab navigation are detached from the screen edges into floating pill-shaped Liquid Glass containers (`20px` side and bottom clearance) with subtle luminous rim highlights, and main content carries generous bottom clearance (`pb-32`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** paired with **soft ambient shadows** (`0 2px 10px rgba(14, 53, 102, 0.05)`) rather than heavy borders, with a single floating translucent Liquid Glass control layer (`backdrop-filter: blur(24px) saturate(190%)`) and crisp `1px` luminous rim highlights above the opaque content cards. The app canvas sits on `surface` (`#FFF8F8`); primary cards and sheets rise on `surface-container-lowest` (`#FFFFFF`); interactive tiles and unselected chips rest on `surface-container-low` (`#FEF0F2`). Hairline `1px` borders (`outline-variant`) are reserved for calendar day cells, input fields, and modal dividers.

## Shapes

Jasmine uses a **Concentric Liquid Glass & Soft Botanical** shape language: larger `28px` (`rounded-xl`) corners on hero action cards and top-level containers, `24px` (`rounded-lg`) on secondary cards and quick-log tiles, `20px` (`rounded-md`) on concentric inner panels and action buttons, `16px` (`rounded-DEFAULT`) on inputs and compact rows, and full pills (`9999px`) on floating glass navigation bars, primary buttons, and symptom chips.

```yaml
rounded:
  sm: 8px
  DEFAULT: 16px
  md: 20px
  lg: 24px
  xl: 28px
  full: 9999px
```

## Motion & Micro-interaction

Motion is immediate and calm. Confirming a pill or toggling a symptom chip settles in `120ms` with a crisp ease-out curve. Bottom sheets and day-log drawers enter in `240ms` with gentle deceleration. Nothing bounces, pulses decoratively, or loops.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Gender-neutral throughout:** Never use gendered pronouns, pink motifs, or assumptions about identity. Address the user directly ("your cycle", "your pill pack", "how you feel").
- **Calm, factual, zero guilt:** Never show streaks, scores, badges, or congratulatory exclamation marks. A missed dose is stated plainly ("Wednesday's pill wasn't logged") with clear next steps.
- **Predictions always labelled:** Expected periods and fertile estimates are always marked as estimates ("Expected Jun 3–6 · Prediction", "Estimate — not for contraception").
- **Sentence case & verb-led actions:** Use sentence case everywhere ("Take pill", "Log flow", "Save entry", "Undo").
- **Timestamps & dates:** Use `h:mm a` lowercase (`8:02 pm`) and short month-day ranges (`Jun 3–6`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
