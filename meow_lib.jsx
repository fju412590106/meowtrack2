/* lib.jsx — Meow Track shared helpers, icons, primitives, AI */
const { useState, useEffect, useRef, useCallback, useMemo } = React;

/* ============================================================
   Constants
   ============================================================ */
const MACROS = [
  { key: "carbs",   label: "Carbs",   color: "var(--carbs)",   emoji: "🍞", kcal: 4 },
  { key: "protein", label: "Protein", color: "var(--protein)", emoji: "🥩", kcal: 4 },
  { key: "fat",     label: "Fat",     color: "var(--fat)",     emoji: "🧀", kcal: 9 },
];

const DEFAULT_PROFILE = {
  name: "Alex",
  sex: "female",
  age: 29,
  height: 170,        // cm
  weight: 68,         // kg
  goalWeight: 56.5,   // kg
  startWeight: 68,
  activity: 1.55,
  goalType: "lose",   // lose | maintain | gain
  pace: 0.75,         // kg/week
  months: 4,
  units: "metric",    // metric | imperial
  startDate: "2026-06-04",
  targetDate: "2026-10-02",
  appleHealth: false,
};

const DEFAULT_GOALS = {
  calories: 1581, carbs: 119, protein: 158, fat: 53, water: 2000,
  bmr: 1496, tdee: 2319,
  // soft daily ceilings used for AI / flag analysis
  sugar: 36, sodium: 2300, cholesterol: 300, // g, mg, mg
};

/* macro split percentages used in onboarding plan */
const MACRO_SPLITS = {
  balanced:    { carbs: 30, protein: 40, fat: 30, label: "Balanced" },
  highprotein: { carbs: 25, protein: 45, fat: 30, label: "High protein" },
  lowcarb:     { carbs: 20, protein: 40, fat: 40, label: "Low carb" },
  endurance:   { carbs: 50, protein: 25, fat: 25, label: "Endurance" },
};

/* sample food database */
const FOOD_DB = [
  { name: "Grilled Chicken Breast", emoji: "🍗", serving: "100 g", cal: 165, carbs: 0, protein: 31, fat: 3.6, sugar: 0, sodium: 74, chol: 85 },
  { name: "Brown Rice (cooked)", emoji: "🍚", serving: "100 g", cal: 112, carbs: 24, protein: 2.6, fat: 0.9, sugar: 0.4, sodium: 5, chol: 0 },
  { name: "Banana", emoji: "🍌", serving: "1 medium", cal: 105, carbs: 27, protein: 1.3, fat: 0.4, sugar: 14, sodium: 1, chol: 0 },
  { name: "Greek Yogurt, plain", emoji: "🥛", serving: "170 g", cal: 100, carbs: 6, protein: 17, fat: 0.7, sugar: 6, sodium: 65, chol: 10 },
  { name: "Avocado", emoji: "🥑", serving: "½ fruit", cal: 160, carbs: 8.5, protein: 2, fat: 14.7, sugar: 0.7, sodium: 7, chol: 0 },
  { name: "Egg, large", emoji: "🥚", serving: "1 egg", cal: 78, carbs: 0.6, protein: 6.3, fat: 5.3, sugar: 0.6, sodium: 62, chol: 186 },
  { name: "Salmon, baked", emoji: "🐟", serving: "100 g", cal: 206, carbs: 0, protein: 22, fat: 13, sugar: 0, sodium: 61, chol: 63 },
  { name: "Oatmeal (cooked)", emoji: "🥣", serving: "1 cup", cal: 154, carbs: 27, protein: 6, fat: 3, sugar: 1, sodium: 9, chol: 0 },
  { name: "Almonds", emoji: "🌰", serving: "28 g", cal: 164, carbs: 6, protein: 6, fat: 14, sugar: 1.2, sodium: 0, chol: 0 },
  { name: "Sweet Potato, baked", emoji: "🍠", serving: "1 medium", cal: 112, carbs: 26, protein: 2, fat: 0.1, sugar: 5.4, sodium: 72, chol: 0 },
  { name: "Whole Milk", emoji: "🥛", serving: "250 ml", cal: 149, carbs: 12, protein: 8, fat: 8, sugar: 12, sodium: 105, chol: 24 },
  { name: "Bubble Milk Tea", emoji: "🧋", serving: "500 ml", cal: 320, carbs: 56, protein: 4, fat: 8, sugar: 38, sodium: 110, chol: 12 },
  { name: "Instant Ramen", emoji: "🍜", serving: "1 pack", cal: 380, carbs: 52, protein: 8, fat: 14, sugar: 3, sodium: 1820, chol: 0 },
  { name: "Caesar Salad", emoji: "🥗", serving: "1 bowl", cal: 240, carbs: 10, protein: 9, fat: 19, sugar: 3, sodium: 580, chol: 25 },
  { name: "Protein Bar", emoji: "🍫", serving: "1 bar", cal: 210, carbs: 22, protein: 20, fat: 7, sugar: 5, sodium: 200, chol: 5 },
];

/* sample barcode products */
const BARCODE_DB = [
  { code: "8 850999 320014", name: "Protein Milk Tea", emoji: "🥤", serving: "350 ml", cal: 175, carbs: 17.5, protein: 22, fat: 3.5, sugar: 9, sodium: 130, chol: 8, ingredients: ["Skim milk", "Whey protein isolate", "Black tea extract", "Cane sugar", "Stevia"] },
  { code: "4 901234 567890", name: "Greek Yogurt Cup", emoji: "🥛", serving: "150 g", cal: 90, carbs: 5, protein: 15, fat: 0.5, sugar: 5, sodium: 60, chol: 8, ingredients: ["Cultured pasteurized milk", "Live active cultures", "Pectin"] },
  { code: "0 049000 028911", name: "Sparkling Water", emoji: "🫧", serving: "330 ml", cal: 0, carbs: 0, protein: 0, fat: 0, sugar: 0, sodium: 10, chol: 0, ingredients: ["Carbonated water", "Natural flavor"] },
];

/* ============================================================
   Storage
   ============================================================ */
const LS = {
  get(k, f) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch { return f; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
function usePersisted(key, initial) {
  const [val, setVal] = useState(() => LS.get(key, initial));
  useEffect(() => { LS.set(key, val); }, [key, val]);
  return [val, setVal];
}

/* ============================================================
   Math / units
   ============================================================ */
const round = (n) => Math.round(n || 0);
const round1 = (n) => Math.round((n || 0) * 10) / 10;
const clampPct = (v, g) => g > 0 ? Math.min(100, (v / g) * 100) : 0;
const fmt = (n) => round(n).toLocaleString();

function kgToLb(kg) { return kg * 2.2046226; }
function lbToKg(lb) { return lb / 2.2046226; }
function cmToFtIn(cm) { const t = cm / 2.54; const ft = Math.floor(t / 12); return { ft, in: Math.round(t - ft * 12) }; }
function mlToOz(ml) { return ml / 29.5735; }

function dispWeight(kg, units, dp = 1) {
  if (units === "imperial") return round1(kgToLb(kg)).toFixed(dp === 0 ? 0 : 1);
  return round1(kg).toFixed(1);
}
const wUnit = (u) => u === "imperial" ? "lb" : "kg";
function dispVol(ml, units) { return units === "imperial" ? round(mlToOz(ml)) : round(ml); }
const vUnit = (u) => u === "imperial" ? "oz" : "ml";

function sumMeals(meals) {
  return (meals || []).reduce((a, m) => ({
    cal: a.cal + (+m.cal || 0), carbs: a.carbs + (+m.carbs || 0),
    protein: a.protein + (+m.protein || 0), fat: a.fat + (+m.fat || 0),
    sugar: a.sugar + (+m.sugar || 0), sodium: a.sodium + (+m.sodium || 0), chol: a.chol + (+m.chol || 0),
  }), { cal: 0, carbs: 0, protein: 0, fat: 0, sugar: 0, sodium: 0, chol: 0 });
}

/* ============================================================
   Dates
   ============================================================ */
const DAY_MS = 86400000;
function dkey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function parseKey(k) { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function prettyDate(d) { return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); }
function shortDate(d) { return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
const DOW = ["S", "M", "T", "W", "T", "F", "S"];
/* week (Mon-Sun) containing date d */
function weekDays(d) {
  const day = d.getDay(); const mondayOffset = (day + 6) % 7;
  const mon = addDays(d, -mondayOffset);
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}
/* "Today" — the real current date, normalized to local midnight */
const _now = new Date();
const TODAY = new Date(_now.getFullYear(), _now.getMonth(), _now.getDate());

/* ============================================================
   Icons
   ============================================================ */
const I = {
  home:    (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>,
  diary:   (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3.5" y="4.5" width="17" height="16" rx="3"/><path d="M3.5 9h17M8 3v3.5M16 3v3.5"/></svg>,
  insight: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="6" y1="20" x2="6" y2="13"/><line x1="12" y1="20" x2="12" y2="5"/><line x1="18" y1="20" x2="18" y2="10"/></svg>,
  account: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>,
  plus:    (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  camera:  (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M4 8a2 2 0 0 1 2-2h1.5L9 4h6l1.5 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.5" r="3.4"/></svg>,
  barcode: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}><path d="M4 6v12M7.5 6v12M10 6v12M13 6v9M16.5 6v12M20 6v12"/></svg>,
  search:  (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.5" y2="16.5"/></svg>,
  sparkle: (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 2l1.7 5.1a3 3 0 0 0 1.9 1.9L21 11l-5.4 1.7a3 3 0 0 0-1.9 1.9L12 21l-1.7-5.4a3 3 0 0 0-1.9-1.9L3 11l5.4-1.7a3 3 0 0 0 1.9-1.9z"/></svg>,
  dumbbell:(p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/></svg>,
  scale:   (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3.5" y="4" width="17" height="16" rx="4"/><path d="M12 8l2.5-1.5"/><circle cx="12" cy="9" r="1" fill="currentColor" stroke="none"/></svg>,
  history: (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 4v4h4"/><path d="M12 8v4l3 2"/></svg>,
  fork:    (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M6 3v6a2 2 0 0 0 4 0V3M8 11v10M16 3c-1.5 0-2.5 2-2.5 4.5S15 12 16 12v9"/></svg>,
  target:  (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>,
  flag:    (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>,
  crown:   (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M3 7l4 4 5-7 5 7 4-4-2 13H5z"/></svg>,
  link:    (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 13a4 4 0 0 0 5.6.6l3-3A4 4 0 0 0 12 5l-1.5 1.5"/><path d="M15 11a4 4 0 0 0-5.6-.6l-3 3A4 4 0 0 0 12 19l1.5-1.5"/></svg>,
  gear:    (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="3.2"/><path d="M19 12a7 7 0 0 0-.1-1.3l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2.2-1.3L14 1.5h-4l-.4 2.5a7 7 0 0 0-2.2 1.3l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .4 0 .9.1 1.3l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2.2 1.3l.4 2.5h4l.4-2.5a7 7 0 0 0 2.2-1.3l2.3 1 2-3.4-2-1.5c.1-.4.1-.9.1-1.3z"/></svg>,
  edit:    (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M13.5 6.5l3 3"/></svg>,
  check:   (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="20 6 9 17 4 12"/></svg>,
  x:       (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>,
  chevR:   (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="9 6 15 12 9 18"/></svg>,
  chevL:   (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="15 6 9 12 15 18"/></svg>,
  chevD:   (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="6 9 12 15 18 9"/></svg>,
  back:    (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="20" y1="12" x2="5" y2="12"/><polyline points="11 5 4 12 11 19"/></svg>,
  drop:    (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 2.5s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 9.5 12 2.5 12 2.5z"/></svg>,
  flame:   (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 2c0 4-4 5-4 9a4 4 0 0 0 8 0c0-1.5-1-2.5-1-4 2 1 4 3.2 4 6a7 7 0 1 1-14 0c0-4.5 4-6.5 4-11 1.5.8 3 2.4 3 0z"/></svg>,
  heart:   (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 21s-7-4.6-9.3-9C1 8.5 2.5 5 6 5c2 0 3.2 1.2 4 2.4C10.8 6.2 12 5 14 5c3.5 0 5 3.5 3.3 7-2.3 4.4-9.3 9-9.3 9z" transform="translate(-1 0)"/></svg>,
  bolt:    (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>,
  info:    (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><circle cx="12" cy="8" r="0.6" fill="currentColor"/></svg>,
  upload:  (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M12 16V4M8 8l4-4 4 4"/><path d="M5 16v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/></svg>,
  trash:   (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>,
  moon:    (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>,
  sun:     (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>,
  apple:   (p) => <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M16.5 12.5c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.8-3.5.8s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-1-2.5-3.8z"/><path d="M14.3 5.4c.6-.8 1-1.8.9-2.9-.9 0-2 .6-2.6 1.4-.6.7-1.1 1.7-.9 2.7 1 .1 2-.5 2.6-1.2z"/></svg>,
  google:  (p) => <svg viewBox="0 0 24 24" {...p}><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.7-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9z"/><path fill="#EA4335" d="M12 6.1c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6.1 12 6.1z"/></svg>,
  watch:   (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="6" y="6" width="12" height="12" rx="3.5"/><path d="M9 6l.5-3h5L15 6M9 18l.5 3h5l.5-3"/></svg>,
  ruler:   (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="2.5" y="7" width="19" height="10" rx="2.5"/><path d="M7 7v3M11 7v4M15 7v3M19 7v4"/></svg>,
  bell:    (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z"/><path d="M10.5 20a1.8 1.8 0 0 0 3 0"/></svg>,
  shield:  (p) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>,
};

/* signal / wifi / battery for status bar */
function StatusIcons({ ink }) {
  return (
    <div className="sysicons">
      <svg width="18" height="12" viewBox="0 0 18 12" fill={ink}><rect x="0" y="7" width="3" height="5" rx="1"/><rect x="5" y="4.5" width="3" height="7.5" rx="1"/><rect x="10" y="2" width="3" height="10" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1" opacity=".35"/></svg>
      <svg width="17" height="12" viewBox="0 0 17 12" fill={ink}><path d="M8.5 2.5c2.3 0 4.4.9 6 2.4l-1.4 1.5A6.6 6.6 0 0 0 8.5 4.6 6.6 6.6 0 0 0 3.9 6.4L2.5 4.9A8.6 8.6 0 0 1 8.5 2.5z" opacity=".95"/><path d="M8.5 6.3c1.3 0 2.5.5 3.4 1.4l-1.5 1.5a2.7 2.7 0 0 0-3.8 0L5.1 7.7A4.7 4.7 0 0 1 8.5 6.3z"/><circle cx="8.5" cy="10.6" r="1.3"/></svg>
      <span className="batt"><span style={{color:"#34C759"}}>85</span>
        <svg width="26" height="13" viewBox="0 0 26 13"><rect x="1" y="1" width="21" height="11" rx="3.2" fill="none" stroke={ink} strokeOpacity=".4" strokeWidth="1.2"/><rect x="2.6" y="2.6" width="16" height="7.8" rx="1.8" fill="#34C759"/><rect x="23" y="4.5" width="1.8" height="4" rx="1" fill={ink} fillOpacity=".4"/></svg>
      </span>
    </div>
  );
}

/* ============================================================
   Ring (donut)
   ============================================================ */
function Ring({ value, goal, size = 200, stroke = 18, color = "var(--accent)", track = "var(--well)", children, rounded = true }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = clampPct(value, goal) / 100;
  const over = goal > 0 && value > goal;
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={r} fill="none"
          stroke={over ? "var(--accent-d)" : color} strokeWidth={stroke} strokeLinecap={rounded ? "round" : "butt"}
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset .9s cubic-bezier(.22,1,.36,1)" }} />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

/* small macro radial used on dashboard nutrition card */
function MacroRadial({ value, goal, color, emoji, size = 76, stroke = 7 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = clampPct(value, goal) / 100;
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--well)" strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: "stroke-dashoffset .8s cubic-bezier(.22,1,.36,1)" }} />
      </svg>
      <div className="ring-center" style={{ fontSize: 26 }}>{emoji}</div>
    </div>
  );
}

function MacroBar({ macro, value, goal }) {
  const pct = clampPct(value, goal);
  const over = goal > 0 && value > goal;
  return (
    <div className="macro">
      <div className="macro-top">
        <div className="macro-name" style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <span className="dot" style={{ width: 10, height: 10, borderRadius: 3, background: macro.color }}></span>{macro.label}
        </div>
        <div className={"macro-val" + (over ? " over" : "")}><b>{round(value)}</b> / {round(goal)} g</div>
      </div>
      <div className="bar"><span style={{ width: pct + "%", background: macro.color }}></span></div>
    </div>
  );
}

/* ============================================================
   Toast
   ============================================================ */
function useToast() {
  const [msg, setMsg] = useState(null);
  const t = useRef();
  const show = useCallback((m) => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(null), 2400); }, []);
  const node = <div className={"toast" + (msg ? " show" : "")}>{msg && <>{I.check()}{msg}</>}</div>;
  return [node, show];
}

/* ============================================================
   AI helpers — fully client-side mock engine (no backend / API key).
   Same function names & return shapes as before, so the UI is unchanged.
   Each call adds a short delay so the "thinking" spinners still feel real.
   ============================================================ */
function extractJSON(text) {
  if (!text) return null;
  let t = String(text).trim().replace(/^```(?:json)?/i, "").replace(/```$/,"").trim();
  try { return JSON.parse(t); } catch {}
  const s = t.indexOf("{"), e = t.lastIndexOf("}");
  if (s >= 0 && e > s) { try { return JSON.parse(t.slice(s, e + 1)); } catch {} }
  return null;
}

const aiDelay = (min = 420, max = 950) => new Promise((r) => setTimeout(r, min + Math.random() * (max - min)));
function hashStr(s) { let h = 0; s = String(s); for (let i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); }
const cap = (s) => String(s || "").replace(/\b\w/g, (c) => c.toUpperCase());

/* legacy shim — kept so any leftover caller resolves to a friendly string */
async function aiComplete(prompt) { await aiDelay(); return ""; }

/* ---- food knowledge base (per typical serving) ---- */
const FOOD_KB = [
  { kw: ["chicken breast", "grilled chicken", "chicken"], name: "Grilled Chicken Breast", emoji: "🍗", serving: "150 g", cal: 248, carbs: 0, protein: 46, fat: 5.4, sugar: 0, sodium: 110, chol: 128, ing: ["Chicken breast", "Olive oil", "Salt", "Black pepper"] },
  { kw: ["rice", "white rice", "steamed rice"], name: "Steamed Rice", emoji: "🍚", serving: "1 cup", cal: 205, carbs: 45, protein: 4.3, fat: 0.4, sugar: 0.1, sodium: 2, chol: 0, ing: ["White rice", "Water"] },
  { kw: ["brown rice"], name: "Brown Rice", emoji: "🍚", serving: "1 cup", cal: 216, carbs: 45, protein: 5, fat: 1.8, sugar: 0.7, sodium: 10, chol: 0, ing: ["Brown rice", "Water"] },
  { kw: ["fried rice"], name: "Fried Rice", emoji: "🍚", serving: "1 plate", cal: 420, carbs: 58, protein: 12, fat: 15, sugar: 3, sodium: 900, chol: 90, ing: ["Rice", "Egg", "Vegetables", "Soy sauce", "Oil"] },
  { kw: ["pho", "noodle soup", "beef noodle"], name: "Beef Pho", emoji: "🍜", serving: "1 bowl", cal: 420, carbs: 56, protein: 30, fat: 8, sugar: 5, sodium: 1300, chol: 55, ing: ["Rice noodles", "Beef", "Broth", "Herbs", "Bean sprouts"] },
  { kw: ["ramen", "instant noodle"], name: "Ramen", emoji: "🍜", serving: "1 bowl", cal: 480, carbs: 62, protein: 16, fat: 18, sugar: 4, sodium: 1820, chol: 40, ing: ["Wheat noodles", "Broth", "Egg", "Pork", "Scallions"] },
  { kw: ["pizza", "pepperoni"], name: "Pizza Slice", emoji: "🍕", serving: "1 slice", cal: 285, carbs: 36, protein: 12, fat: 10, sugar: 4, sodium: 640, chol: 22, ing: ["Dough", "Tomato sauce", "Cheese", "Pepperoni"] },
  { kw: ["burger", "cheeseburger", "hamburger"], name: "Cheeseburger", emoji: "🍔", serving: "1 burger", cal: 540, carbs: 42, protein: 28, fat: 29, sugar: 8, sodium: 1040, chol: 90, ing: ["Beef patty", "Bun", "Cheese", "Lettuce", "Tomato", "Sauce"] },
  { kw: ["salad", "caesar", "green salad"], name: "Garden Salad", emoji: "🥗", serving: "1 bowl", cal: 180, carbs: 12, protein: 6, fat: 12, sugar: 4, sodium: 380, chol: 10, ing: ["Lettuce", "Tomato", "Cucumber", "Dressing"] },
  { kw: ["sushi", "maki", "nigiri"], name: "Sushi Roll", emoji: "🍣", serving: "8 pieces", cal: 350, carbs: 60, protein: 14, fat: 6, sugar: 8, sodium: 700, chol: 30, ing: ["Rice", "Fish", "Nori", "Vinegar"] },
  { kw: ["sandwich", "sub"], name: "Sandwich", emoji: "🥪", serving: "1 sandwich", cal: 360, carbs: 40, protein: 18, fat: 14, sugar: 6, sodium: 720, chol: 35, ing: ["Bread", "Meat", "Cheese", "Lettuce", "Mayo"] },
  { kw: ["egg", "eggs", "omelette", "omelet"], name: "Eggs", emoji: "🥚", serving: "2 eggs", cal: 156, carbs: 1.2, protein: 12.6, fat: 10.6, sugar: 1.2, sodium: 124, chol: 372, ing: ["Eggs", "Butter", "Salt"] },
  { kw: ["oatmeal", "oats", "porridge"], name: "Oatmeal", emoji: "🥣", serving: "1 cup", cal: 154, carbs: 27, protein: 6, fat: 3, sugar: 1, sodium: 9, chol: 0, ing: ["Oats", "Water", "Milk"] },
  { kw: ["banana"], name: "Banana", emoji: "🍌", serving: "1 medium", cal: 105, carbs: 27, protein: 1.3, fat: 0.4, sugar: 14, sodium: 1, chol: 0, ing: ["Banana"] },
  { kw: ["apple"], name: "Apple", emoji: "🍎", serving: "1 medium", cal: 95, carbs: 25, protein: 0.5, fat: 0.3, sugar: 19, sodium: 2, chol: 0, ing: ["Apple"] },
  { kw: ["yogurt", "greek yogurt"], name: "Greek Yogurt", emoji: "🥛", serving: "170 g", cal: 100, carbs: 6, protein: 17, fat: 0.7, sugar: 6, sodium: 65, chol: 10, ing: ["Yogurt"] },
  { kw: ["salmon"], name: "Baked Salmon", emoji: "🐟", serving: "150 g", cal: 309, carbs: 0, protein: 33, fat: 19.5, sugar: 0, sodium: 92, chol: 95, ing: ["Salmon", "Olive oil", "Lemon", "Herbs"] },
  { kw: ["steak", "beef"], name: "Beef Steak", emoji: "🥩", serving: "200 g", cal: 460, carbs: 0, protein: 52, fat: 28, sugar: 0, sodium: 130, chol: 160, ing: ["Beef", "Salt", "Pepper", "Butter"] },
  { kw: ["pasta", "spaghetti", "noodles"], name: "Pasta", emoji: "🍝", serving: "1 plate", cal: 420, carbs: 70, protein: 15, fat: 9, sugar: 8, sodium: 560, chol: 25, ing: ["Pasta", "Tomato sauce", "Cheese", "Olive oil"] },
  { kw: ["curry", "katsu"], name: "Chicken Curry", emoji: "🍛", serving: "1 plate", cal: 520, carbs: 58, protein: 26, fat: 20, sugar: 9, sodium: 980, chol: 80, ing: ["Chicken", "Curry sauce", "Rice", "Onion"] },
  { kw: ["fries", "french fries", "chips"], name: "French Fries", emoji: "🍟", serving: "medium", cal: 365, carbs: 48, protein: 4, fat: 17, sugar: 0.5, sodium: 250, chol: 0, ing: ["Potato", "Oil", "Salt"] },
  { kw: ["milk tea", "boba", "bubble tea"], name: "Bubble Milk Tea", emoji: "🧋", serving: "500 ml", cal: 320, carbs: 56, protein: 4, fat: 8, sugar: 38, sodium: 110, chol: 12, ing: ["Tea", "Milk", "Tapioca pearls", "Sugar"] },
  { kw: ["latte", "coffee", "macchiato", "cappuccino"], name: "Caramel Latte", emoji: "☕", serving: "grande", cal: 250, carbs: 35, protein: 9, fat: 7, sugar: 33, sodium: 150, chol: 25, ing: ["Espresso", "Milk", "Caramel syrup"] },
  { kw: ["smoothie", "shake"], name: "Fruit Smoothie", emoji: "🥤", serving: "400 ml", cal: 240, carbs: 48, protein: 5, fat: 3, sugar: 38, sodium: 60, chol: 8, ing: ["Fruit", "Yogurt", "Juice"] },
  { kw: ["soda", "coke", "cola", "soft drink"], name: "Cola", emoji: "🥤", serving: "330 ml", cal: 139, carbs: 39, protein: 0, fat: 0, sugar: 39, sodium: 15, chol: 0, ing: ["Carbonated water", "Sugar", "Flavoring"] },
  { kw: ["chocolate", "cake", "dessert", "donut", "cookie"], name: "Chocolate Cake", emoji: "🍰", serving: "1 slice", cal: 350, carbs: 50, protein: 5, fat: 16, sugar: 35, sodium: 320, chol: 55, ing: ["Flour", "Sugar", "Cocoa", "Butter", "Eggs"] },
  { kw: ["ice cream", "gelato"], name: "Ice Cream", emoji: "🍦", serving: "2 scoops", cal: 280, carbs: 32, protein: 5, fat: 15, sugar: 28, sodium: 100, chol: 60, ing: ["Milk", "Cream", "Sugar"] },
  { kw: ["protein bar", "protein shake"], name: "Protein Bar", emoji: "🍫", serving: "1 bar", cal: 210, carbs: 22, protein: 20, fat: 7, sugar: 5, sodium: 200, chol: 5, ing: ["Protein blend", "Nuts", "Oats"] },
  { kw: ["avocado", "toast"], name: "Avocado Toast", emoji: "🥑", serving: "1 slice", cal: 250, carbs: 24, protein: 7, fat: 15, sugar: 2, sodium: 380, chol: 0, ing: ["Bread", "Avocado", "Olive oil", "Salt"] },
  { kw: ["soup", "broth"], name: "Vegetable Soup", emoji: "🍲", serving: "1 bowl", cal: 150, carbs: 22, protein: 6, fat: 4, sugar: 6, sodium: 680, chol: 5, ing: ["Vegetables", "Broth", "Herbs"] },
  { kw: ["taco", "burrito"], name: "Chicken Taco", emoji: "🌮", serving: "2 tacos", cal: 380, carbs: 40, protein: 22, fat: 15, sugar: 4, sodium: 720, chol: 50, ing: ["Tortilla", "Chicken", "Cheese", "Salsa"] },
  { kw: ["dumpling", "gyoza", "wonton"], name: "Dumplings", emoji: "🥟", serving: "6 pcs", cal: 320, carbs: 38, protein: 14, fat: 12, sugar: 3, sodium: 760, chol: 40, ing: ["Wrapper", "Pork", "Cabbage", "Ginger"] },
];

const QTY_WORDS = { half: 0.5, one: 1, two: 2, three: 3, four: 4, double: 2, triple: 3 };
const SIZE_MULT = [
  { kw: ["venti", "extra large", "xl", "jumbo"], m: 1.5 },
  { kw: ["large", "grande", "big"], m: 1.3 },
  { kw: ["small", "mini", "kids", "tall"], m: 0.7 },
];

function parseQty(lower) {
  let mult = 1;
  const num = lower.match(/(\d+(\.\d+)?)\s*(x|×|slice|slices|piece|pieces|cup|cups|bowl|serving|servings)?/);
  if (num && +num[1] > 0 && +num[1] <= 12) mult = +num[1];
  for (const w in QTY_WORDS) { if (new RegExp("\\b" + w + "\\b").test(lower)) mult = QTY_WORDS[w]; }
  let size = 1;
  for (const s of SIZE_MULT) { if (s.kw.some((k) => lower.includes(k))) { size = s.m; break; } }
  return mult * size;
}

function estimateFromText(query) {
  const lower = " " + String(query).toLowerCase() + " ";
  const matches = FOOD_KB.filter((f) => f.kw.some((k) => lower.includes(k)));
  const qty = parseQty(lower);
  if (matches.length) {
    const picked = matches.slice(0, 3);
    const sum = picked.reduce((a, f) => ({
      cal: a.cal + f.cal, carbs: a.carbs + f.carbs, protein: a.protein + f.protein, fat: a.fat + f.fat,
      sugar: a.sugar + f.sugar, sodium: a.sodium + f.sodium, chol: a.chol + f.chol,
    }), { cal: 0, carbs: 0, protein: 0, fat: 0, sugar: 0, sodium: 0, chol: 0 });
    const ing = [...new Set(picked.flatMap((f) => f.ing))].slice(0, 8);
    const name = picked.length > 1 ? picked.map((f) => f.name).join(" + ") : picked[0].name;
    return {
      name, emoji: picked[0].emoji, serving: picked.length > 1 ? "1 meal" : picked[0].serving,
      cal: round(sum.cal * qty), carbs: round1(sum.carbs * qty), protein: round1(sum.protein * qty), fat: round1(sum.fat * qty),
      sugar: round1(sum.sugar * qty), sodium: round(sum.sodium * qty), chol: round(sum.chol * qty),
      ingredients: ing, note: "Estimated from a typical recipe — adjust the serving if yours differs.",
    };
  }
  // generic fallback by category
  let base = { name: cap(query) || "Food", emoji: "🍽️", serving: "1 serving", cal: 320, carbs: 38, protein: 14, fat: 12, sugar: 8, sodium: 480, chol: 40, ingredients: ["Mixed ingredients"], note: "Rough estimate — log a more specific name for better accuracy." };
  if (/drink|juice|tea|soda|smoothie|shake|latte|coffee/.test(lower)) base = { ...base, emoji: "🥤", cal: 180, carbs: 36, protein: 3, fat: 3, sugar: 30, sodium: 60, chol: 5, ingredients: ["Liquid base", "Sugar", "Flavoring"] };
  else if (/fried|fry|crispy|deep/.test(lower)) base = { ...base, emoji: "🍤", cal: 460, carbs: 40, protein: 18, fat: 26, sugar: 3, sodium: 760, chol: 70, ingredients: ["Battered item", "Oil", "Salt"] };
  else if (/salad|veg|vegetable|greens/.test(lower)) base = { ...base, emoji: "🥗", cal: 180, carbs: 16, protein: 6, fat: 10, sugar: 6, sodium: 360, chol: 8, ingredients: ["Vegetables", "Dressing"] };
  else if (/cake|sweet|dessert|candy|sugar|donut|cookie|chocolate/.test(lower)) base = { ...base, emoji: "🍰", cal: 340, carbs: 48, protein: 4, fat: 15, sugar: 34, sodium: 250, chol: 45, ingredients: ["Flour", "Sugar", "Butter"] };
  else if (/soup|broth|stew/.test(lower)) base = { ...base, emoji: "🍲", cal: 180, carbs: 20, protein: 9, fat: 6, sugar: 5, sodium: 820, chol: 20, ingredients: ["Broth", "Vegetables", "Protein"] };
  const qty2 = parseQty(lower);
  return { ...base, cal: round(base.cal * qty2), carbs: round1(base.carbs * qty2), protein: round1(base.protein * qty2), fat: round1(base.fat * qty2), sugar: round1(base.sugar * qty2), sodium: round(base.sodium * qty2), chol: round(base.chol * qty2) };
}

/* meals returned for a photo "scan" (we can't read pixels offline, so we
   return a varied, plausible plate chosen deterministically per image) */
const SCAN_MEALS = [
  { name: "Grilled Chicken & Rice Bowl", emoji: "🍗", serving: "1 bowl", cal: 520, carbs: 55, protein: 42, fat: 12, sugar: 4, sodium: 640, chol: 110, ingredients: ["Grilled chicken", "Rice", "Broccoli", "Sauce"] },
  { name: "Salmon Poke Bowl", emoji: "🐟", serving: "1 bowl", cal: 480, carbs: 52, protein: 30, fat: 16, sugar: 8, sodium: 720, chol: 70, ingredients: ["Salmon", "Rice", "Avocado", "Edamame", "Soy sauce"] },
  { name: "Mixed Green Salad with Egg", emoji: "🥗", serving: "1 plate", cal: 320, carbs: 18, protein: 16, fat: 20, sugar: 6, sodium: 480, chol: 200, ingredients: ["Lettuce", "Egg", "Tomato", "Cucumber", "Dressing"] },
  { name: "Beef Stir-fry with Noodles", emoji: "🍜", serving: "1 plate", cal: 560, carbs: 62, protein: 28, fat: 20, sugar: 9, sodium: 1100, chol: 65, ingredients: ["Beef", "Noodles", "Vegetables", "Soy sauce"] },
  { name: "Avocado Toast & Eggs", emoji: "🥑", serving: "1 plate", cal: 420, carbs: 32, protein: 18, fat: 24, sugar: 3, sodium: 560, chol: 190, ingredients: ["Bread", "Avocado", "Eggs", "Chili flakes"] },
  { name: "Pancakes with Berries", emoji: "🥞", serving: "3 pancakes", cal: 450, carbs: 68, protein: 11, fat: 14, sugar: 28, sodium: 620, chol: 80, ingredients: ["Pancakes", "Berries", "Maple syrup", "Butter"] },
];

/* Estimate a food's nutrition. Returns normalized object. */
async function aiEstimateFood(query, imageDataURL) {
  await aiDelay();
  let j;
  if (imageDataURL) {
    j = SCAN_MEALS[hashStr(imageDataURL.slice(-300)) % SCAN_MEALS.length];
    j = { ...j, note: "Detected from your photo — tweak the serving or macros if needed." };
  } else {
    j = estimateFromText(query);
  }
  return {
    name: String(j.name || query || "Food"),
    serving: String(j.serving || "1 serving"),
    cal: round(+j.cal || 0), carbs: round1(+j.carbs || 0), protein: round1(+j.protein || 0), fat: round1(+j.fat || 0),
    sugar: round1(+j.sugar || 0), sodium: round(+j.sodium || 0), chol: round(+j.chol || 0),
    emoji: j.emoji || "🍽️", note: j.note || "",
    ingredients: Array.isArray(j.ingredients) ? j.ingredients.map((x) => String(x)).filter(Boolean).slice(0, 10) : [],
  };
}

/* Per-meal health analysis of sugar / sodium / cholesterol. */
async function aiHealthAnalysis(meal) {
  await aiDelay(380, 800);
  const sugar = +meal.sugar || 0, sodium = +meal.sodium || 0, chol = +meal.chol || 0;
  const sugarPct = sugar / 36, sodPct = sodium / 2300, cholPct = chol / 300;
  const worst = Math.max(sugarPct, sodPct, cholPct);
  let verdict = worst < 0.18 ? "great" : worst < 0.4 ? "good" : worst < 0.7 ? "moderate" : "watch";
  const flags = [];
  if (sugarPct >= 0.4) flags.push("sugar");
  if (sodPct >= 0.4) flags.push("sodium");
  if (cholPct >= 0.4) flags.push("cholesterol");
  const summaryMap = {
    great: `A clean choice — ${meal.name} is light on sugar, salt and cholesterol.`,
    good: `${meal.name} fits comfortably within a balanced day.`,
    moderate: flags.length ? `Reasonable, but keep an eye on ${flags.join(" & ")} across the rest of your day.` : `A moderate choice — balance it with lighter meals later.`,
    watch: `${meal.name} is high in ${flags.join(" & ") || "a few nutrients"} — enjoy it occasionally.`,
  };
  const lvlNote = (pct, unit, val, hi) =>
    pct >= 0.7 ? `High — ${val}${unit} is ${Math.round(pct * 100)}% of the daily limit.`
    : pct >= 0.4 ? `Moderate — ${val}${unit}, about ${Math.round(pct * 100)}% of daily.`
    : `Low — ${val}${unit}, easy on your daily budget.`;
  const swaps = {
    sugar: "Swap sugary drinks for water or unsweetened tea.",
    sodium: "Go easy on sauces and add fresh herbs for flavor.",
    cholesterol: "Balance with fiber-rich veg and whole grains.",
  };
  const swap = flags.length ? swaps[flags[0]] : "Nice balance — keep pairing protein with veg.";
  return {
    verdict,
    summary: summaryMap[verdict],
    sugar: lvlNote(sugarPct, " g", round1(sugar)),
    sodium: lvlNote(sodPct, " mg", round(sodium)),
    cholesterol: lvlNote(cholPct, " mg", round(chol)),
    swap,
  };
}

/* Weekly nutrient roundup across many meals. */
async function aiWeeklyRoundup(totals, days) {
  await aiDelay(500, 1000);
  const d = Math.max(1, days);
  const avgSugar = totals.sugar / d, avgSod = totals.sodium / d, avgChol = totals.chol / d;
  const lvl = (pct) => pct < 0.6 ? "low" : pct <= 1 ? "ok" : "high";
  const sL = lvl(avgSugar / 36), naL = lvl(avgSod / 2300), cL = lvl(avgChol / 300);
  const highs = [["sugar", sL], ["sodium", naL], ["cholesterol", cL]].filter(([, l]) => l === "high").map(([n]) => n);
  const headline = highs.length === 0 ? "Great week — well balanced! 🎉"
    : highs.length === 1 ? `Solid week, watch your ${highs[0]}`
    : "A few nutrients to rein in";
  const note = {
    low: { sugar: "Sugar intake is nicely controlled.", sodium: "Sodium is well within range — great job.", cholesterol: "Cholesterol stayed low this week." },
    ok: { sugar: "Sugar is right around the daily target.", sodium: "Sodium is close to the recommended limit.", cholesterol: "Cholesterol is near the daily reference." },
    high: { sugar: "Sugar ran above the daily target — ease off sweet drinks & desserts.", sodium: "Sodium was high — watch processed & restaurant food.", cholesterol: "Cholesterol exceeded the daily reference on average." },
  };
  const focusMap = {
    sugar: "Cut one sugary drink a day and reach for fruit instead.",
    sodium: "Cook more at home and season with herbs over salt.",
    cholesterol: "Add more fish, oats and veg; trim fried foods.",
  };
  const focus = highs.length ? focusMap[highs[0]] : "Keep doing what you're doing — consistency is paying off.";
  return {
    headline,
    sugar: { level: sL, note: note[sL].sugar },
    sodium: { level: naL, note: note[naL].sodium },
    cholesterol: { level: cL, note: note[cL].cholesterol },
    focus,
  };
}

/* ---- activity MET table ---- */
const MET_KB = [
  { kw: ["run", "jog", "sprint"], met: 9.8, emoji: "🏃" },
  { kw: ["walk", "stroll"], met: 3.5, emoji: "🚶" },
  { kw: ["cycl", "bike", "spin"], met: 7.5, emoji: "🚴" },
  { kw: ["swim"], met: 8.0, emoji: "🏊" },
  { kw: ["hiit", "interval"], met: 10.0, emoji: "🔥" },
  { kw: ["strength", "weight", "gym", "lift"], met: 6.0, emoji: "🏋️" },
  { kw: ["yoga", "stretch", "pilates"], met: 2.8, emoji: "🧘" },
  { kw: ["hik", "trek"], met: 6.5, emoji: "🥾" },
  { kw: ["dance", "danc", "zumba"], met: 6.5, emoji: "💃" },
  { kw: ["climb", "boulder"], met: 8.0, emoji: "🧗" },
  { kw: ["row"], met: 7.0, emoji: "🚣" },
  { kw: ["box", "kickbox", "martial"], met: 9.0, emoji: "🥊" },
  { kw: ["soccer", "football", "basketball", "tennis", "sport"], met: 7.5, emoji: "⚽" },
  { kw: ["clean", "vacuum", "chore", "garden", "mop"], met: 3.3, emoji: "🧹" },
  { kw: ["jump rope", "skip"], met: 11.0, emoji: "🤾" },
  { kw: ["elliptical", "cardio"], met: 7.0, emoji: "🏃" },
];

/* Estimate calories burned for a free-text activity + duration. */
async function aiActivityCalories(name, mins, weightKg) {
  await aiDelay(420, 900);
  const lower = String(name).toLowerCase();
  const hit = MET_KB.find((m) => m.kw.some((k) => lower.includes(k)));
  const met = hit ? hit.met : 5.0;
  const emoji = hit ? hit.emoji : "🔥";
  const kg = round(weightKg || 68);
  const kcal = round(met * 3.5 * kg / 200 * mins);
  const intensity = met >= 8 ? "vigorous" : met >= 4.5 ? "moderate" : "light";
  const note = `About ${kcal} kcal for ${mins} min of ${lower} at ${kg} kg (${intensity} effort).`;
  return { kcal, emoji, intensity, note };
}


function fileToDataURL(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
}
function downscale(dataURL, max = 768) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      let { width: w, height: h } = img;
      if (Math.max(w, h) > max) { const s = max / Math.max(w, h); w = Math.round(w*s); h = Math.round(h*s); }
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      cv.getContext("2d").drawImage(img, 0, 0, w, h);
      res(cv.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => res(dataURL);
    img.src = dataURL;
  });
}

/* nutrient flag levels for sugar/sodium/chol given a single serving */
function nutrientLevels(meal) {
  const lv = (v, hi, mid) => v >= hi ? "high" : v >= mid ? "ok" : "low";
  return {
    sugar: lv(+meal.sugar || 0, 20, 8),
    sodium: lv(+meal.sodium || 0, 600, 230),
    chol: lv(+meal.chol || 0, 150, 60),
  };
}

/* ============================================================
   Month calendar (date picker) — Monday-first, any date in any year
   ============================================================ */
const MCAL_DOW = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
function MonthCalendar({ value, onPick, markedDays }) {
  const sel = parseKey(value);
  const [view, setView] = useState(() => new Date(sel.getFullYear(), sel.getMonth(), 1));
  const y = view.getFullYear(), m = view.getMonth();
  const startDow = (new Date(y, m, 1).getDay() + 6) % 7;   // Monday-first offset
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(y, m, d));
  const title = view.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const todayKey = dkey(TODAY);

  return (
    <div className="mcal">
      <div className="mcal-head">
        <button className="iconbtn ghost" onClick={() => setView(new Date(y, m - 1, 1))} aria-label="Previous month">{I.chevL({ width: 18, height: 18 })}</button>
        <div className="mcal-title">{title}</div>
        <button className="iconbtn ghost" onClick={() => setView(new Date(y, m + 1, 1))} aria-label="Next month">{I.chevR({ width: 18, height: 18 })}</button>
      </div>
      <div className="mcal-dow">{MCAL_DOW.map((d, i) => <span key={i}>{d}</span>)}</div>
      <div className="mcal-grid">
        {cells.map((c, i) => {
          if (!c) return <span key={i}></span>;
          const k = dkey(c);
          const marked = markedDays && markedDays.has(k);
          return (
            <button key={i} className={"mcal-day" + (k === value ? " sel" : "") + (k === todayKey ? " today" : "")} onClick={() => onPick(k)}>
              {c.getDate()}
              {marked && <span className="mcal-dot"></span>}
            </button>
          );
        })}
      </div>
      <div className="mcal-foot">
        <button className="btn btn-ghost btn-sm" onClick={() => { const t = new Date(TODAY); setView(new Date(t.getFullYear(), t.getMonth(), 1)); onPick(todayKey); }}>Today</button>
      </div>
    </div>
  );
}

Object.assign(window, {
  React, useState, useEffect, useRef, useCallback, useMemo,
  MACROS, DEFAULT_PROFILE, DEFAULT_GOALS, MACRO_SPLITS, FOOD_DB, BARCODE_DB,
  LS, usePersisted, round, round1, clampPct, fmt,
  kgToLb, lbToKg, cmToFtIn, mlToOz, dispWeight, wUnit, dispVol, vUnit, sumMeals,
  DAY_MS, dkey, parseKey, addDays, prettyDate, shortDate, DOW, weekDays, TODAY,
  I, StatusIcons, Ring, MacroRadial, MacroBar, useToast, MonthCalendar,
  aiEstimateFood, aiHealthAnalysis, aiWeeklyRoundup, aiActivityCalories, aiComplete, extractJSON,
  fileToDataURL, downscale, nutrientLevels,
});
