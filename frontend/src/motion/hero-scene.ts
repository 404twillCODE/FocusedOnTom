/**
 * The hero photograph as a live scene, drawn on the graphics card: a camera
 * that flies into the picture, drifting cloud and mist, and moving water.
 * Two canvases so the title can sit between the sky and the land. If WebGL or
 * motion is unavailable, the still SVG layers underneath stay visible.
 */
import { daytime } from "./daytime";
import { farRidge, nearRidge, lakeShape } from "../lib/heroRidge";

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
  // the pine in the left corner must not drift with the clouds
  float corner = smoothstep(.23, .18, q.x) * smoothstep(.27, .31, q.y);
  float high = smoothstep(.42, .2, q.y) * (1. - corner);
  vec2 drift = vec2(cloud(q * vec2(3., 7.) + vec2(time * .035, 0.)), cloud(q * vec2(4., 8.) - vec2(time * .028, 3.))) - .5;
  vec3 c = texture2D(back, q + drift * .018 * high).rgb;
  float wisp = smoothstep(.45, .85, cloud(q * vec2(2.4, 6.) + vec2(time * .022, 0.)));
  c += vec3(.07, .09, .09) * wisp * high;
  c = c * .92 * tint + lift;
  // stars, only after dark and only high up
  vec2 cell = floor(q * vec2(220., 150.));
  float star = step(.991, hash(cell)) * smoothstep(.35, .05, length(fract(q * vec2(220., 150.)) - .5));
  c += star * stars * (1. - corner) * smoothstep(.45, .2, q.y) * (.45 + .35 * sin(time * 1.7 + hash(cell + 3.) * 40.));
  gl_FragColor = vec4(c, 1.);
}`;

const LAND = `${COMMON}
uniform sampler2D farMask, nearMask, lakeMask;

// Height of the lake surface at a point on the water plane: long swells with
// shorter chop crossing them.
float swell(vec2 p) {
  return noise(p * vec2(1.1, 2.3) + vec2(time * .22, time * .55)) * .6
    + noise(p * vec2(2.9, 5.1) - vec2(time * .48, -time * .8)) * .28
    + noise(p * vec2(7.3, 11.7) + vec2(time * 1.1, -time * .6)) * .12;
}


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

  vec2 n = layer(.66, vec2(0.), .007);
  vec3 land = texture2D(back, n).rgb;
  float farAlpha = texture2D(farMask, n).a;
  // the title stays readable in front of the pine; mist just keeps off its needles
  float pine = step(n.x, .19) * smoothstep(.3, .33, n.y) * (1. - step(.56, n.y)) * smoothstep(.36, .27, land.g);
  result = over(result, land, farAlpha);
  result = mist(result, .56 + dive * .03, .045, .018, (.34 + dive * .1) * (1. - pine));

  // water, in perspective: ripples shrink and flatten toward the far shore
  float water = texture2D(lakeMask, n).a;
  if (water > .001) {
    float d = max(n.y - .58, .015);
    vec2 plane = vec2((n.x - .5) / d, 1. / d) * 2.2;
    float h = swell(plane);
    vec2 slope = vec2(swell(plane + vec2(.12, 0.)) - h, swell(plane + vec2(0., .12)) - h) * 7.;
    // calm toward the far shore, where ripples are too small to see
    float near = smoothstep(.04, .2, d);
    slope *= .2 + .8 * near;
    // reflections stretch vertically, the way they do on a real lake
    vec2 bent = n + slope * vec2(.0018, .0065) * near;
    vec3 mirrored = texture2D(back, bent).rgb;
    // never drag shoreline trees out into the water
    vec3 surface = mix(land, mirrored, texture2D(lakeMask, bent).a);
    surface *= 1. + slope.y * .13;
    // broken sunlight under the bright part of the sky
    float column = exp(-pow((n.x - .38) * 3.4, 2.)) + .5 * exp(-pow((n.x - .56) * 5., 2.));
    float spark = smoothstep(.16, .5, slope.y) * smoothstep(.55, .9, noise(plane * 9. + time * 1.8));
    surface += vec3(.4, .48, .44) * spark * column * smoothstep(.1, .22, d);
    land = mix(land, surface, water);
  }
  result = over(result, land, texture2D(nearMask, n).a);
  // keep the near mist off the foreground trees
  result = mist(result, .66 + dive * .12, .07, -.026, (.22 + dive * .22) * (1. - pine));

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
function mask(path: string, soften = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1280;
  const context = canvas.getContext("2d")!;
  if (soften) context.filter = `blur(${soften}px)`;
  context.fill(new Path2D(path), "evenodd");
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
    const keep = String(1 - Math.min(1, Math.max(0, (target - 0.68) / 0.32)));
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
      const back = await load("/assets/hero/depth-back.webp");
      if (stopped) return;
      const first = painter(sky!, SKY, { back });
      const second = painter(ground!, LAND, {
        back,
        farMask: mask(farRidge),
        nearMask: mask(nearRidge),
        lakeMask: mask(lakeShape, 2),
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
