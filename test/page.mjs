// Opens a page in headless Chromium, waits for it to write its results in #OUT, and prints them. Exits 1
// unless they end in OK and the page threw nothing.    node page.mjs <url> <new profile folder>
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';

const [url, profile] = process.argv.slice(2), SECONDS = 110;
const sleep = ms => new Promise(done => setTimeout(done, ms));
const flags = ['--headless', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,720', `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'];

async function launch() {
  for (const name of ['google-chrome-stable', 'chromium']) {
    const browser = spawn(name, flags, { stdio: 'ignore' });
    if (await new Promise(done => { browser.once('spawn', () => done(true)); browser.once('error', () => done(false)); })) return browser;
  }
  throw new Error('neither google-chrome-stable nor chromium is on PATH');
}

const browser = await launch(), threw = [];
let out;
try {
  let tab;
  for (let tries = 0; !tab; tries++) {
    if (tries > 100) throw new Error('the browser did not start');
    await sleep(100);
    try {
      const port = readFileSync(`${profile}/DevToolsActivePort`, 'utf8').split('\n')[0];
      tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(({ type }) => type === 'page');
    } catch {}                                            // not up yet
  }
  const socket = new WebSocket(tab.webSocketDebuggerUrl), waiting = new Map();
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  socket.onmessage = ({ data }) => {
    const { id, result, method, params } = JSON.parse(data);
    if (id) waiting.get(id)?.(result);
    else if (method === 'Runtime.exceptionThrown') threw.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
  };
  let last = 0;
  const send = (method, params = {}) => new Promise(done => { waiting.set(++last, done); socket.send(JSON.stringify({ id: last, method, params })); });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url });
  for (const until = Date.now() + SECONDS * 1000; !out && Date.now() < until;) {
    await sleep(200);
    out = (await send('Runtime.evaluate', { expression: 'document.getElementById("OUT")?.textContent' })).result?.value;
  }
  socket.close();
} finally {
  browser.kill();
  await once(browser, 'exit');
}
for (const error of threw) console.log('THREW ', error);
console.log(out ?? `No results after ${SECONDS} seconds`);
process.exit(out?.trimEnd().endsWith('OK') && !threw.length ? 0 : 1);
