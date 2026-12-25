(function () {
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var journey = document.getElementById('journey');
  var progress = 0, ticking = false;
  function update() {
    ticking = false;
    if (reduced || !journey) { progress = 1; root.style.setProperty('--p', '1'); return; }
    var rect = journey.getBoundingClientRect();
    var total = journey.offsetHeight - window.innerHeight;
    progress = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
    root.style.setProperty('--p', progress.toFixed(4));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  var mx = 0, my = 0;
  if (!reduced) {
    window.addEventListener('pointermove', function (e) {
      mx = (e.clientX / window.innerWidth) - .5;
      my = (e.clientY / window.innerHeight) - .5;
      root.style.setProperty('--mx', mx.toFixed(3));
      root.style.setProperty('--my', my.toFixed(3));
    }, { passive: true });
  }

  /* ---------- 3D scene: glass orb, pendopo arch rings, orbit shards ---------- */
  var canvas = document.getElementById('gl');
  var sceneEl = canvas ? canvas.parentElement : null;
  if (canvas && typeof THREE !== 'undefined') {
    try { initGL(); } catch (err) { if (sceneEl) sceneEl.classList.add('no-gl'); }
  } else if (sceneEl) { sceneEl.classList.add('no-gl'); }

  function initGL() {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(1.6, window.devicePixelRatio || 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0410, 0.045);
    var camera = new THREE.PerspectiveCamera(46, 1, 0.1, 60);
    camera.position.set(0, 0.35, 9.4);

    scene.add(new THREE.AmbientLight(0x8a6a9a, 0.85));
    var key = new THREE.PointLight(0xffb45e, 90, 40); key.position.set(4.5, 3.5, 4); scene.add(key);
    var rim = new THREE.PointLight(0x7ef0c9, 42, 36); rim.position.set(-5.5, 1.5, -2); scene.add(rim);
    var coral = new THREE.PointLight(0xff7a3c, 55, 36); coral.position.set(0, -3.5, 3.5); scene.add(coral);
    var top = new THREE.DirectionalLight(0xfff1d6, 1.1); top.position.set(1, 6, 3); scene.add(top);

    var world = new THREE.Group(); scene.add(world);
    var orb = new THREE.Group(); orb.position.set(0, 0.18, 0); orb.scale.setScalar(0.9); world.add(orb);

    var glass = new THREE.Mesh(
      new THREE.SphereGeometry(1.62, 48, 32),
      new THREE.MeshPhysicalMaterial({ color: 0x2a1430, metalness: 0.1, roughness: 0.06, transparent: true, opacity: 0.34, clearcoat: 1, clearcoatRoughness: 0.08 })
    );
    orb.add(glass);

    var fresnel = new THREE.Mesh(
      new THREE.SphereGeometry(1.66, 48, 32),
      new THREE.ShaderMaterial({
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide,
        uniforms: { cA: { value: new THREE.Color(0xf0b04a) }, cB: { value: new THREE.Color(0x7ef0c9) } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform vec3 cA; uniform vec3 cB; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6); vec3 c = mix(cB, cA, clamp(vN.y * 0.5 + 0.5, 0.0, 1.0)); gl_FragColor = vec4(c, f * 0.9); }'
      })
    );
    orb.add(fresnel);

    var wire = new THREE.Mesh(
      new THREE.SphereGeometry(1.34, 22, 15),
      new THREE.MeshBasicMaterial({ color: 0x7ef0c9, wireframe: true, transparent: true, opacity: 0.28 })
    );
    orb.add(wire);

    var core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.52, 1),
      new THREE.MeshStandardMaterial({ color: 0xff9a3c, emissive: 0xff7a3c, emissiveIntensity: 2.2, metalness: 0.65, roughness: 0.22, flatShading: true })
    );
    orb.add(core);

    var halo = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 7.6),
      new THREE.ShaderMaterial({
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'varying vec2 vUv; void main(){ float d = distance(vUv, vec2(0.5)); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(1.0, 0.62, 0.28), a * a * 0.34); }'
      })
    );
    halo.position.set(0, 0.18, -2.4); world.add(halo);

    var archMat = new THREE.MeshStandardMaterial({ color: 0xf0b04a, metalness: 0.95, roughness: 0.24, emissive: 0x6a3d08, emissiveIntensity: 0.55 });
    var arches = [];
    [3.1, 2.62, 2.16].forEach(function (r, i) {
      var arch = new THREE.Mesh(new THREE.TorusGeometry(r, 0.028 - i * 0.005, 12, 110, Math.PI), archMat);
      arch.position.set(0, -1.55, -0.7 - i * 0.55);
      world.add(arch); arches.push(arch);
    });

    var orbits = [];
    [[2.45, 0.32, 0xf0b04a], [2.9, -0.22, 0x7ef0c9], [3.35, 0.14, 0xff7a3c]].forEach(function (cfg, i) {
      var g = new THREE.Group(); g.position.copy(orb.position); g.rotation.x = Math.PI / 2 + cfg[1]; g.rotation.y = i * 0.7;
      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(cfg[0], 0.012, 8, 140),
        new THREE.MeshBasicMaterial({ color: cfg[2], transparent: true, opacity: 0.5 })
      );
      g.add(ring);
      var sat = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 18, 14),
        new THREE.MeshStandardMaterial({ color: cfg[2], emissive: cfg[2], emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.3 })
      );
      sat.position.set(cfg[0], 0, 0); g.add(sat);
      world.add(g); orbits.push({ g: g, speed: 0.22 + i * 0.11, dir: i % 2 ? -1 : 1 });
    });

    var shardMat = new THREE.MeshStandardMaterial({ color: 0xd9b98a, metalness: 0.95, roughness: 0.18, flatShading: true });
    var shards = [];
    for (var i = 0; i < 16; i++) {
      var s = new THREE.Mesh(new THREE.OctahedronGeometry(0.07 + Math.random() * 0.13, 0), shardMat);
      var a = Math.random() * Math.PI * 2, rad = 2.3 + Math.random() * 2.1;
      s.position.set(Math.cos(a) * rad, -1.4 + Math.random() * 3.6, -1 + Math.random() * 1.6);
      s.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      world.add(s); shards.push({ m: s, ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.9 });
    }

    function makePoints(n, size, color, opacity) {
      var pos = new Float32Array(n * 3);
      for (var j = 0; j < n; j++) {
        pos[j * 3] = (Math.random() - 0.5) * 13;
        pos[j * 3 + 1] = (Math.random() - 0.5) * 8;
        pos[j * 3 + 2] = -3.5 + Math.random() * 4;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      return new THREE.Points(geo, new THREE.PointsMaterial({ size: size, color: color, transparent: true, opacity: opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    }
    var dustA = makePoints(420, 0.035, 0xffd58a, 0.75); world.add(dustA);
    var dustB = makePoints(220, 0.055, 0x7ef0c9, 0.4); world.add(dustB);

    var dragX = 0, dragY = 0, velX = 0, dragging = false, lastX = 0;
    canvas.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX; lastX = e.clientX;
      velX = dx * 0.00045; dragY += dx * 0.006;
    }, { passive: true });
    window.addEventListener('pointerup', function () { dragging = false; });

    function resize() {
      var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      world.position.y = w < 560 ? 0.55 : 0.15;
      world.scale.setScalar(w < 560 ? 0.82 : 1);
    }
    resize(); window.addEventListener('resize', resize);

    var clock = new THREE.Clock();
    function frame() {
      var t = clock.getElapsedTime();
      if (!dragging) { dragY += velX; velX *= 0.94; }
      orb.rotation.y = t * 0.16 + dragY;
      wire.rotation.y = -t * 0.1; wire.rotation.x = Math.sin(t * 0.24) * 0.24;
      core.rotation.y = t * 0.55; core.rotation.x = t * 0.3;
      core.scale.setScalar(1 + Math.sin(t * 2.1) * 0.06);
      orb.position.y = 0.18 + Math.sin(t * 0.8) * 0.09;
      orbits.forEach(function (o) { o.g.rotation.z = t * o.speed * o.dir; });
      arches.forEach(function (a, i) { a.rotation.z = Math.sin(t * 0.22 + i) * 0.012; });
      shards.forEach(function (s) {
        s.m.rotation.y += 0.008 * s.sp; s.m.rotation.x += 0.005 * s.sp;
        s.m.position.y += Math.sin(t * s.sp + s.ph) * 0.0016;
      });
      dustA.rotation.y = t * 0.014; dustB.rotation.y = -t * 0.01;
      dustA.position.y = Math.sin(t * 0.18) * 0.16;
      world.rotation.y = mx * 0.34 + progress * 0.5;
      world.rotation.x = my * 0.16 - progress * 0.1;
      camera.position.z = 9.4 - progress * 2.7;
      camera.position.x = mx * 0.7;
      camera.position.y = 0.35 - my * 0.5 + progress * 0.4;
      camera.lookAt(0, 0.25, 0);
      renderer.render(scene, camera);
      if (!reduced) requestAnimationFrame(frame);
    }
    frame();
  }

  /* ---------- menu, reveal, copy, tilt, mosaic ---------- */
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.setAttribute('aria-hidden', String(!open));
    });
    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) {
        document.body.classList.remove('menu-open');
        burger.setAttribute('aria-expanded', 'false');
        menu.setAttribute('aria-hidden', 'true');
      }
    });
  }
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.1 }) : null;
  document.querySelectorAll('.reveal').forEach(function (el, i) {
    el.style.transitionDelay = (i % 8) * 55 + 'ms';
    if (io) io.observe(el); else el.classList.add('in');
  });
  document.querySelectorAll('[data-copy]').forEach(function (el) {
    el.addEventListener('click', function () {
      var value = el.getAttribute('data-copy');
      var label = el.querySelector('[data-handle]');
      function done() {
        if (!label) return;
        var original = label.textContent;
        label.textContent = 'Copied: ' + value;
        label.classList.add('copied');
        setTimeout(function () { label.textContent = original; label.classList.remove('copied'); }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(value).then(done, done);
      else done();
    });
  });
  if (!reduced) {
    document.querySelectorAll('.row,.panel').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateY(' + (px * 5).toFixed(2) + 'deg) rotateX(' + (-py * 5).toFixed(2) + 'deg)';
      }, { passive: true });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }
  document.querySelectorAll('.tile').forEach(function (tile) {
    tile.addEventListener('click', function () {
      document.querySelectorAll('.tile').forEach(function (t) { t.setAttribute('aria-pressed', 'false'); });
      tile.setAttribute('aria-pressed', 'true');
      root.style.setProperty('--accent', tile.getAttribute('data-accent') || '#f0b04a');
    });
  });
})();
