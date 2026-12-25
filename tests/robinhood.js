// Robinhood adapter against a local fake that verifies the Ed25519 signature exactly as Robinhood documents it.
const http = require('http'), crypto = require('crypto'), assert = require('assert');
const seed = crypto.randomBytes(32);
const priv = crypto.createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), seed]), format: 'der', type: 'pkcs8' });
const pub = crypto.createPublicKey(priv);
let hits = 0, lastPath = '';
const srv = http.createServer((req, res) => {
  hits++; lastPath = req.url;
  const ts = req.headers['x-timestamp'], key = req.headers['x-api-key'], sig = Buffer.from(req.headers['x-signature'] || '', 'base64');
  const ok = key === 'rh-test-key' && Math.abs(Date.now() / 1000 - Number(ts)) < 30 && crypto.verify(null, Buffer.from(`${key}${ts}${req.url}GET`), pub, sig);
  if (!ok) { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end('{"errors":[{"detail":"bad signature"}]}'); }
  res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ account_number: '1234567890', status: 'active', buying_power: '2500.50', buying_power_currency: 'USD' }));
});
srv.listen(0, async () => {
  process.env.ROBINHOOD_BASE = 'http://127.0.0.1:' + srv.address().port;
  const A = {}; require('../server/brokers_robinhood')({ BrokerAdapters: A }); const a = A.robinhood;
  let n = 0; const t = (name, fn) => fn().then(() => { n++; console.log('ok  ', name); }).catch(e => { console.log('FAIL', name, e.message); process.exitCode = 1; });
  const good = seed.toString('base64');
  await t('connect with a valid 32-byte key', async () => { const r = await a.connect({ apiKey: 'rh-test-key', privateKey: good }); assert(r.ok, JSON.stringify(r)); assert.strictEqual(r.accountSummary.cash, 2500.5); assert.strictEqual(r.accountSummary.accountNumber, '1234567890'); assert.strictEqual(r.credsForStorage.primary, 'rh-test-key'); assert.strictEqual(lastPath, '/api/v1/crypto/trading/accounts/'); });
  await t('connect with a 64-byte key (seed + public)', async () => { const r = await a.connect({ apiKey: 'rh-test-key', privateKey: Buffer.concat([seed, pub.export({ type: 'spki', format: 'der' }).subarray(-32)]).toString('base64') }); assert(r.ok, JSON.stringify(r)); });
  await t('wrong api key is rejected cleanly', async () => { const r = await a.connect({ apiKey: 'nope', privateKey: good }); assert(!r.ok && r.status === 401); });
  await t('wrong private key is rejected cleanly', async () => { const r = await a.connect({ apiKey: 'rh-test-key', privateKey: crypto.randomBytes(32).toString('base64') }); assert(!r.ok && r.status === 401); });
  await t('malformed key is refused before any request', async () => { const before = hits; const r = await a.connect({ apiKey: 'rh-test-key', privateKey: 'abc' }); assert(!r.ok && r.status === 400); assert.strictEqual(hits, before); });
  await t('fetchAccount works with stored credentials', async () => { const r = await a.fetchAccount({ primary: 'rh-test-key', secretPlain: good }); assert(r.ok && r.accountSummary.currency === 'USD'); });
  await t('test order is refused, never placed', async () => { const before = hits; const r = await a.placeTestOrder(); assert(!r.ok); assert.strictEqual(hits, before); });
  await t('no automated execution advertised', async () => { assert.strictEqual(a.supportsAutomatedExecution, false); });
  console.log(`${n} passed`); srv.close();
});
