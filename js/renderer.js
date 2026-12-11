(function (global) {
  'use strict';

  const CC = (global.CoralCatoptric = global.CoralCatoptric || {});

  class ReefRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.plankton = this.createPlankton(56);
      this.lastDpr = 1;
      this.syncCanvasResolution();
    }

    createPlankton(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push({
          x: Math.random() * CC.CONFIG.WORLD_WIDTH,
          y: Math.random() * CC.CONFIG.WORLD_HEIGHT,
          r: 1.2 + Math.random() * 2.4,
          alpha: 0.2 + Math.random() * 0.45,
          speed: 18 + Math.random() * 32,
          phase: Math.random() * Math.PI * 2,
          isAqua: Math.random() > 0.35
        });
      }
      return list;
    }

    syncCanvasResolution() {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const targetW = Math.round(CC.CONFIG.WORLD_WIDTH * dpr);
      const targetH = Math.round(CC.CONFIG.WORLD_HEIGHT * dpr);
      if (this.canvas.width !== targetW || this.canvas.height !== targetH || this.lastDpr !== dpr) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
        this.lastDpr = dpr;
      }
    }

    updateAmbient(dt, tideState) {
      const dir = tideState && tideState.currentDir ? tideState.currentDir : 0.2;
      const speedMult = tideState && tideState.currentDir !== 0 ? 1.65 : 0.45;
      const w = CC.CONFIG.WORLD_WIDTH;
      const h = CC.CONFIG.WORLD_HEIGHT;

      for (const p of this.plankton) {
        p.x += dir * p.speed * speedMult * dt;
        p.y += Math.sin(p.phase + performance.now() * 0.0014) * 9 * dt;
        if (p.x > w + 14) p.x = -14;
        if (p.x < -14) p.x = w + 14;
        if (p.y > h + 14) p.y = -14;
        if (p.y < -14) p.y = h + 14;
      }
    }

    render(rt, tideState) {
      if (!rt) return;
      this.syncCanvasResolution();
      const ctx = this.ctx;
      const w = CC.CONFIG.WORLD_WIDTH;
      const h = CC.CONFIG.WORLD_HEIGHT;

      ctx.save();
      ctx.scale(this.lastDpr, this.lastDpr);

      this.drawBackdrop(ctx, w, h, rt);
      this.drawCurrentsAndPlankton(ctx, w, h, rt, tideState);

      for (const rock of rt.obstacles) {
        this.drawCoralRock(ctx, rock);
      }

      for (const barrier of rt.barriers) {
        this.drawBarrier(ctx, barrier, rt.elapsed);
      }

      this.drawBeams(ctx, rt.traceResult.segments, rt.elapsed);

      for (const spark of rt.traceResult.hitSparks) {
        this.drawHitSpark(ctx, spark, rt.elapsed);
      }

      for (const emitter of rt.emitters) {
        this.drawEmitter(ctx, emitter, rt.elapsed);
      }

      for (const receiver of rt.receivers) {
        this.drawReceiver(ctx, receiver, rt.elapsed);
      }

      rt.reflectors.forEach((node, idx) => {
        this.drawReflector(ctx, node, idx, idx === rt.selectedIndex, tideState, rt.elapsed);
      });

      ctx.restore();
    }

    drawBackdrop(ctx, w, h, rt) {
      const cols = CC.CONFIG.COLORS;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, cols.oceanTop);
      grad.addColorStop(0.55, cols.oceanMid);
      grad.addColorStop(1, cols.oceanBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Reef shelf silhouette along seabed
      ctx.fillStyle = 'rgba(11, 34, 58, 0.52)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 82);
      ctx.quadraticCurveTo(220, h - 140, 420, h - 65);
      ctx.quadraticCurveTo(640, h - 18, 860, h - 92);
      ctx.quadraticCurveTo(1040, h - 138, w, h - 74);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Subtle optical grid
      ctx.strokeStyle = 'rgba(56, 242, 209, 0.045)';
      ctx.lineWidth = 1;
      const step = 70;
      for (let x = step; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = step; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      if (rt.traceResult.activeBarrierHits > 0) {
        const pulse = 0.06 + 0.05 * Math.sin(rt.elapsed * 14);
        ctx.fillStyle = `rgba(255, 77, 109, ${pulse})`;
        ctx.fillRect(0, 0, w, h);
      }
    }

    drawCurrentsAndPlankton(ctx, w, h, rt, tideState) {
      if (tideState && tideState.phase !== 'calm') {
        const dir = tideState.currentDir || 0;
        if (dir !== 0) {
          ctx.save();
          ctx.strokeStyle =
            tideState.phase === 'ebb'
              ? 'rgba(56, 242, 209, 0.14)'
              : 'rgba(140, 196, 255, 0.15)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([14, 24]);
          ctx.lineDashOffset = -dir * rt.elapsed * 56;

          for (let row = 0; row < 4; row++) {
            const y = 140 + row * 145;
            ctx.beginPath();
            ctx.moveTo(45, y);
            ctx.bezierCurveTo(w * 0.32, y - 16, w * 0.68, y + 16, w - 45, y);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      for (const p of this.plankton) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        const rgb = p.isAqua ? '56, 242, 209' : '140, 196, 255';
        ctx.fillStyle = `rgba(${rgb}, ${p.alpha})`;
        ctx.fill();
      }
    }

    drawCoralRock(ctx, rock) {
      ctx.save();
      ctx.translate(rock.x, rock.y);

      const grad = ctx.createRadialGradient(-rock.radius * 0.25, -rock.radius * 0.25, 4, 0, 0, rock.radius);
      grad.addColorStop(0, '#234a6e');
      grad.addColorStop(1, '#0d2238');
      ctx.fillStyle = grad;
      ctx.strokeStyle = 'rgba(120, 214, 238, 0.3)';
      ctx.lineWidth = 2;

      ctx.beginPath();
      const spikes = 9;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2;
        const r = rock.radius * (i % 2 === 0 ? 1.0 : 0.87);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(162, 193, 212, 0.6)';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('REEF', 0, 0);
      ctx.restore();
    }

    drawBarrier(ctx, barrier, elapsed) {
      const ep = CC.physics.getBarrierEndpoints(barrier);
      const mx = barrier.x;
      const my = barrier.y;

      ctx.save();
      ctx.lineCap = 'round';

      if (barrier.state === 'dormant') {
        ctx.strokeStyle = CC.CONFIG.COLORS.barrierDormant;
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 9]);
        ctx.beginPath();
        ctx.moveTo(ep.ax, ep.ay);
        ctx.lineTo(ep.bx, ep.by);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(162, 193, 212, 0.55)';
        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`OPEN (${barrier.activeOn.toUpperCase()} GATE)`, mx, my - 12);
      } else if (barrier.state === 'warning') {
        const pulse = 0.55 + 0.45 * Math.sin(elapsed * 14);
        ctx.strokeStyle = `rgba(255, 183, 3, ${0.45 + 0.45 * pulse})`;
        ctx.lineWidth = 14;
        ctx.setLineDash([12, 6]);
        ctx.beginPath();
        ctx.moveTo(ep.ax, ep.ay);
        ctx.lineTo(ep.bx, ep.by);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#ffe599';
        ctx.font = '700 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CALCIFYING!', mx, my - 16);
      } else {
        ctx.strokeStyle = barrier.wasHitThisFrame
          ? 'rgba(255, 77, 109, 0.85)'
          : CC.CONFIG.COLORS.barrierActiveGlow;
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.moveTo(ep.ax, ep.ay);
        ctx.lineTo(ep.bx, ep.by);
        ctx.stroke();

        ctx.strokeStyle = barrier.wasHitThisFrame ? '#fff0f3' : CC.CONFIG.COLORS.barrierActive;
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(ep.ax, ep.ay);
        ctx.lineTo(ep.bx, ep.by);
        ctx.stroke();

        ctx.strokeStyle = '#7a0e25';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ep.ax, ep.ay);
        ctx.lineTo(ep.bx, ep.by);
        ctx.stroke();

        ctx.fillStyle = '#ffd6de';
        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(barrier.wasHitThisFrame ? 'INTEGRITY DRAIN!' : 'CALCIFIED', mx, my - 16);
      }

      ctx.restore();
    }

    drawBeams(ctx, segments, elapsed) {
      if (!segments || !segments.length) return;
      ctx.save();
      ctx.lineCap = 'round';

      ctx.strokeStyle = CC.CONFIG.COLORS.sunGlow;
      ctx.lineWidth = 16;
      ctx.beginPath();
      for (const s of segments) {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      }
      ctx.stroke();

      ctx.strokeStyle = CC.CONFIG.COLORS.sunBeam;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      for (const s of segments) {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      }
      ctx.stroke();

      ctx.strokeStyle = CC.CONFIG.COLORS.sunCore;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (const s of segments) {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 28]);
      ctx.lineDashOffset = -elapsed * 150;
      ctx.beginPath();
      for (const s of segments) {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      }
      ctx.stroke();

      ctx.restore();
    }

    drawHitSpark(ctx, spark, elapsed) {
      ctx.save();
      const pulse = 0.72 + 0.28 * Math.sin(elapsed * 16);
      ctx.fillStyle = spark.color;
      ctx.globalAlpha = 0.85 * pulse;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, 7.5 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawEmitter(ctx, emitter, elapsed) {
      ctx.save();
      ctx.translate(emitter.x, emitter.y);
      ctx.rotate(emitter.angle);

      const pulse = 0.86 + 0.14 * Math.sin(elapsed * 5);
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34 * pulse);
      glow.addColorStop(0, 'rgba(255, 249, 230, 0.95)');
      glow.addColorStop(0.5, 'rgba(255, 209, 102, 0.36)');
      glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 34 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f294a';
      ctx.strokeStyle = CC.CONFIG.COLORS.sunBeam;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = CC.CONFIG.COLORS.sunBeam;
      ctx.beginPath();
      ctx.moveTo(10, -6);
      ctx.lineTo(22, 0);
      ctx.lineTo(10, 6);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      ctx.save();
      ctx.fillStyle = '#ffe599';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SUNBEAM', emitter.x, emitter.y - 23);
      ctx.restore();
    }

    drawReceiver(ctx, receiver, elapsed) {
      const r = receiver.radius;
      const pct = Math.max(0, Math.min(1, receiver.charge / 100));

      ctx.save();
      ctx.translate(receiver.x, receiver.y);

      if (receiver.locked || receiver.beamsHitting > 0) {
        const pulse = 1 + 0.08 * Math.sin(elapsed * 8);
        const halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.9 * pulse);
        halo.addColorStop(
          0,
          receiver.locked ? 'rgba(59, 232, 152, 0.45)' : 'rgba(255, 209, 102, 0.42)'
        );
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.9 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = receiver.locked ? '#064e3b' : '#0b2540';
      ctx.strokeStyle = receiver.locked
        ? CC.CONFIG.COLORS.receiverLocked
        : receiver.beamsHitting > 0
          ? CC.CONFIG.COLORS.receiverCore
          : 'rgba(56, 242, 209, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (pct > 0) {
        ctx.strokeStyle = receiver.locked
          ? CC.CONFIG.COLORS.receiverLocked
          : CC.CONFIG.COLORS.sunBeam;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }

      ctx.fillStyle = receiver.locked
        ? CC.CONFIG.COLORS.receiverLocked
        : receiver.beamsHitting > 0
          ? CC.CONFIG.COLORS.sunBeam
          : CC.CONFIG.COLORS.receiverIdle;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(receiver.locked ? 'LOCK' : `${Math.floor(receiver.charge)}%`, 0, 0);

      ctx.font = '600 11px Inter, sans-serif';
      ctx.fillStyle = receiver.locked ? '#a7f3d0' : '#d2e6f5';
      ctx.fillText(receiver.name, 0, r + 22);

      if (receiver.beamsHitting >= 2 && !receiver.locked) {
        ctx.fillStyle = '#ffd166';
        ctx.font = '700 10px monospace';
        ctx.fillText('2x CONCENTRATED!', 0, -r - 15);
      } else if (receiver.isCore && !receiver.locked) {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.84)';
        ctx.font = '600 10px monospace';
        ctx.fillText('CONCENTRATE BEAMS', 0, -r - 15);
      }

      ctx.restore();
    }

    drawReflector(ctx, node, index, isSelected, tideState, elapsed) {
      const hw = node.radius;

      ctx.save();
      ctx.translate(node.x, node.y);

      if (isSelected) {
        const pulse = 0.7 + 0.3 * Math.sin(elapsed * 6);
        ctx.strokeStyle = `rgba(255, 209, 102, ${0.6 * pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, hw + 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (node.buoyant) {
        ctx.strokeStyle =
          tideState && tideState.phase !== 'calm'
            ? 'rgba(126, 200, 255, 0.75)'
            : 'rgba(126, 200, 255, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, hw + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.save();
      ctx.rotate(node.angle);

      // Front normal indicator & drag handle
      ctx.strokeStyle = isSelected ? 'rgba(255, 209, 102, 0.72)' : 'rgba(56, 242, 209, 0.42)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(38, 0);
      ctx.stroke();

      ctx.fillStyle = isSelected ? '#ffd166' : CC.CONFIG.COLORS.mirrorSelected;
      ctx.beginPath();
      ctx.arc(38, 0, isSelected ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Armored coral backing arc
      ctx.strokeStyle = CC.CONFIG.COLORS.mirrorHousing;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -hw);
      ctx.quadraticCurveTo(-13, 0, -4, hw);
      ctx.stroke();

      // Reflective parabolic face
      ctx.strokeStyle = node.isLit
        ? '#fff3b0'
        : isSelected
          ? CC.CONFIG.COLORS.mirrorDish
          : CC.CONFIG.COLORS.mirrorSelected;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -hw);
      ctx.quadraticCurveTo(-8, 0, 0, hw);
      ctx.stroke();

      ctx.fillStyle = '#0b1e36';
      ctx.strokeStyle = isSelected ? '#ffd166' : CC.CONFIG.COLORS.mirrorSelected;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(index + 1), 0, 0.5);

      if (node.buoyant) {
        ctx.fillStyle = CC.CONFIG.COLORS.mirrorBuoyant;
        ctx.font = '700 9px monospace';
        ctx.fillText('BUOY', 0, hw + 22);
      }

      ctx.restore();
    }
  }

  CC.ReefRenderer = ReefRenderer;
})(window);
