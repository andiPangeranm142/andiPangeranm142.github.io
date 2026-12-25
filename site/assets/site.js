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

  /* ---------- 3D scene: pendopo corridor walk-in, glass panels, reflective floor ---------- */
  var canvas = document.getElementById('gl');
  var sceneEl = canvas ? canvas.parentElement : null;
  if (canvas && typeof THREE !== 'undefined') {
    try { initGL(); } catch (err) { if (sceneEl) sceneEl.classList.add('no-gl'); }
  } else if (sceneEl) { sceneEl.classList.add('no-gl'); }

  function initGL() {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(1.6, window.devicePixelRatio || 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0410, 0.055);
    var camera = new THREE.PerspectiveCamera(58, 1, 0.1, 80);
    camera.position.set(0, 1.55, 7.5);

    scene.add(new THREE.AmbientLight(0x8a6a9a, 0.9));
    var key = new THREE.PointLight(0xffb45e, 120, 45); key.position.set(4.5, 4.5, 2); scene.add(key);
    var rim = new THREE.PointLight(0x7ef0c9, 55, 40); rim.position.set(-5.5, 2.5, -6); scene.add(rim);
    var coral = new THREE.PointLight(0xff7a3c, 70, 40); coral.position.set(0, 0.4, -14); scene.add(coral);
    var top = new THREE.DirectionalLight(0xfff1d6, 1.2); top.position.set(1, 7, 3); scene.add(top);

    var world = new THREE.Group(); scene.add(world);

    /* corridor of pendopo arches receding into depth */
    var goldMat = new THREE.MeshStandardMaterial({ color: 0xf0b04a, metalness: 0.95, roughness: 0.22, emissive: 0x6a3d08, emissiveIntensity: 0.6 });
    var ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf6ecdc, metalness: 0.55, roughness: 0.32, emissive: 0x3a2c1c, emissiveIntensity: 0.35 });
    var mintMat = new THREE.MeshStandardMaterial({ color: 0x7ef0c9, metalness: 0.7, roughness: 0.28, emissive: 0x0d4a38, emissiveIntensity: 0.7 });
    var archMats = [goldMat, ivoryMat, goldMat, mintMat];
    var arches = [];
    for (var i = 0; i < 9; i++) {
      var w = 3.4 - i * 0.1, h = 3.9 - i * 0.08;
      var pts = [];
      pts.push(new THREE.Vector3(-w, 0, 0));
      pts.push(new THREE.Vector3(-w, h * 0.55, 0));
      for (var s = 0; s <= 20; s++) {
        var a = Math.PI - (s / 20) * Math.PI;
        pts.push(new THREE.Vector3(Math.cos(a) * w, h * 0.55 + Math.sin(a) * h * 0.45, 0));
      }
      pts.push(new THREE.Vector3(w, h * 0.55, 0));
      pts.push(new THREE.Vector3(w, 0, 0));
      var curve = new THREE.CatmullRomCurve3(pts);
      var arch = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.035, 10, false), archMats[i % 4]);
      arch.position.z = 2.5 - i * 2.6;
      world.add(arch); arches.push(arch);
      /* pillars */
      [-w, w].forEach(function (x) {
        var pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, h * 0.55, 0.16), archMats[i % 4]);
        pillar.position.set(x, h * 0.275, 2.5 - i * 2.6);
        world.add(pillar);
      });
    }

    /* reflective floor: dark plane with glowing grid shader */
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 46),
      new THREE.ShaderMaterial({
        transparent: true,
        uniforms: { uT: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform float uT; varying vec2 vUv;' +
          'void main(){ vec2 g = abs(fract(vec2(vUv.x * 18.0, vUv.y * 34.0 - uT * 0.12)) - 0.5);' +
          ' float line = smoothstep(0.48, 0.5, max(g.x, g.y));' +
          ' float fade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.55, vUv.y);' +
          ' float lane = smoothstep(0.06, 0.0, abs(vUv.x - 0.5)) * 0.5;' +
          ' vec3 col = mix(vec3(0.05,0.02,0.07), vec3(0.94,0.69,0.29), line * 0.55 + lane);' +
          ' gl_FragColor = vec4(col, (0.32 + line * 0.6 + lane) * fade); }'
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -12);
    world.add(floor);

    /* floating glass panels along the corridor walls */
    var panelCols = [0xf0b04a, 0x7ef0c9, 0xff7a3c, 0xffd58a, 0xc9a0ff, 0x7ef0c9, 0xf0b04a, 0xff7a3c];
    var panels = [];
    for (var p = 0; p < 8; p++) {
      var side = p % 2 ? 1 : -1;
      var pw = 1.15 + (p % 3) * 0.28, ph = 1.6 + (p % 2) * 0.55;
      var panel = new THREE.Mesh(
        new THREE.BoxGeometry(pw, ph, 0.045),
        new THREE.MeshPhysicalMaterial({ color: panelCols[p], metalness: 0.15, roughness: 0.08, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, emissive: panelCols[p], emissiveIntensity: 0.22 })
      );
      panel.position.set(side * (2.55 + (p % 3) * 0.35), 1.7 + (p % 3) * 0.35, 1.2 - p * 2.7);
      panel.rotation.y = -side * 0.42;
      world.add(panel);
      var edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(panel.geometry),
        new THREE.LineBasicMaterial({ color: panelCols[p], transparent: true, opacity: 0.85 })
      );
      edge.position.copy(panel.position); edge.rotation.copy(panel.rotation);
      world.add(edge);
      panels.push({ m: panel, e: edge, ph: p * 0.9, baseY: panel.position.y });
    }

    /* light bars on the ceiling */
    var bars = [];
    for (var b = 0; b < 7; b++) {
      var bar = new THREE.Mesh(
        new THREE.BoxGeometry(2.6 - b * 0.12, 0.035, 0.09),
        new THREE.MeshBasicMaterial({ color: b % 2 ? 0x7ef0c9 : 0xffd58a, transparent: true, opacity: 0.8 })
      );
      bar.position.set(0, 4.35 - b * 0.06, -0.6 - b * 2.7);
      world.add(bar); bars.push(bar);
    }

    /* end glow doorway */
    var door = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 4.4),
      new THREE.ShaderMaterial({
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
        uniforms: { uT: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform float uT; varying vec2 vUv;' +
          'void main(){ float arch = smoothstep(0.5, 0.18, abs(vUv.x - 0.5)) * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);' +
          ' float pulse = 0.85 + 0.15 * sin(uT * 1.6);' +
          ' gl_FragColor = vec4(vec3(1.0, 0.64, 0.3), arch * 0.5 * pulse); }'
      })
    );
    door.position.set(0, 2.1, -19.5);
    world.add(door);

    /* shards */
    var shardMat = new THREE.MeshStandardMaterial({ color: 0xd9b98a, metalness: 0.95, roughness: 0.18, flatShading: true });
    var shards = [];
    for (var i2 = 0; i2 < 26; i2++) {
      var sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.05 + Math.random() * 0.11, 0), shardMat);
      sh.position.set((Math.random() - 0.5) * 6.4, 0.4 + Math.random() * 3.4, 3 - Math.random() * 20);
      sh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      world.add(sh); shards.push({ m: sh, ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.9 });
    }

    function makePoints(n, size, color, opacity) {
      var pos = new Float32Array(n * 3);
      for (var j = 0; j < n; j++) {
        pos[j * 3] = (Math.random() - 0.5) * 8;
        pos[j * 3 + 1] = Math.random() * 4.4;
        pos[j * 3 + 2] = 4 - Math.random() * 24;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      return new THREE.Points(geo, new THREE.PointsMaterial({ size: size, color: color, transparent: true, opacity: opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    }
    var dustA = makePoints(460, 0.035, 0xffd58a, 0.75); world.add(dustA);
    var dustB = makePoints(240, 0.055, 0x7ef0c9, 0.4); world.add(dustB);

    var dragX = 0, velX = 0, dragging = false, lastX = 0;
    canvas.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX; lastX = e.clientX;
      velX = dx * 0.0006; dragX = Math.max(-1, Math.min(1, dragX + dx * 0.004));
    }, { passive: true });
    window.addEventListener('pointerup', function () { dragging = false; });

    function resize() {
      var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      camera.fov = w < 560 ? 68 : 54; camera.updateProjectionMatrix();
    }
    resize(); window.addEventListener('resize', resize);

    var clock = new THREE.Clock();
    function frame() {
      var t = clock.getElapsedTime();
      if (!dragging) { dragX += velX; velX *= 0.94; dragX *= 0.995; }
      floor.material.uniforms.uT.value = t;
      door.material.uniforms.uT.value = t;
      panels.forEach(function (pn, idx) {
        var y = pn.baseY + Math.sin(t * 0.7 + pn.ph) * 0.09;
        pn.m.position.y = y; pn.e.position.y = y;
        pn.m.rotation.y += Math.sin(t * 0.4 + idx) * 0.0006;
        pn.e.rotation.y = pn.m.rotation.y;
      });
      shards.forEach(function (s) {
        s.m.rotation.y += 0.009 * s.sp; s.m.rotation.x += 0.005 * s.sp;
        s.m.position.y += Math.sin(t * s.sp + s.ph) * 0.0016;
      });
      dustA.position.y = Math.sin(t * 0.18) * 0.14;
      dustB.position.x = Math.sin(t * 0.12) * 0.2;
      /* walk-in: camera travels down the corridor with scroll progress */
      var travel = progress * 11.5;
      camera.position.z = 7.5 - travel;
      camera.position.x = mx * 0.85 + dragX * 1.1;
      camera.position.y = 1.55 - my * 0.45 + Math.sin(t * 0.6) * 0.05 + progress * 0.25;
      camera.lookAt(dragX * 1.6, 1.7, camera.position.z - 9);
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
