// The hero garden: a field of leaf blades swaying in a shader-driven wind,
// with the shared lettuce growing in the middle. The cursor is a breeze.
// Loaded lazily by HeroGarden, so three.js never sits in the main bundle.
import {
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  DoubleSide,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

const COLORS = {
  loam: new Color("#2B2118"),
  stem: new Color("#24361A"),
  leaf: new Color("#47702A"),
  rib: new Color("#C9DB8A"),
  heart: new Color("#EEF4D6"),
};

// Small seeded random, so the field (and the poster) look the same every load.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WIND = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPointer;
  uniform float uBreeze;
  uniform float uGust;

  // Sway at a world position; bend is 0 at the root and 1 at the tip.
  vec3 sway(vec3 world, float bend, float reach) {
    float w = sin(uTime * 1.1 + world.x * 0.55 + world.z * 0.35) * 0.55
            + sin(uTime * 1.9 + world.x * 1.6 - world.z * 0.8) * 0.25;
    w *= 1.0 + uGust * 1.6;
    world.x += w * 0.22 * bend * reach;
    world.z += w * 0.08 * bend * reach;

    vec2 away = world.xz - uPointer.xz;
    float d = length(away);
    float push = smoothstep(1.8, 0.0, d) * uBreeze;
    world.xz += (away / max(d, 0.001)) * push * 0.55 * bend * reach;
    world.y -= push * 0.22 * bend * reach;
    return world;
  }
`;

const FOG = /* glsl */ `
  uniform vec3 uFog;
  uniform vec2 uFogRange;
  varying float vDepth;
  vec3 fogged(vec3 c) {
    return mix(c, uFog, smoothstep(uFogRange.x, uFogRange.y, vDepth));
  }
`;

function makeBlades(count, random, uniforms) {
  const base = new PlaneGeometry(0.07, 1, 1, 6);
  base.translate(0, 0.5, 0); // root at y = 0

  const geo = new InstancedBufferGeometry();
  geo.index = base.index;
  geo.attributes.position = base.attributes.position;
  geo.attributes.uv = base.attributes.uv;

  const offset = new Float32Array(count * 3);
  const height = new Float32Array(count);
  const angle = new Float32Array(count);
  const shade = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const z = -9 + Math.pow(random(), 0.7) * 12; // denser toward the camera
    const spread = 7 + (3 - z) * 0.55;
    const x = (random() * 2 - 1) * spread;
    offset.set([x, 0, z], i * 3);
    height[i] = 0.22 + random() * 0.32 + random() * random() * 0.3;
    angle[i] = random() * Math.PI;
    shade[i] = random();
  }
  geo.setAttribute("aOffset", new InstancedBufferAttribute(offset, 3));
  geo.setAttribute("aHeight", new InstancedBufferAttribute(height, 1));
  geo.setAttribute("aAngle", new InstancedBufferAttribute(angle, 1));
  geo.setAttribute("aShade", new InstancedBufferAttribute(shade, 1));
  geo.instanceCount = count;

  const mat = new ShaderMaterial({
    uniforms,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      ${WIND}
      attribute vec3 aOffset;
      attribute float aHeight;
      attribute float aAngle;
      attribute float aShade;
      varying float vT;
      varying float vShade;
      varying float vDepth;
      uniform vec3 uCenter;
      uniform float uGrowth;
      uniform float uHeadScale;
      uniform float uFieldZ;
      void main() {
        vec3 p = position;
        float t = p.y;
        vec3 root = aOffset + vec3(0.0, 0.0, uFieldZ);
        // The grass is cut short around the lettuce, and along a row in front
        // of it toward the viewer, so the head stands clear.
        vec2 rel = root.xz - uCenter.xz;
        float d = rel.y > 0.0 ? abs(rel.x) : length(rel);
        float h = aHeight * mix(0.3, 1.0, smoothstep(0.9, 1.9, d / (uGrowth * uHeadScale)));
        p.x *= 1.0 - t * 0.9;        // taper to a point
        p.y *= h;
        float c = cos(aAngle), s = sin(aAngle);
        p = vec3(p.x * c, p.y, p.x * s);
        vec3 world = sway(p + root, t * t, h);
        vT = t;
        vShade = aShade;
        vec4 mv = viewMatrix * vec4(world, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${FOG}
      uniform vec3 uStem;
      uniform vec3 uLeaf;
      uniform vec3 uRib;
      varying float vT;
      varying float vShade;
      void main() {
        vec3 c = mix(uStem, uLeaf, smoothstep(0.0, 0.7, vT) * (0.55 + vShade * 0.45));
        c = mix(c, uRib, smoothstep(0.6, 1.0, vT) * vShade * 0.55);
        c *= 0.55 + 0.45 * smoothstep(0.0, 0.35, vT); // shadow at the roots
        gl_FragColor = vec4(fogged(c), 1.0);
      }
    `,
  });
  return new Mesh(geo, mat);
}

// The shared lettuce: a rosette of ruffled leaves, outer ones splayed and
// dark, inner ones upright and pale. uGrowth scales the whole head.
function makeLettuce(random, uniforms) {
  const base = new PlaneGeometry(1, 1, 14, 18);
  base.translate(0.5, 0.5, 0); // uv-aligned: x across, y along the leaf

  const leaves = [];
  const rings = [
    { n: 7, tilt: 0.42, len: 1.35, wide: 0.95, tone: 0.0 },
    { n: 6, tilt: 0.72, len: 1.15, wide: 0.85, tone: 0.35 },
    { n: 5, tilt: 1.0, len: 0.9, wide: 0.75, tone: 0.65 },
    { n: 4, tilt: 1.22, len: 0.62, wide: 0.62, tone: 0.9 },
  ];
  rings.forEach((r, ri) => {
    for (let i = 0; i < r.n; i++) {
      leaves.push({
        angle: (i / r.n) * Math.PI * 2 + ri * 0.55 + random() * 0.25,
        tilt: r.tilt + (random() - 0.5) * 0.12,
        len: r.len * (0.9 + random() * 0.2),
        wide: r.wide,
        tone: r.tone,
        seed: random() * 10,
      });
    }
  });

  const count = leaves.length;
  const geo = new InstancedBufferGeometry();
  geo.index = base.index;
  geo.attributes.position = base.attributes.position;
  geo.attributes.uv = base.attributes.uv;
  const attr = (key, size) =>
    new InstancedBufferAttribute(Float32Array.from(leaves.flatMap((l) => l[key])), size);
  geo.setAttribute("aAngle", attr("angle", 1));
  geo.setAttribute("aTilt", attr("tilt", 1));
  geo.setAttribute("aLen", attr("len", 1));
  geo.setAttribute("aWide", attr("wide", 1));
  geo.setAttribute("aTone", attr("tone", 1));
  geo.setAttribute("aSeed", attr("seed", 1));
  geo.instanceCount = count;

  const mat = new ShaderMaterial({
    uniforms,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      ${WIND}
      uniform float uGrowth;
      uniform float uPulse;
      uniform float uHeadScale;
      uniform vec3 uCenter;
      attribute float aAngle;
      attribute float aTilt;
      attribute float aLen;
      attribute float aWide;
      attribute float aTone;
      attribute float aSeed;
      varying vec2 vUv;
      varying float vTone;
      varying float vDepth;
      varying float vLight;

      float halfWidth(float v) { return pow(sin(3.14159 * clamp(v, 0.0, 1.0)), 0.75) * 0.5; }

      void main() {
        float u = position.x - 0.5;   // across, -0.5..0.5
        float v = position.y;         // along, 0..1
        float w = halfWidth(v) * aWide;
        float x = u * 2.0 * w * aLen;
        float edge = abs(u) * 2.0;

        // Leaf rises at aTilt, then droops toward the tip.
        float tilt = aTilt - v * v * (0.9 - aTone * 0.6);
        float along = v * aLen;
        vec3 p = vec3(x, sin(tilt) * along, cos(tilt) * along);
        p.y += x * x * 1.4;                                   // cupped
        float ruffle = sin(x * 26.0 + v * 11.0 + aSeed + uTime * 0.7) * 0.07;
        p.y += ruffle * smoothstep(0.35, 1.0, edge) * v;      // frilly edges
        p.z += 0.05;                                          // leave room for the heart

        float c = cos(aAngle), s = sin(aAngle);
        p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);

        float g = uGrowth * uHeadScale * (1.0 + uPulse * 0.06 * sin(v * 3.0 + uTime * 9.0));
        vec3 world = uCenter + p * g;
        world = sway(world, v * v * 0.35, aLen * g);

        vUv = vec2(u, v);
        vTone = aTone;
        vLight = 0.72 + 0.3 * sin(tilt) + (1.0 - edge) * 0.08;
        vec4 mv = viewMatrix * vec4(world, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${FOG}
      uniform vec3 uStem;
      uniform vec3 uLeaf;
      uniform vec3 uRib;
      uniform vec3 uHeart;
      uniform float uPulse;
      varying vec2 vUv;
      varying float vTone;
      varying float vLight;
      void main() {
        float edge = abs(vUv.x) * 2.0;
        vec3 c = mix(mix(uLeaf, uRib, 0.25), uRib, vTone * 0.85);
        c = mix(c, uLeaf, smoothstep(0.5, 1.0, edge) * (1.0 - vTone) * 0.7);
        c = mix(c, uHeart, (1.0 - smoothstep(0.0, 0.09, edge)) * 0.55);  // midrib
        c = mix(c, uHeart, smoothstep(0.7, 1.0, vTone) * 0.35);
        c *= mix(0.6, 1.0, smoothstep(0.0, 0.3, vUv.y)) * vLight;
        c += uRib * uPulse * 0.18;
        gl_FragColor = vec4(fogged(c), 1.0);
      }
    `,
  });
  return new Mesh(geo, mat);
}

/**
 * Starts the garden on a canvas. Returns controls; call destroy() to free
 * every GPU resource and listener.
 * @param {HTMLCanvasElement} canvas
 * @param {{ growth?: number, still?: boolean, onFirstFrame?: () => void, onLost?: () => void }} opts
 */
export function createGarden(canvas, opts = {}) {
  const random = rng(20260512);
  const narrow = () => canvas.clientWidth < 768;

  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
    preserveDrawingBuffer: !!opts.still,
  });
  renderer.setClearColor(COLORS.loam, 1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 40);

  const uniforms = {
    uTime: { value: 0 },
    uPointer: { value: new Vector3(99, 0, 99) },
    uBreeze: { value: 0 },
    uGust: { value: 0 },
    uFog: { value: COLORS.loam },
    uFogRange: { value: new Vector2(7, 14.5) },
    uStem: { value: COLORS.stem },
    uLeaf: { value: COLORS.leaf },
    uRib: { value: COLORS.rib },
    uHeart: { value: COLORS.heart },
    uGrowth: { value: opts.growth ?? 0.7 },
    uPulse: { value: 0 },
    uHeadScale: { value: 1.8 },
    uFieldZ: { value: 0 },
    uCenter: { value: new Vector3(2.6, 0, 0.4) },
  };

  const blades = makeBlades(narrow() ? 3500 : 9000, random, uniforms);
  const lettuce = makeLettuce(random, uniforms);
  scene.add(blades, lettuce);

  // Layout: on wide screens the lettuce sits to the right of the headline;
  // on narrow ones it moves to the middle and the camera pulls back.
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow() ? 1.25 : 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // The camera sits low and looks slightly up, so the horizon falls in
    // the lower part of the hero and the text has open soil above it.
    if (narrow()) {
      // Tall and narrow: stand further back and look up more, so the
      // horizon drops below the buttons.
      camera.position.set(0, 1.1, 14);
      camera.lookAt(0, 3.1, 0);
      uniforms.uFogRange.value.set(13, 21);
      uniforms.uFieldZ.value = 6; // bring the field up to the camera
      uniforms.uCenter.value.set(-0.1, 0, 3.5);
      uniforms.uHeadScale.value = 0.95;
    } else {
      camera.position.set(0, 1.15, 8);
      camera.lookAt(0, 1.75, 0);
      uniforms.uFogRange.value.set(7, 14.5);
      uniforms.uHeadScale.value = 1.8;
      uniforms.uFieldZ.value = 0;
      uniforms.uCenter.value.set(Math.min(1.1 * camera.aspect, 3.2), 0, -0.6);
    }
    camera.updateProjectionMatrix();
  }
  resize();

  // Pointer → a point on the ground; the breeze follows it smoothly.
  const raycaster = new Raycaster();
  const ground = new Plane(new Vector3(0, 1, 0), 0);
  const ndc = new Vector2();
  const target = new Vector3(99, 0, 99);
  const hit = new Vector3();
  let breezeTarget = 0;
  let lastMove = 0;
  function onPointer(e) {
    const r = canvas.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) {
      breezeTarget = 0;
      return;
    }
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    // Aim at the ground; above the horizon, aim at the far edge of the field.
    if (!raycaster.ray.intersectPlane(ground, hit)) {
      hit.copy(raycaster.ray.direction).multiplyScalar(12).add(raycaster.ray.origin);
      hit.y = 0;
    }
    target.copy(hit);
    breezeTarget = 1;
    lastMove = performance.now();
  }
  const onLeave = () => (breezeTarget = 0);

  let raf = 0;
  let running = false;
  let first = true;
  let last = performance.now();
  let t = 0;
  let frames = 0;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;
    uniforms.uTime.value = t;
    const p = uniforms.uPointer.value;
    if (p.x > 50) p.copy(target);
    p.lerp(target, 1 - Math.pow(0.002, dt));
    // The breeze settles a second after the cursor stops.
    const want = now - lastMove > 1200 ? 0 : breezeTarget;
    uniforms.uBreeze.value += (want - uniforms.uBreeze.value) * (1 - Math.pow(0.05, dt));
    uniforms.uGust.value *= Math.pow(0.25, dt);
    uniforms.uPulse.value *= Math.pow(0.2, dt);
    renderer.render(scene, camera);
    frames++;
    if (first) {
      first = false;
      opts.onFirstFrame?.();
    }
    if (running) raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running || opts.still) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  const ro = new ResizeObserver(() => {
    resize();
    if (!running) renderer.render(scene, camera);
  });
  ro.observe(canvas);

  const onLost = (e) => {
    e.preventDefault();
    stop();
    opts.onLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  if (opts.still) {
    uniforms.uTime.value = 2.4;
    renderer.render(scene, camera);
    opts.onFirstFrame?.();
  } else {
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
  }

  return {
    start,
    stop,
    get frames() {
      return frames;
    },
    setGrowth(g) {
      uniforms.uGrowth.value = g;
    },
    // A watering anywhere on the page: a gust through the field and the
    // lettuce brightens and shivers.
    water() {
      uniforms.uGust.value = 1;
      uniforms.uPulse.value = 1;
      if (!running) renderer.render(scene, camera);
    },
    destroy() {
      stop();
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      for (const m of [blades, lettuce]) {
        m.geometry.dispose();
        m.material.dispose();
      }
      renderer.dispose();
    },
  };
}
