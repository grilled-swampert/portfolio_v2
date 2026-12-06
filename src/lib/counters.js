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
