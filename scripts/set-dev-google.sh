#!/bin/sh
# Saves the "Lacuna dev" Google client secret and the owner's email in .dev.vars (local only, git-ignored),
# so `pnpm dev` can sign in with Google. The secret is typed without echo and never printed.
set -e
cd "$(dirname "$0")/.."

printf 'Google client secret ("Lacuna dev" client): '
stty -echo
read -r secret
stty echo
printf '\n'
printf 'Your Google email (the owner of the existing deck): '
read -r email

tmp=$(mktemp)
chmod 600 "$tmp"
grep -v -E '^(GOOGLE_CLIENT_SECRET|OWNER_EMAIL)=' .dev.vars > "$tmp" 2>/dev/null || true
printf 'GOOGLE_CLIENT_SECRET="%s"\nOWNER_EMAIL="%s"\n' "$secret" "$email" >> "$tmp"
mv "$tmp" .dev.vars
echo "Saved in .dev.vars."
