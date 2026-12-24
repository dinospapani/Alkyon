# Server fix 2026-11-08: Telegram and push notifications were down

Found through the Supabase connector logs: `query_logs` with source `function_logs`.

**Both problems ran every 5 minutes for at least 24 hours, and push was down much longer:**
- `Telegram updates: Telegram Not Found`. The `TELEGRAM_BOT_TOKEN` secret was invalid, so safety (SOS/overdue) and port-note approvals did not work.
- `VAPID: Vapid private key must be a URL safe Base 64 (without "=")`. No push notifications were sent; the last row in `notif_log` was 2026-10-30.

**Fix:**
- quick-processor (commit 6a28bfc on GitHub):
  - `V(k)` normalises the VAPID keys: trims spaces and quotes, converts +/ to -_, and strips trailing =.
  - `TGT()` cleans the Telegram token: spaces, quotes, and a leading "bot".
- Dinos redeployed quick-processor (version 23) and re-entered the token from @BotFather in Edge Functions › Secrets.

**Verified at 22:40 UTC:** no Telegram error and no VAPID error. The safety job ran (`quiet:3`, meaning quiet hours).

**Lesson:** after any secret change or rename, check `function_logs` for `Telegram updates:` / `VAPID:` lines. The app's System check does not catch server-side failures.
