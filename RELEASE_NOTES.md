# v12.10: MT5 and Pine export now work for all 55 newer indicators

Deploy: replace public/index.html and server/indicators_ext.js. No schema change. (tools/ and tests/ are for development.)

What changed
- MT5 (MQL5) export: every one of the 140 rules from the 55 newer indicators now exports as real code. Before, they exported as a rule that was always false. The Expert Advisor now carries one library block (about 700 lines) that computes the indicator from the last 1,500 closed bars and reads the rule on the last closed bar, once per new bar. It uses tick volume; the comment at the top says how to switch to real volume.
- Pine export: Accumulative Swing Index, Connors RSI and Zig Zag now export as real code. All 140 rules now have real Pine code.
- Removed the Arabic sentence I had added to the Templates banner in v12.9. The banner is back to its original text in both languages.

How it was checked
- MQL5: the library was compiled as C++ through a thin shim and compared with the app's own indicator code on 900 synthetic bars, every indicator and every operator, at 771 cut-off points for the signal rules and every 7th bar for the rest: 84,246 comparisons, 0 mismatches. Every rule came out true at least once. Run tests/mql5/run.sh (needs g++ and node) to repeat it.
- Export from the app: all 140 rules generate Pine and MQL5 with no placeholder and no error; a multi-condition strategy mixing old and new indicators generates correctly; the existing test suites still pass (2,515 indicator checks).

What this does NOT prove
- I could not run MetaEditor or TradingView here. The MQL5 library follows MQL5 syntax and compiles as C++ in the shared subset, but it has not been compiled in MetaEditor. Pine has not been compiled in TradingView. Expect to fix a small syntax message or two on first compile, and tell me what it says.
- MT5 and TradingView use their own volume and data, so values can differ slightly from the app. Recursive averages in MT5 start from the last 1,500 bars, so the first digits can differ from a longer backtest.
- Connors RSI in Pine uses a loop that mirrors the app; its first 100 bars are blank, like the app.
- As before, the MT5 entry is evaluated once per new bar and stays true for the rest of that bar.

# v12.9: 25 more ready-made strategies using the newer indicators

Deploy: replace public/index.html only. No server or schema change. The 788 existing templates are byte-identical (checked by comparing the full template list before and after); the library is now 813.

What is new
- 25 strategies added to the "Real-data tested" group (46 in total there), built on SuperTrend, DMI + ADX, KST, TSI, Williams Alligator, Williams Fractal + RSI, Chande Momentum, and Bollinger %B. US500 (6), NAS100 (6), EUR/USD (3), GBP/USD (3), XAU/USD (3), BTC/USD (4). Daily chart, long only.
- Every card states its own numbers (design years, unseen years, costs doubled, a plain "above the 200-day average" baseline with the same exits) and says whether it BEAT the baseline or only MATCHED it.
- The Templates banner now mentions the newer-indicator versions. The Arabic sentence was written by me and is unreviewed.

How they were tested (real data, the app's own engine and cost model)
- 194 candidate rules were built from the newer indicators and run on real history: Oanda 2005-2020 (S&P 500, Nasdaq 100, EUR/USD, GBP/USD, gold) and Bitstamp BTC/USD 2013-2025. Design on the early years, then the later years, then costs doubled.
- The survivors were run on a third dataset: about 490 US stocks, 2013 to Feb 2018.

What the tests found (read this before trusting any card)
- Dip-buy rules (Bollinger %B below 0.1, Chande Momentum below -50, Fractal low + RSI below 45) beat the baseline modestly, in both periods, on the six markets pooled and on the stocks. Each is a small edge, not a large one.
- Trend-style rules (SuperTrend, DMI + ADX, KST, TSI, Alligator) did NOT beat the baseline on US stocks. They matched it. They are offered as different ways to enter the same trend, and each card says so.
- Failed and left out: every short version, the Envelope breakout (only fires on 2 markets), Relative Volatility (too few trades), Connors RSI, Stochastic RSI, Ichimoku, Parabolic SAR, Hull/ALMA/TEMA/LSMA/McGinley price-cross entries and others that did not clear the bar. Trend rules on EUR/USD and GBP/USD lost or broke even and are not offered there. Dip buys on BTC/USD failed and are not offered.
- Single stocks are not offered as templates: three to ten trades per stock is noise.

Limits
- The shortlist was narrowed using the later years and the stock results, so those numbers are no longer fully unseen. The per-market figures on each card are additionally chosen because that market was profitable in both periods, so they flatter the rule. Trade counts per card are 32 to 95.
- Daily bars only. Stops and targets use the app's fill rules; real fills will differ. Past results do not promise future ones.
- The research scripts and result files are in research/ (cands2.js, exp8.js, exp9.js, gen2.js, mkblock2.js, search2.json, stocks4.json).

# v12.8: 55 more indicators in the strategy builder

Deploy: replace public/index.html and server/server.js, and add server/indicators_ext.js. No schema change. Keep your server/brokers_ext.js.

What is new
- 55 indicators added to the rule dropdown, in a "More indicators (A to Z)" group under the original 27. They work everywhere a rule works: backtest, live trading, the "Only trade if" filter, alerts, the live indicator audit, chart panes, Pine export, and the plain-English summary.
- Moving averages (price above/below/crosses, period is the value): SMA, EMA, WMA, Smoothed, Hull, Double EMA, Triple EMA, ALMA, Least Squares / Linear Regression Curve, McGinley Dynamic, VWMA. Plus SMA-vs-EMA cross, Moving Average Channel, Envelope.
- Volume: Accumulation/Distribution, On Balance Volume, Price Volume Trend, Accumulative Swing Index (rising/falling over N bars), Net Volume, Chaikin Oscillator, Volume Oscillator, Elder's Force Index, Ease of Movement, Klinger Oscillator.
- Momentum and volatility: Momentum, Chande Momentum, Price Oscillator, Detrended Price Oscillator, Coppock Curve, Connors RSI, Stochastic RSI, Balance of Power, Fisher Transform (level and cross), Mass Index, Choppiness Index, Chop Zone, Historical Volatility, Correlation (price vs time), Relative Volatility Index, Bollinger %B and Width.
- Signal-line crosses: Know Sure Thing, True Strength Indicator, SMI Ergodic, Relative Vigor Index, Vortex, Directional Movement (+DI/-DI).
- Trend systems: SuperTrend, Parabolic SAR, Chande Kroll Stop, Ichimoku Cloud, Williams Alligator, Williams Fractal, Zig Zag.
- Already in the builder before: RSI, MACD, SMA/EMA cross, Bollinger Bands, Stochastic, ATR, ADX, CCI, Williams %R, ROC, MFI, CMF, Aroon, Keltner, Donchian (position and breakout), TRIX, Awesome, Ultimate, VWAP, Volume spike.
- NOT built: Advance/Decline. It needs market-wide counts of rising and falling stocks, which a single symbol's price history cannot provide.

How it was checked
- One shared file (server/indicators_ext.js) is used by the app and the server, so backtest and live trading cannot disagree. It is copied into index.html by tools/inline_ext.js: edit the server file, then run the script.
- Maths compared with the "ta" library and TA-Lib on 700 synthetic bars: SMA, EMA, WMA, Smoothed, Double EMA, OBV, Accumulation/Distribution, PVT, PPO, DPO, Mass Index, Force Index, Bollinger %B and Width, KST, TSI, Vortex, +DI/-DI, Momentum, Ichimoku lines, Stochastic RSI all match to rounding error; Parabolic SAR matches TA-Lib exactly after the first bars (tests/ref/).
- tests/ext_indicators.js (2,515 checks): every indicator and operator gives the same answer on the full history as on history cut at that bar (no look-ahead), is safe while warming up, and draws a chart. A browser run backtested every indicator and operator through the real engine. A live-engine test (tests/gate_ext.js) blocks and passes an entry using an extra indicator. All earlier suites still pass.

Things to know
- Some indicators are built as rules, not as a copy of TradingView's picture: Chop Zone is the EMA-34 angle in degrees (above +5 strong up, below -5 strong down, no colours); Correlation compares price with time, not with a second symbol; Zig Zag only signals a swing once a reversal of your percent has happened (the chart version repaints, this one cannot); Historical Volatility is scaled as if each bar were a trading day (252 a year); Envelope and Moving Average Channel use a 20-bar simple average. Each rule has a short help text in the app saying so.
- Pine export covers 134 rule variants with real code; Accumulative Swing Index, Connors RSI and Zig Zag export as a visible "not exported yet" comment with the rule set to false. MT5 export does not cover the new indicators yet (same false placeholder with a comment). The Pine code has not been compiled in TradingView.
- Where a value box exists it is the period (moving averages), the bars to compare (rising/falling), the reversal percent (Zig Zag), the band percent (Envelope) or the threshold (everything else). Rules with no box use fixed standard settings, given in the name.
- The optimizer can tune the value of a new rule like any other.

# v12.7: Robinhood (crypto), screenshots in support, support email status, offline message

Deploy: replace public/index.html, server/server.js, server/schema.sql and add server/brokers_robinhood.js. The schema adds one table (support_attachments) and is applied automatically at start-up. Keep your existing server/brokers_ext.js.

Robinhood (crypto only)
- Robinhood can now be connected using its official Crypto Trading API (US crypto customers). Paste the API key and the base64 private key; VaticTrader reads your crypto buying power. Read only: Robinhood has no practice mode or test order, so there is no test button, and strategies do not trade through it. Robinhood has no public stock or options API, so those cannot be connected.
- NOT tested against Robinhood's live service (it is not reachable from the build environment). It is tested against a local stand-in that checks the Ed25519 signature the way Robinhood documents it (tests/robinhood.js, 8 checks). Please try it once with a real key and tell us if Robinhood rejects it.
- The Arabic text for the new Help answer has not been reviewed by a native speaker.

Support: "not covered" items closed
- Screenshots: up to 3 images per message (PNG, JPEG, WebP) on a new request and on replies. The app shrinks them to under 350 KB; the server re-checks size and content type (by file signature, not by name) and stores them in the database. Only the ticket owner and admins can open them (served with nosniff and a sandbox policy). Staff cannot attach images yet.
- Admin inbox shows whether ticket email is on, says what is missing if not, and has a "Send a test email" button. Email was tested against a stand-in Resend server (new ticket, reopening reply, test mail); a real inbox delivery still needs your Resend setup.
- Offline: Help & support shows a clear "needs a connection" notice with Try again, keeps the draft, and the broker guide still works.
- New checks: tests/support2.js (24 checks) and the browser run (15 checks).

Known: tests/gate_event.js fails on dates with no central-bank rate decision nearby (last listed 17 Dec 2026; the list ends 31 Dec 2026). It depends on today's date, not on this release.

# v12.6: brokers explained in Help, clearer broker cards

Deploy: replace public/index.html only.
- Help & support now opens with a "Brokers: what works and why" guide: why only Alpaca trades automatically, what the three levels mean, whether Robinhood can be connected, and a table of every connectable broker with its level. It links to the contact form (topic "Connecting a broker").
- Connected broker cards no longer repeat "automated live trading runs through Alpaca today". They show the level plus a "Why no auto-trading?" link to the guide, and the card note now says plainly that strategies cannot trade through that broker yet.
- Robinhood's description was wrong ("no public API at all"). Robinhood has an official Crypto Trading API for US crypto customers, but no public stock or options API. Corrected on its card and in the guide. It remains under Coming soon (no connection built).

# v12.5: Real-data tested strategies (added alongside the library)

Deploy: replace public/index.html only. No server, schema or package changes. The 767 existing ready-made strategies are untouched (checked: identical content before and after).

What users get
- A new "Real-data tested" group in Ready-made strategies: 21 daily-chart, long-only strategies, with a callout on the starter page and a style chip. Each card's "Why it is used" lists the numbers it was tested on, after costs, and the caveats.
- S&P 500 (US500) and Nasdaq (NAS100): EMA 20/50 trend rider, 55/100-day breakout, dip buy (RSI 40); US500 also Bollinger dip.
- Gold: 20-day and 55-day trend breakouts. Bitcoin: 55-day and 20-day trend breakouts.
- GBP/USD and EUR/USD: dip buy (RSI 40). Large US stocks: dip buy (RSI 45) on AAPL, MSFT, NVDA, GOOGL, AMZN, KO, MCD, CSCO.
- Trend strategies use a trailing stop 2.5 times the market's typical daily range and an out-of-reach profit target; dip buys use a 2.5x range stop and a 1x or 2x target. Risk per trade is 2%.

What was tested (real data, the app's own engine and costs)
- Rules were designed on an early slice (2005-2012; BTC 2013-2019) and then checked on later years (2013-May 2020; BTC 2020-Jan 2025). Average per trade after costs, in R (1R = amount risked): S&P 500 +0.16 to +0.40R, Nasdaq +0.23 to +0.49R, gold +0.18 to +0.24R, GBP/USD +0.37R, EUR/USD +0.37R, BTC +1.1R (weaker in the unseen years, +0.5 to +0.7R). All stay positive with costs doubled.
- About 490 US stocks, dip buy RSI 45: +0.24R (2013-2015) and +0.30R (2016-Feb 2018), 63-65% of stocks profitable in each. One bull market, so expect less in a falling one.
- Entry rules usually added edge over "price above the 200-day average with the same exits" (Bitcoin +0.6R, FX dip buys +0.33 to +0.36R, S&P Bollinger dip +0.33R). Breakouts on stocks did not beat that baseline, so none are offered for stocks.

What did not survive (and is not offered)
- Short versions, 4-hour versions (the same rules lost money on 4-hour S&P 500 and Nasdaq), trend rules on EUR/USD and GBP/USD, dip buys on Bitcoin. Dropped after the app's own last-30% check flagged them: EUR/USD RSI 45, BTC EMA 10/30. Large stocks whose own record was weak (HD, PG, PEP, COST, WMT, ORCL) were left out, so the single-stock records are flattering.

Honest limits
- Per-market trade counts are modest (about 30 to 70 over 15 years) and the later window also informed which pairs shipped. These are tendencies, not promises. Risk 2% per trade earns little in absolute terms on the S&P 500 (roughly 1 to 3 percent a year); Bitcoin is where the large numbers are, and that came from an exceptional decade.
- research/ holds the scripts and results tables. The data itself is not included.

# v12.4: in-app support

Deploy: replace public/index.html, server/server.js and server/schema.sql. The two new tables are created automatically on the next boot (schema.sql runs every start). No new packages.
Correction (v12.7): ticket email needs SUPPORT_EMAIL *and* RESEND_API_KEY, plus a MAIL_FROM on a domain verified at Resend. SUPPORT_EMAIL alone only shows the address on the sign-in screen.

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
