# menyurat.me — Design System (`DESIGN.md` · V2)

**Design Read:** Reading this as: an authenticated temporary-mail & account-vault web app for privacy-conscious operators, in a **Warm Postal Editorial** visual language, dial **ENERGY 3 / RHYTHM 3 / MOTION 2**.

## Identity & Motif
- **Concept:** Physical correspondence & operator dispatch console (`#EFEAE0` tactile stone rail, `#FFFFFF` full-bleed workspace sheet, `#A8340B` wax-seal vermilion accent).
- **Identity Motif:** Tactile paper-grain sidebar rail, crisp `1px` hairline split panes, `Bricolage Grotesque` high-character display typography, and `DM Mono` for addresses, OTPs, and TTL counters.

## Color Tokens (WCAG AA Verified via `contrast-check.py`)

### Light Mode (Warm Paper & Ink)
- `--ground`: `#EFEAE0` (tactile stone sidebar rail)
- `--surface`: `#FFFFFF` (main workspace & reading sheet)
- `--raised`: `#F4F1EA` (split-pane list rail, address strip, composer)
- `--active`: `#E5E0D5`
- `--border`: `#DDD7CA`, `--rule`: `#ECE7DC`, `--control`: `#BEB6A7`
- `--text`: `#171614` (`18.08:1` on `#FFFFFF`, `15.17:1` on `#EFEAE0`)
- `--muted`: `#524E49` (`8.25:1` on `#FFFFFF`, `6.92:1` on `#EFEAE0`)
- `--faint`: `#67625B` (`6.04:1` on `#FFFFFF`, `5.41:1` on `#F5F2EB`)
- `--accent`: `#A8340B` (`6.64:1` with `#FFFFFF` text; `6.64:1` on `#FFFFFF`)

### Dark Mode (Carbon Editorial)
- `--ground`: `#141311`
- `--surface`: `#191815`
- `--raised`: `#211F1B`
- `--active`: `#2B2823`
- `--border`: `#332F29`, `--rule`: `#26231E`, `--control`: `#4A453C`
- `--text`: `#F2EFE9` (`15.47:1` on `#191815`)
- `--muted`: `#A8A29E` (`7.04:1` on `#191815`)
- `--faint`: `#8E8882` (`5.07:1` on `#191815`)
- `--accent`: `#F06A35` (`6.17:1` with `#11100E` text; `5.76:1` on `#191815`)

## Typography, Elevation & Motion (V2)
- **Display / Headings (`Bricolage Grotesque` 600–700):** Expressive geometric-editorial character for page titles, wordmark, and email subjects.
- **UI & Body (`Plus Jakarta Sans` 400–700):** Crisp geometric legibility for controls, navigation, and dense forms.
- **Addresses / OTP / TTL (`DM Mono` 400–500):** `tabular-nums` alignment for instant scanning.
- **Focal Elevation (R-12, 2 surfaces only):** `.address-strip` and `.mx-composer` carry subtle layered shadows; all other surfaces stay flat on hairline borders.
- **Purposeful Motion (`MOTION 2`, R-19):** `220ms cubic-bezier(.16,1,.3,1)` view & reader entrance, `140ms` tactile hover/press feedback, full `prefers-reduced-motion` guard, zero endless loops.
- **Collapsible Shell (R-24/R-26/R-39):** Sidebar collapses cleanly `232px` <-> `64px` icon-only with `aria-expanded` and persisted state.
