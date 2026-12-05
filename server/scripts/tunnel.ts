/**
 * `npm run tunnel` — exposes the local API through ngrok for testing the app
 * on a real phone (any network), and points the app at it.
 *
 * 1. Reads NGROK_URL from server/.env: your ngrok domain (dashboard.ngrok.com >
 *    Domains), e.g. https://my-name.ngrok-free.dev (the https:// is optional).
 * 2. Starts `ngrok http <PORT> --url <NGROK_URL>` (PORT from server/.env, default 4000).
 * 3. Once ngrok reports the tunnel is up, writes NGROK_URL to
 *    client/mobile/.env as EXPO_PUBLIC_API_URL.
 *
 * Run the server separately (`npm run dev`), then restart `npx expo start`
 * so the app picks up the URL. Ctrl+C stops the tunnel.
 */
import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.PORT) || 4000;

// NGROK_URL with or without https://, without a trailing slash.
const domain = (process.env.NGROK_URL ?? '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
if (!domain) {
  console.error(
    'Set NGROK_URL in server/.env to your ngrok domain (dashboard.ngrok.com > Domains),\n' +
      'e.g. NGROK_URL=https://my-name.ngrok-free.dev'
  );
  process.exit(1);
}
const publicUrl = `https://${domain}`;

const appEnvFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'client', 'mobile', '.env');

interface Tunnel {
  public_url: string;
  proto: string;
}

/** Waits until ngrok reports the tunnel; returns its public URL. */
async function waitForUrl(): Promise<string> {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const res = await fetch('http://127.0.0.1:4040/api/tunnels');
      const body = (await res.json()) as { tunnels?: Tunnel[] }; // ngrok's local agent API
      const tunnel = body.tunnels?.find((t) => t.proto === 'https') ?? body.tunnels?.[0];
      if (tunnel) return tunnel.public_url;
    } catch {
      // agent not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('ngrok did not open the tunnel (check NGROK_URL and your authtoken: ngrok config check)');
}

async function setAppApiUrl(url: string) {
  let text = '';
  try {
    text = await readFile(appEnvFile, 'utf8');
  } catch {
    // no .env yet: create it
  }
  const line = `EXPO_PUBLIC_API_URL=${url}`;
  text = /^EXPO_PUBLIC_API_URL=.*$/m.test(text)
    ? text.replace(/^EXPO_PUBLIC_API_URL=.*$/m, line)
    : `${text.trimEnd()}\n${line}\n`.trimStart();
  await writeFile(appEnvFile, text);
}

const args = ['http', String(port), '--url', domain, '--log', 'stdout', '--log-level', 'warn'];
const ngrok = spawn('ngrok', args, { stdio: ['ignore', 'inherit', 'inherit'], shell: process.platform === 'win32' });
ngrok.on('exit', (code) => {
  console.log(`ngrok stopped (exit code ${code ?? 'none'})`);
  process.exit(code ?? 0);
});
const stop = () => ngrok.kill();
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

try {
  const url = (await waitForUrl()).replace(/\/+$/, '');
  if (url !== publicUrl) console.warn(`Warning: ngrok opened ${url}, not NGROK_URL (${publicUrl}).`);
  await setAppApiUrl(publicUrl);
  console.log(`\nAPI is public at ${publicUrl}  ->  forwarding to http://localhost:${port}`);
  console.log(`client/mobile/.env updated: EXPO_PUBLIC_API_URL=${publicUrl}`);
  console.log('Restart `npx expo start` in client/mobile so the app uses it. Ctrl+C to stop.\n');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  stop();
}
