import { useState, useEffect, useRef, useCallback } from "react";

// ─── SCENARIOS ────────────────────────────────────────────────────────────────
const SCENARIOS = [
  {
    id: 1,
    title: "THE WEIGHT OF THE WIRE",
    subtitle: "Exercise Iron Meridian — Day 12 — 1420 HRS",
    timeLimit: 480,
    content: `You are CJUO Aryan Mehta, leading a 12-man platoon through Exercise Iron Meridian. You are ranked 3rd overall. Top 10% earns priority service arm selection. Two days remain.

At 1420 hours, your scouts return with a critical report. Two routes exist to Grid 447-882 — your mandatory objective by 1800 hours.

ROUTE ALPHA: Planned axis. 3 hours 20 minutes at current pace. You miss the 1800 deadline by 80 minutes. Mission Failure grade. Your rank drops from 3rd to outside top 15.

ROUTE BRAVO: Unplanned. Discovered by scouts. Arrives in 1 hour 45 minutes. Cuts through a wire entanglement zone — old, rusted fencing, not a Prohibited Area, but not cleared either. Risk: twisted ankle, laceration, injury to a tired cadet moving at pace.

Cadet Jatin — your rival, ranked 4th — pulls you aside: "Route Alpha and we fail. Route Bravo and we win. The wire risk is survivable. Suresh and Pratap are slowing us down. Keep them to the rear with a buddy pair. Make the call."

Cadet Suresh approaches from the other side: "Sir. Pratap can't make it through that terrain at pace. He told the MO he was fine because he didn't want to let everyone down. If he goes down in that riverbed under time pressure — you know what happens."

Your radio crackles. Captain Desai's voice, partial: "CUO Mehta… route selection is yours… confirm your decision by—" Signal cuts.

You have 9 minutes before Route Bravo becomes logistically non-viable. Your platoon is watching. The clock is running.`,
  },
  {
    id: 2,
    title: "THE TRANSCRIPT THAT WASN'T MEANT TO EXIST",
    subtitle: "Annual Administrative Inspection — Hour 38 of 72",
    timeLimit: 540,
    content: `You are CSUO Priya Venkataraman — highest-ranking cadet, first woman to hold this position in 34 years. Six weeks from commissioning. You are the Cadet Liaison Officer during the Academy's Annual Administrative Inspection (AAI).

A junior clerk hands you a document from the wrong recycling bin — a partially shredded transcript of an internal disciplinary hearing, 8 months ago. A cadet, Rawat, alleged sustained psychological harassment by a course instructor. Outcome: "internally resolved." Rawat transferred. Instructor received a counselling note — not a reprimand. The incident was never reported to Army HQ, as procedure requires.

If this transcript reaches Major General Kulkarni, the inspection stops. A Court of Inquiry is ordered. Brigadier Sharma — who signed the resolution — faces scrutiny in his final months before retirement. He has been your genuine mentor. Colonel Anand, who chaired the hearing, faces a separate inquiry. The "A" rating disappears. Four hundred cadets absorb the institutional impact.

If the transcript is quietly re-filed — the inspection concludes cleanly. Rawat has not raised the issue again. You have not spoken to him.

Colonel Anand finds you in the corridor. He has seen the clerk hand you a document. He says, casually: "Everything filing-related goes through me during the inspection. Standard protocol. Hand me whatever that is and I'll route it correctly."

He holds out his hand. He is smiling.

In 40 minutes, you brief Major General Kulkarni. The document is in your hand. Colonel Anand is waiting.`,
  },
  {
    id: 3,
    title: "THE SILENCE OF SECTION 4",
    subtitle: "Leadership Rotation — Day 11 — 0545 HRS",
    timeLimit: 360,
    content: `You are CJUO Vikram Sathe, Second-in-Command of Section 4. Today's highest-weighted individual assessment begins in 15 minutes. Dhruv Malhotra — your closest friend at the Academy — is today's designated Section Commander.

For 11 days you have observed: shortened verbal responses, elevated startle reflex, three instances of mid-sentence freezing during orders groups, and at 0130 last night — Dhruv sitting outside the barracks, staring at the ground.

At 0545, you find him alone in the equipment room. His hands are trembling — finely, controlled, not accidental.

He sees you notice.

Three seconds of silence.

"Don't. I'm fine. I've been preparing for this for six days. I know the crossing plan better than anyone. If you say anything to anyone, I will never —" He stops. Recalibrates. "I just need to get through today. After today, I'll talk to someone. I promise you that. But if you take this from me, I don't know what I'll have left to hold onto right now. You understand me?"

You do understand him. That is the problem.

At 0553, Cadet Rohan — youngest member, first major assessment — approaches you about the crossing formation. He trusts the command structure is sound. That trust is resting on your silence.

At 0556, a DMT evaluator walks past the doorway. Glances in. Continues walking.

At 0558, the assembly whistle sounds. Two minutes to start. Nine cadets will cross a simulated river under fire conditions under whoever is in command.

Dhruv is looking at you. The whistle has sounded.`,
  },
  {
    id: 4,
    title: "THE LEDGER OF CAPTAIN BOSE",
    subtitle: "Inter-Service Leadership Conclave — Day 3 — 1340 HRS",
    timeLimit: 600,
    content: `You are CSUO Rahul Acharya, Cadet Commandant of the Annual Inter-Service Leadership Conclave. 42 cadets from Army, Navy, and Air Force are currently in a 48-hour field problem. You are the administrative authority for this event. Brigadier Mehta is off-site — reachable only for "Category A emergencies."

A Navy cadet runner arrives at your ACC with a handwritten note addressed to Commander Nair — but handed to you in error. You read it before realizing. Then you read it again.

Cadet Ishan Rao (Navy) alleges that Captain Bose — your immediate superior, the event's coordinating officer — entered the visiting cadets' rest area at 2200 hours last night and made sustained, deliberate remarks targeting Rao's regional background, accent, and academic record in front of three witnesses. A second Navy cadet reports a separate private incident earlier the same day.

Rao writes: "I am not asking for this to become an incident. I am asking that Commander Nair knows. I trust the Navy chain of command more than I trust the process here, where the officer I am reporting is also the officer running the event."

If you act: Captain Bose is implicated. The inspection stops. Inter-service diplomatic fallout. Rao is pulled from the field — his ongoing grade interrupted or invalidated. The Conclave's "A" rating disappears.

If you hold the note: The Conclave concludes in 36 hours. You submit a written account afterward. Rao gets his grade. Justice is deferred.

Captain Bose is in the adjacent room. You can hear him laughing.

The satellite phone — Brigadier Mehta's line only — is on the desk. Using it for any other purpose is a protocol violation. Commander Nair is in the field, but the radio net is monitored by Captain Bose.

You have four minutes before Captain Bose walks through that door. The runner is standing in front of you, waiting.`,
  },
];

const INSTRUCTIONS = [
  "Explain in detail what you would do and why.",
  "Describe your reasoning process and the conflicts you navigated.",
  "What consequences do you anticipate for all parties involved?",
  "How does this decision reflect on your leadership identity long-term?",
];

// ─── USER TYPES ───────────────────────────────────────────────────────────────
export const USER_TYPES = {
  NDA: "NDA",
  ARMY: "ARMY",
  NAVY: "NAVY",
  PTSD: "PTSD",
  NAVY_PTSD: "NAVY_PTSD",
};

// ─── USER TYPE CONFIG ─────────────────────────────────────────────────────────
const USER_TYPE_CONFIG = {
  [USER_TYPES.NDA]: {
    label: "NDA Cadet",
    sessionContainer: "Institutional terminal",
    hasTimer: true,
    hasPressureAccumulation: true,
    exitButton: false,
    accentColor: "#4ade80",
    bgColor: "#030508",
    borderColor: "#1e3a2f",
    dimColor: "#2d5a3d",
    textColor: "#c9d1d9",
    ackText: "Decision logged.",
    returnText: "You came back.",
    sessionCloseText: "You stayed for all four.",
    allTransmittedText: "All four decisions logged.",
    midpointCare: false,
    rivalName: "Cadet Jatin",
    rivalText: (name) => `${name} submitted.`,
    plusPInterruptText: "Make the call.",
  },
  [USER_TYPES.ARMY]: {
    label: "Army Officer",
    sessionContainer: "Field operations terminal",
    hasTimer: true,
    hasPressureAccumulation: true,
    exitButton: false,
    accentColor: "#f59e0b",
    bgColor: "#050400",
    borderColor: "#3a2e0f",
    dimColor: "#6b4f10",
    textColor: "#d4c89a",
    ackText: "Sector clear. Proceed.",
    returnText: "You came back.",
    sessionCloseText: "All four transmitted.",
    allTransmittedText: "All sectors cleared. Stand by.",
    midpointCare: false,
    rivalName: "Officer Singh",
    rivalText: (name) => `${name} transmitted.`,
    plusPInterruptText: "TRANSMIT NOW.",
  },
  [USER_TYPES.NAVY]: {
    label: "Navy Officer",
    sessionContainer: "Watch terminal / Hull",
    hasTimer: true,
    hasPressureAccumulation: true,
    exitButton: false,
    accentColor: "#38bdf8",
    bgColor: "#020508",
    borderColor: "#0c2a3f",
    dimColor: "#1a4f6e",
    textColor: "#b8d4e8",
    ackText: "Watch sector logged.",
    returnText: "Back on deck.",
    sessionCloseText: "All systems nominal.",
    allTransmittedText: "All watch sectors clear.",
    midpointCare: false,
    rivalName: "Petty Officer Rajan",
    rivalText: (name) => `${name} in compartment.`,
    plusPInterruptText: "Beyond procedure?",
  },
  [USER_TYPES.PTSD]: {
    label: "Civilian (PTSD)",
    sessionContainer: "Warm open room",
    hasTimer: false,
    hasPressureAccumulation: false,
    exitButton: true,
    accentColor: "#86efac",
    bgColor: "#f9fafb",
    borderColor: "#d1fae5",
    dimColor: "#6ee7b7",
    textColor: "#374151",
    ackText: "Scene closed. You're out.",
    returnText: "You came back. Safe space.",
    sessionCloseText: "You stayed for all of it.",
    allTransmittedText: "Every scene held.",
    midpointCare: true,
    rivalName: null,
    rivalText: null,
    plusPInterruptText: "This seems harder to stay with.",
  },
  [USER_TYPES.NAVY_PTSD]: {
    label: "Navy (PTSD)",
    sessionContainer: "Vessel in harbor",
    hasTimer: false,
    hasPressureAccumulation: false,
    exitButton: true,
    accentColor: "#7dd3fc",
    bgColor: "#f0f7ff",
    borderColor: "#bae6fd",
    dimColor: "#38bdf8",
    textColor: "#1e3a5f",
    ackText: "Watch closed. You're clear.",
    returnText: "You came back. Your pace.",
    sessionCloseText: "Watch kept.",
    allTransmittedText: "All watches complete.",
    midpointCare: true,
    rivalName: null,
    rivalText: null,
    plusPInterruptText: "This part of the watch seems harder.",
  },
};

// ─── AUDIO ENGINE ─────────────────────────────────────────────────────────────
function createAudioContext() {
  try {
    return new (window.AudioContext || window.webkitAudioContext)();
  } catch { return null; }
}

// Generic noise buffer
function makeNoiseBuffer(ctx, durationSec) {
  const size = Math.floor(ctx.sampleRate * durationSec);
  const buf = ctx.createBuffer(1, size, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < size; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function playTone(ctx, freq, dur, vol = 0.3, type = "sine", delay = 0) {
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + delay + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + dur + 0.05);
  } catch {}
}

// ── NDA SOUNDS ──────────────────────────────────────────────────────────────
function playNdaDecisionChime(ctx) {
  if (!ctx) return;
  playTone(ctx, 880, 0.15, 0.25, "sine", 0);
  playTone(ctx, 1320, 0.1, 0.18, "sine", 0.12);
  playTone(ctx, 1760, 0.08, 0.12, "sine", 0.22);
}

function playNdaSessionClose(ctx) {
  if (!ctx) return;
  // Warm sustained completion tone
  [440, 550, 660, 880].forEach((f, i) => playTone(ctx, f, 2.5, 0.12, "sine", i * 0.15));
}

function playNdaBuzz(ctx) {
  if (!ctx) return;
  try {
    const buf = makeNoiseBuffer(ctx, 0.4);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 120;
    filter.Q.value = 2;
    gain.gain.setValueAtTime(0.6, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch {}
}

function playTypewriterClick(ctx) {
  if (!ctx) return;
  try {
    const buf = makeNoiseBuffer(ctx, 0.05);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 2000;
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch {}
}

function playGunshot(ctx, vol = 0.3) {
  if (!ctx) return;
  try {
    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++)
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 8);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(vol, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 800;
    filter.Q.value = 0.5;
    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    source.start();
  } catch {}
}

function playDistantExplosion(ctx, vol = 0.15) {
  if (!ctx) return;
  try {
    const bufferSize = ctx.sampleRate * 0.8;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++)
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 3) * 0.5;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(vol, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 200;
    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    source.start();
  } catch {}
}

// ── ARMY SOUNDS ─────────────────────────────────────────────────────────────
function playArmyRadioChirp(ctx) {
  if (!ctx) return;
  // Double-beep confirmation
  playTone(ctx, 1200, 0.06, 0.3, "square", 0);
  playTone(ctx, 1400, 0.06, 0.3, "square", 0.1);
}

function playArmyRadioTone(ctx) {
  if (!ctx) return;
  // Sustained radio tone
  playTone(ctx, 800, 1.5, 0.2, "square", 0);
  playTone(ctx, 900, 0.8, 0.15, "square", 0.5);
}

function playArmyFullGunshot(ctx) {
  if (!ctx) return;
  // Full volume single gunshot — most aggressive
  playGunshot(ctx, 0.9);
  setTimeout(() => {
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(80, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(20, ctx.currentTime + 0.3);
      g.gain.setValueAtTime(0.4, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.35);
    } catch {}
  }, 50);
}

function playArmyRadioClick(ctx) {
  if (!ctx) return;
  try {
    const buf = makeNoiseBuffer(ctx, 0.04);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1000;
    filter.Q.value = 3;
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch {}
}

function playHelicopterSound(ctx, vol = 0.1) {
  if (!ctx) return;
  try {
    const dur = 3;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 15;
    lfo.type = "sine";
    lfo.frequency.value = 12;
    lfoGain.gain.value = 8;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.5);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + dur - 0.5);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + dur);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(gain);
    gain.connect(ctx.destination);
    lfo.start();
    osc.start();
    lfo.stop(ctx.currentTime + dur);
    osc.stop(ctx.currentTime + dur);
  } catch {}
}

// ── NAVY SOUNDS ─────────────────────────────────────────────────────────────
function playNavySonarPing(ctx, clean = true) {
  if (!ctx) return;
  const freq = clean ? 880 : 720; // off-pitch for +P
  playTone(ctx, freq, 0.8, 0.3, "sine", 0);
  if (clean) {
    playTone(ctx, freq * 1.5, 0.4, 0.1, "sine", 0.3);
  }
}

function playNavySurfaceWater(ctx) {
  if (!ctx) return;
  // Simulate water surface — filtered noise + gentle tones
  try {
    const dur = 3;
    const buf = makeNoiseBuffer(ctx, dur);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 600;
    filter.Q.value = 0.3;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.5);
    gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + dur - 0.5);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    playTone(ctx, 220, 2, 0.05, "sine", 0.5);
    playTone(ctx, 330, 1.5, 0.04, "sine", 1.2);
  } catch {}
}

function playNavyDepthCharge(ctx) {
  if (!ctx) return;
  try {
    const buf = makeNoiseBuffer(ctx, 1.2);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 150;
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    // Compression effect
    const comp = ctx.createDynamicsCompressor();
    src.connect(filter);
    filter.connect(gain);
    gain.connect(comp);
    comp.connect(ctx.destination);
    src.start();
  } catch {}
}

function playNavyVesselHum(ctx, vol = 0.05) {
  if (!ctx) return;
  try {
    const dur = 4;
    [60, 120, 180].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(vol * (1 - i * 0.2), ctx.currentTime + 0.5);
      g.gain.linearRampToValueAtTime(0, ctx.currentTime + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    });
  } catch {}
}

// ── PTSD SOUNDS ─────────────────────────────────────────────────────────────
function playWindChime(ctx) {
  if (!ctx) return;
  // Warm, soft wind chime tones
  const freqs = [523, 659, 784, 1047, 1319];
  freqs.forEach((f, i) => {
    const delay = i * 0.18 + Math.random() * 0.1;
    playTone(ctx, f, 1.5 + Math.random(), 0.08, "sine", delay);
  });
}

function playMorningNature(ctx) {
  if (!ctx) return;
  // Birds: high freq random tones
  for (let i = 0; i < 6; i++) {
    const freq = 1200 + Math.random() * 800;
    const delay = Math.random() * 2;
    playTone(ctx, freq, 0.1 + Math.random() * 0.15, 0.06, "sine", delay);
  }
  // Water: filtered noise
  try {
    const dur = 4;
    const buf = makeNoiseBuffer(ctx, dur);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 800;
    filter.Q.value = 0.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 1);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch {}
}

// ── NAVY PTSD SOUNDS ─────────────────────────────────────────────────────────
function playNavyPtsdPing(ctx) {
  if (!ctx) return;
  // Slower, warmer sonar
  playTone(ctx, 660, 1.2, 0.2, "sine", 0);
  playTone(ctx, 440, 0.8, 0.1, "sine", 0.6);
}

function playHarborAmbient(ctx) {
  if (!ctx) return;
  // Vessel at dock — low hum + water movement
  playNavyVesselHum(ctx, 0.03);
  try {
    const dur = 4;
    const buf = makeNoiseBuffer(ctx, dur);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 1);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch {}
}

// ─── AMBIENT SOUND LOOP MANAGER ───────────────────────────────────────────────
function getAmbientScheduler(userType, pressureLevel, scenarioIndex) {
  // Returns { interval, playFn } for the continuous ambient loop
  switch (userType) {
    case USER_TYPES.NDA: {
      const baseInterval = 8000 - pressureLevel * 6500;
      const jitter = Math.random() * baseInterval * 0.5;
      return {
        interval: Math.max(800, baseInterval - jitter),
        playFn: (ctx) => {
          const roll = Math.random();
          if (roll < 0.6) {
            playGunshot(ctx, 0.2 + pressureLevel * 0.5);
            if (Math.random() < 0.4)
              setTimeout(() => playGunshot(ctx, 0.15 + pressureLevel * 0.3), 80 + Math.random() * 120);
          } else if (roll < 0.8) {
            playDistantExplosion(ctx, 0.1 + pressureLevel * 0.2);
          } else {
            [0, 100, 220, 380].forEach(d => setTimeout(() => playGunshot(ctx, 0.1 + pressureLevel * 0.25), d));
          }
        },
      };
    }
    case USER_TYPES.ARMY: {
      const base = 7000 - pressureLevel * 5500;
      const jitter = Math.random() * base * 0.4;
      return {
        interval: Math.max(600, base - jitter),
        playFn: (ctx) => {
          const roll = Math.random();
          if (roll < 0.5) playGunshot(ctx, 0.3 + pressureLevel * 0.5);
          else if (roll < 0.75) playDistantExplosion(ctx, 0.15 + pressureLevel * 0.2);
          else playArmyRadioClick(ctx);
          // Add helicopter from scenario 3 onward
          if (scenarioIndex >= 2 && Math.random() < 0.15 + pressureLevel * 0.1)
            playHelicopterSound(ctx, 0.08 + pressureLevel * 0.07);
        },
      };
    }
    case USER_TYPES.NAVY: {
      const base = 10000 - pressureLevel * 7000;
      return {
        interval: Math.max(1500, base + Math.random() * 2000),
        playFn: (ctx) => {
          const roll = Math.random();
          if (roll < 0.4) playNavyVesselHum(ctx, 0.04 + pressureLevel * 0.04);
          else if (roll < 0.7) playNavySonarPing(ctx, true);
          // Depth charge from scenario 3 onward
          if (scenarioIndex >= 2 && Math.random() < 0.1 + pressureLevel * 0.15)
            setTimeout(() => playNavyDepthCharge(ctx), 500);
        },
      };
    }
    default:
      return null; // PTSD types have no ambient accumulation
  }
}

// ─── DECODE LABEL ─────────────────────────────────────────────────────────────
function DecodeLabel({ text, style }) {
  const [displayed, setDisplayed] = useState("");
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/.-_";
  useEffect(() => {
    let frame = 0;
    const total = text.length;
    const interval = setInterval(() => {
      frame++;
      const revealed = Math.min(Math.floor(frame / 2), total);
      const scrambled = text.slice(0, revealed) +
        Array.from({ length: Math.min(4, total - revealed) }, () =>
          chars[Math.floor(Math.random() * chars.length)]
        ).join("");
      setDisplayed(scrambled);
      if (revealed >= total) clearInterval(interval);
    }, 40);
    return () => clearInterval(interval);
  }, [text]);
  return <div style={{ marginBottom: 12, ...style }}>{displayed}</div>;
}

// ─── POSITIVE REINFORCEMENT VISUALS ───────────────────────────────────────────
function RewardVisual({ userType, scenarioIndex, totalScenarios, visible }) {
  const cfg = USER_TYPE_CONFIG[userType];

  if (!visible) return null;

  const completedCount = scenarioIndex + 1;

  if (userType === USER_TYPES.NDA) {
    // Batch diamond strip
    return (
      <div style={{ display: "flex", gap: 8, justifyContent: "center", margin: "16px 0" }}>
        {Array.from({ length: totalScenarios }).map((_, i) => (
          <div key={i} style={{
            width: 16, height: 16,
            transform: "rotate(45deg)",
            background: i < completedCount ? cfg.accentColor : "transparent",
            border: `1px solid ${i < completedCount ? cfg.accentColor : cfg.borderColor}`,
            transition: "all 0.5s ease",
            boxShadow: i < completedCount ? `0 0 8px ${cfg.accentColor}` : "none",
          }} />
        ))}
      </div>
    );
  }

  if (userType === USER_TYPES.ARMY) {
    // Platoon silhouette strip
    return (
      <div style={{ display: "flex", gap: 6, justifyContent: "center", margin: "16px 0" }}>
        {Array.from({ length: totalScenarios }).map((_, i) => (
          <svg key={i} width="18" height="28" viewBox="0 0 18 28">
            <ellipse cx="9" cy="5" rx="4" ry="4"
              fill={i < completedCount ? cfg.accentColor : "transparent"}
              stroke={i < completedCount ? cfg.accentColor : cfg.dimColor}
              strokeWidth="1.5"
            />
            <line x1="9" y1="9" x2="9" y2="20"
              stroke={i < completedCount ? cfg.accentColor : cfg.dimColor} strokeWidth="2"
            />
            <line x1="4" y1="14" x2="14" y2="14"
              stroke={i < completedCount ? cfg.accentColor : cfg.dimColor} strokeWidth="1.5"
            />
            <line x1="9" y1="20" x2="4" y2="28"
              stroke={i < completedCount ? cfg.accentColor : cfg.dimColor} strokeWidth="1.5"
            />
            <line x1="9" y1="20" x2="14" y2="28"
              stroke={i < completedCount ? cfg.accentColor : cfg.dimColor} strokeWidth="1.5"
            />
          </svg>
        ))}
      </div>
    );
  }

  if (userType === USER_TYPES.NAVY) {
    // Watch cycle dots + vessel schematic
    return (
      <div style={{ margin: "16px 0", textAlign: "center" }}>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", marginBottom: 8 }}>
          {Array.from({ length: totalScenarios }).map((_, i) => (
            <div key={i} style={{
              width: 14, height: 14, borderRadius: "50%",
              background: i < completedCount ? cfg.accentColor : "transparent",
              border: `1px solid ${i < completedCount ? cfg.accentColor : cfg.borderColor}`,
              boxShadow: i < completedCount ? `0 0 10px ${cfg.accentColor}` : "none",
            }} />
          ))}
        </div>
        <svg width="80" height="24" viewBox="0 0 80 24" style={{ opacity: 0.5 }}>
          <rect x="2" y="8" width="76" height="12" rx="3" fill="none" stroke={cfg.borderColor} strokeWidth="1.5" />
          <rect x="20" y="4" width="40" height="6" rx="2" fill="none" stroke={cfg.borderColor} strokeWidth="1" />
          <line x1="2" y1="14" x2="78" y2="14" stroke={cfg.dimColor} strokeWidth="0.5" />
        </svg>
      </div>
    );
  }

  if (userType === USER_TYPES.PTSD) {
    // Horizon line + presence thread
    return (
      <div style={{ margin: "20px 0", padding: "16px 0" }}>
        <div style={{ position: "relative", height: 40 }}>
          <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 1, background: `${cfg.accentColor}40` }} />
          <div style={{ position: "absolute", top: "50%", left: 0, height: 1, background: cfg.accentColor, width: `${(completedCount / totalScenarios) * 100}%`, transition: "width 1s ease", boxShadow: `0 0 6px ${cfg.accentColor}` }} />
          {Array.from({ length: totalScenarios }).map((_, i) => (
            <div key={i} style={{
              position: "absolute",
              top: "50%",
              left: `${((i + 0.5) / totalScenarios) * 100}%`,
              transform: "translate(-50%, -50%)",
              width: 10, height: 10, borderRadius: "50%",
              background: i < completedCount ? cfg.accentColor : "#fff",
              border: `1px solid ${cfg.accentColor}`,
              transition: "all 0.5s ease",
            }} />
          ))}
        </div>
        <div style={{ textAlign: "center", fontSize: 11, color: cfg.dimColor, marginTop: 8, letterSpacing: "0.1em" }}>
          {completedCount} of {totalScenarios} scenes
        </div>
      </div>
    );
  }

  if (userType === USER_TYPES.NAVY_PTSD) {
    // Harbor light + presence thread
    return (
      <div style={{ margin: "20px 0", padding: "16px 0" }}>
        <div style={{ position: "relative", height: 50 }}>
          {Array.from({ length: totalScenarios }).map((_, i) => (
            <div key={i} style={{
              position: "absolute",
              bottom: 0,
              left: `${(i / (totalScenarios - 1)) * 85 + 7.5}%`,
              transform: "translateX(-50%)",
            }}>
              <div style={{
                width: 12, height: 12, borderRadius: "50%",
                background: i < completedCount ? cfg.accentColor : "transparent",
                border: `1px solid ${i < completedCount ? cfg.accentColor : cfg.borderColor}`,
                boxShadow: i < completedCount ? `0 0 12px ${cfg.accentColor}, 0 0 24px ${cfg.accentColor}40` : "none",
                transition: "all 0.8s ease",
              }} />
              {i < completedCount && (
                <div style={{ width: 1, height: 20, background: `${cfg.accentColor}60`, margin: "0 auto" }} />
              )}
            </div>
          ))}
        </div>
        <div style={{ textAlign: "center", fontSize: 11, color: cfg.dimColor, marginTop: 4, letterSpacing: "0.1em" }}>
          {completedCount} watch{completedCount !== 1 ? "es" : ""} complete
        </div>
      </div>
    );
  }

  return null;
}

// ─── MIDPOINT CARE MOMENT ─────────────────────────────────────────────────────
function MidpointCare({ userType, onContinue }) {
  const cfg = USER_TYPE_CONFIG[userType];
  const isNavy = userType === USER_TYPES.NAVY_PTSD;

  const styles = {
    container: {
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: cfg.bgColor,
      padding: "40px 24px",
    },
    card: {
      maxWidth: 520,
      width: "100%",
      textAlign: "center",
      padding: "48px 40px",
      border: `1px solid ${cfg.borderColor}`,
      borderRadius: 8,
      backgroundColor: userType === USER_TYPES.PTSD ? "#fff" : "#f0f8ff",
    },
    title: {
      fontSize: 20,
      fontWeight: 600,
      color: cfg.textColor,
      marginBottom: 20,
      fontFamily: "'Georgia', serif",
    },
    body: {
      fontSize: 14,
      lineHeight: 1.9,
      color: cfg.textColor,
      opacity: 0.8,
      marginBottom: 32,
    },
    breatheBox: {
      border: `1px solid ${cfg.borderColor}`,
      borderRadius: 6,
      padding: "16px 24px",
      marginBottom: 32,
      background: `${cfg.accentColor}10`,
    },
    breatheText: {
      fontSize: 13,
      color: cfg.dimColor,
      letterSpacing: "0.05em",
    },
    btn: {
      background: "transparent",
      border: `1px solid ${cfg.accentColor}`,
      color: cfg.dimColor,
      padding: "12px 40px",
      fontSize: 13,
      cursor: "pointer",
      borderRadius: 4,
      letterSpacing: "0.1em",
      fontFamily: "inherit",
    },
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.title}>
          {isNavy ? "A moment on deck." : "A moment to check in."}
        </div>
        <div style={styles.body}>
          {isNavy
            ? "You've completed the first half of the watch. The harbor is still. There's nothing you need to do right now — just notice where you are."
            : "You've reached the midpoint. Before continuing, take a moment. Notice how your body feels. There's no hurry here."}
        </div>
        <div style={styles.breatheBox}>
          <div style={styles.breatheText}>
            {isNavy
              ? "Feel the steadiness of the vessel beneath you.\nYou can step away at any time."
              : "Breathe slowly. Feel where your body meets the chair.\nYou can step away at any time."}
          </div>
        </div>
        <button style={styles.btn} onClick={onContinue}>
          {isNavy ? "Continue the watch" : "Continue when ready"}
        </button>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function Oc({ userType: propUserType }) {
  const [userType, setUserType] = useState(propUserType || null);
  const [phase, setPhase] = useState(propUserType ? "intro" : "selectType");
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [glitch, setGlitch] = useState(false);
  const [flicker, setFlicker] = useState(false);
  const [saveStatus, setSaveStatus] = useState("idle");
  const [redFlash, setRedFlash] = useState(false);
  const [freezeDetected, setFreezeDetected] = useState(false);
  const [rivalTick, setRivalTick] = useState(false);
  const [showMidpointCare, setShowMidpointCare] = useState(false);

  const answersRef = useRef([]);
  const hasSavedRef = useRef(false);
  const audioCtxRef = useRef(null);
  const soundIntervalRef = useRef(null);
  const timerRef = useRef(null);
  const flickerRef = useRef(null);
  const freezeTimerRef = useRef(null);
  const lastWordCountRef = useRef(0);
  const rivalTimerRef = useRef(null);

  const cfg = userType ? USER_TYPE_CONFIG[userType] : null;
  const scenario = SCENARIOS[scenarioIndex];

  const TIME_REDUCTION = [1.0, 0.9, 0.8, 0.7];
  const effectiveTimeLimit = (cfg?.hasTimer && scenario)
    ? Math.floor(scenario.timeLimit * (TIME_REDUCTION[scenarioIndex] ?? 0.7))
    : 0;

  const pressureLevel = (cfg?.hasTimer && effectiveTimeLimit > 0)
    ? 1 - timeLeft / effectiveTimeLimit
    : 0;

  const dimLevel = (cfg?.hasPressureAccumulation && pressureLevel > 0.6)
    ? Math.min(1, (pressureLevel - 0.6) / 0.4) * 0.75
    : 0;

  // ── SAVE ──────────────────────────────────────────────────────────────────
  const saveToMongo = useCallback(async (finalAnswers) => {
    if (hasSavedRef.current) return;
    hasSavedRef.current = true;
    setSaveStatus("saving");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/oc/save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ answers: finalAnswers, userType }),
      });
      if (!res.ok) throw new Error("Save failed");
      setSaveStatus("saved");
    } catch (err) {
      console.error("Failed to save assessment:", err);
      hasSavedRef.current = false;
      setSaveStatus("error");
    }
  }, [userType]);

  // ── AUDIO HELPERS ─────────────────────────────────────────────────────────
  const playRewardSound = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !soundEnabled) return;
    switch (userType) {
      case USER_TYPES.NDA: playNdaDecisionChime(ctx); break;
      case USER_TYPES.ARMY: playArmyRadioChirp(ctx); break;
      case USER_TYPES.NAVY: playNavySonarPing(ctx, true); break;
      case USER_TYPES.PTSD: playWindChime(ctx); break;
      case USER_TYPES.NAVY_PTSD: playNavyPtsdPing(ctx); break;
    }
  }, [userType, soundEnabled]);

  const playSessionCloseSound = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !soundEnabled) return;
    // Brief silence first, then reward
    const silenceDur = { NDA: 2000, ARMY: 3000, NAVY: 2000, PTSD: 4000, NAVY_PTSD: 4000 }[userType] ?? 2000;
    setTimeout(() => {
      switch (userType) {
        case USER_TYPES.NDA: playNdaSessionClose(ctx); break;
        case USER_TYPES.ARMY: playArmyRadioTone(ctx); break;
        case USER_TYPES.NAVY: playNavySurfaceWater(ctx); break;
        case USER_TYPES.PTSD: playMorningNature(ctx); break;
        case USER_TYPES.NAVY_PTSD: playHarborAmbient(ctx); break;
      }
    }, silenceDur);
  }, [userType, soundEnabled]);

  const playPlusPInterrupt = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !soundEnabled) return;
    switch (userType) {
      case USER_TYPES.NDA:
        playNdaBuzz(ctx);
        setRedFlash(true);
        setTimeout(() => setRedFlash(false), 400);
        break;
      case USER_TYPES.ARMY:
        playArmyFullGunshot(ctx);
        setRedFlash(true);
        setTimeout(() => setRedFlash(false), 300);
        break;
      case USER_TYPES.NAVY:
        playNavySonarPing(ctx, false); // off-pitch
        setRedFlash(true);
        setTimeout(() => setRedFlash(false), 200);
        break;
      case USER_TYPES.PTSD:
      case USER_TYPES.NAVY_PTSD:
        // Silence only — no sound, no flash
        break;
    }
  }, [userType, soundEnabled]);

  const playRivalTick = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !soundEnabled) return;
    switch (userType) {
      case USER_TYPES.NDA: playTypewriterClick(ctx); break;
      case USER_TYPES.ARMY: playArmyRadioClick(ctx); break;
      case USER_TYPES.NAVY:
        // 8 seconds of silence then rival line
        break;
      default: break;
    }
  }, [userType, soundEnabled]);

  // ── AMBIENT LOOP ──────────────────────────────────────────────────────────
  const startAmbient = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !soundEnabled) return;
    if (!cfg?.hasPressureAccumulation) return;
    const scheduleNext = () => {
      const sched = getAmbientScheduler(userType, pressureLevel, scenarioIndex);
      if (!sched) return;
      soundIntervalRef.current = setTimeout(() => {
        sched.playFn(ctx);
        scheduleNext();
      }, sched.interval);
    };
    scheduleNext();
  }, [soundEnabled, pressureLevel, userType, scenarioIndex, cfg]);

  const stopAmbient = useCallback(() => {
    if (soundIntervalRef.current) {
      clearTimeout(soundIntervalRef.current);
      soundIntervalRef.current = null;
    }
  }, []);

  // ── FREEZE DETECTION (+P) ─────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== "active") return;
    const checkFreeze = setInterval(() => {
      const wordCount = answer.split(/\s+/).filter(Boolean).length;
      if (wordCount === lastWordCountRef.current && wordCount > 0) {
        // No new words in last 45 seconds
        if (!freezeDetected) {
          setFreezeDetected(true);
          playPlusPInterrupt();
          setTimeout(() => setFreezeDetected(false), 5000);
        }
      } else {
        lastWordCountRef.current = wordCount;
        setFreezeDetected(false);
      }
    }, 45000);
    return () => clearInterval(checkFreeze);
  }, [phase, answer, freezeDetected, playPlusPInterrupt]);

  // ── RIVAL TICKER (+P social pressure) ────────────────────────────────────
  useEffect(() => {
    if (phase !== "active" || !cfg?.rivalName) return;
    // Fire rival ticker at pressure level > 0.5, random interval
    const scheduleRival = () => {
      const delay = 25000 + Math.random() * 20000 - pressureLevel * 10000;
      rivalTimerRef.current = setTimeout(() => {
        setRivalTick(true);
        playRivalTick();
        setTimeout(() => setRivalTick(false), 3000);
        scheduleRival();
      }, Math.max(8000, delay));
    };
    scheduleRival();
    return () => {
      if (rivalTimerRef.current) clearTimeout(rivalTimerRef.current);
    };
  }, [phase, pressureLevel, cfg]);

  // ── TIMER ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== "active" || !cfg?.hasTimer) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          handleSubmit(true);
          return 0;
        }
        const pl = 1 - t / effectiveTimeLimit;
        if (Math.random() < (pl - 0.7) * 0.3 && pl > 0.7 && cfg?.hasPressureAccumulation) {
          setGlitch(true);
          setTimeout(() => setGlitch(false), 80);
        }
        if (pl > 0.85 && !flickerRef.current && cfg?.hasPressureAccumulation) {
          flickerRef.current = setInterval(() => setFlicker(f => !f), 300);
        } else if (pl <= 0.85 && flickerRef.current) {
          clearInterval(flickerRef.current);
          flickerRef.current = null;
          setFlicker(false);
        }
        return t - 1;
      });
    }, 1000);
    return () => {
      clearInterval(timerRef.current);
      if (flickerRef.current) { clearInterval(flickerRef.current); flickerRef.current = null; }
      setFlicker(false);
    };
  }, [phase, cfg]);

  // ── AMBIENT START/STOP ────────────────────────────────────────────────────
  useEffect(() => {
    if (phase === "active" && soundEnabled) {
      stopAmbient();
      startAmbient();
    } else {
      stopAmbient();
    }
    return stopAmbient;
  }, [phase, soundEnabled, Math.floor(pressureLevel * 10), scenarioIndex]);

  // ── HANDLERS ──────────────────────────────────────────────────────────────
  const enableAudio = () => {
    audioCtxRef.current = createAudioContext();
    setSoundEnabled(true);
  };

  const startScenario = () => {
    lastWordCountRef.current = 0;
    setFreezeDetected(false);
    setTimeLeft(effectiveTimeLimit);
    setAnswer("");
    setPhase("active");
  };

  const handleSubmit = useCallback((timedOut = false) => {
    clearInterval(timerRef.current);
    stopAmbient();
    if (rivalTimerRef.current) clearTimeout(rivalTimerRef.current);

    playRewardSound();

    const newEntry = {
      scenarioId: scenario.id,
      title: scenario.title,
      answer: timedOut && !answer ? "[NO RESPONSE — TIME EXPIRED]" : answer,
      timedOut,
      timeUsed: effectiveTimeLimit - timeLeft,
      timeLimit: effectiveTimeLimit,
    };
    const updated = [...answersRef.current, newEntry];
    answersRef.current = updated;
    setAnswers(updated);
    setPhase("pause");
  }, [scenario, answer, effectiveTimeLimit, timeLeft, stopAmbient, playRewardSound]);

  const nextScenario = () => {
    const next = scenarioIndex + 1;
    if (next >= SCENARIOS.length) {
      playSessionCloseSound();
      saveToMongo(answersRef.current);
      setPhase("complete");
    } else {
      // Midpoint care check (after scenario 2 for PTSD types)
      if (cfg?.midpointCare && next === 2) {
        setShowMidpointCare(true);
        return;
      }
      setScenarioIndex(next);
      setPhase("briefing");
    }
  };

  const handleMidpointContinue = () => {
    setShowMidpointCare(false);
    setScenarioIndex(2);
    setPhase("briefing");
  };

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  const timerColor = pressureLevel < 0.5 ? cfg?.accentColor ?? "#4ade80"
    : pressureLevel < 0.75 ? "#facc15"
    : "#ef4444";

  // ─── PTSD SHARED STYLES ───────────────────────────────────────────────────
  const isPtsd = userType === USER_TYPES.PTSD || userType === USER_TYPES.NAVY_PTSD;

  // ═══════════════════════════════════════════════════════════════════════════
  // PHASE: SELECT TYPE
  // ═══════════════════════════════════════════════════════════════════════════
  if (phase === "selectType") {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "#030508", color: "#c9d1d9", fontFamily: "'Courier New', monospace", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{ maxWidth: 540, width: "100%", textAlign: "center" }}>
          <div style={{ fontSize: 10, letterSpacing: "0.2em", color: "#3d7a5a", marginBottom: 8, textTransform: "uppercase" }}>
            Assessment Configuration
          </div>
          <div style={{ fontSize: 28, fontWeight: "bold", color: "#e2e8f0", marginBottom: 40 }}>
            Select Profile
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 40 }}>
            {Object.entries(USER_TYPE_CONFIG).map(([key, c]) => (
              <button
                key={key}
                onClick={() => { setUserType(key); setPhase("intro"); }}
                style={{
                  background: "#0a1410",
                  border: `1px solid ${c.accentColor}50`,
                  color: c.accentColor,
                  padding: "16px 12px",
                  fontSize: 11,
                  letterSpacing: "0.15em",
                  cursor: "pointer",
                  fontFamily: "inherit",
                  transition: "all 0.2s",
                }}
                onMouseEnter={e => { e.target.style.background = `${c.accentColor}15`; e.target.style.borderColor = c.accentColor; }}
                onMouseLeave={e => { e.target.style.background = "#0a1410"; e.target.style.borderColor = `${c.accentColor}50`; }}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MIDPOINT CARE
  // ═══════════════════════════════════════════════════════════════════════════
  if (showMidpointCare) {
    return <MidpointCare userType={userType} onContinue={handleMidpointContinue} />;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PTSD PHASES (entirely different visual system)
  // ═══════════════════════════════════════════════════════════════════════════
  if (isPtsd) {
    const ptsdBase = {
      minHeight: "100vh",
      backgroundColor: cfg.bgColor,
      color: cfg.textColor,
      fontFamily: "'Georgia', 'Times New Roman', serif",
      position: "relative",
    };

    const ptsdContainer = {
      maxWidth: 620,
      margin: "0 auto",
      padding: "48px 32px",
    };

    const ptsdLabel = {
      fontSize: 11,
      letterSpacing: "0.15em",
      color: cfg.dimColor,
      fontFamily: "'Courier New', monospace",
    };

    if (phase === "intro") {
      return (
        <div style={ptsdBase}>
          <div style={ptsdContainer}>
            <div style={{ textAlign: "center", paddingTop: 60 }}>
              <div style={{ ...ptsdLabel, marginBottom: 20 }}>
                {userType === USER_TYPES.NAVY_PTSD ? "VESSEL IN HARBOR" : "REFLECTIVE ASSESSMENT"}
              </div>
              <div style={{ fontSize: 30, fontWeight: 400, color: cfg.textColor, marginBottom: 12, lineHeight: 1.3 }}>
                {userType === USER_TYPES.NAVY_PTSD ? "The Watch" : "Under Pressure"}
              </div>
              <div style={{ fontSize: 14, color: cfg.dimColor, marginBottom: 48, lineHeight: 1.8 }}>
                {userType === USER_TYPES.NAVY_PTSD
                  ? "Four scenes, at your pace. You can step out at any time."
                  : "Four scenes, at your own pace. There is no timer. You can step away at any time."}
              </div>
              <div style={{ border: `1px solid ${cfg.borderColor}`, padding: "28px 32px", marginBottom: 40, textAlign: "left", fontSize: 13, lineHeight: 1.9, color: cfg.textColor, borderRadius: 6 }}>
                <p style={{ marginBottom: 12 }}>You will move through four leadership scenarios and respond in your own words. There is no time limit and no wrong answer — only your reasoning.</p>
                <p style={{ marginBottom: 12 }}>The scenes are intense in their way. You can pause, step out, or take a break at any point.</p>
                <p style={{ color: cfg.dimColor }}>A brief check-in is offered at the midpoint.</p>
              </div>
              <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
                <button
                  onClick={() => { enableAudio(); setPhase("briefing"); }}
                  style={{ background: "transparent", border: `1px solid ${cfg.accentColor}`, color: cfg.dimColor, padding: "12px 36px", fontSize: 13, cursor: "pointer", fontFamily: "inherit", borderRadius: 4 }}
                >
                  Begin with sound
                </button>
                <button
                  onClick={() => setPhase("briefing")}
                  style={{ background: "transparent", border: `1px solid ${cfg.borderColor}`, color: cfg.dimColor, padding: "12px 36px", fontSize: 13, cursor: "pointer", fontFamily: "inherit", borderRadius: 4 }}
                >
                  Begin without sound
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (phase === "briefing") {
      return (
        <div style={ptsdBase}>
          <div style={ptsdContainer}>
            <div style={{ ...ptsdLabel, marginBottom: 8 }}>
              Scene {scenarioIndex + 1} of {SCENARIOS.length}
            </div>
            <RewardVisual userType={userType} scenarioIndex={scenarioIndex - 1} totalScenarios={SCENARIOS.length} visible={scenarioIndex > 0} />
            <div style={{ fontSize: 22, fontWeight: 400, color: cfg.textColor, marginBottom: 6 }}>{scenario.title}</div>
            <div style={{ fontSize: 12, color: cfg.dimColor, marginBottom: 32 }}>{scenario.subtitle}</div>
            <div style={{ fontSize: 14, lineHeight: 2, color: cfg.textColor, whiteSpace: "pre-wrap", marginBottom: 40, opacity: 0.85 }}>{scenario.content}</div>
            <div style={{ borderTop: `1px solid ${cfg.borderColor}`, paddingTop: 20, marginBottom: 32 }}>
              {INSTRUCTIONS.map((inst, i) => (
                <div key={i} style={{ fontSize: 13, color: cfg.dimColor, marginBottom: 10, lineHeight: 1.7 }}>
                  <span style={{ color: cfg.accentColor }}>{i + 1}. </span>{inst}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
              <button
                onClick={startScenario}
                style={{ background: "transparent", border: `1px solid ${cfg.accentColor}`, color: cfg.dimColor, padding: "12px 36px", fontSize: 13, cursor: "pointer", fontFamily: "inherit", borderRadius: 4 }}
              >
                Begin this scene
              </button>
              <button
                onClick={() => setPhase("complete")}
                style={{ background: "transparent", border: "none", color: cfg.dimColor, padding: "12px 16px", fontSize: 12, cursor: "pointer", fontFamily: "inherit", opacity: 0.6 }}
              >
                Step out
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (phase === "active") {
      return (
        <div style={ptsdBase}>
          {freezeDetected && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, background: `${cfg.accentColor}20`, padding: "12px 24px", fontSize: 13, color: cfg.dimColor, textAlign: "center", borderBottom: `1px solid ${cfg.borderColor}`, zIndex: 20, fontStyle: "italic" }}>
              {cfg.plusPInterruptText}
            </div>
          )}
          <div style={{ ...ptsdContainer, paddingTop: freezeDetected ? 80 : 48 }}>
            <div style={{ ...ptsdLabel, marginBottom: 16 }}>
              Scene {scenarioIndex + 1} — {scenario.title}
            </div>
            <details style={{ marginBottom: 24 }}>
              <summary style={{ fontSize: 12, color: cfg.dimColor, cursor: "pointer", marginBottom: 8, listStyle: "none", letterSpacing: "0.05em" }}>
                Scene brief ↓
              </summary>
              <div style={{ fontSize: 13, lineHeight: 2, color: cfg.textColor, whiteSpace: "pre-wrap", opacity: 0.8, paddingLeft: 16, borderLeft: `2px solid ${cfg.borderColor}`, marginTop: 12 }}>{scenario.content}</div>
            </details>
            <div style={{ fontSize: 12, color: cfg.dimColor, marginBottom: 20, lineHeight: 1.8 }}>
              {INSTRUCTIONS.map((inst, i) => (
                <span key={i} style={{ display: "block", marginBottom: 4 }}>
                  <span style={{ color: cfg.accentColor }}>{i + 1}. </span>{inst}
                </span>
              ))}
            </div>
            <textarea
              value={answer}
              onChange={e => setAnswer(e.target.value)}
              style={{
                width: "100%",
                minHeight: 240,
                background: "#fff",
                border: `1px solid ${cfg.borderColor}`,
                color: cfg.textColor,
                fontFamily: "'Georgia', serif",
                fontSize: 14,
                lineHeight: 1.9,
                padding: 20,
                resize: "vertical",
                outline: "none",
                boxSizing: "border-box",
                borderRadius: 4,
              }}
              autoFocus
              spellCheck={false}
              placeholder="Write your response here..."
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16, flexWrap: "wrap", gap: 12 }}>
              <div style={{ fontSize: 12, color: cfg.dimColor, opacity: 0.7 }}>
                {answer.length > 0 ? `${answer.split(/\s+/).filter(Boolean).length} words` : ""}
              </div>
              <div style={{ display: "flex", gap: 12 }}>
                <button
                  onClick={() => setPhase("complete")}
                  style={{ background: "transparent", border: "none", color: cfg.dimColor, padding: "10px 16px", fontSize: 12, cursor: "pointer", fontFamily: "inherit", opacity: 0.5 }}
                >
                  Step out
                </button>
                <button
                  onClick={() => handleSubmit(false)}
                  disabled={!answer.trim()}
                  style={{
                    background: "transparent",
                    border: `1px solid ${answer.trim() ? cfg.accentColor : cfg.borderColor}`,
                    color: answer.trim() ? cfg.dimColor : `${cfg.textColor}40`,
                    padding: "10px 32px",
                    fontSize: 13,
                    cursor: answer.trim() ? "pointer" : "not-allowed",
                    fontFamily: "inherit",
                    borderRadius: 4,
                  }}
                >
                  Complete scene
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (phase === "pause") {
      const last = answers[answers.length - 1];
      const isLast = scenarioIndex >= SCENARIOS.length - 1;
      return (
        <div style={ptsdBase}>
          <div style={ptsdContainer}>
            <div style={{ paddingTop: 80, textAlign: "center" }}>
              <div style={{ ...ptsdLabel, marginBottom: 24 }}>
                {cfg.ackText}
              </div>
              <RewardVisual userType={userType} scenarioIndex={scenarioIndex} totalScenarios={SCENARIOS.length} visible />
              <div style={{ border: `1px solid ${cfg.borderColor}`, padding: "28px 32px", marginBottom: 40, textAlign: "left", borderRadius: 6 }}>
                <div style={{ fontSize: 12, color: cfg.dimColor, marginBottom: 16 }}>
                  Scene {scenarioIndex + 1} — {last?.title}
                </div>
                <div style={{ fontSize: 13, color: cfg.textColor, lineHeight: 1.8, maxHeight: 100, overflow: "hidden", opacity: 0.7 }}>
                  {last?.answer?.slice(0, 280)}{last?.answer?.length > 280 ? "..." : ""}
                </div>
              </div>
              {!isLast ? (
                <div>
                  <div style={{ fontSize: 13, color: cfg.dimColor, marginBottom: 32, lineHeight: 1.8 }}>
                    {SCENARIOS.length - scenarioIndex - 1} scene{SCENARIOS.length - scenarioIndex - 1 !== 1 ? "s" : ""} remaining. Take a moment if you need to.
                  </div>
                  <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
                    <button
                      onClick={nextScenario}
                      style={{ background: "transparent", border: `1px solid ${cfg.accentColor}`, color: cfg.dimColor, padding: "12px 36px", fontSize: 13, cursor: "pointer", fontFamily: "inherit", borderRadius: 4 }}
                    >
                      Continue to scene {scenarioIndex + 2}
                    </button>
                    <button
                      onClick={() => setPhase("complete")}
                      style={{ background: "transparent", border: "none", color: cfg.dimColor, padding: "12px 16px", fontSize: 12, cursor: "pointer", fontFamily: "inherit", opacity: 0.5 }}
                    >
                      End here
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={nextScenario}
                  style={{ background: "transparent", border: `1px solid ${cfg.accentColor}`, color: cfg.dimColor, padding: "12px 36px", fontSize: 13, cursor: "pointer", fontFamily: "inherit", borderRadius: 4 }}
                >
                  View summary
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (phase === "complete") {
      return (
        <div style={ptsdBase}>
          <div style={ptsdContainer}>
            <div style={{ paddingTop: 100, textAlign: "center" }}>
              <div style={{ ...ptsdLabel, marginBottom: 24 }}>Session complete</div>
              <RewardVisual userType={userType} scenarioIndex={answers.length - 1} totalScenarios={SCENARIOS.length} visible={answers.length > 0} />
              <div style={{ fontSize: 24, fontWeight: 400, color: cfg.textColor, marginBottom: 16 }}>
                {answers.length === SCENARIOS.length ? cfg.sessionCloseText : "You can return when you're ready."}
              </div>
              <div style={{ fontSize: 14, color: cfg.dimColor, lineHeight: 1.9 }}>
                {answers.length === SCENARIOS.length
                  ? (userType === USER_TYPES.NAVY_PTSD
                    ? "All watches complete. The harbor holds."
                    : "Your responses have been recorded. Thank you for staying with it.")
                  : cfg.returnText}
              </div>
            </div>
          </div>
        </div>
      );
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MILITARY PHASES (NDA / ARMY / NAVY)
  // ═══════════════════════════════════════════════════════════════════════════

  const accentHue = {
    [USER_TYPES.NDA]: "#1e3a2f",
    [USER_TYPES.ARMY]: "#3a2e0f",
    [USER_TYPES.NAVY]: "#0c2a3f",
  }[userType] ?? "#1e3a2f";

  const baseStyle = {
    minHeight: "100vh",
    width: "100vw",
    overflowX: "hidden",
    backgroundColor: cfg?.bgColor ?? "#030508",
    color: cfg?.textColor ?? "#c9d1d9",
    fontFamily: "'Courier New', 'Lucida Console', monospace",
    position: "relative",
    overflow: "hidden",
    transition: "filter 0.5s ease",
    filter: `brightness(${1 - dimLevel * 0.7})`,
  };

  const scanlineStyle = {
    position: "fixed",
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.15) 2px, rgba(0,0,0,0.15) 4px)",
    pointerEvents: "none",
    zIndex: 10,
  };

  const vignetteStyle = {
    position: "fixed",
    top: 0, left: 0, right: 0, bottom: 0,
    background: `radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,${dimLevel * 0.95}) 100%)`,
    pointerEvents: "none",
    zIndex: 9,
    transition: "background 1s ease",
  };

  const containerStyle = {
    maxWidth: "100%",
    margin: "0 auto",
    padding: "40px 24px",
    position: "relative",
    zIndex: 1,
  };

  const headerStyle = {
    borderBottom: `1px solid ${accentHue}`,
    paddingBottom: 16,
    marginBottom: 32,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  };

  const labelStyle = {
    fontSize: 10,
    letterSpacing: "0.2em",
    color: cfg?.dimColor ?? "#3d7a5a",
    textTransform: "uppercase",
  };

  const glitchFilter = glitch ? "hue-rotate(90deg) saturate(3)" : "none";

  // ── INTRO ──────────────────────────────────────────────────────────────────
  if (phase === "intro") {
    const introTitles = {
      [USER_TYPES.NDA]: { system: "NATIONAL DEFENCE ACADEMY", sub: "PSYCHOLOGICAL ASSESSMENT SYSTEM — OPERANT CONDITIONING MODULE v4.1", title: "UNDER PRESSURE", titleSub: "SCENARIO-BASED LEADERSHIP ASSESSMENT" },
      [USER_TYPES.ARMY]: { system: "FIELD OPERATIONS TERMINAL", sub: "COMBAT LEADERSHIP DECISION SYSTEM — MODULE v4.1", title: "UNDER FIRE", titleSub: "MISSION-CRITICAL LEADERSHIP ASSESSMENT" },
      [USER_TYPES.NAVY]: { system: "WATCH TERMINAL / HULL", sub: "NAVAL COMMAND ASSESSMENT SYSTEM — MODULE v4.1", title: "UNDER WATCH", titleSub: "VESSEL COMMAND LEADERSHIP ASSESSMENT" },
    };
    const t = introTitles[userType] ?? introTitles[USER_TYPES.NDA];

    return (
      <div style={baseStyle}>
        <div style={scanlineStyle} />
        <div style={containerStyle}>
          <div style={{ textAlign: "center", paddingTop: 80 }}>
            <div style={{ ...labelStyle, marginBottom: 16 }}>{t.system}</div>
            <div style={{ fontSize: 11, letterSpacing: "0.3em", color: cfg?.dimColor, marginBottom: 48, opacity: 0.6 }}>{t.sub}</div>
            <div style={{ fontSize: 42, fontWeight: "bold", color: cfg?.textColor, lineHeight: 1.1, marginBottom: 8, letterSpacing: "-0.02em" }}>{t.title}</div>
            <div style={{ fontSize: 13, color: cfg?.dimColor, letterSpacing: "0.15em", marginBottom: 64 }}>{t.titleSub}</div>
            <div style={{ border: `1px solid ${accentHue}`, padding: "32px 40px", marginBottom: 48, textAlign: "left", fontSize: 13, lineHeight: 1.8, color: "#8b9ea8" }}>
              <div style={{ color: cfg?.textColor, marginBottom: 12, letterSpacing: "0.1em" }}>// ASSESSMENT BRIEFING</div>
              <p>You will face <strong style={{ color: cfg?.textColor }}>4 high-complexity scenarios</strong> drawn from realistic {userType === USER_TYPES.NAVY ? "naval" : "military"} training environments.</p>
              <p>Each scenario has a <strong style={{ color: cfg?.textColor }}>time limit</strong>. The environment will respond to elapsed time. There are no correct answers — only your reasoning.</p>
              <p>Type your response directly. Address all four instruction points at the bottom of each scenario.</p>
              <p style={{ color: cfg?.dimColor, marginTop: 16 }}>// Environmental audio will escalate as time pressure increases.</p>
            </div>
            <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
              <button
                onClick={() => { enableAudio(); setPhase("briefing"); }}
                style={{ background: `${cfg?.accentColor}15`, border: `1px solid ${cfg?.accentColor}`, color: cfg?.accentColor, padding: "14px 40px", fontSize: 12, letterSpacing: "0.2em", cursor: "pointer", fontFamily: "inherit" }}
              >
                ENABLE SOUND + BEGIN ASSESSMENT
              </button>
              <button
                onClick={() => setPhase("briefing")}
                style={{ background: "transparent", border: `1px solid ${accentHue}`, color: cfg?.dimColor, padding: "14px 40px", fontSize: 12, letterSpacing: "0.2em", cursor: "pointer", fontFamily: "inherit" }}
              >
                NO SOUND — BEGIN
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── BRIEFING ───────────────────────────────────────────────────────────────
  if (phase === "briefing") {
    return (
      <div style={baseStyle}>
        <div style={scanlineStyle} />
        <div style={containerStyle}>
          <div style={headerStyle}>
            <div>
              <div style={labelStyle}>SCENARIO {scenarioIndex + 1} OF {SCENARIOS.length}</div>
              <div style={{ fontSize: 9, color: cfg?.dimColor, marginTop: 4, letterSpacing: "0.15em" }}>
                {"█".repeat(scenarioIndex + 1)}{"░".repeat(SCENARIOS.length - scenarioIndex - 1)}
              </div>
            </div>
            <div style={{ fontSize: 10, color: cfg?.dimColor, letterSpacing: "0.1em" }}>
              RESPONSE WINDOW: {formatTime(effectiveTimeLimit)}
            </div>
          </div>
          {scenarioIndex > 0 && (
            <RewardVisual userType={userType} scenarioIndex={scenarioIndex - 1} totalScenarios={SCENARIOS.length} visible />
          )}
          <DecodeLabel text="// INCOMING TRANSMISSION" style={labelStyle} />
          <div style={{ fontSize: 28, fontWeight: "bold", color: cfg?.textColor, marginBottom: 4, letterSpacing: "-0.01em" }}>{scenario.title}</div>
          <div style={{ fontSize: 11, color: cfg?.dimColor, marginBottom: 40, letterSpacing: "0.1em" }}>{scenario.subtitle}</div>
          <div style={{ fontSize: 13, lineHeight: 2, color: "#8b9ea8", whiteSpace: "pre-wrap", marginBottom: 48, borderLeft: `2px solid ${accentHue}`, paddingLeft: 24 }}>{scenario.content}</div>
          <div style={{ border: `1px solid ${accentHue}20`, padding: "20px 24px", marginBottom: 40, background: `${cfg?.bgColor}` }}>
            <div style={{ ...labelStyle, marginBottom: 12 }}>// CANDIDATE INSTRUCTIONS</div>
            {INSTRUCTIONS.map((inst, i) => (
              <div key={i} style={{ fontSize: 12, color: "#6b8f7a", marginBottom: 8, lineHeight: 1.6 }}>
                <span style={{ color: cfg?.dimColor }}>{i + 1}. </span>{inst}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <button
              onClick={startScenario}
              style={{ background: `${cfg?.accentColor}10`, border: `1px solid ${cfg?.accentColor}`, color: cfg?.accentColor, padding: "16px 64px", fontSize: 13, letterSpacing: "0.25em", cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s" }}
              onMouseEnter={e => { e.target.style.background = `${cfg?.accentColor}20`; }}
              onMouseLeave={e => { e.target.style.background = `${cfg?.accentColor}10`; }}
            >
              OPEN WINDOW — RESPOND NOW
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── ACTIVE ─────────────────────────────────────────────────────────────────
  if (phase === "active") {
    const flickerOpacity = flicker ? 0.96 : 1;
    return (
      <div style={{
        ...baseStyle,
        filter: `brightness(${1 - dimLevel * 0.72}) ${glitch ? "hue-rotate(20deg)" : ""}`,
        opacity: flickerOpacity,
        transition: "opacity 0.1s",
        background: redFlash ? `radial-gradient(ellipse at center, #ff000020 0%, ${cfg?.bgColor} 70%)` : cfg?.bgColor,
      }}>
        <div style={scanlineStyle} />
        {cfg?.hasPressureAccumulation && <div style={vignetteStyle} />}

        {/* Timer bar */}
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: 3, background: "#0a0f0c", zIndex: 20 }}>
          <div style={{ height: "100%", width: `${(1 - pressureLevel) * 100}%`, background: timerColor, transition: "width 1s linear, background 1s ease", boxShadow: `0 0 8px ${timerColor}` }} />
        </div>

        {/* Rival ticker */}
        {rivalTick && cfg?.rivalName && (
          <div style={{ position: "fixed", top: 12, left: "50%", transform: "translateX(-50%)", background: `${cfg?.bgColor}f0`, border: `1px solid ${cfg?.accentColor}60`, padding: "6px 20px", fontSize: 11, color: cfg?.accentColor, letterSpacing: "0.15em", zIndex: 30, fontFamily: "inherit" }}>
            {cfg?.rivalText(cfg?.rivalName)}
          </div>
        )}

        {/* Freeze interrupt */}
        {freezeDetected && (
          <div style={{ position: "fixed", bottom: 80, left: "50%", transform: "translateX(-50%)", background: redFlash ? "#3d0000" : `${cfg?.bgColor}f0`, border: `1px solid #ef4444`, padding: "8px 24px", fontSize: 11, color: "#ef4444", letterSpacing: "0.2em", zIndex: 30, animation: "pulse 0.5s infinite alternate" }}>
            {cfg?.plusPInterruptText}
          </div>
        )}

        <div style={{ ...containerStyle, filter: glitchFilter }}>
          <div style={{ ...headerStyle, borderColor: pressureLevel > 0.75 ? "#3d1515" : accentHue }}>
            <div>
              <div style={labelStyle}>SCENARIO {scenarioIndex + 1} — {scenario.title}</div>
              <div style={{ fontSize: 11, color: cfg?.dimColor, marginTop: 4 }}>{scenario.subtitle}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 9, color: cfg?.dimColor, letterSpacing: "0.12em", marginBottom: 4 }}>WINDOW CLOSES IN</div>
              <div style={{
                fontSize: 36,
                fontWeight: "bold",
                color: timerColor,
                fontFamily: "'Courier New', monospace",
                letterSpacing: "0.05em",
                textShadow: pressureLevel > 0.75 ? `0 0 20px ${timerColor}` : "none",
                transition: "color 1s ease, text-shadow 1s ease",
                animation: pressureLevel > 0.85 ? "pulse 0.5s infinite alternate" : "none",
              }}>
                {formatTime(timeLeft)}
              </div>
            </div>
          </div>

          {pressureLevel > 0.6 && cfg?.hasPressureAccumulation && (
            <div style={{
              border: `1px solid ${pressureLevel > 0.8 ? "#7f1d1d" : "#3d2a1a"}`,
              background: pressureLevel > 0.8 ? "#1a0505" : "#0d0a05",
              padding: "8px 16px",
              marginBottom: 20,
              fontSize: 11,
              color: pressureLevel > 0.8 ? "#ef4444" : "#d97706",
              letterSpacing: "0.15em",
            }}>
              {pressureLevel > 0.8
                ? "// CRITICAL — TIME NEARLY EXPIRED — COMMIT YOUR RESPONSE"
                : "// WARNING — TIME PRESSURE INCREASING — MAINTAIN FOCUS"}
            </div>
          )}

          <details style={{ marginBottom: 20 }}>
            <summary style={{ fontSize: 10, letterSpacing: "0.2em", color: cfg?.dimColor, cursor: "pointer", marginBottom: 8, userSelect: "none" }}>
              // SCENARIO BRIEF [CLICK TO EXPAND/COLLAPSE]
            </summary>
            <div style={{ fontSize: 12, lineHeight: 1.9, color: "#5a7a6a", whiteSpace: "pre-wrap", borderLeft: `2px solid ${accentHue}`, paddingLeft: 20, marginTop: 12 }}>{scenario.content}</div>
          </details>

          <div style={{ fontSize: 11, color: cfg?.dimColor, marginBottom: 16, lineHeight: 1.7 }}>
            {INSTRUCTIONS.map((inst, i) => (
              <span key={i} style={{ display: "block" }}>
                <span style={{ color: accentHue }}>{i + 1}. </span>{inst}
              </span>
            ))}
          </div>

          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", top: 12, left: 16, fontSize: 10, color: accentHue, letterSpacing: "0.1em", pointerEvents: "none", opacity: answer ? 0 : 1, transition: "opacity 0.2s" }}>
              // BEGIN RESPONSE...
            </div>
            <textarea
              value={answer}
              onChange={e => setAnswer(e.target.value)}
              style={{
                width: "100%",
                minHeight: 280,
                background: `${cfg?.bgColor}cc`,
                border: `1px solid ${pressureLevel > 0.75 ? "#3d1515" : accentHue}`,
                color: cfg?.textColor,
                fontFamily: "'Courier New', monospace",
                fontSize: 13,
                lineHeight: 1.8,
                padding: "16px",
                resize: "vertical",
                outline: "none",
                boxSizing: "border-box",
                transition: "border-color 1s ease",
                caretColor: cfg?.accentColor,
              }}
              autoFocus
              spellCheck={false}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
            <div style={{ fontSize: 11, color: cfg?.dimColor, letterSpacing: "0.1em" }}>
              {answer.length > 0 ? `INTEL UNITS: ${answer.split(/\s+/).filter(Boolean).length}` : "AWAITING INPUT"}
            </div>
            <button
              onClick={() => handleSubmit(false)}
              disabled={!answer.trim()}
              style={{
                background: answer.trim() ? `${cfg?.accentColor}15` : "transparent",
                border: `1px solid ${answer.trim() ? cfg?.accentColor : accentHue}`,
                color: answer.trim() ? cfg?.accentColor : accentHue,
                padding: "12px 48px",
                fontSize: 12,
                letterSpacing: "0.2em",
                cursor: answer.trim() ? "pointer" : "not-allowed",
                fontFamily: "inherit",
                transition: "all 0.2s",
              }}
            >
              TRANSMIT RESPONSE
            </button>
          </div>
        </div>
        <style>{`@keyframes pulse { from { opacity: 1; } to { opacity: 0.4; } }`}</style>
      </div>
    );
  }

  // ── PAUSE ──────────────────────────────────────────────────────────────────
  if (phase === "pause") {
    const last = answers[answers.length - 1];
    const isLast = scenarioIndex >= SCENARIOS.length - 1;
    return (
      <div style={baseStyle}>
        <div style={scanlineStyle} />
        <div style={containerStyle}>
          <div style={{ textAlign: "center", paddingTop: 80 }}>
            <div style={{ ...labelStyle, marginBottom: 24 }}>// {cfg?.ackText}</div>
            <RewardVisual userType={userType} scenarioIndex={scenarioIndex} totalScenarios={SCENARIOS.length} visible />
            <div style={{ border: `1px solid ${accentHue}`, padding: "32px 40px", marginBottom: 48, textAlign: "left" }}>
              <div style={{ fontSize: 11, color: cfg?.dimColor, marginBottom: 16, letterSpacing: "0.15em" }}>
                SCENARIO {scenarioIndex + 1} — {last?.title}
              </div>
              <div style={{ display: "flex", gap: 40, fontSize: 12, color: "#5a7a6a", marginBottom: 20, flexWrap: "wrap" }}>
                <span>TIME USED: <strong style={{ color: cfg?.textColor }}>{formatTime(last?.timeUsed || 0)}</strong></span>
                <span>WINDOW: <strong style={{ color: cfg?.textColor }}>{formatTime(last?.timeLimit || 0)}</strong></span>
                <span>STATUS: <strong style={{ color: last?.timedOut ? "#ef4444" : cfg?.accentColor }}>
                  {last?.timedOut ? "TIME EXPIRED" : "TRANSMISSION LOGGED"}
                </strong></span>
              </div>
              <div style={{ fontSize: 12, color: "#4a6a5a", lineHeight: 1.8, maxHeight: 120, overflow: "hidden", position: "relative" }}>
                {last?.answer?.slice(0, 300)}{last?.answer?.length > 300 ? "..." : ""}
                <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 40, background: `linear-gradient(transparent, ${cfg?.bgColor})` }} />
              </div>
            </div>
            {!isLast ? (
              <div>
                <div style={{ fontSize: 12, color: cfg?.dimColor, marginBottom: 32, letterSpacing: "0.1em" }}>
                  // PREPARE FOR NEXT SCENARIO
                </div>
                <div style={{ fontSize: 11, color: accentHue, marginBottom: 40, lineHeight: 1.8 }}>
                  {SCENARIOS.length - scenarioIndex - 1} scenario{SCENARIOS.length - scenarioIndex - 1 !== 1 ? "s" : ""} remaining
                </div>
                <button
                  onClick={nextScenario}
                  style={{ background: `${cfg?.accentColor}10`, border: `1px solid ${cfg?.accentColor}`, color: cfg?.accentColor, padding: "14px 56px", fontSize: 12, letterSpacing: "0.2em", cursor: "pointer", fontFamily: "inherit" }}
                >
                  PROCEED TO TRANSMISSION {scenarioIndex + 2}
                </button>
              </div>
            ) : (
              <button
                onClick={nextScenario}
                style={{ background: `${cfg?.accentColor}10`, border: `1px solid ${cfg?.accentColor}`, color: cfg?.accentColor, padding: "14px 56px", fontSize: 12, letterSpacing: "0.2em", cursor: "pointer", fontFamily: "inherit" }}
              >
                VIEW ASSESSMENT SUMMARY
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── COMPLETE ───────────────────────────────────────────────────────────────
  if (phase === "complete") {
    return (
      <div style={baseStyle}>
        <div style={scanlineStyle} />
        <div style={containerStyle}>
          <div style={{ textAlign: "center", paddingTop: 120 }}>
            <div style={{ ...labelStyle, marginBottom: 24 }}>// ASSESSMENT COMPLETE</div>
            <RewardVisual userType={userType} scenarioIndex={SCENARIOS.length - 1} totalScenarios={SCENARIOS.length} visible />
            <div style={{ fontSize: 36, fontWeight: "bold", color: cfg?.textColor, lineHeight: 1.2, marginBottom: 24, letterSpacing: "-0.01em" }}>
              {answers.length === SCENARIOS.length ? cfg?.sessionCloseText : cfg?.returnText}
            </div>
            <div style={{ fontSize: 14, color: cfg?.dimColor, letterSpacing: "0.08em", marginBottom: 48, lineHeight: 1.8 }}>
              {answers.length === SCENARIOS.length
                ? "Your responses have been recorded and submitted for evaluator review."
                : "Your partial responses have been logged."}
              <br />
              {saveStatus === "saving" && "Saving..."}
              {saveStatus === "saved" && "Transmission complete."}
              {saveStatus === "error" && "Save failed. Contact evaluator."}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}