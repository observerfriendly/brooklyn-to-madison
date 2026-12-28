import { createMap } from './map.js';
import { GoogleTiles } from './google.js';
const $ = i => document.getElementById(i), tx = (e, t) => { if (e.textContent !== t) e.textContent = t }, set = (e, k, v) => { if (e.getAttribute(k) !== v) e.setAttribute(k, v) }, num = n => Math.round(n).toLocaleString('en-US');
/* what this browser remembers: the key you typed, where you were, and how many times it started Google's map this month */
const box = (s, k) => ({ get: () => { try { return s().getItem(k) } catch { return null } }, set: v => { try { v == null ? s().removeItem(k) : s().setItem(k, v) } catch { } } });
const kept = box(() => localStorage, 'btm-google-key'), once = box(() => sessionStorage, 'btm-google-key'), place = box(() => localStorage, 'btm-place'), count = box(() => localStorage, 'btm-loads');
const month = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }).slice(0, 7), loads = () => { const [m, n] = (count.get() || '').split(' '); return m === month() ? +n || 0 : 0 };
const CAP = 900;
const st = { via: 'a', mile: 0, ...(() => { try { return JSON.parse(place.get() || '{}') } catch { return {} } })() }, save = () => place.set(JSON.stringify(st));
const WHY = {
  badkey: 'Google doesn’t know this key. Check that you copied all of it.', site: `This key doesn’t allow this site. In the key’s website restrictions, add ${location.origin}`, api: 'The Map Tiles API isn’t on for this project yet. Turn it on in step 2, wait a few minutes, then try again.', keyapi: 'This key isn’t allowed to use the Map Tiles API. Add it under the key’s API restrictions.',
  billing: 'Google wants billing turned on for this project before it sends 3D tiles.', quota: 'You’ve reached the daily limit set in your Google project. It resets at midnight Pacific time.', offline: 'I couldn’t reach Google. Check your connection, then the website set in the key’s limits.', other: 'Google turned this key down.', stopped: 'Stopped before asking Google, so this one wasn’t counted.' };
let nt = 0; const say = (t, ms) => { tx($('note'), t); clearTimeout(nt); if (ms) nt = setTimeout(() => tx($('note'), ''), ms) };
let data, m, mode = 'all', cur = null, near = null, mile = 0, kind = null, drag = false;
const R = () => data.routes[st.via], part = (l, x) => { let r = l[0]?.[1] || ''; for (const [a, n] of l) if (a <= x) r = n; return r }, cityMile = k => R().cities.find(a => a[0] === k)?.[1] ?? 0;

/* starting a source of tiles */
const google = key => { kind = 'google'; m.coarse = false; tx($('kerr'), ''); say('Asking Google for the map');
  m.source(undefined, new GoogleTiles({ key,
    onRoot: async () => { const n = loads(); if (n >= CAP && !confirm(`This browser has started Google’s map ${n} times this month. Google lists 1,000 free starts a month, then charges your project. Start it anyway?`)) return false; return true }, onStart() { count.set(`${month()} ${loads() + 1}`); meter() },
    onError: (why, more) => { if (why === 'ended') return say('Google stopped sending the map. Reload the page to start it again.'); say(''); tx($('kerr'), WHY[why] || WHY.other); tx($('kmore'), more && (why === 'other') ? `Google says: ${more}` : ''); ask(true) } })); ask(false); credit() };
const sample = () => { kind = 'sample'; m.coarse = true; m.source('sample/tileset.json'); ask(false); say('Open satellite pictures, with no 3D buildings', 6000); credit() };
const ask = on => { $('key').hidden = !on; $('mapui').inert = on; if (on) { $('kin').value = ''; set($('close'), 'hidden', ''); if (kind || !m) $('close').removeAttribute('hidden') } };
const meter = () => tx($('meter'), `Started ${loads()} ${loads() === 1 ? 'time' : 'times'} in this browser this month.`);
const credit = () => { if (kind === 'google') { $('gm').hidden = false; tx($('cr'), m.credits()) } else { $('gm').hidden = true; tx($('cr'), kind === 'sample' ? 'USGS; ESA WorldCover 2021, contains modified Copernicus Sentinel data 2021' : '') } };

/* the panel */
let built = '', town0 = null;
const build = () => { if (built === st.via) return; built = st.via; town0 = null; const r = R(); $('towns').innerHTML = '<button type="button" data-k="*">Whole drive</button>' + r.cities.map(([k]) => `<button type="button" data-k="${k}">${data.cities[k].n}</button>`).join('');
  [...$('slide').querySelectorAll('i')].forEach(e => e.remove()); r.cities.forEach(([, x]) => { const i = document.createElement('i'); i.style.left = `calc(13px + (100% - 26px)*${(x / r.mi).toFixed(4)})`; $('slide').prepend(i) }); $('mile').max = Math.round(r.mi) };
const maps = c => c ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${c.n}, ${c.st}`) : 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + encodeURIComponent('Greenpoint, Brooklyn, NY') + '&destination=' + encodeURIComponent('Capitol Square, Madison, WI') + '&waypoints=' + encodeURIComponent(['Harrisburg, PA', 'Columbus, OH', st.via === 'b' ? 'Chicago, IL' : 'Champaign, IL'].join('|'));
const draw = () => { if (!m) return; build(); const r = R(), cs = r.cities, x = mile, town = mode === 'city' ? cur : mode === 'road' ? near : '*';
  document.querySelectorAll('[data-via]').forEach(b => set(b, 'aria-pressed', String(b.dataset.via === st.via)));
  if (town !== town0) { town0 = town; for (const b of $('towns').children) { const on = b.dataset.k === (town || ''); set(b, 'aria-current', String(on)); if (on) { const p = $('towns'); if (p.scrollWidth > p.clientWidth) p.scrollTo?.({ left: b.offsetLeft - 16, behavior: m.playing ? 'auto' : 'smooth' }); else if (p.scrollHeight > p.clientHeight) p.scrollTo?.({ top: b.offsetTop - p.clientHeight / 2, behavior: 'smooth' }) } } }
  const inp = $('mile'); if (!drag) inp.value = Math.round(x); set(inp, 'aria-valuetext', `Mile ${num(x)} of ${num(r.mi)}`);
  if (mode === 'all') { tx($('h'), 'The whole drive'); tx($('p'), `${num(r.mi)} miles, ${cs.length} cities and ${r.states.length} states. The highest ground is near Somerset, Pennsylvania, about ${num(Math.round(r.top[1] * 3.28084 / 100) * 100)} feet up.`) }
  else if (mode === 'city') { const c = data.cities[cur], [f, to] = c.rd || [0, ''], far = f < 1.5 ? 'a mile' : Math.round(f) + ' miles'; tx($('h'), c.n); tx($('p'), `${c.st}, mile ${num(cityMile(cur))}. ${!c.rd ? (cur === 'bk' ? 'The drive starts here.' : 'The drive ends here.') : f < .6 ? 'The violet line is your road.' : `Your road, the violet line, passes ${far} ${to}.`}`) }
  else { const nx = cs.find(a => a[1] > x + 3), s = part(r.states, x), [no, ti] = part(r.roads, x).split(', '); tx($('h'), near ? data.cities[near].n : ti || no); tx($('p'), `${/streets/.test(no) ? (near ? no : s) : (near || ti ? no + ' in ' : '') + s}, mile ${num(x)} of ${num(r.mi)}, ${num(m.at(x)[2] * 3.28084)} feet up.${nx ? ` ${data.cities[nx[0]].n} is ${num(nx[1] - x)} miles ahead.` : ''}`) }
  tx($('play'), m.playing ? 'Pause' : 'Drive'); const o = $('open'); tx(o, mode === 'city' ? 'Back to the road' : 'See the city'); o.disabled = !(mode === 'city' || mode === 'road' && near); const ix = idx(); $('back').disabled = mode === 'all'; $('next').disabled = ix >= cs.length - 1 && mode !== 'all'; const g = $('gmaps'), c = town && town !== '*' ? data.cities[town] : null; set(g, 'href', maps(c)); tx(g, c ? `${c.n} in Google Maps` : 'Whole route in Google Maps'); st.mile = Math.round(x * 10) / 10 };
const idx = () => { const cs = R().cities; if (mode === 'all') return -1; if (mode === 'city') return cs.findIndex(a => a[0] === cur); let i = -1; cs.forEach((a, j) => { if (a[1] <= mile + 3) i = j }); return i };
const step = d => { const cs = R().cities; let i = idx(); if (mode === 'road' && d < 0 && !(near && Math.abs(cityMile(near) - mile) <= 3)) i++; i += d; if (i < 0) return m.all(); if (i >= cs.length) return; mode === 'city' ? m.open(cs[i][0]) : m.road(cs[i][1]); save() };

(async () => {
  $('site').textContent = location.origin; meter(); $('mykey').onclick = () => { m?.playing && m.play(false); ask(true); scrollTo(0, 0) }; $('close').onclick = () => ask(false); $('kform').onsubmit = e => e.preventDefault();
  try { data = await (await fetch('data/drive.json')).json();
    m = createMap($('map'), data, { ...window.__test, top: () => 78, draco: 'draco/', onPick: id => { if (id === 'hoo') { say('Heart of Ohio Antique Center, by I-70 near Springfield', 4000); m.road(R().hoo) } else if (data.cities[id]) m.open(id) },
      onMile(x, k) { mile = x; near = k; draw() }, onMode(a, k) { mode = a; cur = k; draw() }, onPlay: draw, onLost() { say('The map stopped to save memory. Reload the page to bring it back.') },
      onFrame(p, n) { const e = $('bar'); e.style.transform = `scaleX(${p.toFixed(3)})`; e.style.opacity = p < 1 ? 1 : 0; if (n && kind === 'google') { if ($('note').textContent === 'Asking Google for the map') say(''); } credit() } }) }
  catch (e) { console.error(e); const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })(); return say(gl ? `The 3D map couldn’t start. Reload the page. (${String(e.message || e).slice(0, 90)})` : 'This browser can’t draw 3D (WebGL 2 is off or missing). Open the page in Safari or Chrome.') }
  window.drive = m;
  $('via').innerHTML = [['a', 'Skip Chicago'], ['b', 'Through Chicago']].map(([k, t]) => `<button type="button" data-via="${k}">${t}</button>`).join('');
  document.querySelector('.app').addEventListener('click', e => { if (!e.target.closest('#key')) tx($('note'), '') }, true);
  $('next').onclick = () => step(1); $('back').onclick = () => step(-1); $('play').onclick = () => { m.play(!m.playing); save() };
  $('open').onclick = () => mode === 'city' ? m.road(cityMile(cur)) : near && m.open(near); $('towns').onclick = e => { const b = e.target.closest('[data-k]'); if (b) b.dataset.k === '*' ? m.all() : m.open(b.dataset.k) };
  $('via').onclick = e => { const b = e.target.closest('[data-via]'); if (!b || b.dataset.via === st.via) return; st.via = b.dataset.via; m.setVia(st.via); draw(); save() };
  $('tools').onclick = e => { const k = e.target.closest('[data-m]')?.dataset.m; if (k === 'turn') m.turnBy(45); else if (k === 'tilt') { const c = m._.c; m.tiltBy(c.p > 40 ? -c.p : 62) } else if (k === 'speed') { m.speed = { 1: 3, 3: 10, 10: 1 }[m.speed]; tx(e.target.closest('button'), m.speed + '×'); } else if (k) m.zoom(k === 'in' ? .55 : 1.8) };
  $('mile').addEventListener('pointerdown', () => drag = true); addEventListener('pointerup', () => { if (drag) { drag = false; save() } }); addEventListener('pointercancel', () => drag = false); $('mile').addEventListener('input', e => m.road(+e.target.value, 1)); $('mile').addEventListener('change', save);
  $('kform').onsubmit = e => { e.preventDefault(); const k = $('kin').value.trim(); if (!k) return tx($('kerr'), 'Paste your key first.'); $('kin').value = ''; if ($('keep').checked) { kept.set(k); once.set(null) } else { once.set(k); kept.set(null) } google(k) };
  $('look').onclick = sample;
  $('forget').onclick = () => { kept.set(null); once.set(null); tx($('kerr'), 'The key is gone from this browser.'); if (kind === 'google') sample(); ask(true) };
  new ResizeObserver(() => m.size()).observe($('map')); m.setVia(st.via); m.mile = Math.min(st.mile || 0, R().mi); mile = m.mile; draw(); m.all();
  const k = kept.get() || once.get(); k ? google(k) : sample(); if (!k) ask(true) })();
