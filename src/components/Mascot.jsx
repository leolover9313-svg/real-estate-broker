import React, { useState } from 'react';

// ============================================================
// 吉祥物元件（v3 批次 B）— 不新增圖片，裁切既有 /mascot.webp
// ------------------------------------------------------------
// /mascot.webp 是一張四姿勢拼圖（1408×1760）：
//   左上＝伸展（簽到）   右上＝跳起來慶祝
//   左下＝托腮思考       右下＝睡覺（累了）
//   最下面一排是小圖示與色票，裁切時要避開（所以下半部只取到約 82% 高）。
// 本元件用 CSS background-position + background-size 把單一姿勢裁出來，
// 不用改圖、不用再產圖。裁切範圍以「整張圖的百分比」定義在 POSES，
// 若之後換圖，先確認新圖版面相同，再微調這裡的 x/y/w/h。
//
// 用法範例：
//   import Mascot from './components/Mascot.jsx';   // App.jsx 裡
//   import Mascot from './Mascot.jsx';              // components/ 裡的檔案
//
//   <Mascot pose="checkin" className="w-20" />                 簽到
//   <Mascot pose="celebrate" className="w-28" message="太棒了！" />  答對／結算／完成
//   <Mascot pose="thinking" className="w-24" />                答錯／空狀態／想一想
//   <Mascot pose="tired" className="w-28" message="先休息一下" />    累了／今日額度用完
//
// 別名（語意比較好讀，效果相同）：
//   correct / complete → celebrate；wrong / empty → thinking；rest → tired
//
// 注意：寬度由 className 控制（w-16、w-24…），高度依姿勢比例自動算，
// 不要另外加 h-*，否則裁切會變形。圖載入失敗時自動隱藏，不留破圖。
// ============================================================

// x/y/w/h 皆為整張圖的比例（0~1）。aspect = 裁切區寬高比（以原圖 1408×1760 換算）
const POSES = {
  checkin: { x: 0.02, y: 0.005, w: 0.46, h: 0.475, label: '伸展簽到' },
  celebrate: { x: 0.52, y: 0.005, w: 0.46, h: 0.475, label: '跳起來慶祝' },
  thinking: { x: 0.02, y: 0.5, w: 0.46, h: 0.32, label: '托腮思考' },
  tired: { x: 0.52, y: 0.5, w: 0.46, h: 0.32, label: '睡覺休息' },
};

const ALIASES = {
  stretch: 'checkin',
  correct: 'celebrate',
  complete: 'celebrate',
  wrong: 'thinking',
  empty: 'thinking',
  rest: 'tired',
};

const IMG_W = 1408;
const IMG_H = 1760;

export default function Mascot({
  pose = 'checkin',
  message = '',
  className = 'w-24',
  animate = true,
  rounded = true,
}) {
  const [broken, setBroken] = useState(false);
  const key = POSES[pose] ? pose : ALIASES[pose] || 'checkin';
  const crop = POSES[key];

  if (broken) return null;

  // background-size / position 百分比公式：
  // size = 100/裁切比例；position = 起點/(1-裁切比例)
  const sizeX = 100 / crop.w;
  const sizeY = 100 / crop.h;
  const posX = (crop.x / (1 - crop.w)) * 100;
  const posY = (crop.y / (1 - crop.h)) * 100;
  const aspect = (crop.w * IMG_W) / (crop.h * IMG_H);

  const bounce = animate && key === 'celebrate' ? 'animate-bounce' : '';

  return (
    <div className={`inline-flex flex-col items-center gap-1.5 ${className}`}>
      {/* 隱藏的探測圖：只用來偵測 /mascot.webp 是否載入失敗，失敗就整組隱藏 */}
      <img
        src="/mascot.webp"
        alt=""
        aria-hidden="true"
        className="hidden"
        onError={() => setBroken(true)}
      />
      <div
        role="img"
        aria-label={`菜鳥私塾吉祥物（${crop.label}）`}
        className={`w-full shrink-0 bg-[#fffdf7] ${rounded ? 'rounded-2xl' : ''} ${bounce}`}
        style={{
          aspectRatio: String(aspect),
          backgroundImage: 'url(/mascot.webp)',
          backgroundSize: `${sizeX}% ${sizeY}%`,
          backgroundPosition: `${posX}% ${posY}%`,
          backgroundRepeat: 'no-repeat',
        }}
      />
      {message && (
        <p className="rounded-2xl border border-amber-900/15 bg-white px-3 py-1.5 text-center text-xs font-bold leading-5 text-amber-950">
          {message}
        </p>
      )}
    </div>
  );
}
