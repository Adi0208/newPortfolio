/* Hero 3D scene — a "data crystal" with wireframe + particles */
(function () {
  if (!window.THREE) return;

  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: true, powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 6);

  // Lighting
  const ambient = new THREE.AmbientLight(0x404060, 1.2);
  scene.add(ambient);
  const key = new THREE.PointLight(0x7c5cff, 60, 50);
  key.position.set(5, 4, 5);
  scene.add(key);
  const rim = new THREE.PointLight(0x22d3ee, 40, 50);
  rim.position.set(-5, -3, 4);
  scene.add(rim);
  const fill = new THREE.PointLight(0xff6bb8, 12, 50);
  fill.position.set(0, 5, -3);
  scene.add(fill);

  // Crystal (icosahedron) group
  const crystal = new THREE.Group();
  scene.add(crystal);

  const geo = new THREE.IcosahedronGeometry(1.7, 1);

  // Solid faceted body
  const body = new THREE.Mesh(
    geo,
    new THREE.MeshPhysicalMaterial({
      color: 0x1a0f3a,
      metalness: 0.4,
      roughness: 0.2,
      transmission: 0.55,
      thickness: 1.2,
      ior: 1.3,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      emissive: 0x1a0030,
      emissiveIntensity: 0.4,
      flatShading: true,
    })
  );
  crystal.add(body);

  // Wireframe overlay
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55 })
  );
  edges.scale.setScalar(1.005);
  crystal.add(edges);

  // Inner small wire
  const inner = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1, 0)),
    new THREE.LineBasicMaterial({ color: 0x7c5cff, transparent: true, opacity: 0.6 })
  );
  crystal.add(inner);

  // Outer subtle sphere wireframe
  const outerWire = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.SphereGeometry(2.6, 24, 16)),
    new THREE.LineBasicMaterial({ color: 0x7c5cff, transparent: true, opacity: 0.08 })
  );
  scene.add(outerWire);

  // Particles
  const PARTICLES = 1500;
  const positions = new Float32Array(PARTICLES * 3);
  const speeds = new Float32Array(PARTICLES);
  for (let i = 0; i < PARTICLES; i++) {
    const r = 3 + Math.random() * 6;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi) - 2;
    speeds[i] = 0.3 + Math.random() * 1.2;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0x22d3ee, size: 0.022, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const points = new THREE.Points(pGeo, pMat);
  scene.add(points);

  // Mouse
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('mousemove', (e) => {
    mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  // Resize
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }
  window.addEventListener('resize', resize);

  // Scroll-based scale/parallax
  let scrollY = 0;
  window.addEventListener('scroll', () => { scrollY = window.scrollY; });

  // Animate
  const clock = new THREE.Clock();
  function tick() {
    resize();
    const t = clock.getElapsedTime();
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    crystal.rotation.y = t * 0.18 + mouse.x * 0.4;
    crystal.rotation.x = Math.sin(t * 0.3) * 0.15 + mouse.y * 0.25;
    inner.rotation.y = -t * 0.4;
    inner.rotation.z = t * 0.2;
    outerWire.rotation.y = t * 0.05;
    outerWire.rotation.x = t * 0.03;

    // gentle breathing scale
    const s = 1 + Math.sin(t * 0.8) * 0.03;
    body.scale.setScalar(s);
    edges.scale.setScalar(s * 1.005);

    // particles drift
    const pp = pGeo.attributes.position.array;
    for (let i = 0; i < PARTICLES; i++) {
      pp[i * 3 + 1] += speeds[i] * 0.002;
      if (pp[i * 3 + 1] > 6) pp[i * 3 + 1] = -6;
    }
    pGeo.attributes.position.needsUpdate = true;
    points.rotation.y = t * 0.02;

    // hero parallax — push back slightly on scroll
    const sNorm = Math.min(scrollY / window.innerHeight, 1);
    crystal.position.y = -sNorm * 1.2;
    crystal.position.z = -sNorm * 1.5;
    camera.position.x = mouse.x * 0.3;
    camera.position.y = -mouse.y * 0.3;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  tick();

  // Expose for tweaks: change accent colors live
  window.__heroScene = {
    setColors(primary, secondary) {
      edges.material.color.set(secondary);
      inner.material.color.set(primary);
      outerWire.material.color.set(primary);
      pMat.color.set(secondary);
      key.color.set(primary);
      rim.color.set(secondary);
    },
    setIntensity(level) {
      // 0 = off, 0.5 = subtle, 1 = full
      points.visible = level > 0;
      outerWire.visible = level >= 0.5;
      pMat.opacity = 0.7 * level;
      edges.material.opacity = 0.55 * Math.max(level, 0.4);
    }
  };
})();
