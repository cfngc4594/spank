import './style.css';
import { SpankGameEngine } from './game/engine';
import { CHARACTER_CONFIGS, CharacterId, getCharacterConfig } from './game/character';
import { PROP_CONFIGS, PropId } from './game/props';
import { PROP_ICON_SVGS } from './game/propIcons';

const container = document.getElementById('canvas-container')!;
const feverOverlay = document.getElementById('fever-overlay')!;
const popupLayer = document.getElementById('popup-layer')!;
const speechBubble = document.getElementById('speech-bubble')!;

const scorePill = document.getElementById('score-pill')!;
const statHits = document.getElementById('stat-hits')!;
const scoreUnit = document.getElementById('score-unit')!;
const statScore = document.getElementById('stat-score')!;
const heatFill = document.getElementById('heat-fill')!;

const comboBadge = document.getElementById('combo-badge')!;
const comboNum = document.getElementById('combo-num')!;
const chargeMeter = document.getElementById('charge-meter')!;
const chargeLabel = document.getElementById('charge-label')!;
const chargeFill = document.getElementById('charge-fill')!;
const firstHint = document.getElementById('first-hint')!;

const btnOrbit = document.getElementById('btn-orbit')!;
const btnCamMeme = document.getElementById('btn-cam-meme')!;
const btnCool = document.getElementById('btn-cool')!;
const btnBgm = document.getElementById('btn-bgm')!;
const iconBgmOn = document.getElementById('icon-bgm-on')!;
const iconBgmOff = document.getElementById('icon-bgm-off')!;
const btnMute = document.getElementById('btn-mute')!;
const iconSoundOn = document.getElementById('icon-sound-on')!;
const iconSoundOff = document.getElementById('icon-sound-off')!;
const propDock = document.getElementById('prop-dock')!;
const charSwitcher = document.getElementById('char-switcher')!;

// Initialize 3D game engine
const engine = new SpankGameEngine(container);

// Build clean character switcher pill
const charButtons = new Map<CharacterId, HTMLButtonElement>();
let currentCharacter: CharacterId = 'claude';
for (const cfg of CHARACTER_CONFIGS) {
  const btn = document.createElement('button');
  btn.className = 'char-btn';
  btn.type = 'button';
  btn.dataset.charId = cfg.id;
  btn.title = `切换角色：${cfg.name} (快捷键 C)`;
  btn.style.setProperty('--char-accent', cfg.accentColor);
  btn.innerHTML = `
    <span class="char-dot"></span>
    <span class="char-name">${cfg.shortName}</span>
  `;
  btn.addEventListener('click', () => {
    if (currentCharacter !== cfg.id) {
      engine.selectCharacter(cfg.id);
      showSpeech(cfg.switchLine);
    }
  });
  charSwitcher.appendChild(btn);
  charButtons.set(cfg.id, btn);
}

// Build clean 8-prop selector dock
const propButtons = new Map<PropId, HTMLButtonElement>();
for (const cfg of PROP_CONFIGS) {
  const btn = document.createElement('button');
  btn.className = 'prop-btn';
  btn.type = 'button';
  btn.dataset.propId = cfg.id;
  btn.title = `${cfg.name} — ${cfg.tagline} (快捷键 ${cfg.keyHint})`;
  btn.innerHTML = `
    <span class="prop-icon">${PROP_ICON_SVGS[cfg.id]}</span>
    <span class="prop-name">${cfg.name}</span>
  `;
  btn.addEventListener('click', () => {
    engine.selectProp(cfg.id);
  });
  propDock.appendChild(btn);
  propButtons.set(cfg.id, btn);
}

let prevCombo = 0;
let speechHideTimer = 0;
let speechFadeTimer = 0;
let hintDismissed = false;

function showSpeech(text: string): void {
  speechBubble.textContent = text;
  speechBubble.classList.remove('hidden', 'fade-out');
  window.clearTimeout(speechFadeTimer);
  window.clearTimeout(speechHideTimer);
  speechFadeTimer = window.setTimeout(() => {
    speechBubble.classList.add('fade-out');
  }, 1500);
  speechHideTimer = window.setTimeout(() => {
    speechBubble.classList.add('hidden');
  }, 1750);
}

engine.onHudUpdate = (snap) => {
  statHits.textContent = snap.hits.toLocaleString();
  statScore.textContent = snap.isFever ? '🔥 2X' : `${snap.score.toLocaleString()} 分`;
  scoreUnit.textContent = '次';

  const pct = snap.isFever ? Math.max(8, snap.feverRemaining * 100) : Math.round(snap.heat * 100);
  heatFill.style.width = `${pct}%`;
  scorePill.classList.toggle('fever', snap.isFever);

  // Fade out the tiny one-line hint permanently after first slap
  if (!hintDismissed && snap.hits > 0) {
    hintDismissed = true;
    firstHint.classList.add('faded');
  }

  // Show minimal combo indicator starting at 3+ hits
  if (snap.combo >= 3) {
    comboBadge.classList.remove('hidden');
    comboNum.textContent = String(snap.combo);
    if (snap.combo !== prevCombo) {
      comboBadge.classList.remove('pop');
      void comboBadge.offsetWidth;
      comboBadge.classList.add('pop');
    }
  } else {
    comboBadge.classList.add('hidden');
  }
  prevCombo = snap.combo;

  // Charge power gauge
  if (snap.chargeRatio > 0.05) {
    chargeMeter.classList.remove('hidden');
    chargeFill.style.width = `${Math.round(snap.chargeRatio * 100)}%`;
    chargeLabel.textContent = snap.chargeRatio >= 0.42 ? '暴击就绪' : '蓄力中';
  } else {
    chargeMeter.classList.add('hidden');
  }

  // Orbit toggle, BGM toggle & audio icon state
  btnOrbit.classList.toggle('active', snap.orbitMode);
  const bgmActive = snap.bgmEnabled && !snap.muted;
  iconBgmOn.classList.toggle('hidden', !bgmActive);
  iconBgmOff.classList.toggle('hidden', bgmActive);
  iconSoundOn.classList.toggle('hidden', snap.muted);
  iconSoundOff.classList.toggle('hidden', !snap.muted);

  // Active prop state
  propButtons.forEach((btn, id) => {
    btn.classList.toggle('active', id === snap.activeProp);
  });

  // Active character state
  currentCharacter = snap.activeCharacter;
  document.documentElement.style.setProperty(
    '--theme-accent',
    getCharacterConfig(snap.activeCharacter).accentColor
  );
  charButtons.forEach((btn, id) => {
    btn.classList.toggle('active', id === snap.activeCharacter);
  });
};

engine.onFeverChange = (active) => {
  feverOverlay.classList.toggle('active', active);
  if (active) {
    showSpeech(getCharacterConfig(currentCharacter).feverLine);
  }
};

engine.onHitPopup = (ev) => {
  const el = document.createElement('div');
  el.className = `hit-popup${ev.isCrit ? ' crit' : ''}`;
  el.style.left = `${ev.screenX}px`;
  el.style.top = `${ev.screenY}px`;
  el.style.setProperty('--accent', ev.accentColor);
  el.innerHTML = `
    <span class="hit-onomatopoeia">${ev.onomatopoeia}</span>
    <span class="hit-score">+${ev.scoreDelta}</span>
  `;
  popupLayer.appendChild(el);
  window.setTimeout(() => {
    el.remove();
  }, 880);

  if (ev.memeLine) {
    showSpeech(ev.memeLine);
  }
};

// Top action pill listeners
btnOrbit.addEventListener('click', () => engine.toggleOrbitMode());
btnCamMeme.addEventListener('click', () => engine.setCameraPreset('meme'));
btnCool.addEventListener('click', () => {
  engine.coolDownAndResetMarks();
  showSpeech('🧊 冰敷降温完成');
});
btnBgm.addEventListener('click', () => engine.toggleBgm());
btnMute.addEventListener('click', () => engine.toggleMute());

// Keyboard shortcuts for desktop players (1-8 switch props, Space slap, R reset camera, B toggle BGM, M mute, C switch character)
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const idx = Number(e.key) - 1;
  if (idx >= 0 && idx < PROP_CONFIGS.length) {
    engine.selectProp(PROP_CONFIGS[idx].id);
    return;
  }
  if (e.code === 'Space') {
    e.preventDefault();
    engine.audio.unlockAndStartBgm();
    engine.triggerDemoSpank();
  } else if (e.key === 'r' || e.key === 'R') {
    engine.setCameraPreset('meme');
  } else if (e.key === 'b' || e.key === 'B') {
    engine.toggleBgm();
  } else if (e.key === 'm' || e.key === 'M') {
    engine.toggleMute();
  } else if (e.key === 'c' || e.key === 'C') {
    const nextId = engine.toggleCharacter();
    showSpeech(getCharacterConfig(nextId).switchLine);
  }
});
