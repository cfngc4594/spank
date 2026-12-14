import { PropId } from './props';

/**
 * Studio-grade procedural Web Audio API foley synthesizer.
 * Features master dynamics compression + warm soft-clip punch and authentic physical foley
 * tailored to each of the 8 props (no cheesy retro beeps!).
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterBus: AudioNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private softClipCurve: Float32Array<ArrayBuffer> | null = null;
  public muted = false;

  private ensureContext(): { ctx: AudioContext; out: AudioNode; noise: AudioBuffer } | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master dynamics compressor for punchy, loud, clip-free impacts
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 14;
      comp.ratio.value = 6;
      comp.attack.value = 0.002;
      comp.release.value = 0.14;

      const masterGain = this.ctx.createGain();
      masterGain.gain.value = 0.92;
      comp.connect(masterGain).connect(this.ctx.destination);
      this.masterBus = comp;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.noiseBuffer && this.ctx) {
      const len = Math.floor(this.ctx.sampleRate * 1.5);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    if (!this.softClipCurve) {
      const n = 256;
      const curve = new Float32Array(new ArrayBuffer(n * 4));
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        curve[i] = Math.tanh(x * 2.4);
      }
      this.softClipCurve = curve;
    }

    if (!this.ctx || !this.masterBus || !this.noiseBuffer) return null;
    return { ctx: this.ctx, out: this.masterBus, noise: this.noiseBuffer };
  }

  private createSaturator(ctx: AudioContext): WaveShaperNode {
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve!;
    shaper.oversample = '2x';
    return shaper;
  }

  public playUiPop(pitch = 560): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.32, now + 0.045);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playFeverStart(): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playPropHit(propId: PropId, power: number, isCrit: boolean): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out, noise } = env;

    const now = ctx.currentTime;
    const vol = Math.min(1.1, 0.65 + power * 0.25);
    const jitter = 0.93 + Math.random() * 0.14;

    switch (propId) {
      case 'hand':
        this.synthCrispyHandSlap(ctx, out, noise, now, vol, jitter);
        break;
      case 'slipper':
        this.synthFlipFlopThwack(ctx, out, noise, now, vol, jitter);
        break;
      case 'pan':
        this.synthCastIronPanBonk(ctx, out, noise, now, vol, jitter);
        break;
      case 'chicken':
        this.synthRubberChickenScream(ctx, out, noise, now, vol, jitter * (0.94 + power * 0.07));
        break;
      case 'duster':
        this.synthFeatherDusterSwish(ctx, out, noise, now, vol, jitter);
        break;
      case 'hammer':
        this.synthToySqueakyHammer(ctx, out, noise, now, vol, jitter);
        break;
      case 'keyboard':
        this.synthMechanicalKeyboardSmash(ctx, out, noise, now, vol, jitter);
        break;
      case 'fish':
        this.synthFrozenFishSlap(ctx, out, noise, now, vol, jitter);
        break;
    }

    // Extra deep punchy sub-thump on charged critical hits
    if (isCrit) {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(135, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.18);
      subGain.gain.setValueAtTime(0.45, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      sub.connect(subGain).connect(out);
      sub.start(now);
      sub.stop(now + 0.21);
    }
  }

  /**
   * 1. 如来神掌 — Realistic crisp skin/plush SMACK ("啪!!")
   * Layered sharp air-snap crack + warm mid slap body + deep plush thud.
   */
  private synthCrispyHandSlap(
    ctx: AudioContext,
    out: AudioNode,
    noise: AudioBuffer,
    now: number,
    vol: number,
    jitter: number
  ): void {
    // Layer A: Razor-sharp high-mid slap CRACK (1.6kHz - 4.2kHz) with soft saturation
    const crack = ctx.createBufferSource();
    crack.buffer = noise;
    const crackBp = ctx.createBiquadFilter();
    crackBp.type = 'bandpass';
    crackBp.frequency.setValueAtTime(2200 * jitter, now);
    crackBp.frequency.exponentialRampToValueAtTime(950, now + 0.065);
    crackBp.Q.setValueAtTime(0.85, now);

    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.001, now);
    crackGain.gain.linearRampToValueAtTime(vol * 1.35, now + 0.002);
    crackGain.gain.exponentialRampToValueAtTime(vol * 0.28, now + 0.028);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    crack.connect(crackBp).connect(this.createSaturator(ctx)).connect(crackGain).connect(out);
    crack.start(now, Math.random() * 0.4);
    crack.stop(now + 0.1);

    // Layer B: Air-slap bright crispness transient (4.5kHz highpass, ultra short 18ms)
    const snap = ctx.createBufferSource();
    snap.buffer = noise;
    const snapHp = ctx.createBiquadFilter();
    snapHp.type = 'highpass';
    snapHp.frequency.setValueAtTime(3600 * jitter, now);
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(vol * 0.85, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    snap.connect(snapHp).connect(snapGain).connect(out);
    snap.start(now, Math.random() * 0.4);
    snap.stop(now + 0.028);

    // Layer C: Plump fleshy/plush low-end thump (140Hz -> 48Hz)
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(145 * jitter, now);
    thump.frequency.exponentialRampToValueAtTime(46, now + 0.095);
    tGain.gain.setValueAtTime(vol * 0.65, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thump.connect(tGain).connect(out);
    thump.start(now);
    thump.stop(now + 0.12);
  }

  /**
   * 2. 人字拖 — Sharp flat EVA-foam flip-flop THWACK ("啪叽!")
   * Double-transient rubber flop slap + hollow foam resonance.
   */
  private synthFlipFlopThwack(
    ctx: AudioContext,
    out: AudioNode,
    noise: AudioBuffer,
    now: number,
    vol: number,
    jitter: number
  ): void {
    // Micro pre-slap + main flat sole smack (classic chancla snap!)
    const hits = [
      { offset: 0, amp: 1.35, freq: 2900 },
      { offset: 0.016, amp: 0.65, freq: 1850 },
    ];
    for (const h of hits) {
      const t = now + h.offset;
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(h.freq * jitter, t);
      bp.Q.setValueAtTime(1.4, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol * h.amp, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.068);
      src.connect(bp).connect(this.createSaturator(ctx)).connect(g).connect(out);
      src.start(t, Math.random() * 0.5);
      src.stop(t + 0.075);
    }

    // Hollow rubbery EVA-sole pop (280Hz -> 95Hz)
    const pop = ctx.createOscillator();
    const pGain = ctx.createGain();
    pop.type = 'triangle';
    pop.frequency.setValueAtTime(295 * jitter, now);
    pop.frequency.exponentialRampToValueAtTime(88, now + 0.085);
    pGain.gain.setValueAtTime(vol * 0.58, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    pop.connect(pGain).connect(out);
    pop.start(now);
    pop.stop(now + 0.1);
  }

  /**
   * 3. 平底锅 — Iconic PUBG / cartoon cast-iron skillet BONK / CLANG ("咣!! / 铛!!")
   * Heavy dull iron strike + rich inharmonic ringing cast-iron modes.
   */
  private synthCastIronPanBonk(
    ctx: AudioContext,
    out: AudioNode,
    noise: AudioBuffer,
    now: number,
    vol: number,
    jitter: number
  ): void {
    // Heavy metallic impact transient
    const hit = ctx.createBufferSource();
    hit.buffer = noise;
    const hitBp = ctx.createBiquadFilter();
    hitBp.type = 'bandpass';
    hitBp.frequency.setValueAtTime(1600 * jitter, now);
    hitBp.Q.setValueAtTime(0.9, now);
    const hitG = ctx.createGain();
    hitG.gain.setValueAtTime(vol * 0.95, now);
    hitG.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    hit.connect(hitBp).connect(this.createSaturator(ctx)).connect(hitG).connect(out);
    hit.start(now, Math.random() * 0.3);
    hit.stop(now + 0.06);

    // Low iron body thud
    const thud = ctx.createOscillator();
    const thudG = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(175 * jitter, now);
    thud.frequency.exponentialRampToValueAtTime(62, now + 0.14);
    thudG.gain.setValueAtTime(vol * 0.6, now);
    thudG.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    thud.connect(thudG).connect(out);
    thud.start(now);
    thud.stop(now + 0.16);

    // Cast-iron skillet modal frequencies (paired slightly detuned for realistic metallic shimmer!)
    const modes = [
      { f: 342, amp: 0.38, dec: 0.72 },
      { f: 347, amp: 0.24, dec: 0.65 },
      { f: 628, amp: 0.34, dec: 0.56 },
      { f: 964, amp: 0.26, dec: 0.44 },
      { f: 1412, amp: 0.2, dec: 0.34 },
      { f: 2180, amp: 0.14, dec: 0.22 },
      { f: 3120, amp: 0.08, dec: 0.14 },
    ];
    for (const m of modes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(m.f * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(m.f * jitter * 0.992, now + m.dec);
      g.gain.setValueAtTime(vol * m.amp, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + m.dec);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + m.dec + 0.02);
    }
  }

  /**
   * 4. 尖叫鸡 — Hilarious authentic rubber chicken HONK-SCREAM ("嘎——啊!!")
   * Dual nasal reed formants + squeeze pitch scoop + frantic vibrato + air reed hiss.
   */
  private synthRubberChickenScream(
    ctx: AudioContext,
    out: AudioNode,
    noise: AudioBuffer,
    now: number,
    vol: number,
    jitter: number
  ): void {
    const dur = 0.52;

    // Bright rubber reed oscillator
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const base = 540 * jitter;
    // Squeeze chirp up -> sustained tragic screaming droop!
    osc.frequency.setValueAtTime(base * 0.78, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.055);
    osc.frequency.setValueAtTime(base * 1.44, now + 0.13);
    osc.frequency.exponentialRampToValueAtTime(base * 0.66, now + dur);

    // Frantic rubber-reed vibrato
    const vib = ctx.createOscillator();
    const vibG = ctx.createGain();
    vib.frequency.setValueAtTime(26, now);
    vibG.gain.setValueAtTime(34, now);
    vib.connect(vibG).connect(osc.frequency);

    // Dual parallel nasal vocal formants (F1 + F2) for authentic plastic-chicken honk!
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(1050 * jitter, now);
    f1.frequency.exponentialRampToValueAtTime(760, now + dur);
    f1.Q.setValueAtTime(4.8, now);

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(2250 * jitter, now);
    f2.frequency.exponentialRampToValueAtTime(1550, now + dur);
    f2.Q.setValueAtTime(5.2, now);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.001, now);
    amp.gain.linearRampToValueAtTime(vol * 0.68, now + 0.025);
    amp.gain.setValueAtTime(vol * 0.58, now + 0.22);
    amp.gain.exponentialRampToValueAtTime(0.001, now + dur);

    const shaper = this.createSaturator(ctx);
    osc.connect(f1).connect(shaper);
    osc.connect(f2).connect(shaper);
    shaper.connect(amp).connect(out);

    // Breathy air-escape hiss through the plastic reed
    const air = ctx.createBufferSource();
    air.buffer = noise;
    const airBp = ctx.createBiquadFilter();
    airBp.type = 'bandpass';
    airBp.frequency.setValueAtTime(2600, now);
    airBp.Q.setValueAtTime(2.0, now);
    const airG = ctx.createGain();
    airG.gain.setValueAtTime(0.001, now);
    airG.gain.linearRampToValueAtTime(vol * 0.16, now + 0.04);
    airG.gain.exponentialRampToValueAtTime(0.001, now + dur);
    air.connect(airBp).connect(airG).connect(out);

    osc.start(now);
    vib.start(now);
    air.start(now, Math.random() * 0.3);
    osc.stop(now + dur + 0.03);
    vib.stop(now + dur + 0.03);
    air.stop(now + dur + 0.03);
  }

  /**
   * 5. 鸡毛掸子 — Soft airy feather SWISH-RUSTLE ("刷刷!")
   * Sweeping silky feather whoosh + gentle light plush pat.
   */
  private synthFeatherDusterSwish(
    ctx: AudioContext,
    out: AudioNode,
    noise: AudioBuffer,
    now: number,
    vol: number,
    jitter: number
  ): void {
    // Sweeping silky feather rustle
    const swish = ctx.createBufferSource();
    swish.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400 * jitter, now);
    bp.frequency.exponentialRampToValueAtTime(5200 * jitter, now + 0.055);
    bp.frequency.exponentialRampToValueAtTime(2100 * jitter, now + 0.17);
    bp.Q.setValueAtTime(1.1, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol * 0.62, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    swish.connect(bp).connect(g).connect(out);
    swish.start(now, Math.random() * 0.4);
    swish.stop(now + 0.19);

    // Very soft muffled plush pat underneath
    const pat = ctx.createOscillator();
    const patG = ctx.createGain();
    pat.type = 'sine';
    pat.frequency.setValueAtTime(125 * jitter, now + 0.02);
    pat.frequency.exponentialRampToValueAtTime(65, now + 0.08);
    patG.gain.setValueAtTime(vol * 0.22, now + 0.02);
    patG.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    pat.connect(patG).connect(out);
    pat.start(now + 0.02);
    pat.stop(now + 0.095);
  }

  /**
   * 6. 100T 气锤 — Classic arcade plastic toy squeaky hammer ("哔啵! BOING!")
   * Hollow plastic knock + instant high-pitched toy-reed squeak + bouncy spring tail.
   */
  private synthToySqueakyHammer(
    ctx: AudioContext,
    out: AudioNode,
    noise: AudioBuffer,
    now: number,
    vol: number,
    jitter: number
  ): void {
    // 1. Hollow plastic accordion-head THUNK
    const thunk = ctx.createOscillator();
    const tG = ctx.createGain();
    thunk.type = 'triangle';
    thunk.frequency.setValueAtTime(220 * jitter, now);
    thunk.frequency.exponentialRampToValueAtTime(75, now + 0.09);
    tG.gain.setValueAtTime(vol * 0.65, now);
    tG.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thunk.connect(tG).connect(out);
    thunk.start(now);
    thunk.stop(now + 0.12);

    // 2. Classic two-stage plastic squeaker whistle ("PI-PO!")
    const squeak = ctx.createOscillator();
    squeak.type = 'sawtooth';
    squeak.frequency.setValueAtTime(1280 * jitter, now + 0.008);
    squeak.frequency.exponentialRampToValueAtTime(2480 * jitter, now + 0.065);
    squeak.frequency.exponentialRampToValueAtTime(1520 * jitter, now + 0.16);

    const sqFilter = ctx.createBiquadFilter();
    sqFilter.type = 'bandpass';
    sqFilter.frequency.setValueAtTime(2100 * jitter, now);
    sqFilter.Q.setValueAtTime(3.6, now);

    const sqG = ctx.createGain();
    sqG.gain.setValueAtTime(0.001, now + 0.006);
    sqG.gain.linearRampToValueAtTime(vol * 0.55, now + 0.02);
    sqG.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    squeak.connect(sqFilter).connect(sqG).connect(out);
    squeak.start(now + 0.006);
    squeak.stop(now + 0.18);

    // 3. Soft hollow-plastic rattle transient
    const click = ctx.createBufferSource();
    click.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.Q.setValueAtTime(2.2, now);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(vol * 0.45, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    click.connect(bp).connect(cg).connect(out);
    click.start(now, Math.random() * 0.3);
    click.stop(now + 0.045);
  }

  /**
   * 7. 机械键盘 — Authentic plastic-case THOCK + cascading PBT keycap CLACK-RATTLE ("噼里啪啦!")
   * Zero Atari square-wave beeps — pure ultra-short tactile switch clicks & tumbling plastic keycaps!
   */
  private synthMechanicalKeyboardSmash(
    ctx: AudioContext,
    out: AudioNode,
    noise: AudioBuffer,
    now: number,
    vol: number,
    jitter: number
  ): void {
    // 1. Heavy plastic keyboard housing THOCK
    const thock = ctx.createOscillator();
    const thockG = ctx.createGain();
    thock.type = 'triangle';
    thock.frequency.setValueAtTime(240 * jitter, now);
    thock.frequency.exponentialRampToValueAtTime(68, now + 0.095);
    thockG.gain.setValueAtTime(vol * 0.68, now);
    thockG.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thock.connect(thockG).connect(out);
    thock.start(now);
    thock.stop(now + 0.12);

    // 2. Cascade of 10 ultra-crisp 5ms blue-switch / PBT keycap clicks & clatter!
    for (let i = 0; i < 10; i++) {
      // Cluster tightly on impact, then scatter like flying keycaps hitting the table
      const offset = i < 4 ? i * 0.007 : 0.032 + (i - 4) * 0.022 + Math.random() * 0.015;
      const t = now + offset;
      const amp = (i < 4 ? 0.85 : 0.48 - (i - 4) * 0.05) * vol;

      const click = ctx.createBufferSource();
      click.buffer = noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((2600 + Math.random() * 3400) * jitter, t);
      bp.Q.setValueAtTime(3.2 + Math.random() * 2.5, t);

      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, t);
      cg.gain.linearRampToValueAtTime(Math.max(0.05, amp), t + 0.0012);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.014 + Math.random() * 0.01);

      click.connect(bp).connect(cg).connect(out);
      click.start(t, Math.random() * 0.7);
      click.stop(t + 0.028);
    }
  }

  /**
   * 8. 冰冻大咸鱼 — Heavy wet icy SLAP + brittle ice-shard CRACKLE ("啪呲!!")
   * Heavy cold slap body + wet splash noise + sharp crystalline ice-shatter crackles.
   */
  private synthFrozenFishSlap(
    ctx: AudioContext,
    out: AudioNode,
    noise: AudioBuffer,
    now: number,
    vol: number,
    jitter: number
  ): void {
    // 1. Heavy cold wet fish slap thud
    const body = ctx.createOscillator();
    const bG = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(160 * jitter, now);
    body.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    bG.gain.setValueAtTime(vol * 0.72, now);
    bG.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    body.connect(bG).connect(out);
    body.start(now);
    body.stop(now + 0.13);

    // 2. Wet icy slap splash burst
    const splash = ctx.createBufferSource();
    splash.buffer = noise;
    const spBp = ctx.createBiquadFilter();
    spBp.type = 'bandpass';
    spBp.frequency.setValueAtTime(1900 * jitter, now);
    spBp.frequency.exponentialRampToValueAtTime(800, now + 0.11);
    spBp.Q.setValueAtTime(0.8, now);
    const spG = ctx.createGain();
    spG.gain.setValueAtTime(vol * 1.1, now);
    spG.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    splash.connect(spBp).connect(this.createSaturator(ctx)).connect(spG).connect(out);
    splash.start(now, Math.random() * 0.4);
    splash.stop(now + 0.13);

    // 3. Brittle cracking ice shards (short sharp high-freq crackles + crystalline pings)
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.016 + Math.random() * 0.012;
      const crackle = ctx.createBufferSource();
      crackle.buffer = noise;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(5200 + Math.random() * 2400, t);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(vol * (0.42 - i * 0.05), t);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
      crackle.connect(hp).connect(cg).connect(out);
      crackle.start(t, Math.random() * 0.6);
      crackle.stop(t + 0.022);
    }

    const iceChimes = [3680, 4820, 6150];
    iceChimes.forEach((f, idx) => {
      const t = now + 0.01 + idx * 0.02;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * jitter, t);
      g.gain.setValueAtTime(vol * 0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }
}
