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
    preserveDrawingBuffer: true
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
    '  float breath = 0.5 - 0.5 * cos(t);', // 0 -> 1 -> 0
    '  float bottomLock = 1.0 - smoothstep(0.84, 0.94, uv.y);',
    '',
    '  // Chest & ribcage subtle rise + expansion',
    '  float chestMask = gauss2d(uv, vec2(0.39, 0.70), vec2(0.16, 0.12)) * bottomLock;',
    '  float shoulderMask = gauss2d(uv, vec2(0.36, 0.61), vec2(0.15, 0.09)) * bottomLock;',
    '  // Subtle sympathetic neck/head float (keeps neck seamless with shoulders)',
    '  float headCouple = gauss2d(uv, vec2(0.45, 0.45), vec2(0.16, 0.14));',
    '',
    '  vec2 chestDir = uv - vec2(0.38, 0.72);',
    '  vec2 breathOffset = vec2(0.0);',
    '  // Pull sample downward -> visually lifts chest & shoulders upward on inhale',
    '  breathOffset.y += breath * (0.0095 * chestMask + 0.0064 * shoulderMask + 0.0020 * headCouple);',
    '  // Gentle radial chest expansion outward on inhale',
    '  breathOffset -= chestDir * (breath * 0.028 * chestMask);',
    '',
    '  // 2) GENTLE WIND IN HAIR (strictly periodic harmonics: 1x, 2x, 3x TAU)',
    '  // Zone A: Flowing ponytail (left of head, anchored smoothly before ear & above shoulder)',
    '  float ponyX = smoothstep(0.402, 0.330, uv.x);',
    '  float ponyY = smoothstep(0.32, 0.39, uv.y) * (1.0 - smoothstep(0.545, 0.595, uv.y));',
    '  float earProtect = 1.0 - gauss2d(uv, vec2(0.402, 0.455), vec2(0.026, 0.036));',
    '  float ponyMask = ponyX * ponyY * clamp(earProtect, 0.0, 1.0);',
    '  float tipBoost = 0.55 + 1.08 * smoothstep(0.36, 0.24, uv.x);',
    '',
    '  float w1 = sin(t - uv.y * 16.0 - uv.x * 12.0);',
    '  float w2 = sin(2.0 * t - uv.y * 28.0 + uv.x * 15.0) * 0.45;',
    '  float w3 = cos(3.0 * t - uv.x * 24.0) * 0.18;',
    '  vec2 ponyOffset = vec2(',
    '    (w1 * 0.0054 + w2 * 0.0026 + w3 * 0.0012),',
    '    (w1 * 0.0076 + w2 * 0.0034)',
    '  ) * ponyMask * tipBoost;',
    '',
    '  // Zone B: Loose wisps floating off front/right edge of cheek & jaw',
    '  float frontX = smoothstep(0.542, 0.562, uv.x) * (1.0 - smoothstep(0.595, 0.625, uv.x));',
    '  float frontY = smoothstep(0.415, 0.445, uv.y) * (1.0 - smoothstep(0.555, 0.585, uv.y));',
    '  float frontMask = frontX * frontY;',
    '  float fw = sin(t - uv.y * 22.0 + 1.1) + 0.4 * sin(2.0 * t - uv.y * 34.0);',
    '  vec2 frontOffset = vec2(fw * 0.0046, fw * 0.0024) * frontMask;',
    '',
    '  // Zone C: Top crown stray hairs',
    '  float crownMask = gauss2d(uv, vec2(0.46, 0.335), vec2(0.07, 0.024));',
    '  float cw = sin(t + uv.x * 26.0) + 0.35 * sin(2.0 * t - uv.x * 38.0);',
    '  vec2 crownOffset = vec2(cw * 0.0027, cw * 0.0029) * crownMask;',
    '',
    '  vec2 sampleUv = uv + breathOffset + ponyOffset + frontOffset + crownOffset;',
    '',
    '  // 3) NATURAL SUBTLE BLINK (pushes real upper eyelid & lashes down over the eyes)',
    '  float blink = blinkCurve(u_phase);',
    '  float mainEyeMask = ellipseMask(uv, vec2(0.496, 0.402), vec2(0.0175, 0.0088), 0.24);',
    '  float farEyeMask  = ellipseMask(uv, vec2(0.546, 0.408), vec2(0.0085, 0.0058), 0.15);',
    '',
    '  if (blink > 0.001) {',
    '    // Pull upper eyelid skin + lashes downward into eye opening',
    '    sampleUv.y -= blink * (0.0135 * mainEyeMask + 0.0085 * farEyeMask);',
    '    sampleUv.x -= blink * (0.0020 * mainEyeMask);',
    '  }',
    '',
    '  vec4 col = texture2D(u_tex, clamp(sampleUv, 0.001, 0.999));',
    '',
    '  // Subtle natural closed-lash crease shadow right along bottom of closed lid',
    '  if (blink > 0.01) {',
    '    float creaseMain = ellipseMask(uv, vec2(0.497, 0.4065), vec2(0.0155, 0.0024), 0.24);',
    '    float creaseFar  = ellipseMask(uv, vec2(0.546, 0.4105), vec2(0.0070, 0.0018), 0.15);',
    '    float crease = clamp(creaseMain + creaseFar, 0.0, 1.0) * smoothstep(0.35, 1.0, blink);',
    '    col.rgb = mix(col.rgb, col.rgb * vec3(0.42, 0.34, 0.30), crease * 0.65);',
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
  var ready = false;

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
    if (isVisible && ready) {
      var phase = manualPhase !== null
        ? manualPhase
        : (((now - startTime) % LOOP_DURATION_MS) / LOOP_DURATION_MS);
      renderFrame(phase);
    }
    requestAnimationFrame(tick);
  }

  function initTexture(imgEl) {
    canvas.width = imgEl.naturalWidth || 1024;
    canvas.height = imgEl.naturalHeight || 1024;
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
    requestAnimationFrame(tick);
  }

  // Pause rendering when hero is covered by lower sections (sticky curtain) to save GPU
  var heroEl = document.getElementById('hero');
  function updateVisibility() {
    var limit = heroEl ? heroEl.offsetHeight + 120 : 1200;
    isVisible = (window.scrollY || window.pageYOffset || 0) < limit;
  }
  window.addEventListener('scroll', updateVisibility, { passive: true });
  updateVisibility();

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
