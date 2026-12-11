(function (global) {
  'use strict';

  const CC = (global.CoralCatoptric = global.CoralCatoptric || {});

  class InputController {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.cb = callbacks;
      this.keys = {
        left: false,
        right: false,
        shift: false
      };
      this.activePointerId = null;
      this.draggingNodeIdx = null;
      this.bindEvents();
    }

    getCanvasCoords(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return {
        x: ((clientX - rect.left) / rect.width) * CC.CONFIG.WORLD_WIDTH,
        y: ((clientY - rect.top) / rect.height) * CC.CONFIG.WORLD_HEIGHT
      };
    }

    findNearestReflector(rt, x, y, maxDist) {
      let bestIdx = -1;
      let bestDist = maxDist;
      rt.reflectors.forEach((node, idx) => {
        const d = Math.hypot(x - node.x, y - node.y);
        if (d <= bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      return bestIdx;
    }

    bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => {
        const rt = this.cb.getRuntime();
        if (!rt || CC.state.mode !== 'playing') return;

        CC.audio.ensureContext();
        const pt = this.getCanvasCoords(e.clientX, e.clientY);
        const idx = this.findNearestReflector(rt, pt.x, pt.y, 82);

        if (idx !== -1) {
          rt.selectedIndex = idx;
          this.draggingNodeIdx = idx;
          this.activePointerId = e.pointerId;
          this.canvas.classList.add('is-dragging');
          this.canvas.setPointerCapture(e.pointerId);
          CC.audio.playSelect();

          const node = rt.reflectors[idx];
          if (Math.hypot(pt.x - node.x, pt.y - node.y) > 14) {
            node.angle = CC.physics.normalizeAngleRad(Math.atan2(pt.y - node.y, pt.x - node.x));
          }
          this.cb.onSelectionChanged();
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (this.draggingNodeIdx === null || e.pointerId !== this.activePointerId) return;
        const rt = this.cb.getRuntime();
        if (!rt || CC.state.mode !== 'playing') return;

        const node = rt.reflectors[this.draggingNodeIdx];
        if (!node) return;
        const pt = this.getCanvasCoords(e.clientX, e.clientY);
        if (Math.hypot(pt.x - node.x, pt.y - node.y) > 10) {
          node.angle = CC.physics.normalizeAngleRad(Math.atan2(pt.y - node.y, pt.x - node.x));
          CC.audio.playTiltTick();
          this.cb.onSelectionChanged();
        }
      });

      const endDrag = (e) => {
        if (e.pointerId === this.activePointerId) {
          this.draggingNodeIdx = null;
          this.activePointerId = null;
          this.canvas.classList.remove('is-dragging');
        }
      };

      this.canvas.addEventListener('pointerup', endDrag);
      this.canvas.addEventListener('pointercancel', endDrag);

      this.canvas.addEventListener(
        'wheel',
        (e) => {
          const rt = this.cb.getRuntime();
          if (!rt || CC.state.mode !== 'playing') return;
          e.preventDefault();
          const stepDeg = e.shiftKey ? 0.5 : 2.2;
          const dir = e.deltaY > 0 ? 1 : -1;
          this.cb.tiltSelected(dir * stepDeg);
        },
        { passive: false }
      );

      global.addEventListener('keydown', (e) => {
        if (e.key === 'Shift') {
          this.keys.shift = true;
        }

        const rt = this.cb.getRuntime();
        if (CC.state.currentScreen !== 'game' || !rt) return;

        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          if (CC.state.mode === 'playing' || CC.state.mode === 'paused') {
            e.preventDefault();
            this.cb.togglePause();
          }
          return;
        }

        if (CC.state.mode !== 'playing') return;

        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a' || e.key.toLowerCase() === 'q') {
          e.preventDefault();
          this.keys.left = true;
        } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd' || e.key.toLowerCase() === 'e') {
          e.preventDefault();
          this.keys.right = true;
        } else if (e.key === 'Tab') {
          e.preventDefault();
          this.cb.cycleNode(e.shiftKey ? -1 : 1);
        } else if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          this.cb.restartLevel();
        } else if (e.key >= '1' && e.key <= '5') {
          const idx = Number(e.key) - 1;
          if (idx < rt.reflectors.length) {
            rt.selectedIndex = idx;
            CC.audio.playSelect();
            this.cb.onSelectionChanged();
          }
        }
      });

      global.addEventListener('keyup', (e) => {
        if (e.key === 'Shift') this.keys.shift = false;
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a' || e.key.toLowerCase() === 'q') {
          this.keys.left = false;
        }
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd' || e.key.toLowerCase() === 'e') {
          this.keys.right = false;
        }
      });

      global.addEventListener('blur', () => {
        this.keys.left = false;
        this.keys.right = false;
        this.keys.shift = false;
        this.draggingNodeIdx = null;
        this.activePointerId = null;
        this.canvas.classList.remove('is-dragging');
      });
    }

    updateKeyboardTilt(dt, rt) {
      if (!rt || CC.state.mode !== 'playing') return;
      const dir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      if (dir === 0) return;

      const node = rt.reflectors[rt.selectedIndex];
      if (!node) return;
      const mult = this.keys.shift ? 0.25 : 1;
      node.angle = CC.physics.normalizeAngleRad(node.angle + dir * 1.85 * mult * dt);
      CC.audio.playTiltTick();
      this.cb.onSelectionChanged();
    }
  }

  CC.InputController = InputController;
})(window);
