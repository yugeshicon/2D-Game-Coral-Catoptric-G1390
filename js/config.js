(function (global) {
  'use strict';

  const CC = (global.CoralCatoptric = global.CoralCatoptric || {});

  CC.CONFIG = {
    WORLD_WIDTH: 1200,
    WORLD_HEIGHT: 700,
    MAX_BOUNCES: 8,
    RAY_MAX_DIST: 1800,
    RAY_STEP_EPSILON: 1.5,
    BARRIER_DAMAGE_PER_SEC: 14,
    SAVE_KEY: 'g1390_coral_catoptric_save_v1',
    TOTAL_LEVELS: 3,

    COLORS: {
      oceanTop: '#061a2e',
      oceanMid: '#071525',
      oceanBottom: '#030b15',
      sunCore: '#fff9e6',
      sunBeam: '#ffd166',
      sunGlow: 'rgba(255, 209, 102, 0.34)',
      concentratedBeam: '#ff9f1c',
      mirrorDish: '#9ffbe9',
      mirrorHousing: '#153a56',
      mirrorSelected: '#38f2d1',
      mirrorBuoyant: '#7ec8ff',
      receiverIdle: '#1a4966',
      receiverCharging: '#38f2d1',
      receiverLocked: '#3be898',
      receiverCore: '#ffd166',
      coralRock: '#132b42',
      coralRockEdge: '#234a6e',
      barrierDormant: 'rgba(118, 178, 210, 0.22)',
      barrierWarning: '#ffb703',
      barrierActive: '#ff4d6d',
      barrierActiveGlow: 'rgba(255, 77, 109, 0.38)',
      planktonEbb: 'rgba(94, 252, 224, 0.45)',
      planktonFlood: 'rgba(140, 196, 255, 0.45)'
    }
  };
})(window);
