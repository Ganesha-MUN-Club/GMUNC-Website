# `docs/` Context Contract

## Role
Public-safe product, editorial, officer CMS, and technical architecture documentation for the GMUNC ITB website repository.

## Public Repository Boundary (Strict)
Because this repository is public on GitHub:
- **Allowed here:** High-level architecture, public routes, CMS instructions, environment variable *names*, and deployment commands.
- **Forbidden here:** Passwords, OAuth tokens, service account JSON keys, secret values, private Google Drive folder/template IDs, Cloudflare Account/Zone/Worker internal IDs, or private recovery codes. Those belong exclusively in the private **Cabinet Transition Secrets PDF** stored in GMUNC's Google Drive (`.local/` locally, gitignored).

## Files in This Shelf
- `docs/PRD.md` — Product Requirements Document synced to v1.0.
- `docs/ADMIN_GUIDE.md` — Non-technical officer guide for managing `/admin`.
- `docs/HANDOVER.md` — Public-safe technical maintenance and deployment guide.

## Check
Verify no secret values, raw keys, or internal account/zone IDs appear in `docs/*.md`, and all referenced file paths exist.
