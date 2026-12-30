// Singleton 3-tier alarm controller using the app's real loud audio files (/sounds/warning.mp3 & critical.mp3)
// with loud Web Audio synth fallback. Guarantees zero overlapping audio & instant stop on 0% / Silence.
// Tiers: 'off' (0% default) | 'warning' (+30%) | 'critical' (+60%) | 'emergency' (Fail S-17)

let audioEl = null;
let audioCtx = null;
let activeTimer = null;
let activeTimeouts = new Set();
let activeOscs = new Set();
let activeGains = new Set();
let currentTier = 'off';
let generation = 0;
let masterVolume = 1.0;
let autoSilenceSec = 60;
let autoSilenceTimer = null;

export function setAlarmSettings({ volumePct, timeoutSec } = {}) {
  if (typeof volumePct === 'number' && isFinite(volumePct)) {
    masterVolume = Math.max(0, Math.min(1, volumePct / 100));
    if (audioEl) audioEl.volume = masterVolume;
  }
  if (typeof timeoutSec === 'number' && isFinite(timeoutSec) && timeoutSec >= 5) {
    autoSilenceSec = timeoutSec;
  }
}

function ensureCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function stopHtmlAudio() {
  if (!audioEl) return;
  const el = audioEl;
  audioEl = null;
  try {
    el.pause();
    el.currentTime = 0;
    el.loop = false;
    el.removeAttribute('src');
    el.load();
  } catch {}
}

function stopSynth() {
  if (activeTimer) {
    clearInterval(activeTimer);
    activeTimer = null;
  }
  activeTimeouts.forEach((id) => clearTimeout(id));
  activeTimeouts.clear();

  activeGains.forEach((gain) => {
    try {
      if (audioCtx) {
        gain.gain.cancelScheduledValues(audioCtx.currentTime);
        gain.gain.setValueAtTime(0, audioCtx.currentTime);
      }
      gain.disconnect();
    } catch {}
  });
  activeGains.clear();

  activeOscs.forEach((osc) => {
    try {
      osc.stop();
      osc.disconnect();
    } catch {}
  });
  activeOscs.clear();
}

function stopCurrent() {
  generation += 1;
  if (autoSilenceTimer) {
    clearTimeout(autoSilenceTimer);
    autoSilenceTimer = null;
  }
  stopHtmlAudio();
  stopSynth();
}

// Loud Web Audio siren fallback ONLY used if the MP3/MPEG files fail to play
function startLoudFallback(tier, gen) {
  if (gen !== generation || currentTier !== tier) return;
  try {
    const ctx = ensureCtx();
    if (!ctx) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = tier === 'warning' ? 'triangle' : 'square';
    const low = tier === 'warning' ? 620 : tier === 'emergency' ? 880 : 680;
    const high = tier === 'warning' ? 880 : tier === 'emergency' ? 1320 : 1080;
    osc1.frequency.setValueAtTime(low, ctx.currentTime);
    osc2.frequency.setValueAtTime(low + 6, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(tier === 'warning' ? 0.28 : 0.36, ctx.currentTime + 0.05);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    activeOscs.add(osc1);
    activeOscs.add(osc2);
    activeGains.add(gain);
    osc1.start();
    osc2.start();

    let flip = false;
    const period = tier === 'warning' ? 520 : tier === 'emergency' ? 220 : 380;
    activeTimer = setInterval(() => {
      if (gen !== generation || currentTier !== tier) return;
      flip = !flip;
      const target = flip ? high : low;
      osc1.frequency.setTargetAtTime(target, ctx.currentTime, 0.04);
      osc2.frequency.setTargetAtTime(target + 6, ctx.currentTime, 0.04);
    }, period);
  } catch {
    stopSynth();
  }
}

function playRealAudioChain(urls, { volume = 1.0, playbackRate = 1.0 }, tier, gen) {
  const [url, ...rest] = urls;
  if (!url) {
    startLoudFallback(tier, gen);
    return;
  }
  const el = new Audio(url);
  el.loop = true;
  el.volume = volume;
  el.playbackRate = playbackRate;
  audioEl = el;

  const p = el.play();
  if (p && typeof p.then === 'function') {
    p.then(() => {
      // User already clicked 0% / Silence before play() resolved — stop immediately
      if (gen !== generation || currentTier !== tier) {
        try {
          el.pause();
          el.currentTime = 0;
          el.removeAttribute('src');
          el.load();
        } catch {}
        if (audioEl === el) audioEl = null;
      }
    }).catch(() => {
      if (audioEl === el) audioEl = null;
      if (gen === generation && currentTier === tier) {
        playRealAudioChain(rest, { volume, playbackRate }, tier, gen);
      }
    });
  }
}

export function setAlarmTier(tier = 'off') {
  if (tier === 'off') {
    stopCurrent();
    currentTier = 'off';
    return;
  }
  if (tier === currentTier && (audioEl || activeOscs.size > 0)) return;
  stopCurrent();
  currentTier = tier;
  if (typeof window === 'undefined') return;

  const gen = generation;
  // Honor real Settings -> Siren Auto-Silence Timeout
  if (autoSilenceSec > 0) {
    autoSilenceTimer = setTimeout(() => {
      if (gen === generation) stopAllAlarms();
    }, autoSilenceSec * 1000);
  }
  if (tier === 'warning') {
    // Tier 1 (+30%): real loud warning audio
    playRealAudioChain(
      ['/sounds/warning.mp3', '/sounds/warning.mpeg'],
      { volume: Math.min(1, masterVolume * 0.95), playbackRate: 1.0 },
      tier,
      gen
    );
  } else if (tier === 'critical') {
    // Tier 2 (+60%): real full-volume critical siren
    playRealAudioChain(
      ['/sounds/critical.mp3', '/sounds/critical.mpeg'],
      { volume: masterVolume, playbackRate: 1.0 },
      tier,
      gen
    );
  } else if (tier === 'emergency') {
    // Tier 3 (Fail S-17): real critical siren pitched/sped up for urgent emergency klaxon feel
    playRealAudioChain(
      ['/sounds/critical.mp3', '/sounds/critical.mpeg'],
      { volume: masterVolume, playbackRate: 1.32 },
      tier,
      gen
    );
  }
}

export function stopAllAlarms() {
  stopCurrent();
  currentTier = 'off';
}
