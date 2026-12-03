// Prism Hall (Night Watch, original, CC0). A midnight forest of tall glass
// prisms for Laela and the family field-trip showcase. Palettes, a gentle
// drift, pulse speed, and a rainbow ripple sent from any column you tap.
(function () {
  const $ = (id) => document.getElementById(id);
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');

  function mulberry32(a) {
    return function () {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const PAL = {
    prism: {
      name: 'Prism',
      cols: [0x9b6bff, 0xc9b0ff, 0xff4ad2, 0x00e8ff, 0x2dff8a, 0xffc85a],
      fog: 0x05030c, bg: 0x03020a, ambi: 0x6a5a88, sky: 0x8a70c0
    },
    amethyst: {
      name: 'Amethyst',
      cols: [0x5a1a8a, 0xb07cff, 0xff6ad6, 0xe8c8ff, 0x8a4cff, 0xffc0ee],
      fog: 0x0a0414, bg: 0x070310, ambi: 0x6a4088, sky: 0xb07cff
    },
    aurora: {
      name: 'Aurora',
      cols: [0x1aff8a, 0x00e8ff, 0x4dffc8, 0x8affd0, 0x7a9cff, 0x3dffb0],
      fog: 0x02100c, bg: 0x020a08, ambi: 0x4a8878, sky: 0x70e0c0
    },
    lantern: {
      name: 'Lantern Gold',
      cols: [0xffc45a, 0xff9a3a, 0xffe8a0, 0xff6b4a, 0xffd070, 0xc9a0ff],
      fog: 0x0c0804, bg: 0x080603, ambi: 0x886848, sky: 0xffd090
    },
    winter: {
      name: 'Winter Lights',
      cols: [0xffd26a, 0x2ecc71, 0xe74c3c, 0xfff3cc, 0x4deeea, 0xff9f43],
      fog: 0x040b12, bg: 0x03070e, ambi: 0x6a7888, sky: 0x90c8ff
    }
  };

  const ABOUT = '<b>💎 Prism Hall</b><p>A midnight hall of tall glass prisms, made for Laela and the family field-trip showcase. Pulses of violet, lavender, magenta, electric cyan, emerald and warm gold drift up the columns. Their glow rests on a dark ribbed floor, with a soft mirror beneath.</p><p>Switch a palette, glide in Drift or walk (WASD / tap the floor), set Pulse to Calm or Flow, and tap any prism — or press Shimmer — to send a gentle rainbow ripple through the hall.</p><p>Original Night Watch build, CC0. No paid or outside media. Soft eyes.</p>';

  const card = $('card');
  const show = (h) => {
    card.innerHTML = '<button type="button" onclick="this.parentNode.style.display=\'none\'">✕</button>' + h;
    card.style.display = 'block';
  };

  const START = { x: 0, y: 0, z: 2.2 };
  const HALL = { zNear: 3.2, zFar: -40, xMax: 8.4 };

  function start() {
    const sc = document.querySelector('a-scene');
    const tmpC = new THREE.Color();
    const tmpRain = new THREE.Color();
    const tmpWhite = new THREE.Color(0xffffff);
    const tmpM = new THREE.Matrix4();
    const tmpP = new THREE.Vector3();
    const tmpS = new THREE.Vector3();
    const tmpQ = new THREE.Quaternion();
    const add = THREE.AdditiveBlending;
    const world = $('world').object3D;
    const hits = $('hits');
    const rig = $('rig').object3D;
    const camEl = document.querySelector('a-camera');
    const renderer = sc.renderer;
    if (renderer && renderer.setPixelRatio) renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));

    const rnd = mulberry32(20261201);
    const cols = [];
    for (let row = 0; row < 11; row++) {
      for (const side of [-1, 1]) {
        for (const lane of [3.15, 5.15, 7.35]) {
          const x = side * (lane + (rnd() - 0.5) * 0.32);
          const z = -3.4 - row * 3.28 + (rnd() - 0.5) * 0.45;
          const h = 6.6 + rnd() * 5.8 + Math.abs(lane - 3.15) * 0.35;
          const rad = 0.11 + rnd() * 0.05;
          const yaw = rnd() * Math.PI;
          const phase = rnd() * Math.PI * 2;
          const spd = 0.85 + rnd() * 0.4;
          const ci = (row + (side < 0 ? 0 : 3) + Math.round(lane)) % 6;
          cols.push({ x, z, h, rad, yaw, phase, spd, ci, boost: 0, hue: 0 });
        }
      }
    }
    const N = cols.length;

    const coreGeo = new THREE.CylinderGeometry(0.035, 0.045, 1, 6);
    const shellGeo = new THREE.CylinderGeometry(0.78, 1, 1, 6);
    const haloGeo = new THREE.CylinderGeometry(1.85, 2.15, 1, 8);
    const pulseGeo = new THREE.SphereGeometry(1, 10, 8);
    const capGeo = new THREE.ConeGeometry(1, 1.6, 6);

    function imat(color, extra) {
      const o = Object.assign({
        color, transparent: true, depthWrite: false, vertexColors: true
      }, extra);
      return new THREE.MeshBasicMaterial(o);
    }
    const shellMat = new THREE.MeshPhongMaterial({
      color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.45,
      transparent: true, opacity: 0.32, shininess: 120, specular: 0xffffff,
      depthWrite: false, side: THREE.DoubleSide, vertexColors: true
    });
    const coreMat = imat(0xffffff, { opacity: 0.95 });
    const haloMat = imat(0xffffff, { opacity: 0.16, blending: add, side: THREE.DoubleSide });
    const pulseMat = imat(0xffffff, { opacity: 0.9, blending: add });
    const capMat = imat(0xffffff, { opacity: 0.4, blending: add, side: THREE.DoubleSide });

    function inst(geo, mat) {
      const m = new THREE.InstancedMesh(geo, mat, N);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      return m;
    }
    const shells = inst(shellGeo, shellMat);
    const cores = inst(coreGeo, coreMat);
    const halos = inst(haloGeo, haloMat);
    const pulses = inst(pulseGeo, pulseMat);
    const caps = inst(capGeo, capMat);
    const forest = new THREE.Group();
    forest.add(shells, cores, halos, pulses, caps);
    world.add(forest);

    const shellM = inst(shellGeo, shellMat.clone());
    const coreM = inst(coreGeo, coreMat.clone());
    const haloM = inst(haloGeo, haloMat.clone());
    const pulseM = inst(pulseGeo, pulseMat.clone());
    const capM = inst(capGeo, capMat.clone());
    [shellM, coreM, haloM, pulseM, capM].forEach((m) => {
      m.material.opacity *= 0.55;
      if (m.material.emissiveIntensity != null) m.material.emissiveIntensity *= 0.5;
    });
    const mirror = new THREE.Group();
    mirror.add(shellM, coreM, haloM, pulseM, capM);
    mirror.scale.y = -1;
    mirror.position.y = -0.04;
    world.add(mirror);

    // Glass floor + ribbed / stepped treads receding into the hall.
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 52),
      new THREE.MeshPhongMaterial({
        color: 0x0a0a14, specular: 0x8890aa, shininess: 90,
        transparent: true, opacity: 0.62, depthWrite: true, side: THREE.DoubleSide
      })
    );
    glass.rotation.x = -Math.PI / 2;
    glass.position.set(0, 0, -18);
    world.add(glass);

    const voidFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 70),
      new THREE.MeshBasicMaterial({ color: 0x010104 })
    );
    voidFloor.rotation.x = -Math.PI / 2;
    voidFloor.position.set(0, -11, -18);
    world.add(voidFloor);

    const ribGroup = new THREE.Group();
    const ribMat = new THREE.MeshPhongMaterial({
      color: 0x12101c, specular: 0x667088, shininess: 70, transparent: true, opacity: 0.92
    });
    const edgeMat = new THREE.MeshBasicMaterial({
      color: 0x8a70c0, transparent: true, opacity: 0.28, blending: add, depthWrite: false
    });
    for (let i = 0; i < 16; i++) {
      const z = 3.4 - i * 3.05;
      const y = 0.03 + (i % 2) * 0.025;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.045, 0.22), ribMat);
      rib.position.set(0, y, z);
      ribGroup.add(rib);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.02, 0.05), edgeMat);
      edge.position.set(0, y + 0.03, z + 0.1);
      ribGroup.add(edge);
      // Short riser so the floor reads as shallow steps receding in depth.
      const rise = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.07 + i * 0.008, 0.08), ribMat);
      rise.position.set(0, 0.02, z + 0.16);
      ribGroup.add(rise);
    }
    // Side curbs framing the aisle.
    for (const x of [-10.1, 10.1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 50), ribMat);
      curb.position.set(x, 0.08, -18);
      ribGroup.add(curb);
    }
    world.add(ribGroup);

    // Faint hall arches.
    const archMat = new THREE.MeshBasicMaterial({
      color: 0x7a5ab0, transparent: true, opacity: 0.22, blending: add, depthWrite: false
    });
    const archGeo = new THREE.TorusGeometry(8.4, 0.05, 8, 48, Math.PI);
    for (let i = 0; i < 6; i++) {
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.rotation.z = Math.PI;
      arch.position.set(0, 0.05, -4 - i * 6.4);
      world.add(arch);
    }

    // Distant destination glow.
    const farGlow = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xe0b8ff, transparent: true, opacity: 0.22, blending: add, depthWrite: false })
    );
    farGlow.position.set(0, 5.5, -44);
    world.add(farGlow);

    // Soft motes.
    const MN = 48;
    const motePos = new Float32Array(MN * 3);
    const moteBase = [];
    for (let i = 0; i < MN; i++) {
      const x = (rnd() - 0.5) * 16;
      const y = 0.4 + rnd() * 8;
      const z = -1 - rnd() * 40;
      motePos[i * 3] = x; motePos[i * 3 + 1] = y; motePos[i * 3 + 2] = z;
      moteBase.push({ x, y, z, ph: rnd() * 6.28, sp: 0.2 + rnd() * 0.4 });
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
      color: 0xe8d0ff, size: 0.08, transparent: true, opacity: 0.7, blending: add, depthWrite: false, sizeAttenuation: true
    }));
    world.add(motes);

    let palette = 'prism';
    let drifting = true;
    let flow = true;
    let pulseMul = 1;
    let driftU = 0;
    let driftDir = 1;
    let walkTo = null;
    let dragged = false;
    let p0x = 0, p0y = 0;
    let rippleT = -1e9, rippleX = 0, rippleZ = 0;
    const wave = { speed: 11, life: 1.35 };

    function colorAt(i, pal, lift) {
      const p = pal || PAL[palette];
      tmpC.setHex(p.cols[cols[i].ci]);
      if (lift) tmpC.lerp(tmpWhite, lift);
      return tmpC;
    }

    function setInstance(mesh, i, x, y, z, sx, sy, sz, yaw) {
      tmpP.set(x, y, z);
      tmpQ.setFromAxisAngle(tmpS.set(0, 1, 0), yaw || 0);
      tmpS.set(sx, sy, sz);
      tmpM.compose(tmpP, tmpQ, tmpS);
      mesh.setMatrixAt(i, tmpM);
    }

    function applyPalette(key) {
      if (!PAL[key]) return;
      palette = key;
      const p = PAL[key];
      sc.setAttribute('background', 'color:' + hex(p.bg));
      sc.setAttribute('fog', `type:exponential;color:${hex(p.fog)};density:0.032`);
      const amb = sc.querySelector('[light*="ambient"]');
      const hemi = sc.querySelector('[light*="hemisphere"]');
      if (amb) amb.setAttribute('light', `type:ambient;color:${hex(p.ambi)};intensity:0.22`);
      if (hemi) hemi.setAttribute('light', `type:hemisphere;color:${hex(p.sky)};groundColor:#0a0810;intensity:0.35`);
      farGlow.material.color.setHex(p.cols[0]);
      motes.material.color.setHex(p.cols[1] || p.cols[0]);
      edgeMat.color.setHex(p.cols[0]);
      document.querySelectorAll('#pick button').forEach((b) => b.classList.toggle('on', b.dataset.p === key));
      $('cap').textContent = drifting
        ? p.name + ' · gliding the aisle · tap a prism for a ripple'
        : p.name + ' · Walk: WASD or tap the floor · tap a prism for a ripple';
    }

    function placeStatic(i) {
      const c = cols[i];
      const y = c.h / 2;
      setInstance(shells, i, c.x, y, c.z, c.rad, c.h, c.rad, c.yaw);
      setInstance(cores, i, c.x, y, c.z, 1, c.h * 0.98, 1, c.yaw);
      setInstance(halos, i, c.x, y, c.z, c.rad, c.h * 1.02, c.rad, c.yaw);
      setInstance(caps, i, c.x, c.h + 0.12, c.z, c.rad * 1.15, 0.18, c.rad * 1.15, c.yaw);
      setInstance(shellM, i, c.x, y, c.z, c.rad, c.h, c.rad, c.yaw);
      setInstance(coreM, i, c.x, y, c.z, 1, c.h * 0.98, 1, c.yaw);
      setInstance(haloM, i, c.x, y, c.z, c.rad, c.h * 1.02, c.rad, c.yaw);
      setInstance(capM, i, c.x, c.h + 0.12, c.z, c.rad * 1.15, 0.18, c.rad * 1.15, c.yaw);
    }
    for (let i = 0; i < N; i++) placeStatic(i);
    [shells, cores, halos, caps, shellM, coreM, haloM, capM].forEach((m) => { m.instanceMatrix.needsUpdate = true; });

    function shimmerFrom(i) {
      const c = (typeof i === 'number') ? cols[i] : i;
      if (!c) return;
      rippleT = performance.now();
      rippleX = c.x;
      rippleZ = c.z;
    }
    function shimmerHere() { shimmerFrom({ x: rig.position.x, z: rig.position.z }); }

    if (!AFRAME.components['prism-hit']) {
      AFRAME.registerComponent('prism-hit', {
        schema: { i: { type: 'int', default: 0 } },
        init() {
          this.el.addEventListener('click', (ev) => {
            if (dragged) return;
            if (ev.stopPropagation) ev.stopPropagation();
            shimmerFrom(this.data.i);
          });
        }
      });
    }
    // Invisible A-Frame hit cylinders so taps work on phone and in VR.
    for (let i = 0; i < N; i++) {
      const c = cols[i];
      const el = document.createElement('a-cylinder');
      el.setAttribute('class', 'clickable');
      el.setAttribute('radius', Math.max(0.28, c.rad * 2.2));
      el.setAttribute('height', c.h);
      el.setAttribute('position', `${c.x} ${c.h / 2} ${c.z}`);
      el.setAttribute('material', 'visible:false');
      el.setAttribute('prism-hit', `i:${i}`);
      hits.appendChild(el);
    }

    $('floorhit').addEventListener('click', (ev) => {
      if (dragged || drifting) return;
      const pt = ev.detail && ev.detail.intersection && ev.detail.intersection.point;
      if (!pt) return;
      const x = THREE.MathUtils.clamp(pt.x, -HALL.xMax, HALL.xMax);
      const z = THREE.MathUtils.clamp(pt.z, HALL.zFar + 1.5, HALL.zNear);
      walkTo = new THREE.Vector3(x, 0, z);
    });

    function setDrift(on) {
      drifting = on;
      walkTo = null;
      camEl.setAttribute('wasd-controls', 'enabled', !on);
      $('bdrift').textContent = on ? '🌫 Drift' : '🚶 Walk';
      applyPalette(palette);
    }

    function goCenter() {
      walkTo = null;
      driftU = 0;
      driftDir = 1;
      rig.position.set(START.x, START.y, START.z);
      const lc = camEl.components['look-controls'];
      if (lc && lc.pitchObject && lc.yawObject) {
        lc.pitchObject.rotation.set(0, 0, 0);
        lc.yawObject.rotation.set(0, 0, 0);
      }
    }

    applyPalette('prism');
    setDrift(true);

    document.querySelectorAll('#pick button').forEach((b) => {
      b.addEventListener('click', () => applyPalette(b.dataset.p));
    });
    $('bdrift').onclick = () => setDrift(!drifting);
    $('bflow').onclick = () => {
      flow = !flow;
      pulseMul = flow ? 1.25 : 0.4;
      $('spulse').value = String(pulseMul);
      $('vpulse').textContent = Number(pulseMul).toFixed(2);
      $('bflow').textContent = flow ? 'Wave: Flow' : 'Wave: Calm';
    };
    $('spulse').addEventListener('input', () => {
      pulseMul = Number($('spulse').value);
      $('vpulse').textContent = pulseMul.toFixed(2);
      flow = pulseMul >= 0.85;
      $('bflow').textContent = flow ? 'Wave: Flow' : 'Wave: Calm';
    });
    $('vpulse').textContent = Number($('spulse').value).toFixed(2);
    $('bshimmer').onclick = () => shimmerHere();
    $('bcenter').onclick = () => goCenter();
    $('babout').onclick = () => show(ABOUT);

    $('portal-grove').addEventListener('click', () => { if (!dragged) location.href = '../lantern-grove/' + location.search; });
    $('portal-tess').addEventListener('click', () => { if (!dragged) location.href = '../tesseract/' + location.search; });
    $('portal-haven').addEventListener('click', () => { if (!dragged) location.href = '../../' + location.search; });

    const canvas = sc.canvas;
    const onDown = (e) => { p0x = e.clientX; p0y = e.clientY; dragged = false; };
    const onMove = (e) => {
      if (e.buttons || e.pressure || e.pointerType === 'touch') {
        if (Math.hypot(e.clientX - p0x, e.clientY - p0y) > 10) dragged = true;
      }
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - p0x, e.clientY - p0y) > 10) dragged = true;
    });

    let last = performance.now();
    (function loop() {
      requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = now / 1000;

      for (let i = 0; i < N; i++) {
        const c = cols[i];
        const dRip = Math.hypot(c.x - rippleX, c.z - rippleZ);
        const arrive = (now - rippleT) / 1000 - dRip / wave.speed;
        let lift = 0, hueShift = 0;
        if (arrive > 0 && arrive < wave.life) {
          const k = Math.sin((arrive / wave.life) * Math.PI);
          lift = k * 0.72;
          hueShift = (arrive / wave.life + dRip * 0.03) % 1;
        }
        const col = colorAt(i);
        if (hueShift) {
          tmpRain.setHSL(hueShift, 0.85, 0.62);
          col.lerp(tmpRain, lift);
        } else if (lift) {
          col.lerp(tmpWhite, lift * 0.4);
        }
        shells.setColorAt(i, col);
        cores.setColorAt(i, col);
        halos.setColorAt(i, col);
        pulses.setColorAt(i, col);
        caps.setColorAt(i, col);
        shellM.setColorAt(i, col);
        coreM.setColorAt(i, col);
        haloM.setColorAt(i, col);
        pulseM.setColorAt(i, col);
        capM.setColorAt(i, col);

        const travel = (Math.sin(t * c.spd * pulseMul + c.phase) * 0.5 + 0.5);
        const py = 0.35 + travel * (c.h - 0.7);
        const pr = 0.13 + lift * 0.2;
        setInstance(pulses, i, c.x, py, c.z, pr, pr, pr, 0);
        setInstance(pulseM, i, c.x, py, c.z, pr, pr, pr, 0);
      }
      [shells, cores, halos, pulses, caps, shellM, coreM, haloM, pulseM, capM].forEach((m) => {
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.instanceMatrix.needsUpdate = true;
      });

      const mp = motes.geometry.attributes.position.array;
      for (let i = 0; i < MN; i++) {
        const b = moteBase[i];
        mp[i * 3] = b.x + Math.sin(t * b.sp + b.ph) * 0.25;
        mp[i * 3 + 1] = b.y + Math.sin(t * b.sp * 1.3 + b.ph) * 0.35;
        mp[i * 3 + 2] = b.z + Math.cos(t * b.sp * 0.7 + b.ph) * 0.2;
      }
      motes.geometry.attributes.position.needsUpdate = true;
      farGlow.material.opacity = 0.16 + 0.1 * Math.sin(t * 0.7);

      if (drifting) {
        driftU += driftDir * dt * 0.035;
        if (driftU > 1) { driftU = 1; driftDir = -1; }
        if (driftU < 0) { driftU = 0; driftDir = 1; }
        const u = driftU * driftU * (3 - 2 * driftU);
        const z = THREE.MathUtils.lerp(1.8, -37.5, u);
        const x = Math.sin(u * Math.PI * 2) * 0.65;
        rig.position.set(x, 0, z);
      } else if (walkTo) {
        rig.position.lerp(walkTo, Math.min(1, dt * 3.2));
        if (rig.position.distanceTo(walkTo) < 0.04) walkTo = null;
        rig.position.x = THREE.MathUtils.clamp(rig.position.x, -HALL.xMax, HALL.xMax);
        rig.position.z = THREE.MathUtils.clamp(rig.position.z, HALL.zFar + 1.5, HALL.zNear);
        rig.position.y = 0;
      } else {
        rig.position.x = THREE.MathUtils.clamp(rig.position.x, -HALL.xMax, HALL.xMax);
        rig.position.z = THREE.MathUtils.clamp(rig.position.z, HALL.zFar + 1.5, HALL.zNear);
        rig.position.y = 0;
      }
    })();

    window.PH_INFO = () => ({ columns: N, palette, drifting, pulseMul });
    window.PH_SHIMMER = shimmerHere;
    window.PH_PALETTE = applyPalette;
  }

  const s = document.querySelector('a-scene');
  if (s.hasLoaded) start();
  else s.addEventListener('loaded', start);
})();
