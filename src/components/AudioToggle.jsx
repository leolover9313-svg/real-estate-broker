import React, { useEffect, useState } from 'react';
import { isAudioEnabled, setAudioEnabled, subscribeAudio, installAudioUnlock, playClick } from '../utils/audio.js';

// 音樂音效開關：預設關閉，偏好記在 localStorage。
// 位置：右下「回頂端」按鈕正上方（手機 bottom-36／桌面 sm:bottom-20），
// 與回頂端同側堆疊，不再放左下遮住頁面按鈕。
export default function AudioToggle() {
  const [on, setOn] = useState(() => isAudioEnabled());

  useEffect(() => {
    installAudioUnlock();
    return subscribeAudio(setOn);
  }, []);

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
      className={`fixed right-4 bottom-36 sm:right-6 sm:bottom-20 z-50 inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-black shadow-lg transition cursor-pointer ${
        on
          ? 'bg-amber-900 text-amber-50 border-amber-950'
          : 'bg-white/95 text-stone-500 border-stone-300'
      }`}
    >
      <span aria-hidden="true">{on ? '🎵' : '🔇'}</span>
      <span>{on ? '音樂開' : '音樂關'}</span>
    </button>
  );
}
