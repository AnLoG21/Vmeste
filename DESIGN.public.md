---
name: Вместе (public / marketing)
description: Surface brief for landing, legal/static, and guest public pages — Persuade/Read.
status: active
scope: public-marketing
colors:
  brand-orange: "#FF7A00"
  warm-chrome: "#FFF8F2"
  pad-board: "#FFF3E8"
  ink-brown: "#1A1208"
  mute-copper: "#8D5A2B"
  hairline: "#FFE0C7"
typography:
  ui:
    fontFamily: "Manrope, Segoe UI, system-ui, sans-serif"
  display:
    fontFamily: "Unbounded, Manrope, Segoe UI, system-ui, sans-serif"
---

# Design System: Вместе — Public / Marketing

> Complements cabinet [`DESIGN.md`](DESIGN.md) (Merchant Calendar Pad). Do not merge Operate chrome rules into marketing.

## Overview

**Creative North Star: "Warm stamp storefront"**

Public surfaces share the cabinet orange family and Manrope UI, but may use **Unbounded** for display headlines and a larger motion budget (hero entrance, one or two dealt moments). Cool blues/greens are not brand decoration — reserve them for semantic success/info only.

## Rules

1. Accent stamp is `#FF7A00` (`--stamp` / `--vm-accent`).
2. Body UI is Manrope; display is Unbounded. No Inter, no Source Serif on new or refreshed static pages.
3. Marketing may keep product film / orb motion; cabinet remains quiet.
4. Legal/blog static HTML loads the same font pair as the SPA landing.
5. Logo assets stay frozen unless a separate brand decision.

## Components

- CTA: filled orange, radius 6–10px (not 999px pills for primary actions).
- Surfaces: warm chrome / pad; avoid cool slate cards.
- Legal layout reuses landing CSS world via `LegalLayout`.
