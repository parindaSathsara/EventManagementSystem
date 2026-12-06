#!/usr/bin/env bash
# =============================================================================
# Stage — full release from your laptop: code → backend → super admin → website.
#
#   ./release.sh                      everything, asking before each risky step
#   ./release.sh --yes                no questions (except the admin password)
#   ./release.sh --admin you@stage.lk --admin-name "Your Name"
#                                     also create / promote a super admin
#   ./release.sh --skip-backend       website only
#   ./release.sh --skip-web           backend only
#   ./release.sh --skip-checks        skip the local typecheck / build checks
#   ./release.sh --help
#
# What it does, in order (each step stops the release if it fails):
#
#   1. Pre-flight    tools present, gcloud + Vercel logged in, local checks
#   2. Code → main   commit (if you agree), push your branch, fast-forward
#                    origin/main to it — the server only deploys main
#   3. Backend       ./deploy.sh: git pull → npm ci → prisma generate →
#                    prisma db push (additive only) → pm2 reload → smoke tests,
#                    then checks the admin + analytics routes are live
#   4. Super admin   optional: creates or promotes the account. The password
#                    is read silently and piped over stdin — it never appears
#                    in a command line, shell history or the server's ps.
#   5. Website       npx vercel --prod from web/, then checks the live site
#                    (Vercel uploads the LOCAL web/ folder, which step 2 has
#                    just made identical to main)
#
# The backend goes first on purpose: the website's admin console calls the
# new /api/admin/* routes, so the API has to be there before the UI is.
#
# Not covered: the mobile app ships as an APK (see the reminder at the end).
#
# Requires: git, node/npx, gcloud (`gcloud auth login`), Vercel CLI login
# (`npx vercel login`), and backend/deploy/.deploy-config filled in.
# =============================================================================
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
CONFIG="$HERE/backend/deploy/.deploy-config"
cd "$HERE"

YES=0
SKIP_BACKEND=0
SKIP_WEB=0
SKIP_CHECKS=0
ADMIN_EMAIL=""
ADMIN_NAME=""

while [ $# -gt 0 ]; do
  case "$1" in
    --yes|-y)       YES=1 ;;
    --skip-backend) SKIP_BACKEND=1 ;;
    --skip-web)     SKIP_WEB=1 ;;
    --skip-checks)  SKIP_CHECKS=1 ;;
    --admin)        ADMIN_EMAIL="${2:?--admin needs an email}"; shift ;;
    --admin-name)   ADMIN_NAME="${2:?--admin-name needs a name}"; shift ;;
    -h|--help)      sed -n '3,38p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "✗ unknown option: $1  (try --help)"; exit 2 ;;
  esac
  shift
done

say()  { printf '%s\n' "$*"; }
ok()   { printf '\033[32m✓\033[0m %s\n' "$*"; }
warn() { printf '\033[33m·\033[0m %s\n' "$*"; }
die()  { printf '\033[31m✗\033[0m %s\n' "$*" >&2; exit 1; }
step() { printf '\n\033[1m%s\033[0m\n\033[2m%s\033[0m\n' "$*" "────────────────────────────────────────────────────────"; }
confirm() {
  [ "$YES" = "1" ] && return 0
  local answer
  read -r -p "$1 [y/N] " answer
  [[ "$answer" =~ ^[Yy]$ ]]
}
http_code() { curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$@" || echo 000; }

# ---- Config -----------------------------------------------------------------

[ -f "$CONFIG" ] || die "Missing $CONFIG — copy backend/deploy/.deploy-config.example and fill it in."
# shellcheck disable=SC1090
source "$CONFIG"
APP_DIR="${APP_DIR:-/var/www/events-ai}"
API_URL="${PUBLIC_URL:-https://events-api.aahaas.com}"
# The website's public production URL (Vercel). Override in .deploy-config.
WEB_URL="${WEB_PUBLIC_URL:-https://web-self-six-gn2geyo5xi.vercel.app}"
RELEASE_BRANCH=main
WORK_BRANCH="$(git branch --show-current)"
[ -n "$WORK_BRANCH" ] || die "Detached HEAD — check out the branch you want to release."

# =============================================================================
step "1/5  Pre-flight"
# =============================================================================

command -v git  >/dev/null 2>&1 || die "git is not on PATH."
command -v node >/dev/null 2>&1 || die "node is not on PATH."
command -v npx  >/dev/null 2>&1 || die "npx is not on PATH."
command -v curl >/dev/null 2>&1 || die "curl is not on PATH."
ok "git, node, npx, curl"

if [ "$SKIP_BACKEND" = "0" ] || [ -n "$ADMIN_EMAIL" ]; then
  command -v gcloud >/dev/null 2>&1 || die "gcloud is not on PATH. Install the Cloud SDK, then: gcloud auth login"
  GACCOUNT="$(gcloud auth list --filter=status:ACTIVE --format='value(account)' 2>/dev/null | head -1)"
  [ -n "$GACCOUNT" ] || die "No active gcloud account. Run: gcloud auth login"
  ok "gcloud logged in as $GACCOUNT"
fi

if [ "$SKIP_WEB" = "0" ]; then
  VUSER="$(cd web && npx --yes vercel whoami 2>/dev/null | tail -1 || true)"
  [ -n "$VUSER" ] || die "Not logged in to Vercel. Run: cd web && npx vercel login"
  [ -f web/.vercel/project.json ] || die "web/ is not linked to a Vercel project. Run: cd web && npx vercel link"
  ok "Vercel logged in as $VUSER"
fi

if [ -n "$ADMIN_EMAIL" ]; then
  [[ "$ADMIN_EMAIL" =~ ^[^[:space:]@\'\"]+@[^[:space:]@\'\"]+\.[^[:space:]@\'\"]+$ ]] || die "--admin: '$ADMIN_EMAIL' is not a valid email."
  ADMIN_NAME="${ADMIN_NAME:-Stage Admin}"
  # Letters (any language), digits, spaces and . - only: it travels inside a
  # quoted remote command, so nothing that could break the quoting.
  [[ "$ADMIN_NAME" =~ ^[[:alnum:][:space:].-]+$ ]] || die "--admin-name may only contain letters, numbers, spaces, '.' and '-'."
  # Ask now, not halfway through the release.
  while :; do
    read -r -s -p "Password for $ADMIN_EMAIL (min 8 chars): " ADMIN_PW; echo
    [ "${#ADMIN_PW}" -ge 8 ] || { warn "Too short — use at least 8 characters."; continue; }
    read -r -s -p "Repeat password: " ADMIN_PW2; echo
    [ "$ADMIN_PW" = "$ADMIN_PW2" ] && break
    warn "Passwords didn't match — try again."
  done
  unset ADMIN_PW2
  ok "super admin details ready ($ADMIN_EMAIL)"
fi

if [ "$SKIP_CHECKS" = "0" ]; then
  if [ "$SKIP_BACKEND" = "0" ]; then
    say "→ checking the backend loads…"
    (cd backend && DATABASE_URL='mysql://check:check@127.0.0.1:1/check' node -e "require('./src/app').build()") \
      || die "The backend doesn't load — fix the error above before releasing."
    ok "backend loads"
  fi
  if [ "$SKIP_WEB" = "0" ]; then
    say "→ typechecking the website…"
    (cd web && npx --no-install tsc --noEmit) || die "Website typecheck failed — fix the errors above before releasing."
    ok "website typechecks"
  fi
fi

# =============================================================================
step "2/5  Code → origin/$RELEASE_BRANCH"
# =============================================================================

DIRTY="$(git status --porcelain)"
if [ -n "$DIRTY" ]; then
  say "Uncommitted changes:"
  printf '%s\n' "$DIRTY" | sed 's/^/    /'
  say ""
  say "The server deploys from GitHub and Vercel uploads web/ — these must be"
  say "committed or the release would ship something other than what you see."
  if [ "$YES" = "1" ]; then
    die "Refusing to commit unattended. Commit (or stash) them, then re-run."
  fi
  confirm "Commit ALL of the above now?" || die "Stopped. Commit or stash your changes, then re-run."
  read -r -p "Commit message: " MSG
  [ -n "$MSG" ] || die "Empty commit message."
  git add -A
  git commit -m "$MSG"
  ok "committed $(git rev-parse --short HEAD)"
else
  ok "working tree clean"
fi

say "→ fetching origin…"
git fetch --quiet origin || die "Could not reach GitHub."

if [ "$WORK_BRANCH" != "$RELEASE_BRANCH" ]; then
  say "→ pushing $WORK_BRANCH…"
  git push --quiet origin "$WORK_BRANCH" || die "Could not push $WORK_BRANCH."
  ok "pushed $WORK_BRANCH"
fi

if git merge-base --is-ancestor HEAD "origin/$RELEASE_BRANCH"; then
  ok "origin/$RELEASE_BRANCH already contains $(git rev-parse --short HEAD)"
elif git merge-base --is-ancestor "origin/$RELEASE_BRANCH" HEAD; then
  AHEAD="$(git rev-list --count "origin/$RELEASE_BRANCH..HEAD")"
  say "origin/$RELEASE_BRANCH will move forward by $AHEAD commit(s):"
  git log --oneline "origin/$RELEASE_BRANCH..HEAD" | sed 's/^/    /'
  confirm "Fast-forward origin/$RELEASE_BRANCH to $(git rev-parse --short HEAD)?" || die "Stopped before touching $RELEASE_BRANCH."
  git push --quiet origin "HEAD:$RELEASE_BRANCH" || die "Push to $RELEASE_BRANCH was rejected."
  ok "origin/$RELEASE_BRANCH → $(git rev-parse --short HEAD)"
else
  die "origin/$RELEASE_BRANCH has commits that aren't on $WORK_BRANCH, so it can't be fast-forwarded.
  Merge it first, check everything still works, then re-run:
      git merge origin/$RELEASE_BRANCH"
fi
RELEASED="$(git rev-parse --short HEAD)"

# =============================================================================
step "3/5  Backend → $API_URL"
# =============================================================================

if [ "$SKIP_BACKEND" = "1" ]; then
  warn "skipped (--skip-backend)"
else
  # deploy.sh re-checks that HEAD is on origin/main, deploys over gcloud/IAP,
  # syncs the schema and runs the public smoke tests. Its exit code is ours.
  ./deploy.sh --branch "$RELEASE_BRANCH" || die "Backend deploy failed. Inspect with: ./deploy.sh --logs"

  say "→ checking the admin console API…"
  # 401 = route mounted and asking for a login; 404 would mean old code.
  code="$(http_code "$API_URL/api/admin/overview")"
  [ "$code" = "401" ] && ok "admin API live (401 without a token)" || die "admin API returned $code (expected 401) — the new code isn't running."
  # 400 = route mounted and validating input.
  code="$(http_code -X POST -H 'Content-Type: application/json' -d '{}' "$API_URL/api/analytics/track")"
  [ "$code" = "400" ] && ok "analytics tracking live (400 for an empty beacon)" || die "analytics returned $code (expected 400)."
fi

# =============================================================================
step "4/5  Super admin"
# =============================================================================

if [ -z "$ADMIN_EMAIL" ]; then
  warn "skipped — pass --admin you@stage.lk --admin-name \"Your Name\" to create or promote one"
else
  : "${PROJECT:?PROJECT not set in .deploy-config}" "${INSTANCE:?}" "${ZONE:?}" "${CONTAINER:?}"
  say "→ creating / promoting $ADMIN_EMAIL on the server…"
  # The password goes over stdin (`-`), never into an argument list.
  REMOTE="sudo docker exec -i --user root $CONTAINER bash -lc 'cd $APP_DIR/backend && node scripts/create-super-admin.js $ADMIN_EMAIL - \"$ADMIN_NAME\"'"
  if printf '%s' "$ADMIN_PW" | gcloud compute ssh "$INSTANCE" --project="$PROJECT" --zone="$ZONE" --tunnel-through-iap --command="$REMOTE"; then
    ok "super admin ready: $ADMIN_EMAIL"
  else
    unset ADMIN_PW
    die "Creating the super admin failed (the backend deploy itself succeeded)."
  fi
  unset ADMIN_PW
fi

# =============================================================================
step "5/5  Website → $WEB_URL"
# =============================================================================

if [ "$SKIP_WEB" = "1" ]; then
  warn "skipped (--skip-web)"
else
  say "→ deploying web/ to Vercel production…"
  (cd web && npx --yes vercel --prod --yes) || die "Vercel deploy failed — see the output above."

  say "→ checking the live website…"
  FAILED=0
  for path in / /events /admin/login; do
    code="$(http_code "$WEB_URL$path")"
    [ "$code" = "200" ] && ok "$path ($code)" || { warn "$path returned $code"; FAILED=1; }
  done
  # Through the site's own /api proxy — proves website → API wiring.
  code="$(http_code "$WEB_URL/api/admin/overview")"
  [ "$code" = "401" ] && ok "website → API proxy reaches the admin routes" || { warn "$WEB_URL/api/admin/overview returned $code (expected 401)"; FAILED=1; }
  [ "$FAILED" = "0" ] || die "Website deployed, but a live check failed. Run: cd web && npx vercel ls"
fi

# =============================================================================
step "Done"
# =============================================================================

ok "Released $RELEASED from $WORK_BRANCH"
[ "$SKIP_BACKEND" = "0" ] && say "   API:      $API_URL"
[ "$SKIP_WEB" = "0" ] && say "   Website:  $WEB_URL"
say "   Console:  $WEB_URL/admin/login"
say ""
say "Mobile app: commits don't reach phones until a new APK is built."
say "The app-side view/app-open tracking ships with the next build:"
say "    cd Project && npx eas build --profile preview --platform android"
