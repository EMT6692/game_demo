const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync('game.js', 'utf8');
const noop = () => {};
const dummyCanvas = () => ({
  width: 960,
  height: 540,
  getContext: () => ({
    fillStyle: '', strokeStyle: '', lineWidth: 0, font: '', textAlign: '',
    globalCompositeOperation: '',
    fillRect: noop, strokeRect: noop, beginPath: noop, arc: noop,
    fill: noop, stroke: noop, clearRect: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop })
  }),
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }),
  addEventListener: noop,
  removeEventListener: noop,
  focus: noop,
});
const dummyElement = () => ({
  classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  append: noop,
  appendChild: noop,
  prepend: noop,
  addEventListener: noop,
  removeEventListener: noop,
  remove: noop,
  style: {},
  set innerHTML(value) {},
  get innerHTML() { return ''; },
  textContent: '',
  title: '',
});
const createContext = () => {
  const sandbox = {
    console,
    window: {},
    document: {
      getElementById: (id) => (id === 'game-canvas' ? dummyCanvas() : dummyElement()),
      createElement: () => dummyElement(),
      addEventListener: noop,
    },
    localStorage: {
      getItem: () => null,
      setItem: noop,
      removeItem: noop,
    },
    performance: { now: () => 0 },
    requestAnimationFrame: noop,
    cancelAnimationFrame: noop,
    Math,
    setTimeout: noop,
    clearTimeout: noop,
  };
  sandbox.window = sandbox;
  sandbox.window.addEventListener = noop;
  sandbox.window.removeEventListener = noop;
  sandbox.window.dispatchEvent = noop;
  return vm.createContext(sandbox);
};
const context = createContext();
try {
  new vm.Script(code, { filename: 'game.js' }).runInContext(context);
  new vm.Script(code, { filename: 'game.js' }).runInContext(context);
  console.log('Ran twice without redeclaration error');
} catch (err) {
  console.error('Second run error:', err.message);
}
