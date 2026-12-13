import { MathUtils } from "three"
/* Texas Cemetery Brokers — interactive miniature, standalone distribution.
 * Public entry point is TCBGarden.mount(canvas, options), at the end of this file.
 * Coordinates use Z up. The models are explanatory, not surveyed plans.
 * No dependencies, network requests, global styles, or storage.
 */
const global = globalThis
  'use strict'
  let gardenGeometry, gardenLight
  const units = new Map()
  const shadeSize = 512

  // Static geometry stays on the graphics card. Only per-object transforms change.
  // Use the same orthographic projection and light direction as the CPU fallback.
  function gpuRenderer(gl) {
    const vs = `#version 300 es
 layout(location=0) in vec4 point;
 uniform vec4 placement[12];
 uniform vec4 angles;
 uniform vec3 lens;
 uniform bool lightPass;
 out vec3 position;
 flat out vec3 pigment;
 void main(){
   vec4 obj=placement[gl_InstanceID];
   vec3 p=point.xyz*obj.w+obj.xyz;
   position=p;
   int col=int(point.w);
   pigment=vec3(float(col&255),float((col>>8)&255),float((col>>16)&255))/255.;
   vec2 xy=vec2(dot(p.xy,angles.xy),dot(p.xy,vec2(-angles.y,angles.x)));
   float z=p.z-lens.z;
   vec3 camera=vec3(xy.x*lens.x,(z*angles.z+xy.y*angles.w)*lens.y,(xy.y*angles.z-z*angles.w)*.14);
   vec3 light=vec3((p.xy+vec2(.50625,.35)*p.z)*.2,-p.z*.2);
   gl_Position=vec4(lightPass?light:camera,1.);
 }`
    const fs = `#version 300 es
 precision highp float;
 precision highp sampler2DShadow;
 in vec3 position;
 flat in vec3 pigment;
 uniform sampler2DShadow occlusion;
 uniform vec4 angles;
 uniform bool lightPass;
 out vec4 color;
 float grain(vec3 p){
   vec3 f=fract(p*.1031);
   f+=dot(f,f.yzx+33.33);
   return fract((f.x+f.y)*f.z)-.5;
 }
 void main(){
   if(lightPass){color=vec4(1.);return;}
   vec3 n=normalize(cross(dFdx(position),dFdy(position)));
   vec3 sun=normalize(vec3(-.50625,-.35,1.));
   float ndl=abs(dot(n,sun));
   vec3 q=vec3(.5+(position.xy+vec2(.50625,.35)*position.z)*.1,.5-position.z*.1-.0014-.003*(1.-ndl));
   float lit=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     lit+=texture(occlusion,q+vec3(float(i),float(j),0.)*.00112);
   }
   lit/=9.;
   vec3 base=pigment*mix(vec3(.72,.755,.80),vec3(1.),lit);
   float g=grain(floor(position*180.));
   bool green=pigment.g>pigment.r+.03&&pigment.g>pigment.b+.025;
   if(green){
     base*=1.+.043*g;
     base+=vec3(.021,.026,.011)*smoothstep(.4,3.2,position.z);
   }else{
     base*=1.+.019*g;
     vec3 eye=vec3(angles.y*angles.z,-angles.x*angles.z,angles.w);
     float gloss=pow(max(0.,dot(n,normalize(sun+eye))),24.);
     base+=vec3(1.,.94,.79)*lit*gloss*(pigment.r>pigment.b+.15?.23:.052);
   }
   color=vec4(base,1.);
 }`
    let program,
      dummy,
      texture,
      fbo,
      locations,
      dirty = true,
      garden = null,
      unit = null
    const transforms = new Float32Array(48)
    function compile(type, code) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, code)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    function init() {
      program = gl.createProgram()
      compile(gl.VERTEX_SHADER, vs)
      compile(gl.FRAGMENT_SHADER, fs)
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(program))
      gl.useProgram(program)
      locations = {}
      for (const k of ['angles', 'placement[0]', 'lightPass', 'lens', 'occlusion'])
        locations[k] = gl.getUniformLocation(program, k)
      gl.uniform1i(locations.occlusion, 0)
      gl.enable(gl.DEPTH_TEST)
      gl.enableVertexAttribArray(0)
      dummy = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, dummy)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, 1, 1)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
      texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024)
      for (const [param, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
        [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
      ])
        gl.texParameteri(gl.TEXTURE_2D, param, value)
      fbo = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0)
      gl.drawBuffers([gl.NONE])
      gl.readBuffer(gl.NONE)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      dirty = true
      garden = null
      unit = null
    }
    function upload(old, mesh) {
      if (old?.mesh === mesh) return old
      const packed = new Float32Array((mesh.length / 10) * 12)
      for (let j = 0, k = 0; j < mesh.length; j += 10) {
        for (let a = j; a < j + 9; a += 3) {
          packed[k++] = mesh[a]
          packed[k++] = mesh[a + 1]
          packed[k++] = mesh[a + 2]
          packed[k++] = mesh[j + 9]
        }
      }
      const buf = old?.buf || gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, packed, gl.STATIC_DRAW)
      dirty = true
      return { buf, mesh, count: packed.length / 4 }
    }
    function batch(data, count) {
      if (!count || !data.count) return
      gl.bindBuffer(gl.ARRAY_BUFFER, data.buf)
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
      gl.uniform4fv(locations['placement[0]'], transforms, 0, 4 * count)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, data.count, count)
    }
    function draw(base, model, objects, yaw, el, xScale, yScale, center, mini) {
      if (!model || gl.isContextLost()) return
      garden = upload(garden, base)
      unit = upload(unit, model)
      gl.uniform4f(locations.angles, Math.cos(yaw), Math.sin(yaw), Math.cos(el), Math.sin(el))
      gl.uniform3f(locations.lens, xScale, yScale, center)
      function scene() {
        transforms.set([0, 0, 0, 1])
        batch(garden, 1)
        let count = 0
        for (const o of objects)
          if (o.k > 0.0001) {
            transforms.set([o.x, o.y, mini ? 0 : 0.154, o.k], count++ * 4)
          }
        batch(unit, count)
      }
      if (dirty) {
        gl.bindTexture(gl.TEXTURE_2D, dummy)
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
        gl.viewport(0, 0, 1024, 1024)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        gl.uniform1i(locations.lightPass, 1)
        scene()
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.bindTexture(gl.TEXTURE_2D, texture)
        dirty = false
      }
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform1i(locations.lightPass, 0)
      scene()
    }
    function destroy() {
      if (garden) gl.deleteBuffer(garden.buf)
      if (unit) gl.deleteBuffer(unit.buf)
      gl.deleteTexture(dummy)
      gl.deleteFramebuffer(fbo)
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    }
    init()
    return {
      draw,
      destroy,
      init,
      invalidate() {
        dirty = true
      },
    }
  }

  function sculpture(canvas, mini = false, animate = true, renderer = 'auto') {
    const attrs = {
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      depth: true,
      stencil: false,
    }
    let gl =
      !mini && renderer !== 'cpu' && global.WebGL2RenderingContext
        ? canvas.getContext('webgl2', attrs)
        : null
    if (!gl && !canvas.getContext('2d')) gl = canvas.getContext('webgl2', attrs)
    let gpu = null
    const still = !animate || matchMedia('(prefers-reduced-motion: reduce)').matches
    const ctx = gl ? null : canvas.getContext('2d'),
      PI = Math.PI,
      T = 2 * PI,
      C = Math.cos,
      S = Math.sin
    let seed = 41
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
      R = (l, h) => l + rand() * (h - l),
      pick = (a) => a[Math.floor(rand() * a.length)]
    let mesh = [],
      currentModel = null
    const pixelRatio = () => Math.min(2.5, Math.max(1, global.devicePixelRatio || 1))
    const metal = 0xb58c51,
      ivory = 0xf2eee2,
      cream = 0xe1d9c8,
      stone = 0xb4ac9e,
      sage = 0x789271,
      brass = 0x62482f,
      ever = 0x244f45,
      blue = 0x335762,
      slate = 0x485359
    function face(a, b, c, color) {
      let x = b[0] - a[0],
        y = b[1] - a[1],
        z = b[2] - a[2],
        u = c[0] - a[0],
        v = c[1] - a[1],
        w = c[2] - a[2]
      let nx = y * w - z * v,
        ny = z * u - x * w,
        nz = x * v - y * u,
        len = Math.sqrt(nx * nx + ny * ny + nz * nz)
      if (len < 0.0000001) return
      let sun = (-nx * 0.43 - ny * 0.3 + nz * 0.85) / len
      let k = 0.73 + 0.307 * Math.max(0, sun) + (0.04 * nz) / len
      if (color === metal) k += 0.16 * Math.pow(Math.abs(sun), 5)
      const r = Math.min(252, (color >> 16) * k),
        g = Math.min(252, ((color >> 8) & 255) * k),
        bl = Math.min(252, (color & 255) * k + 5)
      mesh.push(
        a[0],
        a[1],
        a[2],
        b[0],
        b[1],
        b[2],
        c[0],
        c[1],
        c[2],
        r | 0 | ((g | 0) << 8) | ((bl | 0) << 16),
      )
    }
    function quad(a, b, c, d, m) {
      face(a, b, c, m)
      face(c, d, a, m)
    }
    function bands(rows, m, cap = true) {
      let n = rows[0].length
      for (let i = 1; i < rows.length; i++) {
        let a = rows[i - 1],
          b = rows[i]
        for (let j = 0; j < n; j++) {
          let k = (j + 1) % n
          quad(a[j], a[k], b[k], b[j], m)
        }
      }
      let top = rows.at(-1)
      if (cap) for (let j = 1; j < n - 1; j++) face(top[0], top[j], top[j + 1], m)
    }
    function slab(m, x, y, z, w, d, h, r = 0.025) {
      r = Math.min(r, w * 0.49, d * 0.49)
      let e = Math.min(0.031, r * 0.56, h * 0.36)
      bands(
        (r
          ? [
              [0, 0],
              [h - e, 0],
              [h, e],
            ]
          : [
              [0, 0],
              [h, 0],
            ]
        ).map(([zz, cut]) => {
          let pts = []
          for (let i = 0; i < 4; i++)
            for (let j = 0; j <= (r ? 3 : 0); j++) {
              let a = ((i + j / 3) * PI) / 2
              pts.push([
                x + (i === 0 || i === 3 ? 1 : -1) * (w * 0.5 - r) + C(a) * (r - cut),
                y + (i < 2 ? 1 : -1) * (d * 0.5 - r) + S(a) * (r - cut),
                z + zz,
              ])
            }
          return pts
        }),
        m,
      )
    }
    function cylinder(m, x, y, z, r, h, r2 = r, n = 12) {
      bands(
        [
          [r, z],
          [r2, z + h],
        ].map(([s, t]) =>
          Array.from({ length: n }, (_, j) => [x + C((j * T) / n) * s, y + S((j * T) / n) * s, t]),
        ),
        m,
      )
    }
    function ball(m, x, y, z, r, h = r, n = 7) {
      bands(
        [
          [-1, 0],
          [-0.52, 0.86],
          [0.27, 1],
          [0.8, 0.66],
          [1, 0],
        ].map(([k, d]) =>
          Array.from({ length: n }, (_, j) => [
            x + r * d * C((j * T) / n),
            y + r * d * S((j * T) / n),
            z + h * k,
          ]),
        ),
        m,
        false,
      )
    }
    // Folded leaves and cupped, five-petal flowers share a warm brass heart.
    function leaf(x, y, z, a, r, lift, m) {
      const u = r * C(a),
        v = r * S(a),
        p = [x, y, z],
        q = [x + u, y + v, z + lift]
      const left = [x + 0.48 * u + 0.236 * v, y + 0.48 * v - 0.236 * u, z + 0.68 * lift + 0.04 * r]
      const right = [x + 0.48 * u - 0.236 * v, y + 0.48 * v + 0.236 * u, z + 0.68 * lift + 0.15 * r]
      quad(p, left, q, right, m)
    }
    function bloom(x, y, z, r, m = ivory) {
      for (let i = 0; i < 5; i++) {
        const a = (T * i) / 5 + 0.35,
          u = C(a) * r,
          v = S(a) * r
        const petal = (d, b, h) => [x + u * d - v * b, y + v * d + u * b, z + r * h]
        const p = petal(0, 0, 0),
          l = petal(0.62, -0.42, 0.21),
          q = petal(1, -0.21, 0.45),
          w = petal(0.96, 0.26, 0.39),
          f = petal(0.58, 0.39, 0.18)
        quad(p, l, q, w, m)
        face(p, w, f, m)
      }
      cylinder(0xd49b51, x, y, z, 0.23 * r, 0.35 * r, 0.16 * r, 7)
    }
    function badge(x, y, z, r) {
      cylinder(metal, x, y, z, r, 0.013, r, 40)
      cylinder(ever, x, y, z + 0.012, r * 0.9, 0.009, r * 0.9, 40)
      for (let j = 0; j < 5; j++) {
        let a = PI / 2 + (j * T) / 5
        let pt = (l, t, h) => [x + l * r * C(a + t), y + l * r * S(a + t), z + h]
        quad(
          pt(0, 0, 0.033),
          pt(0.32, -0.635, 0.025),
          pt(0.79, 0, 0.028),
          pt(0.32, 0.635, 0.025),
          metal,
        )
      }
    }
    // Layered foliage volumes, tapered curved limbs and silhouettes of individual leaves.
    function foliage(x, y, z, rx, ry, rz, palette, layers = 5, n = 10, rough = 0.11) {
      const rings = [],
        phase = R(0, T)
      for (let j = 0; j <= layers; j++) {
        let a = (PI * j) / layers,
          ring = []
        for (let i = 0; i < n; i++) {
          const theta = (T * i) / n + phase + 0.21 * (j % 2),
            rad = S(a) * (1 + R(-rough, rough))
          ring.push([
            x + rx * rad * C(theta),
            y + ry * rad * S(theta),
            z - rz * (C(a) + R(-rough, rough) * S(a)),
          ])
        }
        rings.push(ring)
      }
      for (let j = 0; j < layers; j++)
        for (let i = 0; i < n; i++) {
          const a = rings[j],
            b = rings[j + 1],
            u = (i + 1) % n
          const k = clampIndex((j / layers) * palette.length + R(-0.29, 0.32), palette.length)
          quad(a[i], a[u], b[u], b[i], palette[k])
        }
    }
    function clampIndex(x, n) {
      return Math.max(0, Math.min(n - 1, Math.floor(x)))
    }
    function limb(path) {
      bands(
        path.map(([x, y, z, r]) => {
          const ring = []
          for (let i = 0; i < 9; i++) ring.push([x + r * C((T * i) / 9), y + r * S((T * i) / 9), z])
          return ring
        }),
        0x735743,
      )
    }
    function oak(x, y, z) {
      limb([
        [x, y, z, 0.23],
        [x - 0.04, y, z + 0.26, 0.17],
        [x + 0.025, y, z + 0.71, 0.137],
        [x - 0.06, y + 0.04, z + 1.03, 0.115],
        [x + 0.03, y, z + 1.41, 0.093],
        [x - 0.11, y + 0.025, z + 1.94, 0.046],
        [x, y, z + 2.46, 0.014],
      ])
      const leaves = [0x294f3a, 0x436b44, 0x628451, 0x829e5e, 0x9db471]
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4,
          level = i / 12,
          d = (1 - level * 0.6) * R(0.88, 1.21)
        const X = x + d * C(a),
          Y = y + 0.78 * d * S(a),
          Z = z + 1.55 + level * 0.97 + R(-0.09, 0.09)
        limb([
          [x, y, z + 0.64 + level * 0.84, 0.086],
          [x + d * 0.36 * C(a - 0.22), y + 0.33 * d * S(a - 0.22), Z - 0.63, 0.065],
          [X * 0.76 + x * 0.24, Y * 0.76 + y * 0.24, Z - 0.43, 0.046],
          [X, Y, Z, 0.019],
        ])
        foliage(X, Y, Z, 0.49, 0.45, 0.39, leaves, 6, 11, 0.095)
        for (let j = 0; j < 4; j++) {
          const b = a + j * 1.58,
            p = X + 0.347 * C(b),
            q = Y + 0.32 * S(b),
            h = Z + R(-0.14, 0.24)
          foliage(p, q, h, 0.328, 0.303, 0.27, leaves, 5, 8, 0.105)
          // Each leaf cluster begins inside its parent crown.
          for (let k = 0; k < 10; k++) {
            const t = k * 2.4 + b,
              c = R(-0.55, 1.32),
              u = p + 0.257 * C(t) * C(c),
              v = q + 0.245 * S(t) * C(c),
              w = h + 0.222 * S(c)
            const m = leaves[clampIndex(2.5 + 1.56 * S(c) + R(-0.6, 0.55), 5)]
            for (let n = -1; n <= 1; n++)
              leaf(u, v, w, t + 0.67 * n, 0.155 * R(0.78, 1.2), 0.113 * S(c) + R(-0.02, 0.052), m)
          }
        }
      }
      // Offset upper crown so it reads as spreading live oak from above.
      for (let j = 0; j < 10; j++) {
        const a = j * 2.4,
          r = 0.188 * Math.sqrt(j),
          u = x + r * C(a),
          v = y + 0.81 * r * S(a),
          h = z + 2.593 - 0.49 * r * r + R(-0.08, 0.06)
        foliage(u, v, h, 0.335, 0.289, 0.267, leaves, 5, 8, 0.126)
        for (let k = 0; k < 12; k++) {
          const b = k * 2.4,
            d = Math.sqrt(k / 12)
          for (let l of [-0.49, 0.49])
            leaf(
              u + 0.282 * d * C(b),
              v + 0.247 * d * S(b),
              h + 0.247 * Math.sqrt(1 - d * d),
              b + l,
              0.119,
              0.053,
              leaves[k % 2 ? 3 : 4],
            )
        }
      }
    }
    function tree(x, y, h) {
      cylinder(0x634f3d, x, y, 0.12, 0.049, h * 0.6)
      const greens = [0x193f34, 0x285841, 0x35674b, 0x49805e, 0x679570]
      foliage(x, y, 0.15 + h * 0.516, 0.098 * h, 0.095 * h, 0.445 * h, greens, 12, 12, 0.042)
      for (let j = 0; j < 22; j++) {
        let t = j / 22,
          b = j * 2.4,
          r = h * 0.071 * (1 - t * t),
          w = h * (0.073 - 0.054 * t)
        foliage(
          x + r * C(b),
          y + r * S(b),
          0.15 + h * (0.22 + t * 0.7),
          w,
          w,
          h * (0.169 - 0.067 * t),
          greens,
          4,
          6,
          0.09,
        )
      }
    }
    // The entire landscape is shared between instances. Keep the central lawn free.
    if (!mini && !gardenGeometry) {
      slab(0x345849, 0, 0, -0.46, 7.13, 5.31, 0.18, 0.37)
      slab(metal, 0, 0, -0.333, 7.21, 5.38, 0.045, 0.39)
      slab(0xd6cdbd, 0, 0, -0.29, 7.24, 5.4, 0.32, 0.4)
      slab(ivory, 0, 0, -0.065, 7.255, 5.415, 0.115, 0.4)
      slab(0x94ad80, 0, 0, 0.03, 7.06, 5.24, 0.12, 0.34)
      // Alternating passes in the turf. The fine perimeter lip sits below the units.
      for (let i = -3; i <= 3; i++) {
        const x = 0.78 * i,
          z = 0.1515
        quad(
          [x - 0.195, -1.66, z],
          [x + 0.195, -1.66, z],
          [x + 0.195, 1.69, z],
          [x - 0.195, 1.69, z],
          0x90a97d,
        )
      }
      // Honed limestone walk, fine brass thresholds and low boxwood edging.
      // Staggered limestone pavers, border course and a Texas star mosaic.
      slab(0xb5aa94, 0, -2.06, 0.149, 6.72, 0.82, 0.027, 0.07)
      for (let i of [-1, 1]) {
        slab(cream, 0, -2.06 + i * 0.365, 0.175, 6.68, 0.074, 0.035, 0.012)
        slab(metal, 0, -2.06 + i * 0.321, 0.176, 6.66, 0.016, 0.033, 0)
        for (let j = 0; j < 4; j++) {
          const x = i * (0.773 + j * 0.73)
          slab(
            [0xe7decc, 0xe1d6c3, 0xece4d5, 0xe6decd][j],
            x,
            -2.06,
            0.175,
            0.718,
            0.618,
            0.036,
            0.014,
          )
          if (j === 3) slab(ever, x, -2.06, 0.211, 0.11, 0.11, 0.006, 0.025)
        }
      }
      slab(ivory, 0, -2.06, 0.175, 0.79, 0.62, 0.036, 0.012)
      badge(0, -2.06, 0.211, 0.261)
      for (let side of [-1, 1]) {
        slab(0x657c56, side * 3.03, 0.19, 0.15, 0.6, 3.32, 0.16, 0.21)
        slab(0x315f49, side * 3.03, 0.19, 0.23, 0.51, 3.21, 0.19, 0.19)
        for (let j = 0; j < 14; j++) {
          let y = -1.22 + 0.223 * j,
            x = side * 3.02 + R(-0.06, 0.06)
          ball(pick([0x4b7452, 0x557e60, 0x658763]), x, y, 0.365, 0.211, R(0.16, 0.24))
          if (j === 3 || j === 6 || j === 9) flowers(x - side * 0.12, y, 0.51, 0.132)
        }
        for (let y of [-1.31, 1.36]) {
          slab(stone, side * 3.04, y, 0.15, 0.51, 0.51, 0.24, 0.07)
          slab(ivory, side * 3.04, y, 0.39, 0.55, 0.55, 0.077, 0.063)
          cylinder(metal, side * 3.04, y, 0.465, 0.209, 0.042, 0.2, 16)
          foliage(
            side * 3.04,
            y,
            0.706,
            0.277,
            0.277,
            0.281,
            [0x285740, 0x356749, 0x497955, 0x668956, 0x7e9e62],
            7,
            12,
            0.04,
          )
        }
      }
      slab(0x3f6249, 0, 1.98, 0.15, 6.59, 0.63, 0.275, 0.21)
      for (let i = 0; i < 24; i++) {
        let x = -3.01 + i * 0.263
        ball(pick([0x50795a, 0x486948, 0x638758]), x, 1.97, 0.39, 0.24, 0.21)
        if (i % 3 === 1) flowers(x, 1.82, 0.505, 0.14)
      }
      tree(2.84, 1.94, 2.13)
      tree(2.14, 2.04, 2.75)
      tree(1.46, 1.98, 1.9)
      oak(-1.92, 1.77, 0.15)
      gardenGeometry = new Float32Array(mesh)
      mesh = []
    }
    if (gl) gpu = gpuRenderer(gl)
    const base = mini ? new Float32Array(0) : gardenGeometry
    function flowers(x, y, z, r) {
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4
        leaf(x, y, z - 0.061, a, r * 1.45, r * 0.8, j % 2 ? 0x597d49 : 0x345f43)
        if (j < 4)
          bloom(
            x + r * 0.81 * C(a),
            y + r * 0.81 * S(a),
            z + 0.019 * j,
            r * 0.686,
            [0xdc7963, ivory, 0xe79b82, 0xf7d7ae][j],
          )
      }
    }
    function plaque(x, y, z, w, d) {
      slab(stone, x, y, z, w, d, 0.039, 0.036)
      slab(ivory, x, y, z + 0.038, w - 0.015, d - 0.015, 0.046, 0.036)
      slab(metal, x, y, z + 0.084, w * 0.81, d * 0.66, 0.025, 0.027)
      slab(brass, x, y, z + 0.109, w * 0.74, d * 0.55, 0.005, 0.015)
      for (let a of [-1, 1])
        for (let b of [-1, 1]) ball(metal, x + a * w * 0.316, y + b * d * 0.18, z + 0.114, 0.012)
      for (let j of [-1, 0, 1])
        slab(metal, x, y + j * 0.038, z + 0.114, w * (j === 0 ? 0.43 : 0.28), 0.012, 0.005, 0)
    }
    function dedication(x, y, z, w, h) {
      slab(metal, x, y, z, w, 0.046, h, 0.014)
      slab(brass, x, y - 0.026, z + 0.018, w - 0.04, 0.024, h - 0.036, 0.01)
      for (let i of [-1, 1]) {
        ball(metal, x + i * (w * 0.5 - 0.066), y - 0.044, z + h * 0.5, 0.016)
        slab(
          metal,
          x,
          y - 0.04,
          z + h * (i > 0 ? 0.6 : 0.36),
          w * (i > 0 ? 0.51 : 0.33),
          0.009,
          0.013,
          0,
        )
      }
    }
    function urn(x, y, z, k) {
      for (let [f, h, r, r2] of [
        [0, 0.07, 0.14, 0.11],
        [0.07, 0.09, 0.11, 0.144],
        [0.16, 0.11, 0.144, 0.183],
        [0.27, 0.06, 0.183, 0.19],
        [0.33, 0.05, 0.19, 0.18],
        [0.38, 0.08, 0.18, 0.115],
        [0.46, 0.035, 0.135, 0.135],
        [0.495, 0.042, 0.11, 0.03],
      ])
        cylinder(f === 0 || f > 0.45 ? metal : 0x2e6158, x, y, z + k * f, k * r, k * h, k * r2, 32)
      cylinder(metal, x, y, z + 0.31 * k, 0.191 * k, 0.018 * k, 0.191 * k, 32)
      cylinder(metal, x, y, z + 0.11 * k, 0.124 * k, 0.012 * k, 0.128 * k, 32)
      ball(metal, x, y, z + 0.55 * k, 0.024 * k)
    }
    function bench(x, y, z) {
      for (let u of [-0.69, 0.69]) slab(stone, x + u, y, z, 0.29, 0.56, 0.58, 0.04)
      slab(ivory, x, y, z + 0.56, 2.1, 0.74, 0.17, 0.06)
      slab(cream, x, y, z + 0.483, 1.89, 0.62, 0.08, 0.025)
      for (let a of [-1, 1]) {
        slab(cream, x + a * 0.69, y, z, 0.413, 0.639, 0.09, 0.02)
        slab(metal, x + a * 0.69, y, z + 0.428, 0.32, 0.575, 0.043, 0.013)
      }
      dedication(x, y - 0.373, z + 0.575, 0.67, 0.132)
      bloom(x + 0.66, y, z + 0.735, 0.115, 0xd79280)
    }
    function ground(x, y, z, w, d, paired) {
      slab(metal, x, y, z, w, d, 0.106, 0.115)
      slab(ivory, x, y, z + 0.1, w - 0.08, d - 0.08, 0.065, 0.084)
      slab(0x7e9a6d, x, y, z + 0.16, w - 0.19, d - 0.19, 0.04, 0.08)
      if (paired) for (let a of [-1, 1]) plaque(x + a * 0.2, y + 0.7, z + 0.195, 0.37, 0.36)
      else plaque(x, y + 0.7, z + 0.195, 0.7, 0.35)
      // A single laid sprig with paired leaves and a coral blossom.
      const point = (t) => [x - 0.18 + t * 0.33, y - 0.74 + t * 0.59, z + 0.206 + t * 0.013]
      const p = point(0),
        q = point(1)
      quad(p, [p[0] + 0.018, p[1], p[2]], q, [q[0] - 0.018, q[1], q[2]], ever)
      for (let j = 0; j < 6; j++)
        leaf(
          ...point(0.18 + j * 0.116),
          j % 2 ? 0.09 : 2.02,
          0.169 - j * 0.007,
          0.025,
          j % 2 ? 0x365b40 : 0x507046,
        )
      bloom(...point(1), 0.12, 0xdf7867)
      bloom(x + 0.02, y - 0.234, z + 0.24, 0.085, ivory)
    }
    function chapel() {
      slab(stone, 0, 0, 0, 3.56, 2.5, 0.12, 0.09)
      slab(ivory, 0, 0.05, 0.12, 3.33, 2.25, 0.11, 0.06)
      slab(cream, 0, 0.32, 0.22, 2.74, 1.29, 1.69, 0.04)
      // Dressed stone courses and inset side panels.
      for (let a of [-1, 1]) {
        slab(stone, a * 1.365, 0.32, 0.42, 0.052, 0.96, 1.25, 0.015)
        slab(ivory, a * 1.394, 0.32, 0.474, 0.027, 0.86, 1.146, 0.01)
        for (let z of [0.32, 1.72]) slab(ivory, a * 1.36, 0.32, z, 0.119, 1.33, 0.089)
      }
      slab(ever, 0, -0.34, 0.23, 0.95, 0.13, 1.54, 0)
      for (let x of [-1.24, -0.67, 0.67, 1.24]) {
        cylinder(ivory, x, -0.77, 0.22, 0.126, 1.69, 0.11)
        for (let z of [0.22, 1.78]) slab(cream, x, -0.77, z, 0.32, 0.32, 0.13)
        for (let z of [0.348, 1.715]) cylinder(ivory, x, -0.77, z, 0.15, 0.067, 0.15, 18)
        cylinder(metal, x, -0.77, 1.674, 0.119, 0.042, 0.119, 18)
      }
      for (let x of [-0.24, 0.24]) {
        slab(0x487565, x, -0.418, 0.39, 0.365, 0.04, 1.24, 0)
        ball(metal, x * 0.35, -0.46, 0.9, 0.047)
      }
      slab(ivory, 0, 0.02, 1.88, 3.36, 2.16, 0.21)
      slab(stone, 0, 0.02, 2.035, 3.42, 2.18, 0.05)
      for (let x of [-0.24, 0.24]) {
        for (let h of [0.53, 1.02]) slab(metal, x, -0.443, h, 0.273, 0.018, 0.393, 0)
        for (let h of [0.55, 1.04]) slab(ever, x, -0.457, h, 0.24, 0.015, 0.353, 0)
      }
      slab(metal, 0, 0.02, 2.08, 3.51, 2.22, 0.062)
      bands(
        [
          [
            [-1.81, -1.16, 2.14],
            [1.81, -1.16, 2.14],
            [1.81, 1.2, 2.14],
            [-1.81, 1.2, 2.14],
          ],
          [
            [-0.95, 0.01, 2.73],
            [0.95, 0.01, 2.73],
            [0.95, 0.04, 2.73],
            [-0.95, 0.04, 2.73],
          ],
        ],
        ever,
      )
      // Folded copper roof seams and a capped ridge.
      for (let i = -3; i <= 3; i++)
        for (let a of [-1, 1]) {
          const x = i * 0.283,
            y = a < 0 ? -1.16 : 1.2,
            edge = a < 0 ? 0.01 : 0.04
          quad(
            [x - 0.014, y, 2.149],
            [x + 0.014, y, 2.149],
            [x + 0.014, edge, 2.74],
            [x - 0.014, edge, 2.74],
            0x507565,
          )
        }
      slab(0x507565, 0, 0.025, 2.705, 2.01, 0.13, 0.083, 0.037)
      for (let side of [-1, 1]) {
        const x = side * 1.81,
          u = side * 0.95
        for (let edge of [-1.16, 1.2]) {
          const y = edge < 0 ? 0.01 : 0.04
          quad(
            [x - 0.021, edge, 2.147],
            [x + 0.021, edge, 2.147],
            [u + 0.021, y, 2.74],
            [u - 0.021, y, 2.74],
            0x557965,
          )
        }
      }
      slab(metal, 0, -1.068, 1.907, 1.1, 0.052, 0.094, 0.01)
    }
    function posy(x, y, z, k) {
      for (let j = 0; j < 6; j++) {
        let a = j * 2.4,
          r = k * (0.24 + 0.085 * j),
          u = x + r * C(a),
          v = y + r * S(a),
          b = z + k * (1.2 - 0.08 * j)
        cylinder(ever, u, v, z, k * 0.042, b - z, 0.018, 6)
        ball(j % 2 ? 0x40705a : 0x718962, u, v, b - k * 0.27, k * 0.42, k * 0.29)
        bloom(u, v, b, k * 0.46, [0xdc8977, 0xeac8a6, ivory][j % 3])
      }
    }
    function unit(type, variant, cut) {
      let double = variant === 1
      if (type === 'plot' || type === 'lawn') {
        const top = cut ? (double ? 1.45 : 0.82) : 0
        posy(-0.32, cut ? 0.36 : 1.03, top + 0.204, 0.142)

        if (cut) {
          let s = type === 'lawn' ? 0xb3afa0 : 0x90735c
          slab(s, 0, 0.07, 0, 1.22, 1.9, double ? 1.45 : 0.82, 0.04)
          for (let j = 0; j < (double ? 2 : 1); j++) {
            slab(0x474239, 0, -0.895, 0.1 + j * 0.632, 1.02, 0.06, 0.57, 0)
            slab(0xc0b49f, 0, -0.945, 0.16 + j * 0.632, 0.81, 0.16, 0.38, 0.07)
            slab(metal, 0, -0.963, 0.43 + j * 0.632, 0.85, 0.17, 0.048, 0.01)
            slab(cream, 0, -0.961, 0.48 + j * 0.632, 0.77, 0.172, 0.065, 0.017)
            for (let a of [-1, 1])
              slab(brass, a * 0.239, -1.032, 0.291 + j * 0.632, 0.141, 0.048, 0.036, 0.014)
          }
          ground(0, 0.07, double ? 1.45 : 0.82, 1.3, 2.12, double)
        } else {
          ground(0, 0, 0, 1.16, 2.55, double)
          if (type === 'lawn') slab(stone, 0, -0.07, 0.193, 0.7, 0.32, 0.06, 0.035)
        }
      } else if (type === 'crypt' || type === 'niche') {
        const n = type === 'niche',
          w = n ? 1.13 : 2.32
        slab(stone, 0, 0, 0, w + 0.14, 1.22, 0.16)
        slab(cream, 0, 0, 0.16, w, 1.04, n ? 1.16 : 1.31)
        slab(ivory, 0, 0, n ? 1.32 : 1.47, w + 0.09, 1.14, 0.13)
        slab(metal, 0, 0, n ? 1.3 : 1.45, w + 0.052, 1.085, 0.033)
        posy(w * 0.29, 0.09, n ? 1.45 : 1.6, n ? 0.136 : 0.205)
        if (n) {
          slab(metal, 0, -0.53, 0.211, w - 0.096, 0.064, 1.055, 0.024)
          slab(0x143934, 0, -0.56, 0.25, w - 0.165, 0.06, 0.965, 0)
          slab(ivory, 0, -0.688, 0.159, 1.06, 0.43, 0.092, 0.02)
          if (double) {
            urn(-0.21, -0.64, 0.32, 1.12)
            urn(0.21, -0.64, 0.32, 1.12)
          } else urn(0, -0.64, 0.31, 1.4)
          slab(metal, 0, -0.68, 0.24, 0.88, 0.355, 0.074, 0.027)
        } else {
          let side = variant === 2
          for (let k = 0; k < (side ? 2 : 1); k++) {
            let x = side ? (k ? -0.55 : 0.55) : 0
            slab(metal, x, -0.535, 0.22, side ? 1.06 : 2.16, 0.06, 1.18, 0)
            slab(0xeee9df, x, -0.577, 0.27, side ? 0.98 : 2.08, 0.06, 1.08, 0)
            for (let z of double ? [0.6, 0.99] : [0.76])
              dedication(x, -0.626, z, side ? 0.65 : 1.04, 0.25)
            for (let a of [-1, 1])
              for (let b of [-1, 1])
                ball(metal, x + a * (side ? 0.38 : 0.9), -0.623, 0.8 + b * 0.41, 0.045)
          }
        }
      } else if (type === 'urn') {
        posy(-0.43, -0.02, 0.18, 0.13)
        posy(0.39, -0.4, 0.18, 0.1)
        slab(cream, 0, 0, 0, 1.35, 1.38, 0.13, 0.17)
        slab(sage, 0, 0, 0.122, 1.22, 1.24, 0.06, 0.15)
        plaque(0, -0.27, 0.18, 0.81, 0.32)
        if (double) {
          urn(-0.23, 0.23, 0.18, 1.1)
          urn(0.23, 0.23, 0.18, 1.1)
        } else urn(0, 0.23, 0.18, 1.24)
      } else if (type === 'unknown') {
        cylinder(metal, 0, 0, 0, 0.51, 0.08, 0.51, 32)
        cylinder(ivory, 0, 0, 0.079, 0.46, 0.045, 0.46, 32)
        for (let i = 0; i < 5; i++) leaf(0, 0, 0.132, (i * T) / 5, 0.418, 0.057, ever)
        bloom(0, 0, 0.176, 0.31, 0xe37e69)
      } else if (type === 'estate') {
        slab(ivory, 0, 0, 0, 4.5, 2.56, 0.13, 0.12)
        slab(sage, 0, 0, 0.13, 4.26, 2.35, 0.085, 0.07)
        for (let x of [-2.02, 2.02]) slab(cream, x, 0, 0.21, 0.19, 2.37, 0.41)
        slab(cream, 0, 1.12, 0.21, 4.18, 0.22, 0.49)
        slab(ivory, 0, 1.12, 0.697, 4.28, 0.283, 0.084)
        for (let a of [-1, 1]) {
          slab(ivory, 2.02 * a, 0, 0.615, 0.25, 2.42, 0.078)
          slab(stone, 2.02 * a, -1.06, 0.21, 0.31, 0.324, 0.57)
          slab(ivory, 2.02 * a, -1.06, 0.77, 0.38, 0.39, 0.09)
          cylinder(metal, 2.02 * a, -1.06, 0.86, 0.09, 0.056, 0.067)
        }
        bench(0, 0.54, 0.23)
        for (let a of [-1, 1]) {
          for (let x of [0.36, 1.08]) plaque(a * x, -0.53, 0.21, 0.58, 0.43)
          tree(a * 1.68, 0.8, 1.65)
          posy(a * 1.7, -0.56, 0.36, 0.22)
        }
        for (let a of [-1, 1]) for (let j of [-0.6, 0.61]) ball(ever, a * 1.69, j, 0.29, 0.19)
      } else if (type === 'private') {
        chapel()
        for (let x of [-1.4, 1.4]) posy(x, -1, 0.22, 0.18)
      } else if (type === 'memorial') {
        if (variant === 0) {
          slab(stone, 0, 0, 0, 2.19, 1.39, 0.12, 0.15)
          slab(sage, 0, 0, 0.114, 2.11, 1.31, 0.06, 0.14)
          bench(0, 0, 0.17)
          posy(-0.79, -0.4, 0.17, 0.19)
          posy(0.58, 0, 0.906, 0.16)
        }
        if (variant === 1) {
          slab(stone, 0, 0, 0, 1.15, 1.1, 0.16)
          slab(cream, 0, 0, 0.16, 0.8, 0.78, 1.02)
          slab(ivory, 0, 0, 1.18, 1, 1, 0.16)
          slab(cream, 0, 0, 0.16, 0.94, 0.93, 0.117)
          slab(metal, 0, 0, 1.119, 0.864, 0.866, 0.061)
          dedication(0, -0.408, 0.58, 0.567, 0.218)
          urn(0, 0, 1.34, 1.32)
        }
        if (variant === 2) {
          foliage(
            0,
            0,
            0.27,
            0.917,
            0.82,
            0.787,
            [0x746e61, 0x897e6d, 0x998f80, 0xada18e, 0xc3b69f],
            7,
            12,
            0.115,
          )
          dedication(0, -0.846, 0.325, 0.73, 0.268)
          posy(-0.56, -0.616, 0.025, 0.19)
        }
        if (variant === 3) {
          cylinder(stone, 0, 0, 0, 1.09, 0.16, 1.09, 36)
          cylinder(ivory, 0, 0, 0.152, 1.109, 0.062, 1.109, 36)
          cylinder(metal, 0, 0, 0.278, 0.51, 0.032, 0.51, 32)
          cylinder(cream, 0, 0, 0.307, 0.461, 0.025, 0.461, 32)
          badge(0, 0, 0.333, 0.286)
          cylinder(sage, 0, 0, 0.21, 0.98, 0.07)
          for (let j = 0; j < 14; j++)
            bloom(
              0.75 * C((T * j) / 14),
              0.75 * S((T * j) / 14),
              0.29,
              0.15,
              j % 2 ? ivory : 0xdf8773,
            )
        }
      }
    }
    let center = 0.84,
      span = 9.75,
      rise = 8.45
    let yaw = -0.55,
      el = 0.68,
      zoom = 1,
      items = [],
      shadow = gl ? null : new Float32Array(shadeSize * shadeSize)
    function raster(m, w, h, depth, pix) {
      const a = C(yaw),
        b = S(yaw),
        c = C(el),
        d = S(el),
        f = Math.min(w / span, h / rise) * zoom
      let X = pix ? a * f : 51.2,
        Y = pix ? b * f : 0,
        Z = pix ? 0 : 25.92,
        A = pix ? b * d * f : 0,
        B = pix ? -a * d * f : 51.2,
        D = pix ? -c * f : 17.92,
        E = pix ? b * c : 0,
        F = pix ? -a * c : 0,
        G = pix ? d : 1,
        H = h * 0.5 + (pix ? center * c * f : 0)
      for (let i = 0; i < m.length; i += 10) {
        let x = m[i],
          y = m[i + 1],
          z = m[i + 2],
          x0 = w * 0.5 + x * X + y * Y + z * Z,
          y0 = H + x * A + y * B + z * D,
          z0 = x * E + y * F + z * G
        x = m[i + 3] - x
        y = m[i + 4] - y
        z = m[i + 5] - z
        let u = x * X + y * Y + z * Z,
          v = x * A + y * B + z * D,
          l = x * E + y * F + z * G
        x = m[i + 6] - m[i]
        y = m[i + 7] - m[i + 1]
        z = m[i + 8] - m[i + 2]
        let r = x * X + y * Y + z * Z,
          s = x * A + y * B + z * D,
          t = x * E + y * F + z * G
        let det = u * s - v * r
        if (Math.abs(det) < 0.002) continue
        // Walk horizontal spans instead of scanning every triangle's bounding box.
        // Large thin triangles in the paths and plinth otherwise waste millions of tests.
        let x1 = x0 + u,
          y1 = y0 + v,
          x2 = x0 + r,
          y2 = y0 + s
        const dzdx = (l * s - t * v) / det,
          dzdy = (u * t - r * l) / det,
          origin = z0 - dzdx * x0 - dzdy * y0
        if (y0 > y1) {
          let tmp = y0
          y0 = y1
          y1 = tmp
          tmp = x0
          x0 = x1
          x1 = tmp
        }
        if (y1 > y2) {
          let tmp = y1
          y1 = y2
          y2 = tmp
          tmp = x1
          x1 = x2
          x2 = tmp
        }
        if (y0 > y1) {
          let tmp = y0
          y0 = y1
          y1 = tmp
          tmp = x0
          x0 = x1
          x1 = tmp
        }
        const top = Math.max(0, Math.ceil(y0)),
          bottom = Math.min(h, Math.ceil(y2))
        if (top >= bottom) continue
        const m02 = (x2 - x0) / (y2 - y0),
          m01 = (x1 - x0) / (y1 - y0),
          m12 = (x2 - x1) / (y2 - y1)
        const rgb = m[i + 9] | 0xff000000
        for (let row = top; row < bottom; row++) {
          const lo = x0 + (row - y0) * m02,
            hi = row < y1 ? x0 + (row - y0) * m01 : x1 + (row - y1) * m12
          const left = Math.max(0, Math.ceil(Math.min(lo, hi) - 0.00001)),
            right = Math.min(w - 1, Math.floor(Math.max(lo, hi) + 0.00001))
          let q = origin + row * dzdy + left * dzdx,
            p = row * w + left,
            end = row * w + right
          for (; p <= end; p++, q += dzdx)
            if (q > depth[p]) {
              depth[p] = q
              if (pix) pix[p] = rgb
            }
        }
      }
    }
    // Reuse buffers while dragging. Cache the background at the current angle
    // so adding an adjacent plot only rasterizes the foreground mesh.
    let frame,
      px,
      dep,
      cachedDepth,
      cachedColor,
      lastView = '',
      settle = 0,
      paintedWidth,
      paintedHeight
    function draw(fast = false) {
      let cw = canvas.clientWidth,
        ch = canvas.clientHeight
      if (dead || !cw || !ch || !canvas.isConnected) return
      paintedWidth = cw
      paintedHeight = ch
      const ratio = gl
        ? Math.min(
            Math.max(1.25, pixelRatio()),
            3200 / Math.max(cw, ch),
            Math.sqrt(5400000 / (cw * ch)),
          )
        : Math.min(
            Math.max(1.6, pixelRatio()),
            2400 / Math.max(cw, ch),
            Math.sqrt(3150000 / (cw * ch)),
          )
      let w = Math.max(1, Math.round(cw * ratio)),
        h = Math.max(1, Math.round(ch * ratio))
      if (gl) {
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w
          canvas.height = h
        }
        const f = Math.min(w / span, h / rise)
        gpu.draw(base, currentModel, assembly, yaw, el, (2 * f) / w, (2 * f) / h, center, mini)
        return
      }
      if (!frame || frame.width !== w || frame.height !== h) {
        canvas.width = w
        canvas.height = h
        frame = ctx.createImageData(w, h)
        px = new Uint32Array(frame.data.buffer)
        dep = new Float32Array(w * h)
      }
      const key = [w, h, yaw, el, span, rise, center].join(',')
      if (key === lastView) {
        dep.set(cachedDepth)
        px.set(cachedColor)
      } else {
        dep.fill(-100)
        px.fill(0)
        raster(base, w, h, dep, px)
        if (!mini && !drag && (!fast || !lastView)) {
          if (!cachedDepth || cachedDepth.length !== w * h) {
            cachedDepth = new Float32Array(w * h)
            cachedColor = new Uint32Array(w * h)
          }
          cachedDepth.set(dep)
          cachedColor.set(px)
          lastView = key
        }
      }
      raster(items, w, h, dep, px)
      const a = C(yaw),
        b = S(yaw),
        c = C(el),
        d = S(el),
        f = Math.min(w / span, h / rise)
      const dx = (51.2 * a) / f,
        dy = (51.2 * b) / f,
        row = 3 * w
      for (let y = 0, p = 0; y < h; y++) {
        const v = (h / 2 - y) / f + center * c
        const sx = 256 - 51.2 * b * v * d + 25.92 * v * c - w * 0.5 * dx
        const sy = 256 + 51.2 * a * v * d + 17.92 * v * c - w * 0.5 * dy
        for (let x = 0; x < w; x++, p++) {
          const col = px[p]
          if (!col) continue
          const q = dep[p],
            z = v * c + q * d + 0.052
          const j =
            ((sx + x * dx + q * (51.2 * b * c + 25.92 * d) + 0.5) | 0) +
            512 * ((sy + x * dy + q * (-51.2 * a * c + 17.92 * d) + 0.5) | 0)
          let mul = 1
          if (fast) mul -= shadow[j] > z ? 0.202 : 0
          else {
            const n =
              (shadow[j] > z) +
              (shadow[j - 1] > z) +
              (shadow[j + 1] > z) +
              (shadow[j + 512] > z) +
              (shadow[j - 512] > z)
            mul -= 0.047 * n
            const up = dep[p - row] - q,
              left = dep[p - 3] - q,
              right = dep[p + 3] - q,
              down = dep[p + row] - q
            mul -=
              0.051 *
              ((up > 0.045 && up < 0.48) +
                (left > 0.045 && left < 0.48) +
                (right > 0.045 && right < 0.48) +
                (down > 0.045 && down < 0.48))
            const r = col & 255,
              g = (col >> 8) & 255,
              b = (col >> 16) & 255
            const grain = (Math.imul(p ^ (p >>> 11), 0x43ab7a91) >>> 20) / 4096 - 0.5
            mul *= g > r + 6 && g > b + 9 ? 0.984 + 0.049 * grain : 0.989 + 0.018 * grain
          }
          px[p] =
            ((col & 255) * mul) |
            ((((col >> 8) & 255) * mul) << 8) |
            ((((col >> 16) & 255) * (0.84 * mul + 0.16)) << 16) |
            0xff000000
        }
      }
      ctx.putImageData(frame, 0, 0)
      clearTimeout(settle)
      if (fast) settle = setTimeout(() => draw(false), 105)
    }
    const clamp = MathUtils.clamp
    let camera,
      assembly = [],
      motion,
      angle,
      resizeTimer,
      first = true,
      pose = '',
      last = '',
      drag,
      dead = false
    function stop() {
      canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onlostpointercapture =
        canvas.onkeydown =
        canvas.ondblclick =
          null
      if (gl) {
        canvas.removeEventListener('webglcontextlost', lost)
        canvas.removeEventListener('webglcontextrestored', restored)
        gpu.destroy()
      } else ctx.clearRect(0, 0, canvas.width, canvas.height)
      global.removeEventListener?.('resize', rescale)
      clearTimeout(settle)
      dead = true
      cancelAnimationFrame(motion)
      cancelAnimationFrame(angle)
      clearTimeout(resizeTimer)
      resize.disconnect()
    }
    function lost(e) {
      e.preventDefault()
    }
    function restored() {
      gpu.init()
      draw()
    }
    function rescale() {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => draw(), 55)
    }
    if (gl) {
      canvas.addEventListener('webglcontextlost', lost)
      canvas.addEventListener('webglcontextrestored', restored)
    }
    global.addEventListener?.('resize', rescale)
    const resize = new ResizeObserver(() => {
      if (canvas.clientWidth === paintedWidth && canvas.clientHeight === paintedHeight) return
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        if (!dead) draw()
      }, 75)
    })
    resize.observe(canvas)
    function orbit(a, e, duration = 520) {
      cancelAnimationFrame(angle)
      const from = yaw,
        start = performance.now(),
        delta = Math.atan2(S(a - yaw), C(a - yaw)),
        before = el
      function tick(now) {
        if (dead || !canvas.isConnected) return
        const t = still ? 1 : clamp((now - start) / duration, 0, 1),
          f = 1 - (1 - t) ** 3
        yaw = MathUtils.lerp(from, from + delta, f)
        el = MathUtils.lerp(before, e, f)
        draw(t < 1)
        angle = t < 1 ? requestAnimationFrame(tick) : 0
      }
      angle = requestAnimationFrame(tick)
    }
    if (!mini) {
      canvas.onpointerdown = (e) => {
        cancelAnimationFrame(angle)
        angle = 0
        canvas.setPointerCapture(e.pointerId)
        drag = [e.clientX, e.clientY, yaw, el]
      }
      canvas.onpointermove = (e) => {
        if (!drag) return
        yaw = drag[2] + ((drag[0] - e.clientX) * 5) / canvas.clientWidth
        el = clamp(drag[3] + (e.clientY - drag[1]) * 0.008, 0.12, 1.52)
        cancelAnimationFrame(angle)
        angle = requestAnimationFrame(() => {
          angle = 0
          draw(true)
        })
      }
      canvas.onlostpointercapture = () => {
        drag = null
        cancelAnimationFrame(angle)
        angle = 0
        draw()
      }
      canvas.onkeydown = (e) => {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          orbit(
            yaw + ({ ArrowLeft: -0.55, ArrowRight: 0.55 }[e.key] || 0),
            clamp(el + ({ ArrowUp: 0.28, ArrowDown: -0.28 }[e.key] || 0), 0.12, 1.5),
          )
        }
        if (e.key === 'Home') orbit(...camera)
      }
      canvas.ondblclick = () => orbit(...camera)
    }
    function set(type, variant, count, cut, layout) {
      const id = [type, variant, count, cut, layout].join('/')
      if (id === last) return
      last = id
      cancelAnimationFrame(motion)
      let newPose = type + cut
      const changed = pose !== newPose
      pose = newPose
      const [a, e] = cut
        ? [-0.29, 0.36]
        : {
            plot: [-0.66, 0.78],
            crypt: [-0.43, 0.37],
            niche: [-0.32, 0.31],
            estate: [-0.49, 0.62],
            private: [-0.48, 0.39],
            memorial: [-0.53, 0.46],
            urn: [-0.51, 0.56],
          }[type] || [-0.57, 0.62]
      camera = [a, mini ? e : Math.max(0.41, e)]
      if (first || (still && changed)) {
        yaw = a
        el = camera[1]
      }
      mesh = []
      seed = 143
      const n = Math.min(count, 12),
        [w, h] = {
          plot: cut ? [1.3, 2.12] : [1.16, 2.55],
          lawn: cut ? [1.3, 2.12] : [1.16, 2.55],
          crypt: [2.46, 1.32],
          niche: [1.27, 1.52],
          urn: [1.35, 1.38],
          estate: [4.5, 2.56],
          private: [3.62, 2.5],
          memorial: [2.26, 2.24],
        }[type] || [1, 1]
      let cols =
        layout === 1 ? Math.ceil(n / 2) : n <= 4 ? n : Math.ceil(Math.sqrt(((n * h) / w) * 1.6))
      cols = Math.min(n, cols)
      let rows = Math.ceil(n / cols),
        gap = layout === 2 ? 0.74 : 0.12
      let size = mini
        ? 1
        : Math.min(
            type === 'niche'
              ? 1.44
              : type === 'urn'
                ? 1.53
                : type === 'memorial'
                  ? 1.27
                  : type === 'unknown'
                    ? 1.6
                    : 1.1,
            5.12 / (cols * (w + gap) - gap),
            2.88 / (rows * (h + gap) - gap),
          )
      // One mesh per configuration. All copies share the same local coordinates.
      const cacheKey = [type, variant, cut].join('/')
      if (!units.has(cacheKey)) {
        unit(type, variant, cut)
        units.set(cacheKey, new Float32Array(mesh))
      }
      const model = units.get(cacheKey)
      mesh = model
      currentModel = model
      const dest = []
      for (let j = 0; j < n; j++) {
        const row = Math.floor(j / cols)
        let x = ((j % cols) - (Math.min(n - row * cols, cols) - 1) / 2) * (w + gap) * size
        let y = mini ? 0 : -0.15 + ((rows - 1) / 2 - row) * (h + gap) * size
        dest.push({ x, y, k: size })
      }
      if (mini) {
        let extent = 0,
          top = 0,
          bot = 0
        for (let j = 0; j < mesh.length; j += 10)
          for (let k = j; k < j + 9; k += 3) {
            let x = mesh[k],
              y = mesh[k + 1],
              z = mesh[k + 2]
            extent = Math.max(extent, Math.hypot(x, y) * 2)
            top = Math.max(top, z)
            bot = Math.min(bot, z)
          }
        center = (top + bot) / 2
        span = rise = Math.max(extent, (top - bot) * C(e) + extent * S(e)) * 1.03
      }
      const prev = assembly
      const length = model.length * Math.max(n, prev.length)
      if (!gl && items.length !== length) items = new Float32Array(length)
      if (!gl && !mini && !gardenLight) {
        gardenLight = new Float32Array(shadeSize * shadeSize).fill(-100)
        raster(base, shadeSize, shadeSize, gardenLight, null)
      }
      const start = performance.now()
      function build(now) {
        if (dead || !canvas.isConnected) return
        const t = still || mini || first ? 1 : clamp((now - start) / 390, 0, 1)
        assembly = []
        for (let j = 0; j < Math.max(prev.length, n); j++) {
          const to = dest[j] || { ...prev[j], k: 0 },
            from = prev[j] || { ...to, k: 0 }
          const f = 1 - (1 - t) ** 3,
            k = from.k + (to.k - from.k) * f,
            x = from.x + (to.x - from.x) * f,
            y = from.y + (to.y - from.y) * f
          if (j < n || t < 1) assembly.push({ x, y, k })
          if (gl) continue
          const offset = j * model.length
          if (k < 0.001) {
            items.fill(0, offset, offset + model.length)
            continue
          }
          for (let i = 0; i < model.length; i += 10) {
            for (let m = i; m < i + 9; m += 3) {
              items[offset + m] = model[m] * k + x
              items[offset + m + 1] = model[m + 1] * k + y
              items[offset + m + 2] = model[m + 2] * k + (mini ? 0 : 0.154)
            }
            items[offset + i + 9] = model[i + 9]
          }
        }
        if (gl) gpu.invalidate()
        else {
          if (mini) shadow.fill(-100)
          else shadow.set(gardenLight)
          raster(items, shadeSize, shadeSize, shadow, null)
        }
        if (!angle) draw(t < 1)
        if (t < 1) motion = requestAnimationFrame(build)
      }
      if (first || still || mini) build(start)
      else motion = requestAnimationFrame(build)
      if (changed && !still && !first) orbit(...camera, 400)
      first = false
    }
    return {
      set,
      stop,
      renderer: gl ? 'webgl2' : 'canvas2d',
      reset: () => orbit(...camera),
      turn: (on) => orbit(camera[0] + (on ? 0.86 : 0), camera[1], 650),
    }
  }
  // Public interface. A type change resets its configuration. Quantity and arrangement persist.
  const types = Object.freeze({
    plot: ['single', 'double'],
    lawn: ['single', 'double'],
    crypt: ['single', 'tandem', 'side-by-side'],
    niche: ['single', 'double'],
    urn: ['single', 'double'],
    estate: ['standard'],
    private: ['standard'],
    memorial: ['bench', 'pedestal', 'boulder', 'garden'],
    unknown: ['standard'],
  })
  Object.values(types).forEach(Object.freeze)
  const layouts = ['together', 'two-rows', 'separate']
  const instances = new WeakMap()
  function mount(canvas, options = {}) {
    if (!canvas || canvas.tagName !== 'CANVAS' || !canvas.isConnected)
      throw new TypeError('Mount on a connected canvas element.')
    if (instances.has(canvas))
      throw new Error('Call destroy() before mounting the same canvas again.')
    const { mini = false, animate = true, renderer = 'auto', ...initial } = options
    let state = { type: 'plot', variant: 'single', count: 1, layout: 'together', cutaway: 'auto' },
      disposed = false,
      engine
    const previousTouch = canvas.style.touchAction
    function validate(patch) {
      const merged = { ...state, ...patch }
      const { type, count, layout, cutaway } = merged
      if (!Object.hasOwn(types, type)) throw new RangeError('Unknown property type: ' + type)
      if (type !== state.type && !Object.hasOwn(patch, 'variant')) merged.variant = types[type][0]
      if (!types[type].includes(merged.variant)) throw new RangeError('Invalid variant for ' + type)
      if (!Number.isSafeInteger(count) || count < 1)
        throw new RangeError('count must be a positive integer')
      if (!layouts.includes(layout)) throw new RangeError('Unknown layout')
      if (!['auto', true, false].includes(cutaway))
        throw new RangeError('cutaway must be auto, true or false')
      return merged
    }
    function update(patch = {}) {
      if (disposed) throw new Error('The model has been destroyed')
      const next = validate(patch)
      const { type, variant, count, layout, cutaway } = next
      const cut =
        (type === 'plot' || type === 'lawn') &&
        (cutaway === 'auto' ? type === 'lawn' || variant === 'double' : cutaway)
      engine.set(
        type,
        types[type].indexOf(variant),
        mini ? 1 : Math.min(count, 12),
        cut,
        layouts.indexOf(layout),
      )
      state = next
      return getState()
    }
    function getState() {
      return { ...state, shown: mini ? 1 : Math.min(state.count, 12) }
    }
    function destroy() {
      if (disposed) return
      disposed = true
      engine.stop()
      engine = null
      instances.delete(canvas)
      canvas.style.touchAction = previousTouch
    }
    validate(initial)
    canvas.style.touchAction = mini ? previousTouch : 'pan-y'
    engine = sculpture(canvas, mini, animate, renderer)
    const api = {
      renderer: engine.renderer,
      update,
      getState,
      destroy,
      reset: () => engine?.reset(),
      turn: (on) => engine?.turn(Boolean(on)),
    }
    instances.set(canvas, api)
    update(initial)
    return api
  }
  export { mount, types }


