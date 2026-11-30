// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between five screens: title, play, paused, game over and rescued (win).
// A click swings toward the mouse; keys steer, eat and craft.
//
// ?seed=N fixes the vale's growth. ?shot=day|night|build|title (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUILD, EVENT_CRAFT, EVENT_DAY, EVENT_EAT, EVENT_HOWL, EVENT_HURT, EVENT_OVER, EVENT_PICKUP, EVENT_SNARE, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_CRAFT_MENU, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, { screen: scene.screen, best: scene.best, showCraft: scene.showCraft, clock: 12.4 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let showCraft = false;
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;
  let padMode = '';

  function announce(message) {
    status.textContent = message;
  }

  function playEvents(events) {
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_HURT) audio.hurt();
    if (events & EVENT_CRAFT) audio.craft();
    if (events & EVENT_BUILD) audio.build();
    if (events & EVENT_EAT) audio.eat();
    if (events & EVENT_SNARE) audio.pickup();
    if (events & EVENT_HOWL) audio.howl();
    if (events & EVENT_DAY) audio.dawn();
    if (events & EVENT_WIN) audio.win();
  }

  function timeMode() {
    if (world.isNight()) return 'night';
    if (world.isDusk()) return 'dusk';
    return 'day';
  }

  function startGame() {
    world.reset();
    showCraft = false;
    screen = SCREEN_PLAY;
    announce('Playing Embervale. Gather wood and stone before dark.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(won
      ? `Rescued! Score ${world.state.score}. Best ${best}.`
      : `You did not survive. Score ${world.state.score}. Best ${best}.`);
  }

  function stepWorld() {
    const move = input.move();
    const mouse = input.mouse();
    const swing = input.takeSwing();
    if (swing) {
      const aim = renderer.worldPoint(mouse.x, mouse.y);
      const player = world.state.player;
      const dx = aim.x - player.x;
      const dy = aim.y - player.y;
      const length = Math.hypot(dx, dy);
      if (length > 4) {
        player.faceX = dx / length;
        player.faceY = dy / length;
      }
      audio.chop();
    }
    const events = world.step(STEP, {
      moveX: move.x,
      moveY: move.y,
      sprint: input.isSprinting(),
      swing,
      eat: input.takeEat(),
      craft: input.takeCraft(),
      sleep: input.takeSleep(),
    });
    playEvents(events);
    if (events & EVENT_OVER) endGame(false);
    else if (events & EVENT_WIN) endGame(true);
    const mode = timeMode();
    if (mode !== padMode) {
      padMode = mode;
      audio.setTimeOfDay(mode);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      announce(audio.isMuted() ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CRAFT_MENU && screen === SCREEN_PLAY) {
      showCraft = !showCraft;
      audio.click();
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      audio.unlock();
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    clock += Math.min((now - last) / 1000, MAX_FRAME);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        stepWorld();
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) break;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, { screen, best, showCraft, clock });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Embervale. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
