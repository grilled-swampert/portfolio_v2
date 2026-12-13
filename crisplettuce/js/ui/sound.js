// The only sound in the city: a ship's horn, synthesised on the spot (no audio files).
// It plays only straight after a click, so browsers allow it.
let ctx = null;

export function horn() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const t = ctx.currentTime;
    const out = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 520;
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(0.13, t + 0.12);
    out.gain.setValueAtTime(0.13, t + 1.3);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);
    lp.connect(out).connect(ctx.destination);
    // two slightly detuned low notes, a fifth apart, like a real horn
    for (const [f, d] of [[87, 0], [87, 6], [130.5, -4]]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = d;
      o.connect(lp);
      o.start(t);
      o.stop(t + 2.05);
    }
  } catch {
    /* no audio here: the note still opens */
  }
}
