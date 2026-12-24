// Pont entre la page et l'iPhone : stockage, partage de fichiers, rappels, serveur IA.
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { LocalNotifications } from '@capacitor/local-notifications';

const DATA = 'cap-epargne-v1', AI = 'cap-epargne-ai';
let ai = { url: '', key: '', ok: false }, chain = Promise.resolve();
const readyAi = Preferences.get({ key: AI }).then(r => { if (r.value) ai = { ...ai, ...JSON.parse(r.value) }; }).catch(() => {});
const idOf = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2147483647; };

if (!Capacitor.isNativePlatform()) {
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}

window.capNative = {
  async load() { await readyAi; return (await Preferences.get({ key: DATA })).value || '{}'; },
  // écritures à la file, pour que la plus récente gagne toujours
  save(json) { const p = chain.then(() => Preferences.set({ key: DATA, value: json })); chain = p.catch(() => {}); return p; },
  clear() { const p = chain.then(() => Preferences.remove({ key: DATA })); chain = p.catch(() => {}); return p; },
  ai: () => ({ ...ai }),
  setAi(v) { ai = v; Preferences.set({ key: AI, value: JSON.stringify(v) }); },
  async share(name, data) {
    if (!Capacitor.isNativePlatform()) { // app installée depuis Safari
      const file = new File([data], name, { type: name.endsWith('.json') ? 'application/json' : 'text/csv' });
      if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); return;
    }
    const f = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ files: [f.uri] });
  },
  // rappel local à 9 h le jour du bilan ; une date vide annule le rappel
  async remind(id, title, date) {
    if (!Capacitor.isNativePlatform()) return;
    const n = idOf(id);
    await LocalNotifications.cancel({ notifications: [{ id: n }] });
    const at = date && new Date(date + 'T09:00:00');
    if (!at || at <= new Date()) return;
    if ((await LocalNotifications.requestPermissions()).display !== 'granted') return;
    await LocalNotifications.schedule({ notifications: [{ id: n, title: 'Bilan de décision', body: title, schedule: { at } }] });
  },
  async ask(prompt, web, signal) {
    if (!ai.url || !ai.key) throw { code: 'no_server' };
    const r = await fetch(ai.url, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-app-code': ai.key }, body: JSON.stringify({ prompt, web: !!web }) });
    if (r.status === 401) throw { code: 'bad_key' };
    if (r.status === 429) throw { code: 'rate_limited' };
    if (!r.ok) throw { code: 'upstream_error' };
    const j = await r.json();
    if (j.refused) throw { code: 'refused' };
    return j;
  },
};
