/* The focus timer's sound: rounds of four quick beeps, like a digital kitchen timer. Made with Web Audio, so there is no audio file.
 * Runs in pages only (Chrome's offscreen page, Firefox's background page), never in the service worker. */
(function (root) {
  let ctx = null, until = 0;
  const ROUNDS = 3, BEEPS = 4, BEEP = 0.07, GAP = 0.125, ROUND = 1.0;

  root.CommonsChime = {
    async play() {
      ctx ||= new AudioContext();
      if (ctx.state !== "running") await ctx.resume();
      if (ctx.currentTime < until) return until - ctx.currentTime; // already ringing
      const t0 = ctx.currentTime + 0.05;
      const out = new GainNode(ctx, { gain: 0.35 });
      out.connect(ctx.destination);
      for (let r = 0; r < ROUNDS; r++) for (let b = 0; b < BEEPS; b++) {
        const t = t0 + r * ROUND + b * GAP;
        for (const [freq, level] of [[1760, 1], [3520, 0.25]]) {
          const osc = new OscillatorNode(ctx, { type: "sine", frequency: freq });
          const env = new GainNode(ctx, { gain: 0 });
          env.gain.setValueAtTime(0, t);
          env.gain.linearRampToValueAtTime(level, t + 0.005);
          env.gain.setValueAtTime(level, t + BEEP);
          env.gain.linearRampToValueAtTime(0, t + BEEP + 0.03);
          osc.connect(env).connect(out);
          osc.start(t); osc.stop(t + BEEP + 0.05);
        }
      }
      until = t0 + (ROUNDS - 1) * ROUND + BEEPS * GAP;
      return until - ctx.currentTime;
    },
  };
})(self);
