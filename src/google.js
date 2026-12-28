// Google's Photorealistic 3D Tiles: one root request per visit, reused until it runs out. Nothing is stored.
import { GoogleCloudAuthPlugin } from '3d-tiles-renderer/core/plugins';
export const ROOT = 'https://tile.googleapis.com/v1/3dtiles/root.json', LIFE = 170 * 6e4;
const session = j => { const find = t => { const u = t?.content?.uri || t?.content?.url, s = u && new URL(u, ROOT).searchParams.get('session'); if (s) return s; for (const c of t?.children || []) { const r = find(c); if (r) return r } return null }; return find(j.root) };
const wait = ms => new Promise(r => setTimeout(r, ms));
export class GoogleTiles extends GoogleCloudAuthPlugin {
  /** key: the visitor's own. onRoot: told before each request Google counts; may refuse. onError: told what went wrong. */
  constructor({ key, onRoot, onStart, onError, now = () => Date.now() }) { super({ apiToken: key, autoRefreshToken: false }); Object.assign(this, { key, onRoot, onStart, onError, now, token: null, at: -1e12, busy: null, dead: null, refused: 0 }) }
  async root(opt) {
    if (this.dead) throw this.dead;
    if (!await this.onRoot?.()) throw this.fail('stopped');
    this.at = this.now(); let r; try { r = await fetch(`${ROOT}?key=${encodeURIComponent(this.key)}`, opt) } catch (e) { if (opt?.signal?.aborted) throw e; throw this.fail('offline') }
    if (!r.ok) { let b = null; try { b = (await r.json()).error } catch { } throw this.fail(r.status === 429 ? 'quota' : reason(b), b?.message) }
    this.onStart?.(); const j = await r.json(); this.token = session(j); return j }
  fail(why, more) { this.dead = Object.assign(Error('Google tiles: ' + why), { why }); this.onError?.(why, more); return this.dead }
  async fetchData(url, opt) {
    const u = new URL(url, ROOT); if (u.host !== 'tile.googleapis.com') return fetch(url, opt);
    if (u.pathname.endsWith('/root.json')) return this.root(opt);
    if (this.dead) throw this.dead;
    for (let i = 0; ; i++) {
      u.searchParams.set('key', this.key); if (this.token) u.searchParams.set('session', this.token);
      const sent = this.token, r = await fetch(u, opt);
      if (r.ok) return r;
      if (r.status === 429 || r.status >= 500) { if (i > 3) return r; await wait(600 * 2 ** i + Math.random() * 400); continue }
      // a session lasts about three hours; ask for a new one only when it is really old, and only once for all waiting tiles
      if (this.token !== sent && i < 2) continue;
      if (i < 2 && this.now() - this.at > LIFE) { this.busy ||= this.root({}).finally(() => { this.busy = null }); await this.busy; continue }
      if (r.status < 404 && ++this.refused === 12) this.onError?.('ended'); return r } }
}
export const reason = e => { const s = JSON.stringify(e?.details || '') + ' ' + (e?.message || '') + ' ' + (e?.status || ''); return /API_KEY_INVALID|not valid/i.test(s) ? 'badkey' : /REFERRER|referer/i.test(s) ? 'site' : /BILLING/i.test(s) ? 'billing' : /SERVICE_DISABLED|has not been used|is disabled/i.test(s) ? 'api' : /SERVICE_BLOCKED|are blocked/i.test(s) ? 'keyapi' : /RESOURCE_EXHAUSTED|quota/i.test(s) ? 'quota' : 'other' };
