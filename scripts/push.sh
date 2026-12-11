#!/usr/bin/env bash
# Push this folder to a new public GitHub repo.
#   GITHUB_TOKEN=ghp_... ./scripts/push.sh <github-username> <repo-name>
# The token needs "repo" scope (classic) or Contents: read/write on the repo (fine-grained).
set -euo pipefail
USER_NAME="${1:?usage: push.sh <github-username> <repo-name>}"
REPO="${2:?usage: push.sh <github-username> <repo-name>}"
TOKEN="${GITHUB_TOKEN:?set GITHUB_TOKEN}"

curl -sS -X POST https://api.github.com/user/repos \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/vnd.github+json" \
  -d "{\"name\":\"$REPO\",\"description\":\"Occasion Stylist: one line in, a full outfit out. Sarvam case study 2.\",\"private\":false}" \
  | head -c 400; echo

git remote remove origin 2>/dev/null || true
git remote add origin "https://x-access-token:$TOKEN@github.com/$USER_NAME/$REPO.git"
git branch -M main
git push -u origin main
echo "Pushed to https://github.com/$USER_NAME/$REPO"
