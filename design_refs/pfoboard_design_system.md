---
name: "PfoBoard Design System"
description: "Warm, minimal, and contemporary Thai creator portfolio & discovery-first hiring design system."
---

## Overview

PfoBoard is a discovery-first creator portfolio and hiring platform where creative work takes center stage. The aesthetic balances **minimalism** with the **warm elegance** of natural wood, vintage paper, and handcrafted studio spaces, paired with clean, modern Thai sans-serif typography.

The interface feels inviting, trustworthy, and unhurried—letting photography, illustration, and design projects breathe on warm cream surfaces while guiding clients effortlessly from inspiration to hiring.

## Colors

The palette is anchored in warm earth tones: **Brown Primary** (`#8B5E3C`) for primary actions and key headings, **Brown Secondary** (`#A85C38`) for secondary highlights and active navigation, and **Cream Background** (`#F2E8D5`) as the signature canvas. **Gray Text** (`#4A443C`) ensures comfortable reading contrast, **Soft Gray** (`#A49B91`) handles subtle borders and disabled states, and **Brass Accent** (`#D4A76A`) draws attention to "Open" / "ใหม่" availability badges and key metrics.

```yaml
colors:
  primary: "#8B5E3C"
  on-primary: "#FFFFFF"
  primary-container: "#FFEDE3"
  on-primary-container: "#301400"
  secondary: "#A85C38"
  on-secondary: "#FFFFFF"
  secondary-container: "#FFDBCD"
  on-secondary-container: "#360F00"
  accent: "#D4A76A"
  on-accent: "#291800"
  accent-container: "#FFEEDC"
  on-accent-container: "#452B00"
  surface: "#F2E8D5"
  surface-container-lowest: "#FFFBFF"
  surface-container-low: "#FAF5EC"
  surface-container: "#EBE1D6"
  surface-container-high: "#E2D6C8"
  on-surface: "#4A443C"
  on-surface-variant: "#645D55"
  outline: "#A49B91"
  outline-variant: "#CFC5BA"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#410002"
  success: "#3E6B48"
  on-success: "#FFFFFF"
  success-container: "#DCEFE0"
  on-success-container: "#13331B"
```

## Typography

PfoBoard pairs **Kanit** for modern, confident headings with **Sarabun** for highly legible Thai and Latin body copy, form controls, and metadata. **JetBrains Mono** is used sparingly for tabular order IDs, timestamps, and pricing figures.

- **Line height:** Generous ~1.5x for body text to accommodate Thai vowels and tone marks cleanly; 1.25x–1.3x for display and headings.
- **Scale:** Built around the desktop specification (`H1: 32px`, `H2: 24px`, `H3: 20px`, `Body: 16px`, `Small/Form: 14px`, `Caption: 12px`).

```yaml
typography:
  display-lg:
    fontFamily: "Kanit"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 50px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Kanit"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Kanit"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Kanit"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Kanit"
    fontSize: 20px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Kanit"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Sarabun"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Sarabun"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Sarabun"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Sarabun"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Sarabun"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The layout uses a **12-column responsive grid** on desktop (`max-w-7xl` / `1280px`) that collapses cleanly to 2 columns on tablet and 1 column on mobile. All spacing is anchored to an **8px base unit**, with 24px–32px page edge insets and 16px–24px internal card padding.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies primarily on **tonal surface layering**—warm cream (`#F2E8D5`) canvas behind off-white (`#FAF5EC` / `#FFFBFF`) portfolio cards—paired with subtle **level 1–2 warm ambient shadows** (`0 2px 8px rgba(74, 68, 60, 0.06)` and `0 8px 24px rgba(74, 68, 60, 0.10)`) and 1px hairline borders in `outline-variant` (`#CFC5BA`). Heavy drop shadows and glassmorphism blurs are avoided so artwork remains crisp.

## Shapes

Corners are gently softened to echo handcrafted paper and wood frames: **4px** (`sm`) for portfolio and creator cards, **6px** (`DEFAULT`) for standard buttons and form inputs, **8px** (`md`) for featured banners and modals, and **9999px** (`full`) for creator avatars and status badges.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calm, tactile, and purposeful. Hovering a portfolio card gently lifts it (`translateY(-2px)`) with a subtle shadow deepening; interactive buttons respond within 120ms. Nothing loops or distracts from the visual gallery.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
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

- **Tone of voice:** Friendly, polite, and community-oriented Thai ("เป็นกันเองแต่สุภาพ"), inviting creators and clients to connect naturally.
- **Key phrases:** "ค้นพบผลงาน", "เชื่อมต่อผลงาน", "สร้างโปรไฟล์ของคุณ", "จ้างงานสไตล์นี้", "พร้อมรับงาน".
- **Action labels:** Clear verb-first Thai labels such as "จ้างงานสไตล์นี้", "ดูรายละเอียดเพิ่มเติม", "บันทึกในคอลเลกชัน", "เข้าสู่ระบบ", "สมัครสมาชิก".
- **Empty & status states:** Helpful and encouraging, e.g., "ยังไม่มีการรีวิวใดๆ", "คุณยังไม่มีคอลเลกชันผลงาน — ไปค้นหาและเพิ่มได้ที่นี่!".
- **Numbers & currency:** Thai Baht (`฿`) with comma separators and `tabular-nums`, e.g., `฿3,500`, `4.9 (24 รีวิว)`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html`: `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html`: `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html`: `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html`: `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** → `@components/searchbar.html`: `searchbar-standard`, `searchbar-with-suggestions`
