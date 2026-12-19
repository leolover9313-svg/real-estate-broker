import React, { useEffect, useState } from 'react';
import { isAudioEnabled, setAudioEnabled, subscribeAudio, playClick } from '../utils/audio.js';

// 音樂音效開關：固定放在抽屜「設定」區，不再浮動掛在畫面上。
// 預設關閉，偏好記在 localStorage；想開的人進抽屜開一次即可。
export default function AudioToggle() {
  const [on, setOn] = useState(() => isAudioEnabled());

  useEffect(() => subscribeAudio(setOn), []);

  const toggle = () => {
    const next = !on;
    setAudioEnabled(next);
    setOn(next);
    if (next) playClick(); // 木魚聲確認已開啟
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? '關閉音樂音效' : '開啟音樂音效'}
      title={on ? '音樂音效：開（點一下關閉）' : '音樂音效：關（點一下開啟）'}
      className={`min-h-[44px] w-full rounded-xl border px-3.5 py-2 text-left text-xs font-extrabold transition cursor-pointer flex items-center justify-between gap-3 ${
        on
          ? 'bg-amber-900 text-amber-50 border-amber-950 hover:bg-amber-800'
          : 'bg-white text-stone-800 border-amber-900/10 hover:bg-amber-100/70'
      }`}
    >
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true">{on ? '🎵' : '🔇'}</span>
        <span>音樂音效</span>
      </span>
      <span
        aria-hidden="true"
        className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full px-1 transition ${
          on ? 'justify-end bg-amber-300' : 'justify-start bg-stone-300'
        }`}
      >
        <span className="h-4 w-4 rounded-full bg-white shadow" />
      </span>
      <span className="sr-only">{on ? '目前開啟' : '目前關閉'}</span>
    </button>
  );
}
