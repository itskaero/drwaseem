// In-memory stand-in for the GitHub Contents API (only what the Worker uses).
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const unb64 = (s) => Buffer.from(s, 'base64').toString('utf8');

export function fakeGitHub() {
  const files = new Map(); // path -> JSON string
  const shas = new Map();
  let forceConflict = 0;
  let version = 0;
  let failAll = false;
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  async function fetchFn(url, init = {}) {
    await new Promise((r) => setTimeout(r, 1));
    if (failAll) return json(500, { message: 'boom' });
    const m = new URL(url).pathname.match(/^\/repos\/[^/]+\/[^/]+\/contents\/(.+)$/);
    if (!m) return json(404, { message: 'Not Found' });
    const path = decodeURIComponent(m[1]);
    const method = (init.method || 'GET').toUpperCase();
    if (method === 'GET') {
      if (!files.has(path)) return json(404, { message: 'Not Found' });
      const content = b64(files.get(path)).replace(/(.{60})/g, '$1\n');
      return json(200, { content, encoding: 'base64', sha: shas.get(path) });
    }
    if (method === 'PUT') {
      const body = JSON.parse(init.body);
      if (forceConflict > 0) { forceConflict--; return json(409, { message: 'conflict' }); }
      const exists = files.has(path);
      if (exists && body.sha !== shas.get(path)) return json(exists && !body.sha ? 422 : 409, { message: 'sha mismatch' });
      if (!exists && body.sha) return json(404, { message: 'Not Found' });
      files.set(path, unb64(body.content));
      shas.set(path, `sha${++version}`);
      return json(exists ? 200 : 201, { content: { sha: shas.get(path) } });
    }
    return json(405, {});
  }
  return {
    fetchFn,
    files,
    failNextPutWithConflict() { forceConflict++; },
    failEverything() { failAll = true; },
  };
}
