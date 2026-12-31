import { createServer } from 'node:http';
import worker from '../dist/server/index.js';
const origin = 'http://127.0.0.1:4173';
createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, origin);
    const response = await worker.fetch(new Request(url, {
      method: incoming.method, headers: incoming.headers,
      ...(incoming.method !== 'GET' && incoming.method !== 'HEAD' ? {body: incoming, duplex: 'half'} : {}),
    }), {});
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    outgoing.writeHead(502).end('Local preview error');
  }
}).listen(4173, '127.0.0.1', () => console.log(origin));
