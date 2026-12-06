/**
 * NEON SNAKE 无头回归测试
 * 用法: node test.js
 *
 * 原理: 从 neon-snake.html 里抽出 <script>，在 Node 的 vm 沙箱中
 * 用假的 DOM / Canvas 跑真实的游戏逻辑，并用假时钟驱动 requestAnimationFrame。
 * 注意: 只在内存副本里注入探针，不改动 neon-snake.html 本身。
 */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const HTML = path.join(__dirname, 'neon-snake.html');
const SRC = (() => {
  const html = fs.readFileSync(HTML, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('neon-snake.html 中找不到 <script> 块');
  return m[1];
})();

const PROBE = `
  window.__probe = {
    get state(){ return state; },
    get cells(){ return cells; },
    get food(){ return food; },
    set food(v){ food = v; },
    get score(){ return score; },
    get best(){ return best; },
    get overlayHTML(){ return overlay.innerHTML; },
    get canvasSize(){ return { w: canvas.width, h: canvas.height }; },
    get palette(){ return palette; },
    tick, start, turn, DIRS
  };
`;

/** 建一个独立沙箱环境；cssVars 为 null 时模拟"拿不到 CSS"的情况 */
function makeEnv(cssVars) {
  let clock = 1000;
  let rafCb = null;
  const handlers = {};
  const paints = [];
  const gradient = { addColorStop() {} };

  const ctx = new Proxy({}, {
    get(_t, prop) {
      if (prop === 'canvas') return els.game;
      return (...args) => {
        paints.push(String(prop) + '(' + args.map(String).join(',') + ')');
        if (String(prop).startsWith('create')) return gradient;
        if (prop === 'measureText') return { width: 10 };
        return undefined;
      };
    },
    set(_t, prop, value) {
      paints.push(String(prop) + '=' + String(value));
      return true;
    }
  });

  function makeEl(id) {
    const el = {
      id, _html: '', textContent: '', dataset: {}, width: 0, height: 0,
      classList: {
        _s: new Set(),
        add(c) { this._s.add(c); },
        remove(c) { this._s.delete(c); },
        contains(c) { return this._s.has(c); }
      },
      setAttribute() {},
      addEventListener(type, fn) { el._h = el._h || {}; el._h[type] = fn; },
      getBoundingClientRect() { return { width: 630, height: 630 }; },
      getContext() { return ctx; }
    };
    Object.defineProperty(el, 'innerHTML', {
      get() { return el._html; },
      set(v) { el._html = v; }
    });
    return el;
  }

  const els = {};
  ['game', 'overlay', 'score', 'best', 'speed', 'mute', 'pause'].forEach(id => { els[id] = makeEl(id); });

  const store = {};
  const sandbox = {
    window: {
      devicePixelRatio: 2,
      addEventListener(type, fn) { handlers[type] = fn; },
      AudioContext: undefined,
      webkitAudioContext: undefined
    },
    document: {
      documentElement: {},
      getElementById: id => els[id] || makeEl(id),
      querySelectorAll: () => [],
      addEventListener(type, fn) { handlers[type] = fn; },
      hidden: false
    },
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); }
    },
    performance: { now: () => clock },
    requestAnimationFrame: cb => { rafCb = cb; return 1; },
    ResizeObserver: class { observe() {} },
    Path2D: class { moveTo() {} lineTo() {} arc() {} closePath() {} },
    console, Math, Set, Map, Object, Array, Number, String, parseInt, isNaN, Infinity
  };

  if (cssVars) {
    sandbox.getComputedStyle = () => ({
      getPropertyValue: name => (name in cssVars ? cssVars[name] : '')
    });
  }
  // 否则故意不提供 getComputedStyle：模拟"没有 CSS 环境"，验证降级不崩

  sandbox.globalThis = sandbox;

  const cut = SRC.lastIndexOf('})();');
  if (cut < 0) throw new Error('IIFE 结尾未找到');
  const patched = SRC.slice(0, cut) + PROBE + SRC.slice(cut);

  vm.createContext(sandbox);
  vm.runInContext(patched, sandbox, { filename: 'neon-snake.js' });

  return {
    els, store, paints, sandbox,
    P: sandbox.window.__probe,
    press(key) {
      handlers.keydown({ key, code: key === ' ' ? 'Space' : key, preventDefault() {}, repeat: false });
    },
    step(n) {
      for (let i = 0; i < n; i++) { clock += 16.7; rafCb(clock); }
    }
  };
}

/* ---------------- 断言工具 ---------------- */
const results = [];
function check(name, cond, extra) {
  results.push({ name, ok: !!cond });
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (extra ? '   [' + extra + ']' : ''));
}

/* ================= 环境 1：正常的游戏逻辑 ================= */
const env = makeEnv(null);
const { P, els, store } = env;

try {
  /* 1. 初始状态 */
  check('初始状态 ready', P.state === 'ready');
  check('初始蛇长 4', P.cells.length === 4, 'len=' + P.cells.length);
  check('初始遮罩含开始按钮', /开始游戏/.test(P.overlayHTML));
  check('canvas 按 dpr 放大', P.canvasSize.w === 1260, 'w=' + P.canvasSize.w);

  /* 2. 启动 */
  env.press('Enter');
  check('Enter 进入 playing', P.state === 'playing');
  check('Enter 关闭遮罩', !els.overlay.classList.contains('show'));

  /* 3. 帧循环确实在推进游戏（不假设具体速度，避免调了 BASE_TICK 就误报） */
  P.food = { x: 0, y: 0 };
  const x0 = P.cells[0].x;
  env.step(20);
  check('rAF 帧循环驱动蛇前进', P.cells[0].x > x0, x0 + ' -> ' + P.cells[0].x);
  check('20 帧内仍存活', P.state === 'playing', P.state);

  /* 3b. 单步推进是精确的：3 次 tick 正好走 3 格 */
  env.press('r');
  P.food = { x: 0, y: 0 };
  const base = { x: P.cells[0].x, y: P.cells[0].y };
  P.tick(); P.tick(); P.tick();
  check('3 次 tick 前进 3 格', P.cells[0].x === base.x + 3 && P.cells[0].y === base.y,
        JSON.stringify(P.cells[0]));

  /* 4. 吃食物 */
  env.press('r');
  const h0 = P.cells[0];
  P.food = { x: h0.x + 1, y: h0.y };
  P.tick();
  check('吃到食物得分 +10', P.score === 10, 'score=' + P.score);
  check('吃到食物蛇长 +1', P.cells.length === 5, 'len=' + P.cells.length);
  check('速度显示提升', els.speed.textContent !== '1.00x', 'speed=' + els.speed.textContent);
  check('HUD 分数同步', els.score.textContent === '10', 'hud=' + els.score.textContent);

  /* 5. 反向保护 */
  env.press('r');
  const r0 = P.cells[0];
  P.turn(P.DIRS.left);
  for (let i = 0; i < 4; i++) P.tick();
  check('禁止 180° 掉头', P.cells[0].x > r0.x, 'x=' + P.cells[0].x);
  check('反向输入后存活', P.state === 'playing');

  /* 6. 转向队列 */
  env.press('r');
  P.food = { x: 0, y: 0 };
  P.turn(P.DIRS.up);
  P.turn(P.DIRS.left);
  const s0 = { ...P.cells[0] };
  P.tick();
  const a1 = { ...P.cells[0] };
  P.tick();
  const a2 = { ...P.cells[0] };
  check('第 1 个 tick 朝上', a1.x === s0.x && a1.y === s0.y - 1, JSON.stringify(a1));
  check('第 2 个 tick 朝左', a2.x === a1.x - 1 && a2.y === a1.y, JSON.stringify(a2));

  /* 7. 撞墙 */
  env.press('r');
  P.food = { x: 0, y: 0 };
  for (let i = 0; i < 40 && P.state === 'playing'; i++) P.tick();
  check('撞墙触发 GAME OVER', P.state === 'over');
  check('GAME OVER 遮罩渲染', /GAME OVER/.test(P.overlayHTML));

  /* 8. 最高分持久化 */
  env.press('r');
  const h2 = P.cells[0];
  P.food = { x: h2.x + 1, y: h2.y };
  P.tick();
  P.food = { x: 0, y: 0 };
  for (let i = 0; i < 40 && P.state === 'playing'; i++) P.tick();
  check('best 写入 localStorage', store['neon-snake-best'] === '10', 'stored=' + store['neon-snake-best']);
  check('新纪录徽章显示', /NEW RECORD/.test(P.overlayHTML));
  check('HUD best 同步', els.best.textContent === '10', 'best=' + els.best.textContent);

  /* 9. 暂停 / 恢复 */
  env.press('r');
  env.press(' ');
  check('空格暂停', P.state === 'paused' && /已暂停/.test(P.overlayHTML), P.state);
  const frozen = { x: P.cells[0].x, y: P.cells[0].y };
  env.step(30);
  check('暂停期间蛇不动', P.cells[0].x === frozen.x && P.cells[0].y === frozen.y);
  env.press(' ');
  check('空格恢复 playing', P.state === 'playing');

  /* 10. 长时间运行 */
  let crashed = null;
  try {
    env.press('r');
    P.food = { x: 0, y: 0 };
    env.step(600);
  } catch (e) { crashed = e.message; }
  check('600 帧空跑无异常', !crashed, crashed || '');
  check('600 帧后状态合法', ['playing', 'over'].includes(P.state), P.state);

  /* 11. 重开清空旧状态 */
  env.press('r');
  check('重开分数归零', P.score === 0);
  check('重开蛇长恢复 4', P.cells.length === 4);
  check('重开速度归位', els.speed.textContent === '1.00x', els.speed.textContent);

  /* 12. 无 CSS 环境时降级为默认配色，不崩 */
  check('无 CSS 环境仍能渲染', env.paints.length > 0, env.paints.length + ' 次绘制');
  check('无 CSS 时用默认青色', P.palette.cyan === '#00ffd2', 'cyan=' + P.palette.cyan);
} catch (e) {
  console.error('\n运行时异常: ' + e.stack);
  process.exit(2);
}

/* ================= 环境 2：换主题，验证配色真的跟随 CSS 变量 ================= */
try {
  const themed = makeEnv({
    '--bg-0': '#0a0a12',
    '--cyan': '#4dd2ff',
    '--pink': '#ffb84d',
    '--violet': '#ff5ac8',
    '--ink': '#e8f4ff'
  });
  const T = themed.P;

  check('主题变量被读取 (cyan)', T.palette.cyan === '#4dd2ff', 'cyan=' + T.palette.cyan);
  check('主题变量被读取 (pink)', T.palette.pink === '#ffb84d', 'pink=' + T.palette.pink);
  check('画布绘制用了主题色', themed.paints.some(v => v.includes('rgba(77,210,255')), 'cyan=#4dd2ff → rgba(77,210,255,…)');
  check('画布不再用旧青色', !themed.paints.some(v => v.includes('rgba(0,255,210')), '无残留 rgba(0,255,210,…)');

  themed.press('Enter');
  themed.step(20);
  check('换主题后照常可玩', T.state === 'playing' && T.cells.length === 4, T.state);

  /* 启动时读一次 + resize 时重读：改 CSS 后刷新即生效 */
  check('启动即读取调色板', T.palette.violet === '#ff5ac8', 'violet=' + T.palette.violet);

  /* 非法值应回退到默认，而不是把画面画坏 */
  const broken = makeEnv({ '--cyan': 'not-a-color', '--pink': '#ffb84d' });
  check('非法颜色回退默认', broken.P.palette.cyan === '#00ffd2', 'cyan=' + broken.P.palette.cyan);
} catch (e) {
  console.error('\n主题测试异常: ' + e.stack);
  process.exit(2);
}

const failed = results.filter(r => !r.ok);
console.log('\n' + (results.length - failed.length) + '/' + results.length + ' passed');
process.exit(failed.length ? 1 : 0);
