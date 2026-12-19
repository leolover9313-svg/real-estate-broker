// 稱號系統：境界 + 成就，全部用既有資料推算，不改舊資料結構。
// 掛載稱號存 localStorage qbro-equipped-title。
export const REALMS = [
  { id:'rookie', name:'菜鳥', need:0, desc:'初入私塾' },
  { id:'outer', name:'外門弟子', need:30, desc:'累計修練 30' },
  { id:'inner', name:'內門弟子', need:150, desc:'累計修練 150' },
  { id:'direct', name:'親傳弟子', need:400, desc:'累計修練 400' },
  { id:'deacon', name:'執事', need:900, desc:'累計修練 900' },
  { id:'elder', name:'長老', need:1800, desc:'累計修練 1800' },
  { id:'master', name:'宗師', need:3500, desc:'累計修練 3500' },
];
// stats: {checkInTotal, streak, answered, wrongCount, lectureDone, lectureTotal, essayDrafts, abacusUses}
export function cultivationScore(s={}) {
  return (s.checkInTotal||0)*10 + (s.answered||0)*2 + (s.lectureDone||0)*20 + (s.essayDrafts||0)*15 + (s.abacusUses||0)*2;
}
export function currentRealm(s={}) {
  const score = cultivationScore(s);
  let cur = REALMS[0], next = null;
  for (const r of REALMS) { if (score >= r.need) cur = r; else { next = r; break; } }
  return { ...cur, score, next };
}
export const ACHIEVEMENTS = [
  { id:'morning30', name:'晨練狂人', icon:'🌅', desc:'連續簽到 30 天', test:s=>(s.streak||0)>=30 },
  { id:'morning7', name:'晨練新秀', icon:'🐣', desc:'連續簽到 7 天', test:s=>(s.streak||0)>=7 },
  { id:'revenge', name:'雪恥俠客', icon:'⚔️', desc:'答題滿 50 且錯題清零', test:s=>(s.answered||0)>=50 && (s.wrongCount||0)===0 },
  { id:'library', name:'藏經閣主', icon:'📚', desc:'講義全部讀完', test:s=>(s.lectureTotal||0)>0 && (s.lectureDone||0)>=(s.lectureTotal||0) },
  { id:'reader', name:'勤讀弟子', icon:'📖', desc:'講義讀完 10 章', test:s=>(s.lectureDone||0)>=10 },
  { id:'essay', name:'翰林學士', icon:'🖋️', desc:'申論草稿 5 篇', test:s=>(s.essayDrafts||0)>=5 },
  { id:'abacus', name:'神算子', icon:'🧮', desc:'神算錢莊使用 20 次', test:s=>(s.abacusUses||0)>=20 },
  { id:'quiz100', name:'演武百戰', icon:'🥋', desc:'累計答題 100 題', test:s=>(s.answered||0)>=100 },
  { id:'quiz500', name:'題海宗師', icon:'🏆', desc:'累計答題 500 題', test:s=>(s.answered||0)>=500 },
];
export function unlockedTitles(s={}) {
  const realm = currentRealm(s);
  const realms = REALMS.filter(r=>realm.score>=r.need).map(r=>({id:'realm-'+r.id,name:r.name,icon:'🏯',desc:r.desc,kind:'境界'}));
  const ach = ACHIEVEMENTS.filter(a=>a.test(s)).map(a=>({...a,kind:'成就'}));
  return [...realms, ...ach];
}
const KEY='qbro-equipped-title';
export function getEquippedTitle(s={}) {
  try { const id=localStorage.getItem(KEY); const found=unlockedTitles(s).find(t=>t.id===id); if(found) return found; } catch {}
  const realm=currentRealm(s); return {id:'realm-'+realm.id,name:realm.name,icon:'🏯',kind:'境界'};
}
export function equipTitle(id){ try{ localStorage.setItem(KEY,id); }catch{} }
export function collectStats(workspace={}, checkInStats={}) {
  let lectureDone=0; try{ const d=JSON.parse(localStorage.getItem('lecture-progress-v2')||'{}'); lectureDone=Object.values(d.done||d||{}).filter(Boolean).length; }catch{}
  let essayDrafts=0; try{ essayDrafts=Object.keys(JSON.parse(localStorage.getItem('qbro_essay_drafts_v1')||'{}')).length; }catch{}
  return {
    checkInTotal: checkInStats.totalDays||workspace.checkInDates?.length||0,
    streak: checkInStats.streakDays||0,
    answered: Object.keys(workspace.selectedAnswers||{}).length,
    wrongCount: Object.keys(workspace.wrongRecords||{}).length,
    lectureDone, lectureTotal:47, essayDrafts, abacusUses:0,
  };
}
