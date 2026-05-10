/* Robotics scene — articulated arm + grid floor + particles, scroll-driven camera */
(function () {
  if (!window.THREE) return;
  const canvas = document.getElementById('rbx-canvas');
  if (!canvas) return;

  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: true, powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x060814, 18, 55);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  camera.position.set(0, 4.5, 14);

  /* ---------- Lights ---------- */
  scene.add(new THREE.AmbientLight(0x405060, 0.6));
  const key = new THREE.DirectionalLight(0x4a8eff, 2.4);
  key.position.set(6, 8, 4); scene.add(key);
  const rim = new THREE.PointLight(0x22d3ee, 80, 40);
  rim.position.set(-7, 5, -2); scene.add(rim);
  const fill = new THREE.PointLight(0x6699ff, 30, 30);
  fill.position.set(2, 1, 6); scene.add(fill);

  /* ---------- Grid floor ---------- */
  const grid = new THREE.GridHelper(80, 80, 0x22d3ee, 0xffffff);
  grid.material.transparent = true;
  grid.material.opacity = 0.08;
  grid.position.y = 0;
  scene.add(grid);
  const grid2 = new THREE.GridHelper(80, 16, 0x3b82f6, 0x3b82f6);
  grid2.material.transparent = true;
  grid2.material.opacity = 0.18;
  grid2.position.y = 0.001;
  scene.add(grid2);

  /* ---------- Materials ---------- */
  const matMetal = new THREE.MeshStandardMaterial({
    color: 0x1a1c2a, metalness: 0.85, roughness: 0.35,
    emissive: 0x06080f, emissiveIntensity: 0.4,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    color: 0x3b82f6, metalness: 0.6, roughness: 0.4,
    emissive: 0x1d4fc7, emissiveIntensity: 0.5,
  });
  const matJoint = new THREE.MeshStandardMaterial({
    color: 0x252838, metalness: 0.9, roughness: 0.25,
  });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.4 });

  /* ---------- Build articulated arm ---------- */
  const arm = new THREE.Group();
  scene.add(arm);

  // Base disc
  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.6, 0.3, 32),
    matMetal
  );
  baseDisc.position.y = 0.15;
  arm.add(baseDisc);

  // Base ring (accent)
  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.05, 8, 48),
    matAccent
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.32;
  arm.add(baseRing);

  // Column
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.7, 1.6, 16),
    matMetal
  );
  column.position.y = 1.1;
  arm.add(column);

  // Shoulder pivot
  const shoulder = new THREE.Group();
  shoulder.position.y = 1.9;
  arm.add(shoulder);

  const shoulderBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 24, 16),
    matJoint
  );
  shoulder.add(shoulderBall);
  const shoulderRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.04, 8, 32),
    matAccent
  );
  shoulderRing.rotation.y = Math.PI / 2;
  shoulder.add(shoulderRing);

  // Upper arm
  const upperLen = 2.4;
  const upper = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, upperLen, 0.65),
    matMetal
  );
  upper.position.y = upperLen / 2;
  shoulder.add(upper);

  // Side details on upper arm
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.08, 0.7),
      matAccent
    );
    d.position.y = 0.4 + i * 0.7;
    upper.add(d);
  }

  // Elbow
  const elbow = new THREE.Group();
  elbow.position.y = upperLen / 2;
  upper.add(elbow);

  const elbowBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 16),
    matJoint
  );
  elbow.add(elbowBall);
  const elbowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.03, 8, 32),
    matAccent
  );
  elbowRing.rotation.y = Math.PI / 2;
  elbow.add(elbowRing);

  // Forearm
  const foreLen = 2.0;
  const forearm = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, foreLen, 0.55),
    matMetal
  );
  forearm.position.y = foreLen / 2;
  elbow.add(forearm);

  // Wrist
  const wrist = new THREE.Group();
  wrist.position.y = foreLen / 2;
  forearm.add(wrist);

  const wristBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12),
    matJoint
  );
  wrist.add(wristBall);

  // End effector — "claw" of two prongs + central cube
  const endBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.35, 0.48),
    matMetal
  );
  endBase.position.y = 0.32;
  wrist.add(endBase);

  const prongL = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.6, 0.3),
    matAccent
  );
  prongL.position.set(-0.15, 0.7, 0);
  wrist.add(prongL);
  const prongR = prongL.clone();
  prongR.position.x = 0.15;
  wrist.add(prongR);

  // Glowing core in end effector
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.13, 1),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee })
  );
  core.position.y = 0.7;
  wrist.add(core);
  const coreGlow = new THREE.PointLight(0x22d3ee, 12, 6);
  coreGlow.position.y = 0.7;
  wrist.add(coreGlow);

  /* ---------- Wire overlay on arm ---------- */
  function addWire(mesh) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), wireMat);
    mesh.add(e);
  }
  [baseDisc, column, upper, forearm, endBase, prongL, prongR].forEach(addWire);

  /* ---------- Floating debris ---------- */
  const debris = new THREE.Group();
  scene.add(debris);
  const debrisPieces = [];
  for (let i = 0; i < 14; i++) {
    const sz = 0.15 + Math.random() * 0.25;
    const m = new THREE.Mesh(
      Math.random() > 0.5
        ? new THREE.BoxGeometry(sz, sz, sz)
        : new THREE.OctahedronGeometry(sz, 0),
      Math.random() > 0.6 ? matAccent : matJoint
    );
    m.position.set(
      (Math.random() - 0.5) * 16,
      Math.random() * 8 + 1,
      (Math.random() - 0.5) * 16 - 5
    );
    m.userData.spin = {
      x: (Math.random() - 0.5) * 0.01,
      y: (Math.random() - 0.5) * 0.01,
      z: (Math.random() - 0.5) * 0.01,
      bobPhase: Math.random() * Math.PI * 2,
      bobAmp: 0.2 + Math.random() * 0.3,
    };
    debris.add(m);
    debrisPieces.push(m);
  }

  /* ---------- Particles ---------- */
  const N = 1200;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 50;
    pos[i * 3 + 1] = Math.random() * 18;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 50 - 5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0x22d3ee, size: 0.025, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const points = new THREE.Points(pGeo, pMat);
  scene.add(points);

  /* ---------- Scan ring ---------- */
  const scan = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 2.4, 64),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
  );
  scan.rotation.x = -Math.PI / 2;
  scan.position.y = 0.02;
  scene.add(scan);

  /* ---------- Resize ---------- */
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w * window.devicePixelRatio || canvas.height !== h * window.devicePixelRatio) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }
  window.addEventListener('resize', resize);

  /* ---------- Mouse ---------- */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('mousemove', (e) => {
    mouse.tx = (e.clientX / window.innerWidth - 0.5);
    mouse.ty = (e.clientY / window.innerHeight - 0.5);
  });

  /* ---------- Scroll ---------- */
  let scrollNorm = 0;
  function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    scrollNorm = max > 0 ? window.scrollY / max : 0;
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Camera waypoints (along scroll) ---------- */
  const waypoints = [
    { pos: [0.6, 4.5, 13.5], look: [0, 3, 0] },     // hero
    { pos: [-5, 5.5, 10],     look: [0, 3.4, 0] },   // about
    { pos: [-8, 3.5, 7],      look: [0, 2.8, 0] },   // stats
    { pos: [-4, 2.0, 8],      look: [0, 2.2, 0] },   // stack
    { pos: [3, 4.2, 9],       look: [0, 3.2, 0] },   // xp
    { pos: [7, 5.5, 8],       look: [0, 3.5, 0] },   // work
    { pos: [4, 7,   12],      look: [0, 3,   0] },   // creds
    { pos: [0, 8,   16],      look: [0, 3,   0] },   // edu/contact
  ];

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpCam(a, b, t) {
    return {
      pos: [lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t)],
      look: [lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t)],
    };
  }
  function interpWaypoint(t) {
    const seg = (waypoints.length - 1) * t;
    const i = Math.floor(seg);
    const f = seg - i;
    if (i >= waypoints.length - 1) return waypoints[waypoints.length - 1];
    return lerpCam(waypoints[i], waypoints[i + 1], f);
  }

  /* ---------- Animate ---------- */
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();

  function tick() {
    resize();
    const t = clock.getElapsedTime();
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    // Arm joint motion
    arm.rotation.y = t * 0.12 + mouse.x * 0.5;
    shoulder.rotation.x = Math.sin(t * 0.4) * 0.4 + 0.2;
    shoulder.rotation.z = Math.sin(t * 0.3 + 1.5) * 0.25;
    elbow.rotation.x = -1.0 + Math.sin(t * 0.55) * 0.5;
    wrist.rotation.x = Math.sin(t * 0.7) * 0.5;
    wrist.rotation.z = Math.sin(t * 0.6 + 0.5) * 0.3;
    core.rotation.y = t * 1.5;
    core.rotation.x = t * 0.8;

    // Scan ring pulse
    const pulse = (Math.sin(t * 1.5) + 1) / 2;
    scan.scale.setScalar(1 + pulse * 1.5);
    scan.material.opacity = 0.5 - pulse * 0.45;

    // Debris animation
    debrisPieces.forEach((m) => {
      const s = m.userData.spin;
      m.rotation.x += s.x; m.rotation.y += s.y; m.rotation.z += s.z;
      m.position.y += Math.sin(t + s.bobPhase) * 0.003;
    });
    debris.rotation.y = t * 0.02;

    // Particles drift
    const pp = pGeo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      pp[i * 3 + 1] += 0.005;
      if (pp[i * 3 + 1] > 18) pp[i * 3 + 1] = 0;
    }
    pGeo.attributes.position.needsUpdate = true;

    // Camera scroll waypoint
    const wp = interpWaypoint(scrollNorm);
    camera.position.x = lerp(camera.position.x, wp.pos[0] + mouse.x * 0.6, 0.06);
    camera.position.y = lerp(camera.position.y, wp.pos[1] - mouse.y * 0.4, 0.06);
    camera.position.z = lerp(camera.position.z, wp.pos[2], 0.06);
    tmp.set(wp.look[0], wp.look[1], wp.look[2]);
    camera.lookAt(tmp);

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  resize();
  tick();

  /* ---------- Tweak hooks ---------- */
  window.__rbx = {
    setAccent(hex) {
      matAccent.color.set(hex);
      matAccent.emissive.set(hex);
      grid2.material.color.set(hex);
      key.color.set(hex);
      scan.material.color.set(hex);
    },
    setSecondary(hex) {
      core.material.color.set(hex);
      coreGlow.color.set(hex);
      pMat.color.set(hex);
      wireMat.color.set(hex);
      rim.color.set(hex);
    },
    setTheme(theme) {
      if (theme === 'light') {
        scene.fog.color.set(0xeaecf2);
        renderer.setClearColor(0xeaecf2, 0);
        matMetal.color.set(0xc8ccd8);
        matMetal.emissive.set(0xa0a8b8);
        matMetal.emissiveIntensity = 0.1;
        matJoint.color.set(0x96a0b8);
        grid.material.color.set(0x4a5273);
        grid.material.opacity = 0.18;
        wireMat.opacity = 0.55;
        pMat.opacity = 0.85;
      } else {
        scene.fog.color.set(0x060814);
        renderer.setClearColor(0x000000, 0);
        matMetal.color.set(0x1a1c2a);
        matMetal.emissive.set(0x06080f);
        matMetal.emissiveIntensity = 0.4;
        matJoint.color.set(0x252838);
        grid.material.color.set(0xffffff);
        grid.material.opacity = 0.08;
        wireMat.opacity = 0.4;
        pMat.opacity = 0.55;
      }
    },
  };
})();
