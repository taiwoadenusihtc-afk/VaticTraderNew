const { spawn } = require('child_process'); const { Pool } = require('pg');
const B = 'http://127.0.0.1:3310', M = 'http://127.0.0.1:9101'; const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '  PASS' : '  FAIL', m); };
async function api(path, o = {}, tok) { const r = await fetch(B + path, { method: o.method || 'GET', headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined }); let j = null; try { j = await r.json(); } catch (e) {} return { s: r.status, j }; }
const mock = (p, b) => fetch(M + p, { method: b ? 'POST' : 'GET', body: b ? JSON.stringify(b) : undefined }).then(r => r.json());
(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: false });
  await pool.query("UPDATE live_deployments SET status='stopped' WHERE status NOT IN ('stopped','closed','error')").catch(() => {}); // other suites leave deployments running; a fresh server would trade them on the shared mock broker
  const procs = []; const m = spawn('node', ['mock_alpaca.js'], { stdio: 'inherit', cwd: __dirname }); procs.push(m);
  const env = { ...process.env, PORT: '3310', ALPACA_BASE_URL: M, ALPACA_DATA_BASE_URL: M, ALPACA_STREAM_URL: 'ws://127.0.0.1:9102/v2', LIVE_TICK_INTERVAL_MS: '2000', GUARD_INTERVAL_MS: '1500', GUARD_PENDING_MIN_AGE_MS: '1000', GUARD_PENDING_CLEAR_MS: '4000', PGSSLMODE: 'disable', ENCRYPTION_KEY: 'test-key-123' };
  const sv = spawn('node', ['server.js'], { env, stdio: ['ignore', 'pipe', 'pipe'], cwd: process.env.SRV }); procs.push(sv);
  let log = ''; sv.stdout.on('data', d => log += d); sv.stderr.on('data', d => log += d);
  const done = async () => { procs.forEach(p => p.kill()); await pool.end().catch(() => {}); console.log(`\n${pass} passed, ${fail} failed`); if (fail) console.log(log.slice(-2500)); process.exit(fail ? 1 : 0); };
  try {
    for (let i = 0; i < 40; i++) { try { await fetch(B + '/api/health'); break; } catch (e) { await sleep(500); } } await sleep(1500);
    await mock('/ctl/reset', {});
    const u = 'g' + Date.now().toString(36); const reg = await api('/api/auth/register', { method: 'POST', body: { username: u, password: 'secret123' } }); const tok = reg.j.token; ok(!!tok, 'register');
    await api('/api/broker/alpaca/connect', { method: 'POST', body: { apiKeyId: 'K', apiSecretKey: 'S' } }, tok);
    await pool.query(`INSERT INTO user_settings (username, disclosure_ack_at, disclosure_version) VALUES ($1, now(), '2026-10') ON CONFLICT (username) DO UPDATE SET disclosure_ack_at=now(), disclosure_version='2026-10'`, [u]);
    const dep = (id, extra) => api('/api/live/deploy', { method: 'POST', body: { strategyId: id, strategyName: id, symbol: 'TEST', timeframe: '1m', direction: 'long', entryConditions: [{ indicator: 'rsi', operator: 'is above', value: '0', logic: 'AND' }], takeProfit: 5, stopLoss: 5, positionSizePct: 10, ...extra } }, tok);
    let h = await fetch(B + '/api/health/scheduler'); ok(h.status === 200, 'scheduler health endpoint 200');
    let g = await api('/api/guard', {}, tok); ok(g.s === 200 && g.j.guard.enabled === false, 'guard off by default');
    let bad = await api('/api/guard', { method: 'PUT', body: { enabled: true, maxDailyLossPct: 500 } }, tok); ok(bad.s === 400, 'out-of-range limit rejected');
    // A: cap of 1 open trade, two strategies fire together
    let pr = await api('/api/guard', { method: 'PUT', body: { enabled: true, maxOpenTrades: 1, maxDailyLossPct: 5, maxLosingStreak: 3 } }, tok); ok(pr.s === 200 && pr.j.guard.enabled, 'enable guard');
    await dep('a1'); await dep('a2'); await sleep(7000);
    let ms = await mock('/ctl/state'); const ents = ms.orders.filter(o => o.order_class === 'bracket');
    ok(ents.length === 1, 'max open trades=1 admits exactly one order (got ' + ents.length + ')');
    ok(ents.every(o => /^vt-/.test(o.client_order_id || '')), 'entry carries a client_order_id');
    const dr = await pool.query('SELECT strategy_id,status,entering_coid FROM live_deployments WHERE username=$1 ORDER BY strategy_id', [u]);
    ok(dr.rows.filter(r => r.status === 'open').length === 1 && dr.rows.every(r => !r.entering_coid), 'one deployment open, claim cleared');
    // B: ambiguous failure then reconcile. Fresh user state: remove a1/a2, raise cap
    await api('/api/live/undeploy/a1', { method: 'POST' }, tok); await api('/api/live/undeploy/a2', { method: 'POST' }, tok);
    await mock('/ctl/reset', {}); await api('/api/guard', { method: 'PUT', body: { enabled: true, maxOpenTrades: 5, maxLosingStreak: 3 } }, tok);
    await mock('/ctl/flaky', {}); await dep('b1');
    await sleep(9000);
    ms = await mock('/ctl/state'); const bord = ms.orders.filter(o => o.order_class === 'bracket');
    ok(bord.length === 1, 'flaky 500 after acceptance: exactly ONE order at broker, no double trade (got ' + bord.length + ')');
    const b1 = (await pool.query(`SELECT status,entry_order_id,entering_coid FROM live_deployments WHERE username=$1 AND strategy_id='b1'`, [u])).rows[0];
    ok(b1 && b1.status === 'open' && b1.entry_order_id === bord[0].id && !b1.entering_coid, 'reconciliation adopted the order (status ' + (b1 && b1.status) + ')');
    const tl = await pool.query(`SELECT count(*)::int n FROM live_trade_log WHERE username=$1 AND strategy_id='b1'`, [u]); ok(tl.rows[0].n === 1, 'one trade-log row');
    // C: never-arrived claim is cleared
    await pool.query(`INSERT INTO live_deployments (username, strategy_id, strategy_name, broker, symbol, timeframe, direction, entry_conditions, take_profit_pct, stop_loss_pct, position_size_pct, status, entering_coid, entering_at) VALUES ($1,'c1','c1','alpaca','ZZZ','1m','long','[]',5,5,10,'paused','vt-ghost', now() - interval '1 minute')`, [u]);
    await sleep(4000);
    const c1 = (await pool.query(`SELECT entering_coid FROM live_deployments WHERE username=$1 AND strategy_id='c1'`, [u])).rows[0]; ok(c1 && !c1.entering_coid, 'claim the broker never saw is cleared');
    // D: orphan broker position detected
    await mock('/ctl/seedpos', { sym: 'ORPH' });
    await pool.query(`INSERT INTO live_deployments (username, strategy_id, strategy_name, broker, symbol, timeframe, direction, entry_conditions, take_profit_pct, stop_loss_pct, position_size_pct, status) VALUES ($1,'d1','d1','alpaca','ORPH','1m','long','[]',5,5,10,'paused')`, [u]);
    await sleep(6000);
    const ev = await pool.query(`SELECT kind FROM guard_events WHERE username=$1`, [u]); const kinds = ev.rows.map(r => r.kind);
    ok(kinds.includes('mismatch_broker_open'), 'broker position nobody tracks raises an alert');
    ok(kinds.includes('order_recovered') && kinds.includes('order_failed'), 'recovered + failed orders are logged');
    // E: losing streak pauses everything
    await pool.query(`DELETE FROM live_deployments WHERE username=$1`, [u]); await mock('/ctl/reset', {});
    for (let i = 0; i < 3; i++) await pool.query(`INSERT INTO live_trade_log (username,strategy_id,strategy_name,broker,symbol,side,qty,entry_order_id,entry_price,exit_price,opened_at,closed_at,status) VALUES ($1,$2,'x','alpaca','TEST','buy',1,$3,100,90,now(),now(),'closed')`, [u, 'e' + i, 'o' + i]);
    await dep('e9'); await sleep(5000);
    ms = await mock('/ctl/state'); ok(ms.orders.filter(o => o.order_class === 'bracket').length === 0, 'losing streak blocks new entries');
    g = await api('/api/guard', {}, tok); ok(g.j.guard.streakHalted === true, 'streak halt reported');
    const e9 = (await pool.query(`SELECT status FROM live_deployments WHERE username=$1 AND strategy_id='e9'`, [u])).rows[0]; ok(e9.status === 'paused', 'watching strategies paused by the streak');
    await api('/api/guard', { method: 'PUT', body: { enabled: true, maxLosingStreak: 3, resume: true } }, tok);
    g = await api('/api/guard', {}, tok); ok(g.j.guard.streakHalted === false, 'resume clears the halt');
    // F: guard OFF = legacy behaviour (no client_order_id)
    await api('/api/live/undeploy/e9', { method: 'POST' }, tok); await mock('/ctl/reset', {});
    await api('/api/guard', { method: 'PUT', body: { enabled: false } }, tok); await dep('f1'); await sleep(5000);
    ms = await mock('/ctl/state'); const f = ms.orders.filter(o => o.order_class === 'bracket'); ok(f.length === 1 && !f[0].client_order_id, 'guard off: original behaviour, no client_order_id');
  } catch (e) { fail++; console.log('ERR', e.stack); }
  await done();
})();
