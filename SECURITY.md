# Security and secrets

This repository is meant to become public. **No credential may ever be committed**, even briefly: on a public repo, bots scrape new pushes within minutes.

## What needs a secret (almost nothing)

| Thing | Needs a key? | Where the key lives |
|---|---|---|
| Sentinel-2 via Earth Search, Landsat / Sentinel-1 / WorldCover via Planetary Computer | **No** (anonymous) | — |
| Copernicus Data Space (optional fallback) | S3 access + secret key | `pipeline/.env` on your laptop only |
| Uploading tiles to Cloudflare R2 | R2 access + secret key | `pipeline/.env` on your laptop only |
| Deploying the site to Cloudflare | API token | `wrangler login` (browser) or `CLOUDFLARE_API_TOKEN` in your shell; never in files |
| Runtime secrets of the site (none planned) | — | `wrangler secret put NAME`; locally in `apps/web/.dev.vars` |
| CI | **No secrets at all** | — |

Rules:

- Real values go only into `.env` / `.dev.vars` files, which are git-ignored. Commit only `.env.example` with **empty** values.
- In the web app, anything prefixed `NEXT_PUBLIC_` is shipped to every browser. Only put public things there (tile URL, domain).
- Never paste keys into an AI chat, an issue, a PR description, or a screenshot.
- Before every commit, `lefthook` runs `gitleaks` on staged changes. CI runs `gitleaks` over the full history.

## Before making the repository public

1. `gitleaks git --redact -v`: scan the **whole history**, which must come back clean.
2. Settings → Code security → enable **Secret scanning** and **Push protection**.
3. Settings → Actions → General → Workflow permissions: **Read repository contents**.

## If a secret leaked

1. **Revoke / rotate the key first**, right now, in the provider's dashboard (Copernicus Data Space → S3 credentials; Cloudflare → API tokens / R2). Deleting the commit does *not* help: the key must be treated as public.
2. Then remove it from history (`git filter-repo --replace-text`) and force-push.
3. Check the provider's usage logs for anything you did not do.
