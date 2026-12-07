// Lantern Cup — keyboard and mouse input.
// WASD or arrows move, Space shoots, X or right-click passes, Tab switches
// the controlled player, Shift sprints. Mouse click shoots towards the cursor.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouse = { x: 0, y: 0, clicked: false, rightClicked: false };

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
  }
  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  function onMouseDown(event) {
    onMouseMove(event);
    if (event.button === 0) mouse.clicked = true;
    if (event.button === 2) mouse.rightClicked = true;
  }
  function onContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len };
    },
    sprint() {
      return keys.has('shift');
    },
    consumeShoot() {
      if (pressed.has(' ') || mouse.clicked) {
        pressed.delete(' ');
        mouse.clicked = false;
        return true;
      }
      return false;
    },
    consumePass() {
      if (pressed.has('x') || mouse.rightClicked) {
        pressed.delete('x');
        mouse.rightClicked = false;
        return true;
      }
      return false;
    },
    consumeSwitch() {
      if (pressed.has('tab')) {
        pressed.delete('tab');
        return true;
      }
      return false;
    },
    mousePosition() {
      return { ...mouse };
    },
    // Test and screenshot hooks: pretend a key was pressed this frame.
    pressKey(key) {
      pressed.add(key.toLowerCase());
      keys.add(key.toLowerCase());
    },
    releaseKey(key) {
      keys.delete(key.toLowerCase());
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('contextmenu', onContextMenu);
    },
  };
}
