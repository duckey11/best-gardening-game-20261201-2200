// input.js — mouse and keyboard for Sunpetal Acres.
// The canvas hides the system cursor and draws its own watering can, so
// every pointer position is tracked here and handed to the game as
// canvas coordinates. Keys: 1-9 tools, S shop, E end day, M mute, H help.
export function createInput(canvas, handlers) {
  const input = {
    mouseX: -100,
    mouseY: -100,
    mouseDown: false,
    keys: {},
  };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (handlers.onMove) handlers.onMove(p.x, p.y);
  });

  canvas.addEventListener('mousedown', (event) => {
    input.mouseDown = true;
    const p = toCanvas(event);
    if (handlers.onClick) handlers.onClick(p.x, p.y, event.button);
  });

  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });

  canvas.addEventListener('mouseleave', () => {
    input.mouseX = -100;
    input.mouseY = -100;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys[event.key.toLowerCase()] = true;
    if (handlers.onKey) handlers.onKey(event.key.toLowerCase());
  });

  window.addEventListener('keyup', (event) => {
    input.keys[event.key.toLowerCase()] = false;
  });

  return input;
}

// Hit test: is point (x, y) inside rect {x, y, w, h}?
export function hitRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
