/**
 * Ringtone — a classic dual-tone phone ring, generated with the Web Audio
 * API (no audio file needed). Plays while the donor's phone is ringing
 * and stops when the call is answered or declined.
 *
 * Graceful by design: if audio is blocked (no user gesture yet) or the
 * API is unavailable, it does nothing — the visual ringing still shows.
 * Never throws.
 */

let ctx: AudioContext | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let nodes: OscillatorNode[] = [];
let gain: GainNode | null = null;

function getContext(): AudioContext | null {
  try {
    if (typeof window === "undefined") return null;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** One ring burst: two tones together for ~0.4s, then a pause. */
function ringOnce(ac: AudioContext): void {
  try {
    const g = ac.createGain();
    g.gain.value = 0.08;
    g.connect(ac.destination);
    gain = g;
    nodes = [];
    for (const freq of [941, 1209]) {
      const osc = ac.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(g);
      osc.start();
      osc.stop(ac.currentTime + 0.4);
      nodes.push(osc);
    }
  } catch {
    // Ignore.
  }
}

/** Start the ringing loop. Safe to call repeatedly — it restarts cleanly. */
export function startRing(): void {
  try {
    stopRing();
    const ac = getContext();
    if (!ac) return;
    ringOnce(ac);
    timer = setInterval(() => {
      const c = getContext();
      if (c) ringOnce(c);
    }, 1000);
  } catch {
    // Ignore.
  }
}

/** Stop the ringing loop and silence any playing tone. */
export function stopRing(): void {
  try {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    for (const osc of nodes) {
      try {
        osc.stop();
      } catch {
        // Already stopped.
      }
    }
    nodes = [];
    if (gain) {
      try {
        gain.disconnect();
      } catch {
        // Already disconnected.
      }
      gain = null;
    }
  } catch {
    // Ignore.
  }
}
