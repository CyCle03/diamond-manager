# `diamond-manager` Agent Guide

## Turn-0 Environment & Coordinates
- **Stack:** Vanilla JS (`index.html`, `js/core/`) + Node.js cloud save server (`server/`).
- **Key Paths:** `js/core/Game.js`, `js/core/cloud.js`, `server/`, `scripts/deploy.sh`

## Verification Gate
- Escape any user/log HTML in `js/core/Game.js` and preserve `js/core/cloud.js` account-switch and `pagehide` flush guards.
