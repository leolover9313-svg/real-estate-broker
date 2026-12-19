import React, { useState } from 'react';
import { REALMS, ACHIEVEMENTS, currentRealm, unlockedTitles, getEquippedTitle, equipTitle } from '../utils/titles.js';
import { playTitleUnlock } from '../utils/audio.js';

export default function TitleWallScene({ stats = {} }) {
  const realm = currentRealm(stats);
  const unlocked = unlockedTitles(stats);
  const [equipped, setEquipped] = useState(() => getEquippedTitle(stats));
  const choose = (t) => { equipTitle(t.id); setEquipped(t); playTitleUnlock(); };
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-5">
      <div className="rounded-3xl bg-amber-900 text-amber-50 p-5 text-center">
        <div className="text-4xl">🏯</div>
        <div className="mt-1 text-xl font-black">目前境界：{realm.name}</div>
        <div className="text-sm opacity-80">修練值 {realm.score}{realm.next ? `，距「${realm.next.name}」還差 ${realm.next.need - realm.score}` : '，已登峰造極'}</div>
        <div className="mt-2 inline-block rounded-full bg-amber-50 text-amber-950 px-3 py-1 text-sm font-black">掛載稱號：{equipped.icon} {equipped.name}</div>
      </div>
      <section>
        <h2 className="font-black text-amber-950 mb-2">境界之路</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {REALMS.map(r => {
            const got = realm.score >= r.need;
            return <div key={r.id} className={`rounded-2xl border p-3 text-center ${got ? 'bg-white border-amber-300' : 'bg-stone-100 opacity-50'}`}>
              <div className="font-black">{got ? '🏯' : '🔒'} {r.name}</div><div className="text-xs text-stone-500">{r.desc}</div>
            </div>;
          })}
        </div>
      </section>
      <section>
        <h2 className="font-black text-amber-950 mb-2">成就稱號（點已解鎖的掛載）</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {ACHIEVEMENTS.map(a => {
            const got = a.test(stats);
            const t = unlocked.find(u => u.id === a.id);
            return <button key={a.id} type="button" disabled={!got} onClick={() => t && choose(t)}
              className={`rounded-2xl border p-3 text-left ${got ? 'bg-white border-amber-300 cursor-pointer' : 'bg-stone-100 opacity-50'}`}>
              <div className="font-black">{got ? a.icon : '🔒'} {a.name}</div>
              <div className="text-xs text-stone-500">{a.desc}</div>
              {equipped.id === a.id && <div className="text-xs font-black text-amber-800 mt-1">✓ 掛載中</div>}
            </button>;
          })}
        </div>
      </section>
      <section>
        <h2 className="font-black text-amber-950 mb-2">已解鎖境界稱號（點選掛載）</h2>
        <div className="flex flex-wrap gap-2">
          {unlocked.filter(t => t.kind === '境界').map(t => (
            <button key={t.id} type="button" onClick={() => choose(t)}
              className={`rounded-full px-3 py-1.5 text-sm font-black cursor-pointer ${equipped.id === t.id ? 'bg-amber-900 text-amber-50' : 'bg-white border border-amber-300'}`}>
              {t.icon} {t.name}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
