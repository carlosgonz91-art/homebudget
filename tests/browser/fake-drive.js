const D = { files: {}, n: 0, sessions: {}, puts: 0, crash: false };
// ---- fake Drive ----
const live = () => Object.values(D.files).filter(f => !f.trashed);
function driveRoute(ctx) {
  return ctx.route('https://www.googleapis.com/**', async r => {
    const req = r.request(), u = new URL(req.url()), m = req.method(), path = u.pathname;
    const H = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'Location, Range', 'content-type': 'application/json' };
    const J = (o, st) => r.fulfill({ status: st || 200, headers: H, body: JSON.stringify(o) });
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: Object.assign({ 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, H) });
    if (path === '/drive/v3/about') return J({ user: { emailAddress: 'me@x.com' } });
    let mm;
    if (path.startsWith('/upload/session/')) {
      // Google's resumable protocol: pieces with Content-Range, 308 + Range while incomplete, the file only when all bytes are in
      const sid = path.split('/').pop(), ses = D.sessions[sid]; D.puts++;
      if (D.crash) return r.abort('connectionreset');            // the phone lost signal mid-upload: nothing is committed
      const cr = (req.headers()['content-range'] || ''), m1 = cr.match(/bytes (\d+)-(\d+)\/(\d+)/), m2 = cr.match(/bytes \*\/(\d+)/);
      ses.parts = ses.parts || []; ses.got = ses.got || 0;
      const R308 = () => r.fulfill({ status: 308, headers: Object.assign({}, H, ses.got ? { range: 'bytes=0-' + (ses.got - 1) } : {}), body: '' });
      const finish = () => { let f = ses.id ? D.files[ses.id] : null; const body = Buffer.concat(ses.parts);
        if (!f) { const id = 'F' + (++D.n); f = D.files[id] = Object.assign({ id, trashed: false, revisions: 0 }, ses.meta); } else if (ses.meta && ses.meta.name) f.name = ses.meta.name;
        f.content = body.toString('utf8'); f.size = body.length; f.revisions++; f.modifiedTime = new Date().toISOString(); ses.done = f.id;
        return J({ id: f.id, size: String(f.size), modifiedTime: f.modifiedTime }); };
      if (m2 && !m1) { const total = +m2[1]; if (ses.done) return J({ id: ses.done, size: String(total) }); return ses.got === total && total > 0 ? finish() : R308(); }
      if (!m1) { ses.parts = [req.postDataBuffer() || Buffer.alloc(0)]; ses.got = ses.parts[0].length; return finish(); }
      const a = +m1[1], total = +m1[3];
      if (a === ses.got) { const buf = req.postDataBuffer() || Buffer.alloc(0); ses.parts.push(buf); ses.got += buf.length; }
      return ses.got >= total ? finish() : R308();
    }
    if ((mm = path.match(/^\/upload\/drive\/v3\/files(?:\/([^/]+))?$/))) {
      const id = mm[1] || null; if (id && (!D.files[id] || D.files[id].trashed)) return J({ error: { message: 'File not found' } }, 404);
      if (u.searchParams.get('uploadType') === 'multipart') { const body = req.postData() || ''; const parts = body.split(/--hb[a-z0-9]+/); const meta = JSON.parse(parts[1].split('\r\n\r\n')[1].trim()); const content = parts[2].split('\r\n\r\n').slice(1).join('\r\n\r\n').replace(/\r\n$/, ''); const nid = 'F' + (++D.n); D.files[nid] = Object.assign({ id: nid, trashed: false, content, size: content.length, modifiedTime: new Date().toISOString() }, meta); return J({ id: nid, name: meta.name }); }
      const sid = 'S' + (++D.n); D.sessions[sid] = { id, meta: JSON.parse(req.postData() || '{}') };
      return r.fulfill({ status: 200, headers: Object.assign({}, H, { location: 'https://www.googleapis.com/upload/session/' + sid }), body: '' });
    }
    if ((mm = path.match(/^\/drive\/v3\/files\/([^/]+)$/))) {
      const f = D.files[mm[1]]; if (!f) return J({ error: { message: 'File not found' } }, 404);
      if (m === 'DELETE') { delete D.files[mm[1]]; return r.fulfill({ status: 204, headers: H, body: '' }); }
      if (u.searchParams.get('alt') === 'media') return r.fulfill({ status: 200, headers: H, body: f.content || '' });
      if (m === 'PATCH') { const ap = u.searchParams.get('addParents'), rp = u.searchParams.get('removeParents'); f.parents = f.parents || []; if (rp) f.parents = f.parents.filter(x => !rp.split(',').includes(x)); if (ap) f.parents.push(ap); try { Object.assign(f, JSON.parse(req.postData() || '{}')); } catch (e) {} D.patches = (D.patches || 0) + 1; }
      return J({ id: f.id, name: f.name, trashed: !!f.trashed, size: f.size, modifiedTime: f.modifiedTime, parents: f.parents || [] });
    }
    if (path === '/drive/v3/files' && m === 'POST') { const meta = JSON.parse(req.postData() || '{}'), id = 'F' + (++D.n); D.files[id] = Object.assign({ id, trashed: false, modifiedTime: new Date().toISOString() }, meta); return J({ id, name: meta.name }); }
    if (/^\/drive\/v3\/files\/[^/]+\/permissions$/.test(path)) return J({ permissions: [] });
    if (path === '/drive/v3/files' && m === 'GET') {
      const q = u.searchParams.get('q') || ''; const v = (q.match(/value='([^']*)'/) || [])[1]; let L;
      const inP = q.match(/'([^']+)' in parents/);
      if (q.startsWith('sharedWithMe')) L = [];
      else if (inP) L = live().filter(f => (f.parents || (inP[1] === 'root' && f.mimeType ? ['root'] : [])).includes(inP[1]) && (!q.includes("mimeType='application/vnd.google-apps.folder'") || f.mimeType === 'application/vnd.google-apps.folder'));
      else if (/^trashed=false and name contains '([^']+)'$/.test(q)) { const nm = q.match(/name contains '([^']+)'/)[1]; L = live().filter(f => (f.name || '').includes(nm)); }
      else if (q.includes("name contains 'homebudget-profile'")) L = live().filter(f => f.mimeType !== 'application/vnd.google-apps.folder' && ((f.appProperties && (f.appProperties.hbBackup || f.appProperties.hbCopy)) || /homebudget-profile|HomeBudget backup/.test(f.name || '')));
      else L = live().filter(f => f.appProperties && f.appProperties.hbBackup && (q.includes("value!=''") || f.appProperties.hbBackup === v));
      L.sort((a, b) => (b.modifiedTime || '').localeCompare(a.modifiedTime || ''));
      return J({ files: L.map(f => ({ id: f.id, name: f.name, modifiedTime: f.modifiedTime || new Date().toISOString(), size: f.size, appProperties: f.appProperties, parents: f.parents })) });
    }
    return J({ error: { message: 'unhandled ' + m + ' ' + path } }, 404);
  });
}
const TOK = () => JSON.stringify({ t: 'TOK', exp: Date.now() + 36e5, sc: 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive.file' });


module.exports={D,live,driveRoute,TOK};
