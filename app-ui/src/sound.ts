/* Calm, organic UI sounds: a soft two-tone sine through a low-pass filter.
   Four moments only - message sent, item saved, a toggle flipped, an action finished.
   Never overlapping, never on scroll, navigation or ordinary taps. */
export type Blip = 'sent' | 'saved' | 'toggle' | 'done';
const KEY = 'eg-sound';
let ctx: AudioContext | null = null;
let last = 0;

export function soundEnabled(): boolean {
    try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}
export function setSoundEnabled(v: boolean) {
    try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* private mode */ }
}

function ac(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
        const C = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!C) return null;
        if (!ctx) ctx = new C();
        if (ctx!.state === 'suspended') ctx!.resume().catch(() => {});
        return ctx;
    } catch { return null; }
}

function tone(c: AudioContext, freq: number, start: number, dur: number, peak: number) {
    const o = c.createOscillator();
    const g = c.createGain();
    const f = c.createBiquadFilter();
    o.type = 'sine';
    o.frequency.value = freq;
    f.type = 'lowpass';
    f.frequency.value = 1600;
    const t = c.currentTime + start;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
}

export function blip(kind: Blip) {
    if (!soundEnabled()) return;
    const now = Date.now();
    if (now - last < 140) return;   // nothing fires in a burst
    last = now;
    const c = ac();
    if (!c) return;
    if (kind === 'toggle') { tone(c, 520, 0, 0.09, 0.022); }
    else if (kind === 'saved') { tone(c, 640, 0, 0.1, 0.02); tone(c, 800, 0.05, 0.11, 0.014); }
    else if (kind === 'sent') { tone(c, 460, 0, 0.1, 0.022); tone(c, 590, 0.06, 0.12, 0.013); }
    else { tone(c, 560, 0, 0.1, 0.02); tone(c, 700, 0.07, 0.13, 0.013); }
}
