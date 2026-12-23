import { QUAD, STEP, FORCE, RESOLVE, CAUSTIC_V, CAUSTIC_F, BLUR, GLASS } from './shaders.js';

export const BLOCK = { w: 960, h: 600, ox: 40, oy: 34, wall: 13 };
const M = 0.36 / 960;                        // el bloque "mide" 36 cm de ancho
const G = 9.81, H = 0.005, SIGMA_RHO = 7.28e-5, NU = 5e-6, DRAG = 1.25;

export class Water {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', desynchronized: false });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('Hace falta WebGL2 con texturas de punto flotante.');
    gl.getExtension('OES_texture_float_linear');
    this.quality = 2;
    this.src = []; this.accel = [0, 0]; this.fly = []; this.later = [];
    this.time = 0; this.mix = 1; this.front = [206, 206]; this.lastTouch = 0;
    this.u = {};                             // uniformes "vivos" que escribe la app
    this.P = {
      step: this.program(QUAD, STEP), force: this.program(QUAD, FORCE), resolve: this.program(QUAD, RESOLVE),
      caustic: this.program(CAUSTIC_V, CAUSTIC_F), blur: this.program(QUAD, BLUR), glass: this.program(QUAD, GLASS),
    };
    this.quad = this.vao(new Float32Array([-1, -1, 3, -1, -1, 3]));
    this.grid(384);
    this.cover = [this.image(), this.image()]; this.bed = [this.image(), this.image()];
    this.ui = [this.image(), this.image()]; this.timeTex = this.image(); this.lyrTex = this.image(); this.soft = []; this.tile = [0, 0];
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  vao(data, index) {
    const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); }
    gl.bindVertexArray(null); return v;
  }
  target(w, h, ifmt, filter, wrap) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, ifmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w, h };
  }
  drop_(o) { if (o) { this.gl.deleteTexture(o.t); this.gl.deleteFramebuffer(o.f); } }
  grid(nx) {
    const gl = this.gl, wu = BLOCK.w - 2 * BLOCK.wall, hu = BLOCK.h - 2 * BLOCK.wall, ny = Math.round(nx * hu / wu);
    for (const k of ['A', 'Bf', 'R', 'C', 'C2']) this.drop_(this[k]);
    this.nx = nx; this.ny = ny; this.size = [wu * M, hu * M]; this.sizeU = [wu, hu]; this.dx = this.size[0] / nx;
    this.A = this.target(nx, ny, gl.RG32F, gl.NEAREST, gl.MIRRORED_REPEAT); this.Bf = this.target(nx, ny, gl.RG32F, gl.NEAREST, gl.MIRRORED_REPEAT);
    this.R = this.target(nx, ny, gl.RGBA16F, gl.LINEAR, gl.CLAMP_TO_EDGE);
    for (const k of ['C', 'C2']) this[k] = this.target(wu, hu, gl.RGBA16F, gl.LINEAR, gl.CLAMP_TO_EDGE);
    const w2 = 8 * G * H / this.dx ** 2 + 64 * SIGMA_RHO * H / this.dx ** 4;
    this.dtMax = 0.86 * 2 / Math.sqrt(w2);   // límite de estabilidad del esquema explícito
    const mx = nx, my = ny, v = new Float32Array((mx + 1) * (my + 1) * 2), ix = new Uint32Array(mx * my * 6);
    let k = 0;
    for (let j = 0; j <= my; j++) for (let i = 0; i <= mx; i++) { v[k++] = i / mx; v[k++] = j / my; }
    k = 0;
    for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) { const a = j * (mx + 1) + i, b = a + mx + 1; ix.set([a, a + 1, b, b, a + 1, b + 1], k); k += 6; }
    this.mesh = this.vao(v, ix); this.meshN = ix.length;
  }
  image() {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  upload(tex, src, premult) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!premult);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  }
  setUi(c) { this.upload(this.ui[1], c, true); }
  recover(c) { this.upload(this.cover[1], c); this.lastTouch = this.time; }   // misma tapa, mejor resolución
  setLyrics(c) { this.upload(this.lyrTex, c, true); }
  setTime(c) { this.upload(this.timeTex, c, true); }
  /* Tema nuevo: lo actual pasa a ser la capa A y el frente descubre la capa B. */
  turn(cover, bed, ui, hasTile, animate = true) {
    for (const k of ['cover', 'bed', 'ui']) this[k].reverse();
    this.tile = [this.tile[1], hasTile ? 1 : 0];
    this.upload(this.cover[1], cover); this.upload(this.bed[1], bed); this.setUi(ui);
    this.mix = animate ? 0 : 1;
    if (animate) this.splash(this.front[0], this.front[1], 1.6, .15, false);
  }

  /* ---- perturbaciones (coordenadas del bloque) ---- */
  imp(x, y, r, s) { if (this.src.length < 192) this.src.push([(x - BLOCK.wall) * M, (y - BLOCK.wall) * M, r, s]); this.lastTouch = this.time; }
  splash(x, y, size = 1, force = 1, jets = true) {
    this.imp(x, y, .0048 + .0030 * size, (.17 + .29 * force));
    if (jets && force > .62) {               // el chorro de rebote suelta gotitas que vuelven a caer
      const n = 1 + Math.round(force * 2.4 * Math.random() + force);
      for (let i = 0; i < n && this.fly.length < 12; i++) {
        const a = Math.random() * 6.283, v = 40 + 130 * Math.random();
        this.fly.push({ x, y, z: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 260 + 300 * Math.random() * force, r: 1.8 + 2.6 * Math.random(), wait: .03 + Math.random() * .05 });
      }
    }
  }
  /* Gota de lluvia: entra repartida en varios cuadros, así la superficie cede en vez de saltar. */
  drip(x, y, size, s) { if (this.soft.length < 24) this.soft.push({ x, y, r: .0052 + .0034 * size, s, n: 0 }); this.lastTouch = this.time; }
  wake(x0, y0, x1, y1, dt) {
    const L = Math.hypot(x1 - x0, y1 - y0); if (L < .3) return;
    const sp = Math.min(1, L / Math.max(dt, .004) / 1500), n = Math.min(24, Math.ceil(L / 5)), s = Math.min(.07, .0046 * L / n) * (.45 + .85 * sp);
    for (let i = 1; i <= n; i++) this.imp(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, .0066, s);
  }
  slosh(dvx, dvy) { const k = M * .9, c = v => Math.max(-.22, Math.min(.22, v * k)); this.accel[0] += c(dvx); this.accel[1] += c(dvy); this.lastTouch = this.time; }

  resize(w, h, pxu) { if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } this.pxu = pxu; }

  frame(dt) {
    const gl = this.gl, P = this.P; dt = Math.min(dt, 1 / 24); this.time += dt;
    if (this.mix < 1) this.mix = Math.min(1, this.mix + dt / 1.5);
    const SOFT = [.10, .22, .28, .22, .12, .06];
    for (const d of this.soft) this.imp(d.x, d.y, d.r * (1 + .05 * d.n), d.s * SOFT[d.n++]);
    this.soft = this.soft.filter(d => d.n < SOFT.length);
    for (const f of this.fly) {
      if (f.wait > 0) { f.wait -= dt; continue; }
      f.x += f.vx * dt; f.y += f.vy * dt; f.vz -= 1900 * dt; f.z += f.vz * dt;
      if (f.z <= 0 && f.vz < 0) { f.dead = true; this.imp(f.x, f.y, .0036 + f.r * .00022, .035 + f.r * .008); }
    }
    this.fly = this.fly.filter(f => !f.dead && f.x > 20 && f.y > 20 && f.x < 940 && f.y < 580);

    gl.disable(gl.BLEND); gl.bindVertexArray(this.quad); gl.viewport(0, 0, this.nx, this.ny); gl.activeTexture(gl.TEXTURE0);
    const pass = (to, from) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    if (this.src.length || this.accel[0] || this.accel[1]) {
      gl.useProgram(P.force.p); gl.uniform1i(P.force.u.uS, 0); gl.uniform2fv(P.force.u.uSize, this.size); gl.uniform1f(P.force.u.uH, H);
      gl.uniform2fv(P.force.u.uA, this.accel); let first = true;
      while (this.src.length || first) {
        const s = this.src.splice(0, 32); if (s.length) gl.uniform4fv(P.force.u.uSrc, s.flat()); gl.uniform1i(P.force.u.uN, s.length);
        if (!first) gl.uniform2f(P.force.u.uA, 0, 0);
        pass(this.Bf, this.A);[this.A, this.Bf] = [this.Bf, this.A]; first = false;
      }
      this.accel = [0, 0];
    }
    const n = Math.ceil(dt / this.dtMax), sdt = dt / n, u = P.step.u;
    gl.useProgram(P.step.p); gl.uniform1i(u.uS, 0); gl.uniform2f(u.uPx, 1 / this.nx, 1 / this.ny); gl.uniform1f(u.uGH, G * H); gl.uniform1f(u.uB, SIGMA_RHO * H);
    gl.uniform1f(u.uNu, NU); gl.uniform1f(u.uK, DRAG); gl.uniform1f(u.uDt, sdt); gl.uniform1f(u.uDx, this.dx);
    for (let i = 0; i < n; i++) { pass(this.Bf, this.A);[this.A, this.Bf] = [this.Bf, this.A]; }
    this.steps = n;
    gl.useProgram(P.resolve.p); gl.uniform1i(P.resolve.u.uS, 0); gl.uniform2f(P.resolve.u.uPx, 1 / this.nx, 1 / this.ny); gl.uniform1f(P.resolve.u.uDx, this.dx); gl.uniform1f(P.resolve.u.uT, this.time); gl.uniform1f(P.resolve.u.uAmb, this.amb || 0);
    pass(this.R, this.A);

    const c = P.caustic; gl.useProgram(c.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this.C.f); gl.viewport(0, 0, this.C.w, this.C.h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(this.mesh);
    gl.bindTexture(gl.TEXTURE_2D, this.R.t); gl.uniform1i(c.u.uR, 0); gl.uniform2fv(c.u.uSizeU, this.sizeU); gl.uniform1f(c.u.uDepth, 210);
    const rays = this.quality > 1 ? [[1.315, 1, 0, 0], [1.333, 0, 1, 0], [1.352, 0, 0, 1]] : [[1.333, 1, 1, 1]];
    for (const [ior, r, g, b] of rays) { gl.uniform1f(c.u.uIor, ior); gl.uniform3f(c.u.uCh, r, g, b); gl.drawElements(gl.TRIANGLES, this.meshN, gl.UNSIGNED_INT, 0); }
    gl.disable(gl.BLEND); gl.useProgram(P.blur.p); gl.uniform1i(P.blur.u.uS, 0); gl.bindVertexArray(this.quad);
    for (const r of [1.1]) { gl.uniform2f(P.blur.u.uD, r / this.C.w, 0); pass(this.C2, this.C); gl.uniform2f(P.blur.u.uD, 0, r / this.C.h); pass(this.C, this.C2); }

    const g = P.glass, U = g.u; gl.useProgram(g.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(this.quad);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    [['uR', this.R.t], ['uC', this.C.t], ['uCovA', this.cover[0]], ['uCovB', this.cover[1]], ['uBedA', this.bed[0]], ['uBedB', this.bed[1]], ['uUiA', this.ui[0]], ['uUiB', this.ui[1]], ['uTime', this.timeTex], ['uLyr', this.lyrTex]]
      .forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[k], i); });
    gl.uniform2f(U.uRes, this.canvas.width, this.canvas.height); gl.uniform1f(U.uPxU, this.pxu); gl.uniform2f(U.uOrg, BLOCK.ox, BLOCK.oy); gl.uniform2f(U.uTex, this.nx, this.ny);
    gl.uniform1f(U.uT, this.time); gl.uniform1f(U.uMix, this.mix); gl.uniform2fv(U.uFront, this.front); gl.uniform1f(U.uTileA, this.tile[0]); gl.uniform1f(U.uTileB, this.tile[1]);
    gl.uniform1i(U.uQ, this.quality);
    const live = this.fly.filter(f => f.wait <= 0); gl.uniform1i(U.uFlyN, live.length); if (live.length) gl.uniform4fv(U.uFly, live.flatMap(f => [f.x, f.y, f.z, f.r]));
    for (const k in this.u) { const v = this.u[k], l = U[k]; if (l == null) continue; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length > 4) gl.uniform1fv(l, v); else gl[`uniform${v.length}fv`](l, v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
