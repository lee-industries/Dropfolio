import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const admin = resolve(root, '.local-admin/server.mjs');
const withAdmin = existsSync(admin) && !process.env.VERCEL && !process.env.CI;
const children = [];
let stopping = false;
let exitCode = 0;
let timer;
function signalGroup(child, signal) {
  if (!child.pid) return;
  try {
    if (process.platform === 'win32') child.kill(signal);
    else process.kill(-child.pid, signal);
  } catch (error) { if (error.code !== 'ESRCH') console.error(error.message); }
}
function finish() {
  if (!stopping || children.some(child => !child.finished)) return;
  clearTimeout(timer);
  // Clean up any remaining workers in the child process groups.
  for (const child of children) signalGroup(child, 'SIGKILL');
  process.exitCode = exitCode;
}
function stop(code = 0) {
  if (stopping) {
    for (const child of children) signalGroup(child, 'SIGKILL');
    return;
  }
  stopping = true;
  exitCode = code;
  console.log('\nStopping local services…');
  for (const child of children) signalGroup(child, 'SIGTERM');
  timer = setTimeout(() => {
    for (const child of children) signalGroup(child, 'SIGKILL');
  }, 5000);
  finish();
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
process.on('SIGHUP', () => stop(0));

async function checkPort(port, host) {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  await new Promise(resolve => server.close(resolve));
}
function start(name, args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit', detached: process.platform !== 'win32' });
  children.push(child);
  child.on('error', error => { console.error(`${name}: ${error.message}`); child.finished = true; stop(1); finish(); });
  child.on('close', (code, signal) => {
    child.finished = true;
    if (!stopping) {
      console.error(`${name} stopped${signal ? ` (${signal})` : ` (exit ${code})`}; stopping all local services.`);
      stop(code || 1);
    }
    finish();
  });
}
try {
  await checkPort(3001, 'localhost');
  if (withAdmin) await checkPort(3002, '127.0.0.1');
  if (!stopping) {
    console.log('Storefront: http://localhost:3001');
    if (withAdmin) console.log('Local admin: http://127.0.0.1:3002 · Ctrl+C stops both');
    else console.log('Starting storefront only (local admin is absent or disabled in this environment).');
    start('Storefront', [resolve(root, 'node_modules/next/dist/bin/next'), 'dev', '--hostname', 'localhost', '--port', '3001']);
    if (withAdmin) start('Local admin', [admin]);
  }
} catch (error) {
  console.error(`Cannot start local services: ${error.message}. Stop the existing process on ports 3001/3002 and retry.`);
  process.exitCode = 1;
}
