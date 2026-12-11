#!/usr/bin/env bash
# One-command deploy. Needs one of these, set in the environment:
#   VERCEL_TOKEN   (Vercel account -> Settings -> Tokens)
#   RENDER_API_KEY (Render -> Account Settings -> API Keys)   [see notes below]
# and, for the live model, SARVAM_API_KEY.
#
#   VERCEL_TOKEN=xxx SARVAM_API_KEY=sk_... ./scripts/deploy.sh
set -euo pipefail

if [ -n "${VERCEL_TOKEN:-}" ]; then
  echo "Deploying to Vercel..."
  npx --yes vercel@latest deploy --prod --yes --token "$VERCEL_TOKEN" \
    ${SARVAM_API_KEY:+-e SARVAM_API_KEY="$SARVAM_API_KEY"}
  exit 0
fi

if [ -n "${RENDER_API_KEY:-}" ]; then
  echo "Render deploys from a git repo, not from a folder."
  echo "Push this repo to GitHub, then: Render -> New -> Blueprint -> pick the repo."
  echo "render.yaml sets the start command; add SARVAM_API_KEY in the dashboard."
  exit 0
fi

echo "Set VERCEL_TOKEN (or use Render's blueprint flow), then run this again."
echo "Without SARVAM_API_KEY the app still deploys, in demo mode."
exit 1
