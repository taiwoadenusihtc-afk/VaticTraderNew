# v12.4: in-app support

Deploy: replace public/index.html, server/server.js and server/schema.sql. The two new tables are created automatically on the next boot (schema.sql runs every start). No new packages.
Optional: set SUPPORT_EMAIL on Render to receive an email for each new ticket and to show that address on the sign-in screen for people who cannot log in.

What users get
- "Help & support" in the sidebar (and Ctrl K search). Pick a topic, write a subject and message, send. Their requests are listed with status Open, Answered or Closed, and a dot on unread replies. They can reply, mark a request solved, or reopen a closed one by writing again.
- A tick box (on by default) sends a small snapshot to help fix it: app version, the page they came from, plan, device and language. Only those fields are accepted by the server; anything else, including passwords or objects, is dropped.
- Staff replies arrive as a notification (in-app bell, plus email or Telegram if the user turned those on) that opens the request.
- English and Arabic.

What you get (admin)
- A "Support inbox" at the top of the Admin screen with Open / Answered / Closed / All filters, the user's plan and the snapshot, and Reply or Reply and close.
- Every admin is notified of each new ticket or follow-up the same way users are.
- Users see replies as "VaticTrader support", never the admin's username.

Safety
- Users can only see and answer their own tickets (404 for anyone else's). Admin routes return 403 to non-admins. Messages are shown as plain text (a hostile message did not run).
- Limits: 5 new tickets per user per hour, 4000 characters per message, 10 follow-ups per ticket per 10 minutes.

Tested: 31 API checks (access control, validation, privacy, notifications, reopen, rate limit, snapshot whitelist) in tests/support.js, and a browser run with a customer and an admin in separate sessions, on desktop, phone and Arabic. All earlier suites still pass.

Also fixed
- Test suites no longer fail when run after one another. run.js leaves deployments "watching" in the shared test database, and the next suite's server traded them on the mock broker, adding an extra order. The gate and guard suites now stop leftover deployments first. (Earlier I put this down to a stale mock broker; that was the wrong cause.)

Not covered
- Real email delivery was not exercised (no mail server here); notifications and the in-app path were.
- Support needs the live backend; the offline demo mode shows an empty list.

# v12.3: full app check

Deploy: replace public/index.html and server/server.js. No schema change, no new packages.

Checked: syntax and lint (client and server), every view in a real browser on desktop and phone, the main journey against a real Postgres (sign up, template, backtest, save, paper deploy, tune, robustness, publish, log out and in), 23 + 7 + 19 + 9 + 8 server test cases, 9 indicators against an independent reference, and the backtest's own bookkeeping on all 767 templates (27,094 simulated trades).

Fixed
- ADX was one bar late. Every other indicator matched the reference to machine precision; ADX matched exactly once shifted by one bar, so any rule using ADX (trend filters in many templates, live signals on the server) reacted a bar behind the standard definition. Fixed on the client and in server.js, and the server's copy now equals the client's. Backtests and live signals that use ADX will shift slightly.
- A failed login cleared the username box. The username (and on sign-up, name and email) now stays; the password is still cleared.
- Phones opened the builder on the drag canvas, which is mostly empty at that width with a node cut off. Screens under 700 px now start on the Form view; the Visual flow tab is still there.
- Mobile builder: the "Change instrument" button was clipped at the right edge and the custom-ticker box was cut off. Both now wrap.
- tests/guard.js: a mid-test settings call dropped the losing-streak limit, so the streak checks could never pass. The test now keeps the limit (19 of 19 pass). The app was right; the test was stale.

Verified, no change needed
- Totals, equity, win rate, drawdown, trade order, prices inside the data range and trade direction reconcile on all 767 templates.
- Close-position, risk guard, safety gates, fast mode and the streak halt all pass against a real database.
- No broken images or missing files; no page-level sideways scroll on a 390 px phone.

Not covered
- Real price data, brokers and Stripe were not available offline. Backtests ran on synthetic prices served through the real client and server path.
- server/brokers_ext.js is still not in this package (the server needs it to start; real deployments have it). I tested with an empty stand-in.
- Still open from the code review: stored XSS (avatar colour in community), founder code seeded in schema.sql, security headers, dead code, 3.9 MB inline media.
- Offline fallback login (used only when the backend is unreachable) compares a plain-text password kept in the browser. Worth removing once you are sure the backend is always present.
- tests/gate_event.js needs MACRO_EVENTS_JSON set to a "Test FOMC" event dated today. tests/close.js and guard.js need ENCRYPTION_KEY. Run the suites one at a time: they share one mock-broker port.

# v12.2: ready-made strategy library review

Deploy: replace public/index.html only. No server or schema change.

Library: 830 templates reviewed, 767 kept (US 315, UK 93, Forex 185, Crypto 153, Other 21; 574 long, 193 short, 0 both). Every one runs through the backtest on three synthetic regimes without error.

What was wrong and is fixed
- 23 templates were set to "both" directions and described as trading either way. The backtester and live deploy treat "both" as long-only, so they now say long.
- Names and blurbs that promised logic the rules do not contain were renamed to match (Monday/Tuesday, opening range, London open, squeeze, RBA, carry, "fade" on a short-below-VWAP). "EUR/GBP Range Fade" is now a real short.
- Two forex templates used volume or VWAP. Spot forex has no volume, so they could never fire. Volume conditions removed.
- A "pullback in an uptrend" family (about 70 templates) required RSI below 35 while price was above the 20-EMA, which almost never happens together. The trend filter is now price above the 100-EMA, with thresholds that do occur.
- 63 templates could not beat default costs (target at or below the round-trip cost, mostly 1-minute crypto and UK scalps) and were removed. A load-time check now drops any template whose round-trip cost is half or more of its target, or whose breakeven win rate is above 70%.
- 5 deliberately weak examples (for instance the HK50 one whose blurb says it backtests poorly) were removed from a "ready-made" list.
- Notes added: VWAP here is a 20-bar rolling VWAP, not session VWAP; UK share purchases attract 0.5% stamp duty that default costs omit (spread bets and CFDs are exempt); Gulf templates (QNB, Emaar, NBK, AUB) say real price history is not connected yet, so a backtest reports no data.

Engine change to flag (affects user strategies, not only templates)
- The backtest used a fixed 60-bar time exit. Strategies with a trailing stop now get 250 bars, so long trend trades are no longer cut short. Backtests of any user strategy with a trailing stop can therefore change. Example on the same synthetic series: SPY Golden Cross 50/200 return 2.6 to 5.0, AAPL Turtle 55-Day Breakout 38.1 to 42.9. The server bracket orders have no time cap, so live behaviour already matched the longer hold.

Not verified
- No real market data was available offline. "Solid" here means mechanically sound, cost-viable and honestly labelled. It does not mean profitable. Real-data backtests in the app remain the test.
- Gulf-listed symbols cannot be backtested until a Gulf feed exists.
- Still named in the demo seed: "Monday Reversion → Tuesday" (about line 3205), left as is.
- Two templates trade very rarely in tests: "AAPL Volume Climax Reversal Scalp (Long)" and "SPY Trend Pullback 30m (Short)".

# v12.1: fixes from the code review

Deploy: replace public/index.html and server/server.js. No schema change, no new packages.

Broken features fixed
- "Check logic with AI" in the builder now works: it sends the rule set to the existing AI route, shows Checking / the findings / an error state, and hides a result as soon as the conditions change.
- Five handlers nothing could trigger were removed (show-shortcuts, tpl-screen-run, golive-ack, set-asset-class, toggle-real-data). Shortcuts help still opens with "?" and the go-live confirmation is still the typed GO LIVE.

Logic and design flaws fixed
- Quick optimizer removed. It searched the whole history with no hold-out and could lift the robustness score (81 to 91) on overfitted settings. Tune does the same job ranking on the first 70% and showing the last 30%. Applying tuned settings now adds a warning on the robustness card ("picked by searching N combinations"), shown only while the settings still equal the tuned ones.
- Requests no longer hang when the database errors: every route handler is wrapped, and a final error handler answers 500 (400 for bad JSON, 413 for oversize) with no stack trace. Measured with the database stopped: old server no reply after 6 s, new server 500 in 4 ms.
- Removed the legacy POST /api/broker/alpaca/order and GET /api/broker/alpaca/positions routes. They bypassed the server risk guard and nothing called them.
- Stripe webhook: rejects signatures older than 5 minutes, accepts any of several v1 signatures (secret rotation), upgrades a plan only once payment_status is paid (and on async_payment_succeeded), and only accepts the tiers starter and pro.
- Shared demo account: the name "demo" can only be registered with the app's own bootstrap password, and the demo account can no longer connect a broker, deploy live, save AI keys, set up 2FA or touch billing (another visitor would inherit them). Reserved usernames: admin, root, support, system, vatictrader, __proto__, constructor, prototype.
- Redemption codes use crypto.randomInt; the comment now says admin-only, matching the route.

Not changed in this release (still open from the review)
- Stored XSS through the avatar colour in community entries (renderAvatarBit) and the founder code seeded in schema.sql. Both need a decision to go ahead; see the review.
- Dead code (11 functions), 110 unused CSS classes, the 3.9 MB of inline media, security headers.

Correction to the earlier review: live pause and resume are wired in the UI (the client builds that URL dynamically), and Permissions-Policy is set.

# Release: close fix, real-data Following, aligned pages

Deploy: replace public/index.html, server/server.js, server/fast_stream.js, server/schema.sql;
add public/vatictrader-overview.mp4 and public/overview-poster.jpg (the old ad files are no longer used and can be deleted); add "ws": "^8" to package.json; hard-refresh.

- Close position: cancels open bracket orders and retries when Alpaca refuses (held qty). Tested on a mock only.
- Simulated activity removed (S3-S6). S1, S2, S7 still pending a decision.
- Following: all four tabs have real-data empty states and a starter view.
- Landing: new "Why rules, not guesses" section, 60-second video, honest "is / is not" copy, alerts and journal tile.
- Auth page: fake crowd-sentiment panel removed; copy aligned.
- Settings plans, FAQ and Learn guides aligned with the above.
- Video adds about 5 MB to the repo.

## Clips re-recorded (this build)
- Re-recorded from the current app: Home, Build, Backtest, Live, Manage, Portfolio, Code, Markets, Journal.
- New clips and Learn guides: Following, Portfolio Builder (clip added to its existing guide), Alerts (clip added to its guide).
- Community clip is not used (left out on request); the Community guide is text only.
- Journal clip shows example trades from a sample account, labelled on screen; the old one presented made-up trades as real.
- Portfolio Builder clip uses trending sample data that gives a mixed result (higher return, lower Sharpe, deeper drawdown than equal weight); both sides are shown.
- All clips use sample market data and a mock broker account; footer note on each says so.
- Learn text fixed: demo strategies use live prices with simulated fills.

## Landing video
- The top video in the landing page's video section is now a product overview (about 1:40) recorded from the real app: intro, home, build, backtest, demo and go-live checks, positions and risk limits, portfolio builder, alerts, code export, straight-talk card, end card.
- Section heading changed to "See VaticTrader in action". The AI-agent comparison ad is kept as a separate file and is not on the site.

## v7 reverted
- The email and Telegram removal was reverted on request. Email and Telegram alerts, the event toggles and the daily summary work as in v6.

## Brokers tab redesign (v9)
- New status header (connected / ready / coming soon) with a "Connect Alpaca" call to action when nothing is linked.
- Connected accounts come first as wide cards with cash, buying power and status tiles plus Test order, Refresh and Disconnect.
- Available brokers: uniform cards with type, a single capability label, and filter chips (All, Stocks, Crypto, CFDs, Automated trading).
- Coming soon is a compact chip row. The fictional "Sahm" prototype broker is no longer shown there.
- "How this works" is a collapsed note. The 24-node orbit diagram is removed. No server change.

## v10: practice-mode controls
- Stop strategy button on the demo panel (strategy page) and Stop all demo on the Portfolio panel.
- Close trade button on every open simulated trade (closes at the latest price; the strategy keeps running and waits for a fresh signal).
- Panels can be hidden/shown (remembered per browser).
- Clear practice history (all, or per strategy) with confirmation. Open trades are never deleted.
- Stopped strategies show a clear "Stopped" badge and keep their history visible.
- New endpoints: POST /api/sim/close/:strategyId, POST /api/sim/clear. No schema change.

## v11: opt-in safety guard screen + "Only trade if…" and event pause
- Settings are now reachable: Portfolio > "Safety and reliability" (Turn on / Edit settings / Resume entries). Off by default. The server side already existed; the app had no screen for it.
  Enforces on the server: daily loss cap, max open trades, losing-streak pause; unique order IDs + restart reconciliation; scheduler/order-failure/position-mismatch monitoring with alerts.
- Builder: new "Only trade if…" block (up to 5 AND-ed state filters such as Price vs SMA, ADX, RSI) and "Pause around big events" (Fed/ECB/BoE decision days; earnings when FINNHUB_API_KEY is set). Both optional and per strategy.
  Filters are included in backtests. Event pauses are not.
- Server enforcement: new table strategy_gates (auto-created), GET/PUT /api/gate/:strategyId. The gate runs only when the entry rule fires, blocks new entries only, and logs "entry skipped" with the reason (visible in Safety and reliability > Recent).
- Needs on the server: FINNHUB_API_KEY for earnings. The built-in rate-decision list ends 2026-12-31; add 2027 dates with MACRO_EVENTS_JSON='[{"date":"YYYY-MM-DD","bank":"FOMC|ECB|BoE","title":"..."}]'.
- Not built: news/sentiment (no data source configured). If added it should be a filter only.

## v12: trust and first-run
- **Robustness score** (0 to 100, one number) on every backtest: trade count 20%, recent out-of-sample result 30%, parameter-stability heatmap 25%, cost sensitivity 25%. Caps: under 20 trades max 40; losing recent 30% max 45; unprofitable max 20. Bands: Solid 70+, Mixed 45+, Weak below. It is a guide to how fragile a result looks, not a forecast.
- **Tune many** now warns that picking the best of many variants overfits. After a run it shows how many variants were tested, a multiple-testing check (Bonferroni at 5%, normal approximation) and a walk-forward check (4 forward blocks) per row. "Use this" is highlighted only when a row passes both. Single Tune also has a walk-forward button.
- **Realistic default costs** per asset class (fee + slippage per side, e.g. US stocks 0.03% + 0.02%, crypto 0.10% + 0.05%, GCC 0.12% + 0.05%, Nigeria 0.30% + 0.10%). Shown on the results screen with "Use typical costs" reset. Your own settings override them. These are typical retail estimates, not broker quotes.
- **Describe-first first run (about five minutes):** a new account's Home is a "Describe a strategy in plain English" box with example chips. Flow: describe, review, "Save and backtest on real data", then "Practise with pretend money". Practice no longer requires a connected broker (live still does). Setup checklist reordered: describe, backtest, practise, then broker.
- **Curated Ready-made list:** opens with 8 starter picks; "Browse all 830" or any search/filter shows the full library.
- No server or schema change in v12 (server.js and schema.sql are as in v11).
- Fix (v12.1): robustness card part scores are now rounded for display (the trade-count line could show a long decimal).
