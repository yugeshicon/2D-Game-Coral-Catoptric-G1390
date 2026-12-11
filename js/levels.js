(function (global) {
  'use strict';

  const CC = (global.CoralCatoptric = global.CoralCatoptric || {});
  const deg = (d) => (d * Math.PI) / 180;

  const LEVEL_DEFINITIONS = {
    1: {
      id: 1,
      title: 'Shallow Reef Threshold',
      difficulty: 'Level 1 · Introduction',
      subtitle: 'Learn parabolic reflector tilting inside a calm two-node catoptric.',
      objectiveHint: 'Guide the sunbeam through both reflectors onto the Solar Receiver.',
      timeLimit: 180,
      parTime: 45,
      tideConfig: {
        enabled: false,
        ebbDuration: 14,
        slackDuration: 3,
        floodDuration: 14
      },
      emitters: [
        { id: 'e1', x: 130, y: 120, angle: deg(32) }
      ],
      reflectors: [
        {
          id: 'ref1',
          label: 'Node 1',
          x: 450,
          y: 320,
          angle: deg(-55),
          radius: 50,
          buoyant: false,
          driftRate: 0
        },
        {
          id: 'ref2',
          label: 'Node 2',
          x: 760,
          y: 200,
          angle: deg(132),
          radius: 50,
          buoyant: false,
          driftRate: 0
        }
      ],
      receivers: [
        {
          id: 'rec1',
          name: 'Shallow Solar Receiver',
          x: 980,
          y: 490,
          radius: 36,
          chargeRate: 34,
          decayRate: 0,
          dualBonusRate: 0,
          isCore: false
        }
      ],
      obstacles: [
        { x: 645, y: 405, radius: 44 },
        { x: 300, y: 515, radius: 36 }
      ],
      barriers: [],
      tips: [
        'Tilt Node 1 (near -85°) to bounce the sunbeam up-right onto Node 2.',
        'Next, tilt Node 2 (near +106°) to focus the beam onto the Solar Receiver!'
      ]
    },

    2: {
      id: 2,
      title: 'Ebb & Flood Channel',
      difficulty: 'Level 2 · Intermediate',
      subtitle: 'Reversing tide currents and calcifying barriers force adaptive rerouting.',
      objectiveHint: 'Charge both receivers while switching lanes around Ebb/Flood barriers.',
      timeLimit: 135,
      parTime: 65,
      tideConfig: {
        enabled: true,
        ebbDuration: 11,
        slackDuration: 3,
        floodDuration: 11
      },
      emitters: [
        { id: 'e1', x: 110, y: 100, angle: deg(35.8) }
      ],
      reflectors: [
        {
          id: 'ref1',
          label: 'Node 1',
          x: 360,
          y: 280,
          angle: deg(-112),
          radius: 48,
          buoyant: false,
          driftRate: 0
        },
        {
          id: 'ref2',
          label: 'Node 2',
          x: 650,
          y: 155,
          angle: deg(62),
          radius: 46,
          buoyant: true,
          driftRate: 2.2
        },
        {
          id: 'ref3',
          label: 'Node 3',
          x: 340,
          y: 515,
          angle: deg(-20),
          radius: 46,
          buoyant: false,
          driftRate: 0
        }
      ],
      receivers: [
        {
          id: 'recA',
          name: 'Upper Shelf Receiver',
          x: 1030,
          y: 195,
          radius: 34,
          chargeRate: 28,
          decayRate: 3,
          dualBonusRate: 0,
          isCore: false
        },
        {
          id: 'recB',
          name: 'Lower Trench Receiver',
          x: 1030,
          y: 515,
          radius: 34,
          chargeRate: 28,
          decayRate: 3,
          dualBonusRate: 0,
          isCore: false
        }
      ],
      obstacles: [
        { x: 475, y: 120, radius: 28 },
        { x: 760, y: 360, radius: 38 }
      ],
      barriers: [
        {
          id: 'bar1',
          name: 'Upper Flood Barrier',
          x: 840,
          y: 175,
          angle: Math.PI / 2,
          length: 130,
          activeOn: 'flood'
        },
        {
          id: 'bar2',
          name: 'Lower Ebb Barrier',
          x: 350,
          y: 400,
          angle: 0,
          length: 140,
          activeOn: 'ebb'
        }
      ],
      tips: [
        'Ebb keeps the Upper Shelf lane open; watch Buoyant Node 2 drift gently in the current.',
        'When amber warnings pulse, steer Node 1 toward Node 3 for the Lower Trench lane!'
      ]
    },

    3: {
      id: 3,
      title: 'Abyssal Prism Atoll',
      difficulty: 'Level 3 · Advanced',
      subtitle: 'Dual sunbeams, twin buoyant mirrors, and three staggered calcifying barriers.',
      objectiveHint: 'Lock both outer conduits and converge dual beams onto the Abyssal Core.',
      timeLimit: 125,
      parTime: 75,
      tideConfig: {
        enabled: true,
        ebbDuration: 10,
        slackDuration: 3,
        floodDuration: 10
      },
      emitters: [
        { id: 'e1', x: 100, y: 120, angle: deg(26) },
        { id: 'e2', x: 100, y: 560, angle: deg(-24) }
      ],
      reflectors: [
        {
          id: 'ref1',
          label: 'Node 1',
          x: 310,
          y: 222,
          angle: deg(-110),
          radius: 44,
          buoyant: false,
          driftRate: 0
        },
        {
          id: 'ref2',
          label: 'Node 2',
          x: 320,
          y: 462,
          angle: deg(105),
          radius: 44,
          buoyant: true,
          driftRate: 2.3
        },
        {
          id: 'ref3',
          label: 'Node 3',
          x: 640,
          y: 155,
          angle: deg(65),
          radius: 44,
          buoyant: false,
          driftRate: 0
        },
        {
          id: 'ref4',
          label: 'Node 4',
          x: 640,
          y: 525,
          angle: deg(-65),
          radius: 44,
          buoyant: true,
          driftRate: -2.3
        },
        {
          id: 'ref5',
          label: 'Node 5',
          x: 850,
          y: 340,
          angle: deg(110),
          radius: 46,
          buoyant: false,
          driftRate: 0
        }
      ],
      receivers: [
        {
          id: 'recA',
          name: 'Upper Shelf Conduit',
          x: 1055,
          y: 145,
          radius: 30,
          chargeRate: 28,
          decayRate: 3.5,
          dualBonusRate: 0,
          isCore: false
        },
        {
          id: 'recB',
          name: 'Lower Shelf Conduit',
          x: 1055,
          y: 550,
          radius: 30,
          chargeRate: 28,
          decayRate: 3.5,
          dualBonusRate: 0,
          isCore: false
        },
        {
          id: 'recC',
          name: 'Abyssal Core',
          x: 1070,
          y: 340,
          radius: 35,
          chargeRate: 14,
          decayRate: 5,
          dualBonusRate: 14,
          isCore: true
        }
      ],
      obstacles: [
        { x: 500, y: 340, radius: 34 }
      ],
      barriers: [
        {
          id: 'bar1',
          name: 'Upper Flood Gate',
          x: 475,
          y: 185,
          angle: Math.PI / 2,
          length: 106,
          activeOn: 'flood'
        },
        {
          id: 'bar2',
          name: 'Lower Ebb Gate',
          x: 480,
          y: 495,
          angle: Math.PI / 2,
          length: 106,
          activeOn: 'ebb'
        },
        {
          id: 'bar3',
          name: 'Core Surge Gate',
          x: 960,
          y: 340,
          angle: Math.PI / 2,
          length: 120,
          activeOn: 'slack'
        }
      ],
      tips: [
        'Route around Ebb/Flood gates via Central Relay Node 5 when an outer channel seals.',
        'Concentrate BOTH sunbeams onto the Abyssal Core for rapid 2x charging!'
      ]
    }
  };

  function createLevelRuntime(levelId) {
    const def = LEVEL_DEFINITIONS[levelId];
    if (!def) return null;

    return {
      def,
      levelId: def.id,
      elapsed: 0,
      timeRemaining: def.timeLimit,
      integrity: 100,
      selectedIndex: 0,
      lastTidePhase: def.tideConfig.enabled ? 'ebb' : 'calm',
      tideConfig: { ...def.tideConfig },
      emitters: def.emitters.map((e) => ({ ...e })),
      reflectors: def.reflectors.map((r) => ({ ...r, isLit: false })),
      receivers: def.receivers.map((rec) => ({
        ...rec,
        charge: 0,
        locked: false,
        beamsHitting: 0,
        hitPoints: []
      })),
      obstacles: def.obstacles.map((o) => ({ ...o })),
      barriers: def.barriers.map((b) => ({
        ...b,
        state: 'dormant',
        wasHitThisFrame: false
      })),
      traceResult: { segments: [], hitSparks: [], activeBarrierHits: 0 },
      completed: false,
      failed: false
    };
  }

  CC.levels = {
    getDefinition: (id) => LEVEL_DEFINITIONS[id] || null,
    getAllDefinitions: () => [LEVEL_DEFINITIONS[1], LEVEL_DEFINITIONS[2], LEVEL_DEFINITIONS[3]],
    createLevelRuntime
  };
})(window);
