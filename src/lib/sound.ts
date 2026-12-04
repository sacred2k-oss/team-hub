import { getPrefs } from './prefs'

/**
 * All sounds are generated in the browser (no audio files, nothing to download).
 *  - ambient(): a soft looping campfire crackle
 *  - chime():   short notes for events (wave, new paying restaurant…)
 */
let ctx: AudioContext | null = null
function audio() {
  if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

// ---------- Campfire crackle ----------
let fire: { src: AudioBufferSourceNode; gain: GainNode } | null = null

function crackleBuffer(ac: AudioContext) {
  const seconds = 6
  const buf = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate)
  const d = buf.getChannelData(0)
  // Low rumble (brown noise)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    d[i] = last * 2.2
  }
  // Pops and crackles
  const pops = seconds * 22
  for (let p = 0; p < pops; p++) {
    const start = Math.floor(Math.random() * (d.length - 2000))
    const len = 80 + Math.floor(Math.random() * (Math.random() < 0.15 ? 1600 : 400))
    const amp = 0.15 + Math.random() * (Math.random() < 0.1 ? 0.8 : 0.35)
    for (let i = 0; i < len; i++) d[start + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / (len / 5))
  }
  // Fade the loop edges so it doesn't click.
  for (let i = 0; i < 2000; i++) {
    const f = i / 2000
    d[i] *= f
    d[d.length - 1 - i] *= f
  }
  return buf
}

export function setAmbient(on: boolean) {
  if (!on) {
    if (fire) {
      const f = fire
      f.gain.gain.setTargetAtTime(0, audio().currentTime, 0.4)
      setTimeout(() => f.src.stop(), 1500)
      fire = null
    }
    return
  }
  if (fire) return
  const ac = audio()
  const src = ac.createBufferSource()
  src.buffer = crackleBuffer(ac)
  src.loop = true
  const filter = ac.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 2400
  const gain = ac.createGain()
  gain.gain.value = 0
  gain.gain.setTargetAtTime(0.32, ac.currentTime, 0.8)
  src.connect(filter).connect(gain).connect(ac.destination)
  src.start()
  fire = { src, gain }
}

// ---------- Chimes ----------
const TUNES = {
  wave: [660, 880],
  success: [523, 659, 784, 1047],
  soft: [440],
  click: [1200],
}

export function chime(kind: keyof typeof TUNES = 'soft') {
  if (!getPrefs().sound) return
  try {
    const ac = audio()
    TUNES[kind].forEach((freq, i) => {
      const t = ac.currentTime + i * 0.12
      const osc = ac.createOscillator()
      const g = ac.createGain()
      osc.type = kind === 'click' ? 'triangle' : 'sine'
      osc.frequency.value = freq
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(kind === 'click' ? 0.05 : 0.14, t + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'click' ? 0.08 : 0.6))
      osc.connect(g).connect(ac.destination)
      osc.start(t)
      osc.stop(t + 0.7)
    })
  } catch {
    /* audio not available */
  }
}
