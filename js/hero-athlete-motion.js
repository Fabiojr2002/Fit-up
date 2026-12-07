/**
 * Fit Up Academia - Hero Athlete Living Cinemagraph (WebGL Seamless Loop)
 * Animates subtle breathing, natural eye blink, and gentle breeze in hair
 * directly on the transparent cutout PNG with exact T-periodic looping.
 */
(function () {
  var wrap = document.querySelector('.hero-athlete-cutout-wrap');
  var fallbackImg = wrap ? wrap.querySelector('.hero-athlete-cutout-img') : null;
  if (!wrap || !fallbackImg) return;

  // Respect user reduced-motion preference
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  var canvas = document.createElement('canvas');
  canvas.className = 'hero-athlete-cutout-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = 1024;
  canvas.height = 1024;

  var gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false
  });
  if (!gl) return; // Fallback to static PNG seamlessly

  var vsSource = [
    'attribute vec2 a_pos;',
    'varying vec2 v_uv;',
    'void main() {',
    '  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);',
    '  gl_Position = vec4(a_pos, 0.0, 1.0);',
    '}'
  ].join('\n');

  var fsSource = [
    'precision highp float;',
    'varying vec2 v_uv;',
    'uniform sampler2D u_tex;',
    'uniform float u_phase;', // [0, 1) exact periodic loop
    '',
    'const float TAU = 6.28318530718;',
    '',
    'float gauss2d(vec2 p, vec2 c, vec2 r) {',
    '  vec2 d = (p - c) / r;',
    '  return exp(-0.5 * dot(d, d));',
    '}',
    '',
    'float ellipseMask(vec2 p, vec2 c, vec2 r, float ang) {',
    '  vec2 d = p - c;',
    '  float ca = cos(ang);',
    '  float sa = sin(ang);',
    '  vec2 rot = vec2(d.x * ca + d.y * sa, -d.x * sa + d.y * ca);',
    '  float dist = length(rot / r);',
    '  return 1.0 - smoothstep(0.55, 1.05, dist);',
    '}',
    '',
    'float blinkCurve(float phase) {',
    '  // Slower, calmer natural blink (~480ms inside 5.2s loop)',
    '  float start = 0.380;',
    '  float peak  = 0.413;',
    '  float hold  = 0.430;',
    '  float end   = 0.472;',
    '  if (phase < start || phase > end) return 0.0;',
    '  if (phase < peak) {',
    '    float k = (phase - start) / (peak - start);',
    '    return k * k * (3.0 - 2.0 * k);',
    '  }',
    '  if (phase < hold) return 1.0;',
    '  float k = 1.0 - (phase - hold) / (end - hold);',
    '  return k * k * (3.0 - 2.0 * k);',
    '}',
    '',
    'void main() {',
    '  vec2 uv = v_uv;',
    '  float t = u_phase * TAU;',
    '',
    '  // 1) GENTLE BREATHING (C-infinity seamless periodic inhale/exhale)',
    '  // Strictly confined below the collarbone/neck so the face stays 100% undistorted.',
    '  float breath = 0.5 - 0.5 * cos(t);', // 0 -> 1 -> 0
    '  float bottomLock = 1.0 - smoothstep(0.84, 0.94, uv.y);',
    '  float belowNeck = smoothstep(0.565, 0.645, uv.y);',
    '',
    '  // Chest & shoulder subtle rise + gentle expansion (zero bleed into jaw/face)',
    '  float chestMask = gauss2d(uv, vec2(0.39, 0.72), vec2(0.15, 0.10)) * bottomLock * belowNeck;',
    '  float shoulderMask = gauss2d(uv, vec2(0.35, 0.635), vec2(0.13, 0.065)) * bottomLock * belowNeck;',
    '',
    '  vec2 chestDir = uv - vec2(0.38, 0.73);',
    '  vec2 breathOffset = vec2(0.0);',
    '  // Pull sample downward -> visually lifts chest & shoulders softly on inhale',
    '  breathOffset.y += breath * (0.0046 * chestMask + 0.0030 * shoulderMask);',
    '  // Very subtle radial ribcage expansion on inhale',
    '  breathOffset -= chestDir * (breath * 0.012 * chestMask);',
    '',
    '  // 2) GENTLE WIND IN HAIR (strictly periodic harmonics: 1x, 2x, 3x TAU)',
    '  // Hard protection over face, cheek, jaw and ear so skin never ripples',
    '  float faceGuard = 1.0 - ellipseMask(uv, vec2(0.485, 0.445), vec2(0.088, 0.115), 0.08);',
    '',
    '  // Zone A: Flowing ponytail (left of head, anchored cleanly behind ear & above shoulder)',
    '  float ponyX = smoothstep(0.392, 0.320, uv.x);',
    '  float ponyY = smoothstep(0.33, 0.395, uv.y) * (1.0 - smoothstep(0.540, 0.590, uv.y));',
    '  float earProtect = 1.0 - gauss2d(uv, vec2(0.402, 0.455), vec2(0.030, 0.042));',
    '  float ponyMask = ponyX * ponyY * clamp(earProtect, 0.0, 1.0) * clamp(faceGuard, 0.0, 1.0);',
    '  float tipBoost = 0.50 + 0.95 * smoothstep(0.36, 0.24, uv.x);',
    '',
    '  float w1 = sin(t - uv.y * 15.0 - uv.x * 11.0);',
    '  float w2 = sin(2.0 * t - uv.y * 26.0 + uv.x * 14.0) * 0.40;',
    '  float w3 = cos(3.0 * t - uv.x * 22.0) * 0.15;',
    '  vec2 ponyOffset = vec2(',
    '    (w1 * 0.0036 + w2 * 0.0017 + w3 * 0.0008),',
    '    (w1 * 0.0050 + w2 * 0.0022)',
    '  ) * ponyMask * tipBoost;',
    '',
    '  // Zone B: Loose wisps floating strictly outside right edge of cheek & jaw',
    '  float frontX = smoothstep(0.560, 0.578, uv.x) * (1.0 - smoothstep(0.602, 0.630, uv.x));',
    '  float frontY = smoothstep(0.425, 0.455, uv.y) * (1.0 - smoothstep(0.550, 0.580, uv.y));',
    '  float frontMask = frontX * frontY * clamp(faceGuard, 0.0, 1.0);',
    '  float fw = sin(t - uv.y * 20.0 + 1.1) + 0.35 * sin(2.0 * t - uv.y * 32.0);',
    '  vec2 frontOffset = vec2(fw * 0.0024, fw * 0.0013) * frontMask;',
    '',
    '  // Zone C: Top crown stray hairs (strictly above forehead)',
    '  float crownMask = gauss2d(uv, vec2(0.455, 0.328), vec2(0.065, 0.020)) * clamp(faceGuard, 0.0, 1.0);',
    '  float cw = sin(t + uv.x * 24.0) + 0.30 * sin(2.0 * t - uv.x * 36.0);',
    '  vec2 crownOffset = vec2(cw * 0.0016, cw * 0.0017) * crownMask;',
    '',
    '  vec2 sampleUv = uv + breathOffset + ponyOffset + frontOffset + crownOffset;',
    '',
    '  // 3) NATURAL SUBTLE BLINK (gentle upper eyelid closure, no brow/cheek pull)',
    '  float blink = blinkCurve(u_phase);',
    '  float mainEyeMask = ellipseMask(uv, vec2(0.496, 0.402), vec2(0.0155, 0.0074), 0.24);',
    '  float farEyeMask  = ellipseMask(uv, vec2(0.546, 0.408), vec2(0.0072, 0.0048), 0.15);',
    '',
    '  if (blink > 0.001) {',
    '    sampleUv.y -= blink * (0.0095 * mainEyeMask + 0.0060 * farEyeMask);',
    '    sampleUv.x -= blink * (0.0012 * mainEyeMask);',
    '  }',
    '',
    '  vec4 col = texture2D(u_tex, clamp(sampleUv, 0.001, 0.999));',
    '',
    '  // Soft closed-lash crease shadow right along bottom of closed lid',
    '  if (blink > 0.01) {',
    '    float creaseMain = ellipseMask(uv, vec2(0.497, 0.4060), vec2(0.0135, 0.0020), 0.24);',
    '    float creaseFar  = ellipseMask(uv, vec2(0.546, 0.4100), vec2(0.0060, 0.0015), 0.15);',
    '    float crease = clamp(creaseMain + creaseFar, 0.0, 1.0) * smoothstep(0.38, 1.0, blink);',
    '    col.rgb = mix(col.rgb, col.rgb * vec3(0.48, 0.40, 0.36), crease * 0.45);',
    '  }',
    '',
    '  // Premultiply RGB by alpha for clean compositing over FIT UP watermark',
    '  gl_FragColor = vec4(col.rgb * col.a, col.a);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('Hero athlete shader error:', gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  var vs = compile(gl.VERTEX_SHADER, vsSource);
  var fs = compile(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) return;

  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,  1, -1, -1,  1,
    -1,  1,  1, -1,  1,  1
  ]), gl.STATIC_DRAW);

  var posLoc = gl.getAttribLocation(prog, 'a_pos');
  var phaseLoc = gl.getUniformLocation(prog, 'u_phase');
  var texLoc = gl.getUniformLocation(prog, 'u_tex');

  var tex = gl.createTexture();
  var LOOP_DURATION_MS = 5200; // 5.2s seamless loop
  var startTime = performance.now();
  var manualPhase = null;
  var isVisible = true;
  var isScrolling = false;
  var scrollPauseTimer = null;
  var rafId = null;
  var ready = false;

  function ensureRunning() {
    if (!rafId && ready && isVisible && !isScrolling) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function renderFrame(phase) {
    if (!ready) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(texLoc, 0);
    gl.uniform1f(phaseLoc, phase);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function tick(now) {
    rafId = null;
    if (!isVisible || isScrolling || !ready) {
      return;
    }
    var phase = manualPhase !== null
      ? manualPhase
      : (((now - startTime) % LOOP_DURATION_MS) / LOOP_DURATION_MS);
    renderFrame(phase);
    rafId = requestAnimationFrame(tick);
  }

  function initTexture(imgEl) {
    var isMobileDevice = window.innerWidth <= 767;
    var maxDim = isMobileDevice ? 512 : 1024;
    canvas.width = Math.min(imgEl.naturalWidth || maxDim, maxDim);
    canvas.height = Math.min(imgEl.naturalHeight || maxDim, maxDim);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgEl);

    ready = true;
    wrap.appendChild(canvas);
    renderFrame(0);
    fallbackImg.classList.add('is-canvas-active');
    ensureRunning();
  }

  // Completely stop rAF + hide off-screen sticky Hero layer on mobile (zero layout read during scroll, zero iOS Safari GPU contention!)
  var heroEl = document.getElementById('hero');
  var cachedIsMobile = window.innerWidth <= 767;
  var cachedLimit = 720;
  var lastHeroWidth = window.innerWidth;
  var heroLayerHidden = false;

  function measureHeroBounds() {
    cachedIsMobile = window.innerWidth <= 767;
    var heroH = heroEl ? heroEl.offsetHeight : 820;
    cachedLimit = cachedIsMobile ? Math.max(heroH + 40, 740) : (heroH + 80);
  }

  function updateVisibility() {
    var sy = window.scrollY || window.pageYOffset || 0;
    isVisible = sy < cachedLimit;

    if (!isVisible) {
      stopLoop();
      if (cachedIsMobile && heroEl && !heroLayerHidden) {
        heroEl.style.visibility = 'hidden';
        heroLayerHidden = true;
      }
      return;
    }

    if (heroLayerHidden && heroEl) {
      heroEl.style.visibility = '';
      heroLayerHidden = false;
      if (ready) {
        renderFrame((((performance.now() - startTime) % LOOP_DURATION_MS) / LOOP_DURATION_MS));
      }
    }
    ensureRunning();
  }

  measureHeroBounds();
  window.addEventListener('scroll', updateVisibility, { passive: true });
  window.addEventListener('resize', function () {
    if (window.innerWidth !== lastHeroWidth) {
      lastHeroWidth = window.innerWidth;
      measureHeroBounds();
      updateVisibility();
    }
  }, { passive: true });
  updateVisibility();
  isScrolling = false;
  ensureRunning();

  // Expose debug/inspection hook for exact frame verification
  window.__fitupAthleteAnim = {
    setPhase: function (p) {
      manualPhase = p;
      renderFrame(p);
    },
    resume: function () {
      manualPhase = null;
    }
  };

  if (fallbackImg.complete && fallbackImg.naturalWidth > 0) {
    initTexture(fallbackImg);
  } else {
    fallbackImg.addEventListener('load', function () {
      initTexture(fallbackImg);
    }, { once: true });
  }
})();
