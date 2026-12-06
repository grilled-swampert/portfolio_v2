import { useEffect, useState } from "react";
import WaterdropIcon from "~icons/solar/waterdrop-bold-duotone";
import { getCount, hitCount } from "../lib/counters";

const KEY = "total-clicks"; // kept from the old CLICK ME counter
const LOCAL_KEY = "patch:my-waterings";

export default function Patch() {
  const [total, setTotal] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | watering | offline
  const [mine, setMine] = useState(() => Number(localStorage.getItem(LOCAL_KEY)) || 0);

  useEffect(() => {
    let live = true;
    getCount(KEY)
      .then((v) => live && (setTotal(v), setStatus("ready")))
      .catch(() => live && setStatus("offline"));
    return () => {
      live = false;
    };
  }, []);

  async function water() {
    setStatus("watering");
    try {
      const v = await hitCount(KEY);
      setTotal(v);
      setMine((m) => {
        localStorage.setItem(LOCAL_KEY, String(m + 1));
        return m + 1;
      });
      setStatus("ready");
    } catch {
      setStatus("offline");
    }
  }

  return (
    <section aria-labelledby="patch-title" className="wrap py-20 sm:py-28">
      <div className="grid gap-10 md:grid-cols-[1.2fr_1fr] md:items-end">
        <div>
          <h2 id="patch-title" className="text-4xl font-semibold sm:text-5xl">
            Tend the patch
          </h2>
          <p className="mt-4 max-w-measure text-lg text-stem/80">
            Everyone who visits waters the same patch of lettuce. Add yours, and
            it counts for everyone who comes after you.
          </p>
        </div>

        <div className="rounded-[2rem] bg-stem p-8 text-heart">
          <p className="font-display text-6xl font-semibold tabular-nums" aria-live="polite">
            {total === null ? "—" : total.toLocaleString()}
          </p>
          <p className="mt-1 text-heart/70">waterings so far</p>

          <button
            type="button"
            onClick={water}
            disabled={status === "watering" || status === "loading"}
            className="btn mt-8 bg-water text-humus hover:bg-heart disabled:cursor-wait disabled:opacity-60"
          >
            <WaterdropIcon aria-hidden="true" className="h-5 w-5" />
            {status === "watering" ? "Watering…" : "Water the patch"}
          </button>

          <p className="mt-4 text-sm text-heart/60" role="status">
            {status === "offline"
              ? "The patch can't be reached right now, so nothing was counted. Try again in a moment."
              : mine === 0
                ? "You haven't watered it yet."
                : `You've watered it ${mine} ${mine === 1 ? "time" : "times"}.`}
          </p>
        </div>
      </div>
    </section>
  );
}
