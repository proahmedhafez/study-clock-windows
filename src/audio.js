/* ============================================================
   الساعة — focus sound engine (Web Audio, real mixing)
   ============================================================ */
'use strict';

const SOUND_DEFS = [
  { id: 'rain', name: 'مطر', file: '../assets/audio/rain.wav' },
  { id: 'nature', name: 'طبيعة', file: '../assets/audio/nature.wav' },
  { id: 'water', name: 'مياه', file: '../assets/audio/water.wav' },
  { id: 'fire', name: 'نار', file: '../assets/audio/fire.wav' }
];

const TICK_DEFS = {
  tick: '../assets/audio/tick.wav',
  chime: '../assets/audio/chime.wav',
  bell: '../assets/audio/bell.wav',
  hands: '../assets/audio/hands.wav'
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.buffers = {};
    this.loops = {};
    this.tickBuffers = {};
    this.tickTimer = null;
    this.state = { master: 0.7, rain: { on: false, vol: 0.55 }, nature: { on: false, vol: 0.5 }, water: { on: false, vol: 0.5 }, fire: { on: false, vol: 0.5 } };
    this.tick = { mode: 'off', sound: 'tick' };
    this.lastSecond = -1;
    this.onTick = null;
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.state.master;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  async preload() {
    this.ensure();
    const loads = SOUND_DEFS.map(async (d) => {
      const res = await fetch(d.file);
      const buf = await res.arrayBuffer();
      this.buffers[d.id] = await this.ctx.decodeAudioData(buf);
    });
    const ticks = Object.entries(TICK_DEFS).map(async ([k, f]) => {
      const res = await fetch(f);
      const buf = await res.arrayBuffer();
      this.tickBuffers[k] = await this.ctx.decodeAudioData(buf);
    });
    await Promise.all([...loads, ...ticks]);
  }

  setMaster(v) {
    this.state.master = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  isOn(id) { return !!(this.state[id] && this.state[id].on); }

  toggle(id) {
    const s = this.state[id];
    s.on = !s.on;
    if (s.on) this.startLoop(id); else this.stopLoop(id);
    return s.on;
  }

  setVolume(id, v) {
    this.state[id].vol = v;
    const node = this.loops[id];
    if (node) node.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.06);
  }

  startLoop(id) {
    this.ensure();
    if (this.loops[id] || !this.buffers[id]) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[id];
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    // gentle low shelf so nothing sounds harsh on laptop speakers
    const shelf = this.ctx.createBiquadFilter();
    shelf.type = 'lowshelf';
    shelf.frequency.value = 220;
    shelf.gain.value = 2.5;
    src.connect(shelf).connect(gain).connect(this.master);
    src.start(0);
    gain.gain.setTargetAtTime(this.state[id].vol, this.ctx.currentTime, 0.35);
    this.loops[id] = { src, gain };
  }

  stopLoop(id) {
    const node = this.loops[id];
    if (!node) return;
    delete this.loops[id];
    node.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.18);
    const src = node.src;
    setTimeout(() => { try { src.stop(); } catch (_) {} }, 700);
  }

  setTick(mode, sound) {
    this.tick.mode = mode;
    if (sound) this.tick.sound = sound;
    if (mode === 'off') {
      if (this.tickTimer) clearInterval(this.tickTimer);
      this.tickTimer = null;
      return;
    }
    this.ensure();
    if (this.tickTimer) clearInterval(this.tickTimer);
    this.lastSecond = -1;
    this.tickTimer = setInterval(() => this.maybeTick(), 120);
  }

  maybeTick() {
    const now = new Date();
    const s = now.getSeconds();
    if (s === this.lastSecond) return;
    this.lastSecond = s;
    const m = now.getMinutes();
    const h = now.getHours();
    let fire = false;
    if (this.tick.mode === 'sec') fire = true;
    else if (this.tick.mode === 'min') fire = s === 0;
    else if (this.tick.mode === 'hour') fire = s === 0 && m === 0;
    if (fire) this.playTick();
    if (this.onTick) this.onTick(now);
  }

  playTick() {
    const buf = this.tickBuffers[this.tick.sound];
    if (!buf || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = 0.9;
    src.connect(g).connect(this.master);
    src.start(0);
  }

  anyPlaying() { return Object.keys(this.loops).length > 0; }
}

window.SOUND_DEFS = SOUND_DEFS;
window.SoundEngine = SoundEngine;
