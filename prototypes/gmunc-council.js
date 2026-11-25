/* gmunc-council · a hero: GMUNC ITB Model UN Council Chamber.
   Council Chamber. A semicircular diplomatic hall on a rounded monochrome plinth:
   an elevated Chair Dais with an articulated gavel and twin banners, a central
   speaker's podium, and twelve curved delegation desks with GMUNC delegates
   wearing midnight-navy half-zips (#14234A) with cream collars (#F4F1EA).
   Hover any delegation or the podium to highlight; tap the Dais to call to order.
   Parts · ground: rounded plinth, inset chamber floor, speaker aisle, dais steps.
   Structure: acoustic back wall, geometric council emblem, dais, 12 desks, podium.
   Movers: Chair gavel arm, speaker gesture arm, staggered delegate placards, flags.
   Furniture: desk mics, folios, sound block, gallery rails, corner potted plants.
   Light: dais reading lamps and speaker lectern lamp. */
Diorama.figure({
  name: 'gmunc-council',
  size: 'hero',
  theme: { base: 'mono', accent: '#14234A', halo: 0.22 },
  title: 'GMUNC Council Chamber',
  means: 'Delegates in navy GMUNC half-zips raise placards, address the podium, and answer the Chair.',
  hint: 'Hover any delegation or the podium; tap the Dais to call the room to order.',
  camera: { az: 36, el: 35.264, pad: 1.06 },
  still: 4.4,
  build: function (o) {
    var D = o.D, pal = o.pal, hot = [], NAVY = pal.accent, CREAM = pal.paper;

    /* 1. Ground slab and recessed chamber floor */
    D.slab(18, 13, pal.ground, 0, 0, 0, null, { h: 0.78, r: 1.6, side: pal.base });
    D.box(14.2, 0.03, 9.4, pal.cloud, 0, 0.015, 0.3, null, { shadow: false });
    D.box(2.0, 0.04, 6.2, pal.paper, 0, 0.025, 1.4, null, { shadow: false });
    D.box(13.8, 0.03, 0.14, pal.mist, 0, 0.032, -3.1, null, { shadow: false });

    /* 2. Back architectural wall and geometric council relief (no words) */
    var wall = D.group(0, 0, -5.2);
    D.box(15.2, 4.4, 0.34, pal.paper, 0, 2.2, 0, wall);
    D.box(15.4, 0.22, 0.44, pal.cloud, 0, 4.48, 0, wall);
    for (var rx = -6.6; rx <= 6.6; rx += 1.1) {
      if (Math.abs(rx) < 2.2) continue;
      D.box(0.14, 3.8, 0.08, pal.cloud, rx, 2.1, 0.2, wall, { shadow: false });
    }
    var emblem = D.group(0, 2.9, 0.22, wall);
    D.cyl(0.86, 0.86, 0.06, NAVY, 0, 0, 0, emblem, 20).rotation.x = Math.PI / 2;
    D.cyl(0.72, 0.72, 0.07, CREAM, 0, 0, 0.01, emblem, 20).rotation.x = Math.PI / 2;
    D.torus(0.56, 0.04, NAVY, 0, 0, 0.05, emblem);
    D.box(0.06, 1.08, 0.04, NAVY, 0, 0, 0.04, emblem, { shadow: false });
    D.box(1.08, 0.06, 0.04, NAVY, 0, 0, 0.04, emblem, { shadow: false });

    /* Flanking flagpoles behind the Dais */
    var flagL = D.props.flag(-5.2, -4.4, null, { h: 3.4, color: NAVY });
    var flagR = D.props.flag(5.2, -4.4, null, { h: 3.4, color: pal.steel });

    /* Helper: GMUNC delegate wearing midnight-navy half-zip + cream interior collar + left-chest emblem */
    function makeDelegate(x, y, z, yaw, parent, opts) {
      opts = opts || {};
      var g = D.group(x, y, z, parent);
      g.rotation.y = yaw;

      /* Seated or standing lower silhouette */
      if (opts.standing) {
        D.box(0.32, 0.56, 0.22, pal.ink, 0, 0.28, 0, g);
      } else {
        /* Chair seat & backrest */
        D.box(0.46, 0.08, 0.44, pal.steel, 0, 0.34, -0.04, g);
        D.cyl(0.04, 0.06, 0.32, pal.ink, 0, 0.16, -0.04, g, 8);
        D.box(0.44, 0.52, 0.08, pal.ink, 0, 0.62, -0.24, g);
        D.box(0.36, 0.24, 0.28, pal.ink, 0, 0.46, 0.04, g);
      }

      var baseY = opts.standing ? 0.56 : 0.52;
      /* Midnight-navy half-zip torso */
      var torso = D.box(0.46, 0.44, 0.26, NAVY, 0, baseY + 0.22, 0.02, g);
      /* Cream/white interior collar framing neck + crisp open half-zip V */
      D.box(0.32, 0.13, 0.16, CREAM, 0, baseY + 0.45, -0.01, g, { on: torso });
      D.box(0.13, 0.14, 0.18, CREAM, -0.10, baseY + 0.42, 0.07, g, { on: torso, shadow: false });
      D.box(0.13, 0.14, 0.18, CREAM, 0.10, baseY + 0.42, 0.07, g, { on: torso, shadow: false });
      D.box(0.04, 0.17, 0.03, pal.ink, 0, baseY + 0.32, 0.15, g, { on: torso, shadow: false });
      /* Left-chest GMUNC emblem badge */
      D.cyl(0.046, 0.046, 0.02, CREAM, 0.13, baseY + 0.27, 0.155, g, 10).rotation.x = Math.PI / 2;

      /* Head */
      D.ball(0.145, pal.skin, 0, baseY + 0.60, 0.02, g);
      D.dome(0.15, pal.ink, 0, baseY + 0.62, 0.01, g);

      /* Left resting arm */
      D.box(0.12, 0.32, 0.12, NAVY, -0.30, baseY + 0.20, 0.02, g);

      /* Right articulated arm (sweeps strictly in X-Y plane behind desk to avoid clash) */
      var armPivot = D.group(0.32, baseY + 0.36, 0.0, g);
      D.box(0.12, 0.34, 0.12, NAVY, 0, -0.15, 0, armPivot);
      D.ball(0.055, pal.skin, 0, -0.34, 0, armPivot);
      if (opts.placard) {
        var card = D.box(0.28, 0.34, 0.04, CREAM, 0.02, -0.52, 0, armPivot);
        D.box(0.28, 0.07, 0.05, NAVY, 0.02, -0.40, 0, armPivot, { on: card, shadow: false });
      }
      return { root: g, arm: armPivot };
    }

    /* 3. Elevated Chair's Dais (hot & tappable) */
    var dais = D.group(0, 0, -3.7);
    dais.name = 'Dais';
    hot.push(dais);
    D.box(7.2, 0.26, 2.2, pal.base, 0, 0.13, 0, dais);
    D.box(6.2, 0.24, 1.7, pal.cloud, 0, 0.38, -0.05, dais);
    /* Executive dais table */
    D.box(4.8, 0.68, 0.72, pal.paper, 0, 0.84, 0.38, dais);
    D.box(4.92, 0.08, 0.82, NAVY, 0, 1.20, 0.38, dais);
    D.box(4.4, 0.42, 0.06, pal.cloud, 0, 0.82, 0.75, dais, { shadow: false });

    /* 3 Dais Officers (wearing GMUNC navy half-zips + cream collars) */
    makeDelegate(-1.35, 0.50, -0.24, 0, dais, {});
    makeDelegate(1.35, 0.50, -0.24, 0, dais, {});
    var chair = makeDelegate(0, 0.50, -0.26, 0, dais, {});
    /* Chair gavel resting above the sound block */
    D.cyl(0.14, 0.16, 0.07, pal.wood, 0.36, 1.27, 0.50, dais, 12);
    var gavel = D.group(0.30, 1.44, 0.30, dais);
    D.box(0.05, 0.05, 0.28, pal.wood, 0, 0, 0.14, gavel);
    D.cyl(0.07, 0.07, 0.18, pal.ink, 0, 0, 0.28, gavel, 10).rotation.z = Math.PI / 2;

    /* Dais reading lamps & mics */
    [-1.7, 1.7].forEach(function (lx) {
      D.cyl(0.08, 0.10, 0.06, pal.ink, lx, 1.27, 0.50, dais, 10);
      D.cyl(0.025, 0.025, 0.32, pal.steel, lx, 1.42, 0.50, dais, 8);
      D.box(0.22, 0.09, 0.14, pal.lampGlow, lx, 1.58, 0.52, dais, { mat: { emissive: pal.lampGlow, emissiveIntensity: 0.7 } });
    });
    [-0.95, 0.95].forEach(function (mx) {
      D.cyl(0.02, 0.03, 0.22, pal.ink, mx, 1.33, 0.36, dais, 6);
    });

    /* 4. Central Speaker's Podium (hot) */
    var podium = D.group(0, 0, -0.75);
    podium.name = 'Podium';
    hot.push(podium);
    D.box(1.5, 0.14, 1.3, pal.base, 0, 0.07, 0, podium);
    D.box(0.84, 0.96, 0.62, pal.paper, 0, 0.62, 0.26, podium);
    D.box(0.92, 0.08, 0.70, NAVY, 0, 1.12, 0.26, podium);
    D.box(0.60, 0.58, 0.06, NAVY, 0, 0.66, 0.58, podium, { shadow: false });
    D.box(0.32, 0.04, 0.24, CREAM, -0.10, 1.18, 0.26, podium, { shadow: false });
    D.cyl(0.02, 0.025, 0.26, pal.ink, 0.24, 1.26, 0.24, podium, 6);
    var podiumLamp = D.box(0.18, 0.07, 0.10, pal.lampGlow, -0.26, 1.24, 0.42, podium, { mat: { emissive: pal.lampGlow, emissiveIntensity: 0.65 } });
    var speaker = makeDelegate(0, 0.14, -0.24, 0, podium, { standing: true });

    /* 5. Two Curved Horseshoe Delegation Tiers (12 Desks + Delegates) */
    var delegations = [], innerGroup = D.group(0, 0, 0), outerGroup = D.group(0, 0, 0);
    innerGroup.name = 'Inner floor'; outerGroup.name = 'Outer floor';
    hot.push(innerGroup, outerGroup);

    function addDeskSeat(cx, cz, radius, angleDeg, group, idx) {
      var rad = angleDeg * Math.PI / 180;
      var dx = cx + Math.sin(rad) * radius;
      var dz = cz + Math.cos(rad) * radius;
      var yaw = Math.atan2(-dx, -1.6 - dz);
      var unit = D.group(dx, 0, dz, group);
      unit.rotation.y = yaw;
      /* Curved-ring desk segment */
      D.box(1.48, 0.68, 0.62, pal.paper, 0, 0.34, 0.24, unit);
      D.box(1.54, 0.07, 0.68, pal.slate, 0, 0.70, 0.24, unit);
      D.box(1.24, 0.42, 0.05, pal.cloud, 0, 0.36, 0.56, unit, { shadow: false });
      /* Tabletop placard block & folio */
      D.box(0.46, 0.14, 0.06, NAVY, -0.28, 0.80, 0.42, unit);
      D.box(0.32, 0.03, 0.24, CREAM, 0.28, 0.75, 0.24, unit, { shadow: false });
      D.cyl(0.018, 0.024, 0.20, pal.ink, -0.02, 0.82, 0.36, unit, 6);
      /* Seated GMUNC delegate placed clear behind desk plane */
      var del = makeDelegate(0, 0, -0.46, 0, unit, { placard: true });
      delegations.push({ arm: del.arm, idx: idx, period: [6.0, 8.5, 11.0][idx % 3], phaseOff: (idx * 0.21) % 1 });
    }

    /* Inner arc: 5 desks around chamber */
    [-68, -36, 0, 36, 68].forEach(function (deg, i) {
      addDeskSeat(0, -1.5, 3.6, deg, innerGroup, i);
    });
    /* Outer arc: 7 desks around chamber */
    [-78, -52, -26, 0, 26, 52, 78].forEach(function (deg, i) {
      addDeskSeat(0, -1.3, 5.8, deg, outerGroup, i + 5);
    });

    /* 6. Perimeter furniture: gallery rails & corner potted plants */
    [-7.1, 7.1].forEach(function (gx) {
      D.box(0.14, 0.72, 4.4, pal.cloud, gx, 0.36, -0.6, null);
      D.box(0.20, 0.08, 4.5, pal.steel, gx, 0.74, -0.6, null);
    });
    [[-6.8, 3.8], [6.8, 3.8]].forEach(function (pt) {
      var pot = D.group(pt[0], 0, pt[1]);
      D.cyl(0.38, 0.30, 0.56, pal.steel, 0, 0.28, 0, pot, 12);
      D.props.bush(0, 0, pot, { r: 0.44, color: pal.slate, light: pal.mist }).position.y = 0.52;
    });

    return {
      hot: hot, dais: dais, podium: podium, inner: innerGroup, outer: outerGroup,
      flagL: flagL, flagR: flagR, gavel: gavel, chairArm: chair.arm,
      speakerArm: speaker.arm, podiumLamp: podiumLamp, delegations: delegations,
      base: 0, lastPress: -1, lift: {}
    };
  },
  tick: function (ctx) {
    var D = ctx.D, p = ctx.parts, t = ctx.t;

    /* Tapping the Dais immediately sets the 12s Call-to-Order cycle to strike the gavel & raise motions */
    if (ctx.pressed === p.dais && ctx.pressedAt !== p.lastPress) {
      p.lastPress = ctx.pressedAt;
      p.base = t - 0.15;
    }

    var T = D.phase(t - p.base, 12) * 12;
    /* Chair gavel strike around T = 0.2..2.2 */
    var gavelHit = T < 2.4 ? D.pulse(T / 2.4, 1, 0.85) : 0;
    p.gavel.rotation.x = 0.28 - 0.38 * gavelHit;
    p.chairArm.rotation.x = -0.35 - 0.55 * gavelHit;

    /* Standing speaker gestures at the central podium */
    p.speakerArm.rotation.x = -0.65 - 0.35 * D.wave(t, 2.8);
    p.speakerArm.rotation.z = 0.12 + 0.10 * D.wave(t, 4.1);
    p.podiumLamp.material.emissiveIntensity = 0.55 + 0.35 * (0.5 + 0.5 * D.wave(t, 6.0));

    /* Twin flags sway at distinct periods */
    p.flagL.cloth.rotation.y = 0.22 * D.wave(t, 2.3) + 0.08 * D.wave(t, 0.9);
    p.flagR.cloth.rotation.y = 0.20 * D.wave(t, 3.1, 0.4) + 0.07 * D.wave(t, 1.1);

    /* Staggered placard raises; during call-to-order (T in 0.6..3.6), a synchronized motion wave sweeps the room */
    var orderWave = T > 0.6 && T < 3.6 ? D.smooth(Math.sin(((T - 0.6) / 3.0) * Math.PI)) : 0;
    var raisedCount = 0;
    p.delegations.forEach(function (d) {
      var localCycle = D.pulse(D.phase(t, d.period, d.phaseOff), 1, 0.42);
      var raise = Math.max(D.smooth(localCycle), orderWave * (0.72 + 0.28 * ((d.idx % 3) / 2)));
      if (raise > 0.45) raisedCount++;
      /* Lateral Z-axis raise keeps arm & placard cleanly behind the desk with zero collision */
      d.arm.rotation.z = 0.14 + 2.45 * raise;
    });

    /* Live status read-out synced to the model clock */
    if (T < 2.6) ctx.read = 'dais · calling chamber to order';
    else if (raisedCount >= 4) ctx.read = 'floor · ' + raisedCount + ' placards raised';
    else ctx.read = 'podium · delegate addressing council';

    /* Hover spring lift on hot zones */
    p.hot.forEach(function (g) {
      var s = p.lift[g.id] || (p.lift[g.id] = D.spring(120, 18));
      s.t = ctx.hover === g || ctx.active === g ? 0.16 : 0;
      s.step(ctx.dt);
      g.position.y = s.x;
    });
  }
});
