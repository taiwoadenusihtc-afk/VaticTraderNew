// Robinhood (crypto only): connect and read the account. Robinhood's official Trading API covers US crypto
// customers; it has no public API for stocks or options, and no sandbox or validate-only order. So this adapter
// links the account and reads it, nothing more. Requests are signed with Ed25519 as Robinhood documents:
// message = apiKey + timestamp + path + method + body, base64 signature in x-signature.
const crypto = require('crypto');
const BASE = () => (process.env.ROBINHOOD_BASE || 'https://trading.robinhood.com').replace(/\/+$/, '');

function privateKeyFrom(b64) {
  const raw = Buffer.from(String(b64 || '').trim(), 'base64');
  if (raw.length !== 32 && raw.length !== 64) throw new Error('bad key length');
  const seed = raw.subarray(0, 32); // a 64-byte value is seed + public key
  return crypto.createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), seed]), format: 'der', type: 'pkcs8' });
}
async function rhGet(apiKey, privB64, path) {
  const key = privateKeyFrom(privB64);
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = crypto.sign(null, Buffer.from(`${apiKey}${ts}${path}GET`), key).toString('base64');
  const r = await fetch(BASE() + path, { headers: { 'x-api-key': apiKey, 'x-signature': sig, 'x-timestamp': ts, Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
  let body = null; try { body = await r.json(); } catch (e) { /* not json */ }
  return { ok: r.ok, status: r.status, body };
}
function summary(acc) {
  const bp = Number(acc.buying_power);
  return {
    accountNumber: acc.account_number || '', mode: 'live', status: String(acc.status || 'active').toLowerCase(),
    cash: isFinite(bp) ? bp : 0, buyingPower: isFinite(bp) ? bp : 0, equity: isFinite(bp) ? bp : 0, portfolioValue: isFinite(bp) ? bp : 0,
    currency: acc.buying_power_currency || 'USD', tradingBlocked: String(acc.status || '').toLowerCase() === 'deactivated',
    note: 'Crypto only. Shows your crypto buying power; coins you hold are not valued here. Robinhood has no practice mode, so this is your real account.',
  };
}
module.exports = function ({ BrokerAdapters }) {
  BrokerAdapters.robinhood = {
    id: 'robinhood', name: 'Robinhood', requiredFields: ['apiKey', 'privateKey'],
    supportsAutomatedExecution: false,
    async connect(body) {
      let r;
      try { r = await rhGet(String(body.apiKey).trim(), body.privateKey, '/api/v1/crypto/trading/accounts/'); }
      catch (e) { return { ok: false, status: 400, error: e.message === 'bad key length' ? 'That private key is not the right length. Paste the base64 private key shown once when you created the key pair.' : 'Could not use that private key.' }; }
      if (r.status === 401 || r.status === 403) return { ok: false, status: 401, error: 'Robinhood rejected the API key or signature. Check the key, the private key, and that the key is enabled for your Robinhood Crypto account.' };
      if (!r.ok || !r.body) return { ok: false, status: 502, error: 'Robinhood did not return the account. Try again in a moment.' };
      return { ok: true, credsForStorage: { primary: String(body.apiKey).trim(), secretPlain: String(body.privateKey).trim(), baseUrl: BASE() }, accountSummary: summary(r.body) };
    },
    async fetchAccount(creds) {
      let r;
      try { r = await rhGet(creds.primary, creds.secretPlain, '/api/v1/crypto/trading/accounts/'); } catch (e) { return { ok: false, status: 400, error: 'Could not use the stored private key. Reconnect Robinhood.' }; }
      if (!r.ok || !r.body) return { ok: false, status: r.status === 401 || r.status === 403 ? 401 : 502, error: 'Robinhood did not return the account.' };
      return { ok: true, accountSummary: summary(r.body) };
    },
    async placeTestOrder() {
      return { ok: false, status: 400, error: 'Robinhood has no test or paper order, and VaticTrader will not place a real one as a test. Use the account refresh to check the connection.' };
    },
  };
};
