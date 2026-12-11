(function (global) {
  'use strict';

  const CC = (global.CoralCatoptric = global.CoralCatoptric || {});

  const DEG_TO_RAD = Math.PI / 180;
  const RAD_TO_DEG = 180 / Math.PI;

  function normalizeAngleRad(rad) {
    let a = rad % (Math.PI * 2);
    if (a > Math.PI) a -= Math.PI * 2;
    if (a <= -Math.PI) a += Math.PI * 2;
    return a;
  }

  function degToRad(deg) {
    return deg * DEG_TO_RAD;
  }

  function radToDeg(rad) {
    return rad * RAD_TO_DEG;
  }

  function getReflectorEndpoints(reflector) {
    const nx = Math.cos(reflector.angle);
    const ny = Math.sin(reflector.angle);
    const tx = -ny;
    const ty = nx;
    return {
      nx,
      ny,
      tx,
      ty,
      ax: reflector.x - tx * reflector.radius,
      ay: reflector.y - ty * reflector.radius,
      bx: reflector.x + tx * reflector.radius,
      by: reflector.y + ty * reflector.radius
    };
  }

  function getBarrierEndpoints(barrier) {
    const half = barrier.length * 0.5;
    const cx = Math.cos(barrier.angle);
    const cy = Math.sin(barrier.angle);
    return {
      ax: barrier.x - cx * half,
      ay: barrier.y - cy * half,
      bx: barrier.x + cx * half,
      by: barrier.y + cy * half
    };
  }

  function intersectRaySegment(ox, oy, dx, dy, ax, ay, bx, by) {
    const sx = bx - ax;
    const sy = by - ay;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-7) return null;

    const qpx = ax - ox;
    const qpy = ay - oy;

    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;

    if (t > CC.CONFIG.RAY_STEP_EPSILON && u >= 0 && u <= 1) {
      return {
        dist: t,
        x: ox + dx * t,
        y: oy + dy * t,
        u
      };
    }
    return null;
  }

  function intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
    const ocx = ox - cx;
    const ocy = oy - cy;
    const b = ocx * dx + ocy * dy;
    const c = ocx * ocx + ocy * ocy - r * r;
    const disc = b * b - c;
    if (disc < 0) return null;

    const sqrtDisc = Math.sqrt(disc);
    let t = -b - sqrtDisc;
    if (t <= CC.CONFIG.RAY_STEP_EPSILON) {
      t = -b + sqrtDisc;
    }
    if (t <= CC.CONFIG.RAY_STEP_EPSILON) return null;

    return {
      dist: t,
      x: ox + dx * t,
      y: oy + dy * t
    };
  }

  function intersectRayBounds(ox, oy, dx, dy, width, height) {
    let bestT = CC.CONFIG.RAY_MAX_DIST;
    if (dx > 1e-6) bestT = Math.min(bestT, (width - ox) / dx);
    else if (dx < -1e-6) bestT = Math.min(bestT, (0 - ox) / dx);

    if (dy > 1e-6) bestT = Math.min(bestT, (height - oy) / dy);
    else if (dy < -1e-6) bestT = Math.min(bestT, (0 - oy) / dy);

    bestT = Math.max(bestT, 1);
    return {
      dist: bestT,
      x: ox + dx * bestT,
      y: oy + dy * bestT
    };
  }

  function computeTideState(levelRuntime) {
    const cfg = levelRuntime.tideConfig;
    if (!cfg || !cfg.enabled) {
      return {
        phase: 'calm',
        label: 'Calm Shelf',
        arrow: '≈',
        currentDir: 0,
        remainingInPhase: null,
        phaseProgress: 0
      };
    }

    const ebb = cfg.ebbDuration;
    const slack = cfg.slackDuration;
    const flood = cfg.floodDuration;
    const totalCycle = ebb + slack + flood + slack;
    const t = levelRuntime.elapsed % totalCycle;

    if (t < ebb) {
      return {
        phase: 'ebb',
        label: 'Ebb Tide',
        arrow: '→',
        currentDir: 1,
        remainingInPhase: ebb - t,
        phaseProgress: t / ebb
      };
    }
    if (t < ebb + slack) {
      const rem = ebb + slack - t;
      return {
        phase: 'slack',
        label: 'Slack Shift',
        arrow: '⇄',
        currentDir: 0,
        remainingInPhase: rem,
        phaseProgress: (t - ebb) / slack,
        nextPhase: 'flood'
      };
    }
    if (t < ebb + slack + flood) {
      const rem = ebb + slack + flood - t;
      return {
        phase: 'flood',
        label: 'Flood Tide',
        arrow: '←',
        currentDir: -1,
        remainingInPhase: rem,
        phaseProgress: (t - ebb - slack) / flood
      };
    }
    const rem = totalCycle - t;
    return {
      phase: 'slack',
      label: 'Slack Shift',
      arrow: '⇄',
      currentDir: 0,
      remainingInPhase: rem,
      phaseProgress: (t - ebb - slack - flood) / slack,
      nextPhase: 'ebb'
    };
  }

  function updateBarriersState(levelRuntime, tideState) {
    const warnLead = 2.4;
    for (const barrier of levelRuntime.barriers) {
      let state = 'dormant';
      if (barrier.activeOn === 'ebb') {
        if (tideState.phase === 'ebb') state = 'active';
        else if (tideState.phase === 'slack' && tideState.nextPhase === 'ebb' && tideState.remainingInPhase <= warnLead) {
          state = 'warning';
        }
      } else if (barrier.activeOn === 'flood') {
        if (tideState.phase === 'flood') state = 'active';
        else if (tideState.phase === 'slack' && tideState.nextPhase === 'flood' && tideState.remainingInPhase <= warnLead) {
          state = 'warning';
        }
      } else if (barrier.activeOn === 'slack') {
        if (tideState.phase === 'slack') state = 'active';
        else if (
          (tideState.phase === 'ebb' || tideState.phase === 'flood') &&
          tideState.remainingInPhase <= warnLead
        ) {
          state = 'warning';
        }
      }
      barrier.state = state;
      barrier.wasHitThisFrame = false;
    }
  }

  function traceOptics(levelRuntime) {
    const segments = [];
    const hitSparks = [];

    for (const receiver of levelRuntime.receivers) {
      receiver.beamsHitting = 0;
      receiver.hitPoints = [];
    }
    for (const reflector of levelRuntime.reflectors) {
      reflector.isLit = false;
    }

    let activeBarrierHits = 0;

    for (const emitter of levelRuntime.emitters) {
      let ox = emitter.x;
      let oy = emitter.y;
      let dx = Math.cos(emitter.angle);
      let dy = Math.sin(emitter.angle);
      let lastReflectorId = null;

      for (let bounce = 0; bounce <= CC.CONFIG.MAX_BOUNCES; bounce += 1) {
        let closest = null;

        for (const ref of levelRuntime.reflectors) {
          if (ref.id === lastReflectorId) continue;
          const ep = getReflectorEndpoints(ref);
          const hit = intersectRaySegment(ox, oy, dx, dy, ep.ax, ep.ay, ep.bx, ep.by);
          if (hit && (!closest || hit.dist < closest.dist)) {
            closest = { type: 'reflector', entity: ref, ep, ...hit };
          }
        }

        for (const rec of levelRuntime.receivers) {
          const hit = intersectRayCircle(ox, oy, dx, dy, rec.x, rec.y, rec.radius);
          if (hit && (!closest || hit.dist < closest.dist)) {
            closest = { type: 'receiver', entity: rec, ...hit };
          }
        }

        for (const bar of levelRuntime.barriers) {
          if (bar.state !== 'active') continue;
          const ep = getBarrierEndpoints(bar);
          const hit = intersectRaySegment(ox, oy, dx, dy, ep.ax, ep.ay, ep.bx, ep.by);
          if (hit && (!closest || hit.dist < closest.dist)) {
            closest = { type: 'barrier', entity: bar, ...hit };
          }
        }

        for (const rock of levelRuntime.obstacles) {
          const hit = intersectRayCircle(ox, oy, dx, dy, rock.x, rock.y, rock.radius);
          if (hit && (!closest || hit.dist < closest.dist)) {
            closest = { type: 'obstacle', entity: rock, ...hit };
          }
        }

        if (!closest) {
          const boundHit = intersectRayBounds(
            ox,
            oy,
            dx,
            dy,
            CC.CONFIG.WORLD_WIDTH,
            CC.CONFIG.WORLD_HEIGHT
          );
          segments.push({
            x1: ox,
            y1: oy,
            x2: boundHit.x,
            y2: boundHit.y,
            bounce,
            emitterId: emitter.id,
            hitType: 'bound'
          });
          break;
        }

        segments.push({
          x1: ox,
          y1: oy,
          x2: closest.x,
          y2: closest.y,
          bounce,
          emitterId: emitter.id,
          hitType: closest.type
        });

        if (closest.type === 'receiver') {
          closest.entity.beamsHitting += 1;
          closest.entity.hitPoints.push({ x: closest.x, y: closest.y });
          hitSparks.push({ x: closest.x, y: closest.y, color: CC.CONFIG.COLORS.receiverLocked });
          break;
        }

        if (closest.type === 'barrier') {
          closest.entity.wasHitThisFrame = true;
          activeBarrierHits += 1;
          hitSparks.push({ x: closest.x, y: closest.y, color: CC.CONFIG.COLORS.barrierActive });
          break;
        }

        if (closest.type === 'obstacle') {
          hitSparks.push({ x: closest.x, y: closest.y, color: 'rgba(159, 251, 233, 0.5)' });
          break;
        }

        if (closest.type === 'reflector') {
          const { nx, ny } = closest.ep;
          const dot = dx * nx + dy * ny;
          closest.entity.isLit = true;

          if (dot >= -0.02) {
            hitSparks.push({ x: closest.x, y: closest.y, color: 'rgba(255, 160, 120, 0.7)' });
            break;
          }

          const rx = dx - 2 * dot * nx;
          const ry = dy - 2 * dot * ny;
          const rLen = Math.hypot(rx, ry) || 1;
          dx = rx / rLen;
          dy = ry / rLen;
          ox = closest.x + nx * 1.2;
          oy = closest.y + ny * 1.2;
          lastReflectorId = closest.entity.id;

          hitSparks.push({ x: closest.x, y: closest.y, color: CC.CONFIG.COLORS.sunCore });
        }
      }
    }

    return {
      segments,
      hitSparks,
      activeBarrierHits
    };
  }

  CC.physics = {
    normalizeAngleRad,
    degToRad,
    radToDeg,
    getReflectorEndpoints,
    getBarrierEndpoints,
    computeTideState,
    updateBarriersState,
    traceOptics
  };
})(window);
