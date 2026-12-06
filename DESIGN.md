# menyurat.me — Design System (`DESIGN.md`)

**Design Read:** Reading this as: an authenticated temporary-mail & account-vault web app for privacy-conscious operators, in a **Warm Postal Editorial** visual language, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Identity & Motif
- **Concept:** Physical letter paper resting on a warm desk surface (`#F5F2EB` ground, `#FFFFFF` letter sheet, `#A8340B` wax-seal vermilion accent).
- **Identity Motif:** Warm archival paper tones, crisp `1px` hairline rules, and `Fraunces` editorial display headings paired with `IBM Plex Mono` for addresses, OTPs, and TTL counters.

## Color Tokens (WCAG AA Verified via `contrast-check.py`)

### Light Mode (Warm Paper & Ink)
- `--ground`: `#F5F2EB` (desk canvas)
- `--surface`: `#FFFFFF` (letter sheet & cards)
- `--raised`: `#EFECE4` (sidebar cards & address strip)
- `--active`: `#E5E0D5`
- `--border`: `#DDD7CA`, `--rule`: `#ECE7DC`, `--control`: `#BEB6A7`
- `--text`: `#171614` (`18.08:1` on `#FFFFFF`, `16.17:1` on `#F5F2EB`)
- `--muted`: `#57534E` (`7.63:1` on `#FFFFFF`, `6.46:1` on `#EFECE4`)
- `--accent`: `#A8340B` (`6.64:1` with `#FFFFFF` text; `6.64:1` on `#FFFFFF`)

### Dark Mode (Carbon Editorial)
- `--ground`: `#11100E`
- `--surface`: `#191815`
- `--raised`: `#211F1B`
- `--active`: `#2B2823`
- `--border`: `#332F29`, `--rule`: `#26231E`, `--control`: `#4A453C`
- `--text`: `#F2EFE9` (`15.47:1` on `#191815`, `16.57:1` on `#11100E`)
- `--muted`: `#A8A29E` (`7.04:1` on `#191815`, `6.52:1` on `#211F1B`)
- `--accent`: `#F06A35` (`6.17:1` with `#11100E` text; `5.76:1` on `#191815`)

## Typography & Radius Hierarchy
- **Display / Headings (`Fraunces`):** Editorial warmth that distinguishes `menyurat` from generic SaaS templates.
- **UI & Body (`IBM Plex Sans`):** High legibility in dense message lists and forms.
- **Addresses / OTP / TTL (`IBM Plex Mono`):** `tabular-nums` alignment for fast visual scanning.
- **Radii:** `14px` sheet, `8px` cards/dialogs, `6px` controls (no uniform pill-everything).

## Design Decisions (R-31 Reasons)
- **Why Warm Paper + Vermilion Accent:** Evokes physical correspondence and seals instead of default AI blue/purple SaaS palettes.
- **Why `Fraunces` + `IBM Plex Sans` + `IBM Plex Mono`:** Separates editorial brand voice, dense UI controls, and machine-exact addresses/codes.
- **Why Split Auth + Single-Sheet Dashboard:** Keeps unauthenticated landing honest and self-explanatory while giving signed-in users a focused reading/triage workspace.
- **Why Numbered Ruled Perks instead of Left-Border Stripes:** Communicates sequence cleanly without decorative colored bars.
- **Why `MOTION 1`:** Mail triage and OTP extraction prioritize instant responsiveness (`prefers-reduced-motion` respected).
