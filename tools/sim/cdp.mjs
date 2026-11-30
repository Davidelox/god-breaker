// Mini cliente CDP: node cdp.mjs <script.js> [url]  -> evalúa script en la página (awaitPromise) e imprime el resultado JSON
import fs from 'node:fs';
const port = Number(process.env.CDP_PORT ?? 9333);
export async function connect(url, patches = []) {
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(patches.length ? 'about:blank' : url)}`, { method: 'PUT' })).json();
  const ws = new WebSocket(tabs.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pending = new Map(); const logs = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    else if (m.method === 'Fetch.requestPaused') {
      (async () => {
        const rq = m.params;
        try {
          let text = await (await fetch(rq.request.url)).text();
          for (const p of patches) if (rq.request.url.includes(p.file)) { if (!text.includes(p.find)) logs.push('PATCH-MISS: ' + p.find); text = text.split(p.find).join(p.replace); }
          await send('Fetch.fulfillRequest', { requestId: rq.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }, { name: 'Cache-Control', value: 'no-store' }], body: Buffer.from(text).toString('base64') });
        } catch (e) { logs.push('FETCHERR ' + e.message); await send('Fetch.continueRequest', { requestId: rq.requestId }); }
      })();
    }
    else if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    else if (m.method === 'Runtime.exceptionThrown') logs.push('EXC: ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text));
  });
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable');
  await send('Page.enable');
  if (patches.length) {
    const files = [...new Set(patches.map((p) => p.file))];
    await send('Fetch.enable', { patterns: files.map((f) => ({ urlPattern: `*${f}*`, requestStage: 'Request' })) });
    await send('Page.navigate', { url });
  }
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout: 600000 });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? JSON.stringify(r.result.exceptionDetails).slice(0, 800));
    return r.result?.result?.value;
  };
  return { send, evalJs, logs, close: () => { ws.close(); fetch(`http://127.0.0.1:${port}/json/close/${tabs.id}`).catch(() => {}); } };
}
