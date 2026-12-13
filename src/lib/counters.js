// Interim shared counters (abacus.jasoncameron.dev) until the Patch backend
// lands in phase 4. Keys are kept from the old site so existing counts carry over.
const BASE = "https://abacus.jasoncameron.dev";
const NAMESPACE = "portfolio-crisplettuce.vercel.app";

async function call(action, key) {
  const res = await fetch(`${BASE}/${action}/${NAMESPACE}/${key}`);
  if (!res.ok) throw new Error(`Counter ${action} failed: ${res.status}`);
  const data = await res.json();
  return typeof data.value === "number" ? data.value : null;
}

export const getCount = (key) => call("get", key);
export const hitCount = (key) => call("hit", key);

// Count a page view once per browser session, however many times it's asked
// (StrictMode double effects, route changes).
let viewPromise = null;
export function countViewOnce() {
  if (!viewPromise) {
    const seen = sessionStorage.getItem("patch:viewed");
    viewPromise = seen
      ? getCount("total-views")
      : hitCount("total-views").then((v) => {
          sessionStorage.setItem("patch:viewed", "1");
          return v;
        });
    viewPromise.catch(() => {
      viewPromise = null;
    });
  }
  return viewPromise;
}

// Waterings are read by both the hero garden and the Patch card: fetch once.
export const WATERINGS_KEY = "total-clicks"; // kept from the old CLICK ME counter
let wateringsPromise = null;
export function getWaterings() {
  if (!wateringsPromise) {
    wateringsPromise = getCount(WATERINGS_KEY);
    wateringsPromise.catch(() => {
      wateringsPromise = null;
    });
  }
  return wateringsPromise;
}

// Watering anywhere on the page is announced, so the garden can answer it.
export const WATERED_EVENT = "patch:watered";
export async function water() {
  const total = await hitCount(WATERINGS_KEY);
  wateringsPromise = Promise.resolve(total);
  window.dispatchEvent(new CustomEvent(WATERED_EVENT, { detail: { total } }));
  return total;
}

// The lettuce's size from the all-time count: a seedling at zero, fully
// grown around ten thousand waterings.
export function growthFor(total) {
  if (typeof total !== "number" || total < 0) return 0.7;
  return 0.55 + 0.45 * Math.min(Math.log10(total + 1) / 4, 1);
}
