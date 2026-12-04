/**
 * The hero photograph as a live scene, drawn on the graphics card: a camera
 * that flies into the picture, drifting cloud and mist, and moving water.
 * Two canvases so the title can sit between the sky and the land. If WebGL or
 * motion is unavailable, the still SVG layers underneath stay visible.
 */
import { daytime } from "./daytime";
import { farRidge, nearRidge } from "../lib/heroRidge";

const VERTEX = `attribute vec2 corner; varying vec2 screen;
void main() { screen = vec2(corner.x * .5 + .5, .5 - corner.y * .5); gl_Position = vec4(corner, 0., 1.); }`;

const COMMON = `
precision highp float;
varying vec2 screen;
uniform sampler2D back;
uniform vec2 view, look;
uniform float time, dive, stars;
uniform vec3 tint, lift;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) { return noise(p) * .55 + noise(p * 2.1) * .3 + noise(p * 4.3) * .15; }

// Where a screen point lands on a layer that has grown by "grow" and shifted.
vec2 layer(float grow, vec2 shift, float depth) {
  vec2 p = .5 + (screen - .5) * view;
  vec2 focus = vec2(.54, .55);
  return focus + (p - focus - shift - look * depth) / (1.02 + dive * grow);
}
`;

const SKY = `${COMMON}
void main() {
  // Same camera as the mountains, so the skyline can never separate.
  vec2 q = layer(.66, vec2(0.), .007);
  // clouds drift, fading to nothing well above the ridges
  float high = smoothstep(.42, .2, q.y);
  vec2 drift = vec2(cloud(q * vec2(3., 7.) + vec2(time * .035, 0.)), cloud(q * vec2(4., 8.) - vec2(time * .028, 3.))) - .5;
  vec3 c = texture2D(back, q + drift * .018 * high).rgb;
  float wisp = smoothstep(.45, .85, cloud(q * vec2(2.4, 6.) + vec2(time * .022, 0.)));
  c += vec3(.07, .09, .09) * wisp * high;
  c = c * .92 * tint + lift;
  // stars, only after dark and only high up
  vec2 cell = floor(q * vec2(220., 150.));
  float star = step(.991, hash(cell)) * smoothstep(.35, .05, length(fract(q * vec2(220., 150.)) - .5));
  c += star * stars * smoothstep(.45, .2, q.y) * (.45 + .35 * sin(time * 1.7 + hash(cell + 3.) * 40.));
  gl_FragColor = vec4(c, 1.);
}`;

const LAND = `${COMMON}
uniform sampler2D farMask, nearMask, hill, tree;

vec4 over(vec4 under, vec3 colour, float alpha) {
  return vec4(colour * alpha, alpha) + under * (1. - alpha);
}
vec4 mist(vec4 under, float y, float height, float speed, float strength) {
  float band = exp(-pow((screen.y - y) / height, 2.));
  float shape = smoothstep(.35, .8, cloud(vec2(screen.x * 3. + time * speed, screen.y * 11.)));
  return over(under, vec3(.55, .76, .76), band * shape * strength);
}
void main() {
  vec4 result = vec4(0.);

  vec2 f = layer(.66, vec2(0.), .007);
  result = over(result, texture2D(back, f).rgb, texture2D(farMask, f).a);
  result = mist(result, .56 + dive * .03, .045, .018, .34 + dive * .1);

  vec2 n = layer(.66, vec2(0.), .007);
  vec3 land = texture2D(back, n).rgb;
  // water: teal pixels low in the picture ripple and catch the light
  float water = smoothstep(.62, .66, n.y) * smoothstep(1.5, 2.1, land.g / (land.r + .02)) * smoothstep(.2, .3, land.g);
  vec2 ripple = vec2(noise(n * vec2(90., 380.) + time * .9), noise(n * vec2(120., 300.) - time * .7)) - .5;
  land = mix(land, texture2D(back, n + ripple * .0035).rgb, water);
  float glint = smoothstep(.78, .98, noise(n * vec2(260., 900.) + vec2(time * 1.4, time * .5)));
  land += vec3(.20, .30, .30) * glint * water * exp(-abs(n.x - .56) * 5.);
  result = over(result, land, texture2D(nearMask, n).a);
  result = mist(result, .66 + dive * .12, .07, -.026, .28 + dive * .3);

  vec2 h = layer(2.4, vec2(0., dive * .46), .022);
  vec4 hills = texture2D(hill, h);
  result = over(result, hills.rgb, hills.a * step(h.y, 1.));

  vec2 t = layer(2.1, vec2(-dive * .6, dive * .1), .034);
  // a light breeze through the branches
  t.x += sin(time * 1.1 + t.y * 26.) * .0012 * smoothstep(.85, .4, t.y);
  vec4 pine = texture2D(tree, t);
  result = over(result, pine.rgb, pine.a * step(0., t.x));

  gl_FragColor = vec4(result.rgb * .92 * tint + lift * result.a, result.a);
}`;

type Source = HTMLImageElement | HTMLCanvasElement;

function load(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}
function mask(path: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1280;
  canvas.getContext("2d")!.fill(new Path2D(path));
  return canvas;
}

function painter(
  canvas: HTMLCanvasElement,
  fragment: string,
  textures: Record<string, Source>,
) {
  const gl = canvas.getContext("webgl", { antialias: false });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  Object.entries(textures).forEach(([name, image], unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
  });
  const at = (name: string) => gl.getUniformLocation(program, name);
  const view = at("view"),
    look = at("look"),
    time = at("time"),
    dive = at("dive");
  const light = daytime();
  gl.uniform3fv(at("tint"), light.tint);
  gl.uniform3fv(at("lift"), light.lift);
  gl.uniform1f(at("stars"), light.stars);
  return {
    draw(
      seconds: number,
      depth: number,
      pointer: { x: number; y: number },
      ratio: number,
    ) {
      const width = Math.round(canvas.clientWidth * ratio),
        height = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      // Same crop as "xMidYMid slice" on a 3:2 photograph.
      const aspect = width / Math.max(1, height);
      gl.uniform2f(view, Math.min(1, aspect / 1.5), Math.min(1, 1.5 / aspect));
      gl.uniform2f(look, pointer.x, pointer.y);
      gl.uniform1f(time, seconds);
      gl.uniform1f(dive, depth);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

export function startHeroScene() {
  const hero = document.querySelector<HTMLElement>(".hero-depth");
  const sky = hero?.querySelector<HTMLCanvasElement>(".hero-gl-sky");
  const ground = hero?.querySelector<HTMLCanvasElement>(".hero-gl-land");
  if (!hero || !sky || !ground || typeof Path2D !== "function")
    return () => {};
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () =>
    document.documentElement.classList.contains("motion-off") ||
    reduced.matches;

  const stage = hero.querySelector<HTMLElement>(".hero-stage");
  hero.dataset.time = daytime().name;
  let painters: NonNullable<ReturnType<typeof painter>>[] = [],
    frame = 0,
    last = 0,
    depth = -1,
    stopped = false,
    loading = false;
  const pointer = { x: 0, y: 0 },
    aim = { x: 0, y: 0 };

  function rest() {
    hero!.classList.remove("hero-gl-ready");
    if (stage) stage.style.opacity = "";
  }
  function tick(now: number) {
    frame = 0;
    if (still()) return rest();
    const box = hero!.getBoundingClientRect();
    if (document.hidden || box.bottom <= 0) {
      depth = -1;
      return;
    }
    const target = Math.min(
      1,
      Math.max(0, -box.top / Math.max(1, box.height - innerHeight)),
    );
    const delta = Math.min(64, now - last);
    last = now;
    // The camera glides after the scroll position instead of jumping with it.
    const step = 1 - Math.exp(-delta / 130);
    depth = depth < 0 ? target : depth + (target - depth) * step;
    pointer.x += (aim.x - pointer.x) * step;
    pointer.y += (aim.y - pointer.y) * step;
    const eased = depth * depth * (3 - 2 * depth) * 0.65 + depth * 0.35;
    const ratio = Math.min(devicePixelRatio || 1, innerWidth <= 760 ? 1 : 1.5);
    for (const p of painters) p.draw(now / 1000, eased, pointer, ratio);
    // Dissolve into the page itself, tied directly to the scroll position so
    // the hero is fully gone before its edge can come into view.
    const keep = String(1 - Math.min(1, Math.max(0, (target - 0.62) / 0.34)));
    stage!.style.opacity = keep;
    hero!.classList.add("hero-gl-ready");
    frame = requestAnimationFrame(tick);
  }
  const wake = () => {
    if (stopped || still()) {
      rest();
      return;
    }
    if (!painters.length) void prepare();
    else frame ||= requestAnimationFrame(tick);
  };
  async function prepare() {
    if (loading) return;
    loading = true;
    try {
      const [back, hill, tree] = await Promise.all(
        ["back", "hill", "tree"].map((name) =>
          load(`/assets/hero/depth-${name}.webp`),
        ),
      );
      if (stopped) return;
      const first = painter(sky!, SKY, { back });
      const second = painter(ground!, LAND, {
        back,
        farMask: mask(farRidge),
        nearMask: mask(nearRidge),
        hill,
        tree,
      });
      if (first && second) {
        painters = [first, second];
        wake();
      }
    } catch {
      // The still layers remain.
    }
  }
  const move = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    aim.x = event.clientX / innerWidth - 0.5;
    aim.y = event.clientY / innerHeight - 0.5;
  };
  const lost = () => {
    cancelAnimationFrame(frame);
    painters = [];
    stopped = true;
    hero.classList.remove("hero-gl-ready");
  };
  addEventListener("pointermove", move, { passive: true });
  addEventListener("scroll", wake, { passive: true });
  addEventListener("portfolio:motion", wake);
  document.addEventListener("visibilitychange", wake);
  sky.addEventListener("webglcontextlost", lost);
  ground.addEventListener("webglcontextlost", lost);
  wake();

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    if (stage) stage.style.opacity = "";
    removeEventListener("pointermove", move);
    removeEventListener("scroll", wake);
    removeEventListener("portfolio:motion", wake);
    document.removeEventListener("visibilitychange", wake);
    sky.removeEventListener("webglcontextlost", lost);
    ground.removeEventListener("webglcontextlost", lost);
    hero.classList.remove("hero-gl-ready");
  };
}
