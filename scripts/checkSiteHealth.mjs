// Daily production check: DNS, HTTPS and certificate age for the public site.
// Why: on 2026-12-27 the GitHub Pages certificate expired because the apex was
// proxied by Cloudflare, which blocked GitHub's DNS check. Nothing warned us.
import { resolve4 } from 'node:dns/promises';
import tls from 'node:tls';
import { pathToFileURL } from 'node:url';

export const APEX = 'donavencrenshaw.com';
export const PAGES_IPS = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];
// GitHub normally renews well before this, so less than 21 days means renewal is stuck.
export const MIN_CERT_DAYS = 21;
const PAGES = [`https://${APEX}/`, `https://www.${APEX}/`, `https://${APEX}/pdfmanager/`];

export function dnsProblem(found) {
  const extra = found.filter((ip) => !PAGES_IPS.includes(ip));
  const missing = PAGES_IPS.filter((ip) => !found.includes(ip));
  if (!extra.length && !missing.length) return null;
  return `${APEX} does not point straight at GitHub Pages (found ${found.join(', ') || 'nothing'}). Set its four A records to "DNS only" in Cloudflare, or GitHub cannot renew the certificate.`;
}

export function certProblem(host, validTo, now = Date.now()) {
  const days = Math.floor((Date.parse(validTo) - now) / 86_400_000);
  if (Number.isFinite(days) && days >= MIN_CERT_DAYS) return null;
  return `${host} certificate has ${days} days left (ends ${validTo}). Renewal is stuck: check repository Settings > Pages.`;
}

function certEnd(host) {
  return new Promise((resolve, reject) => {
    // Validation stays on: an expired or wrong certificate is an error here.
    const socket = tls.connect({ host, port: 443, servername: host, timeout: 15_000 }, () => {
      resolve(socket.getPeerCertificate().valid_to);
      socket.end();
    });
    socket.on('timeout', () => socket.destroy(new Error('timed out')));
    socket.on('error', reject);
  });
}

async function attempt(label, check, tries = 3) {
  for (let n = 1; ; n += 1) {
    try {
      return await check();
    } catch (error) {
      if (n >= tries) return `${label}: ${error.cause?.message ?? error.message}`;
      await new Promise((done) => setTimeout(done, 20_000));
    }
  }
}

async function main() {
  const results = [await attempt('DNS lookup', async () => dnsProblem(await resolve4(APEX)))];
  for (const host of [APEX, `www.${APEX}`]) {
    results.push(await attempt(`${host} certificate`, async () => certProblem(host, await certEnd(host))));
  }
  for (const url of PAGES) {
    results.push(await attempt(url, async () => {
      const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return null;
    }));
  }
  const problems = results.filter(Boolean);
  for (const problem of problems) console.log(`::error::${problem}`);
  if (problems.length) process.exitCode = 1;
  else console.log('Site is up, DNS points at GitHub, and both certificates are healthy.');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
