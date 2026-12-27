import type { HourUniforms } from './daylight'
import { BLOW, type Breeze } from '../objects/breeze'
import { BOARD, type BoardUniforms } from '../objects/keyboard'
import { COFFEE, type CoffeeUniforms, SURFACE } from '../objects/coffee'
import { DataTexture, type IUniform, type Matrix3, type Matrix4, MeshPhysicalMaterial, MeshStandardMaterial, ShaderChunk, SRGBColorSpace, type Texture, type Vector3, type Vector4 } from 'three'

/**
 * Light that Blender calculated in advance, as three layers per object:
 * straight from the lamp, lamp light that bounced, and the rest of the room.
 * Keeping them apart lets the lamp fade without baking twice, and lets fine
 * surface relief and highlights react to the lamp's direction.
 */
export type Layers = { lamp: Texture; bounce: Texture; room: Texture }
/** What shiny surfaces reflect, with the lamp on and with it off. */
export type Probe = { lamp: Texture; room: Texture }

export type LampUniforms = { uLamp: IUniform<number>; uLampPosition: IUniform<Vector3> } & HourUniforms
/** `uGlow`: pointed at, 0 to 1, or below 0 to step back. `uHeld`: taken off its place, where the baked light no longer fits, 0 to 1. */
export type TouchUniforms = { uGlow: IUniform<number>; uHeld: IUniform<number> }

/** A place on the desk where something stands that can be picked up. */
export type Spot = {
  /** World x and z of its corners: least, then most. */
  box: Vector4
  /** From there to the same place in the light map, but without the thing. */
  map: Matrix3
  gone: IUniform<number>
}

/** The coffee in the cup: its surface, or what is below, with the place of its vertices from the middle of the cup. */
export type Drink = { uniforms: CoffeeUniforms; place: Matrix4 | 'surface' }

/** The light map also holds the desk without the things that lie on it: see desk_patches in blender/realism.py. */
const SPOTS = /* glsl */ `
#ifdef SPOTS
  uniform vec4 uSpotBox[SPOTS];
  uniform mat3 uSpotMap[SPOTS];
  uniform float uSpotGone[SPOTS];
  uniform float uSpotFloor;
  vec3 beside(sampler2D map, vec3 baked, vec3 place, float up) {
    if (up < 0.9 || place.y < uSpotFloor) return baked;
    for (int i = 0; i < SPOTS; i++) {
      vec2 past = max(uSpotBox[i].xy - place.xz, place.xz - uSpotBox[i].zw);
      float inside = uSpotGone[i] * smoothstep(0.0, -0.02, max(past.x, past.y));
      if (inside > 0.0) baked = mix(baked, texture2D(map, (uSpotMap[i] * vec3(place.xz, 1.0)).xy).rgb, inside);
    }
    return baked;
  }
#else
  #define beside(map, baked, place, up) (baked)
#endif
`

const PARS = /* glsl */ `
uniform float uLamp;
uniform float uDay;
uniform float uIndoors;
uniform vec3 uSky;
uniform vec3 uSunLow;
uniform vec3 uSunHigh;
uniform vec3 uSunWay;
uniform vec4 uWindow; // x of the wall, half its width, its foot and its top
uniform float uGlow;
uniform float uHeld;
uniform float uLoose;
uniform vec3 uLampPosition;
#ifdef USE_LIGHTMAP
  uniform sampler2D uLampMap;
  uniform sampler2D uBounceMap;
  uniform sampler2D uDayMap;
  uniform sampler2D uSunLowMap;
  uniform sampler2D uSunHighMap;
#endif
uniform samplerCube uLampEnv;
uniform samplerCube uDayEnv;
uniform vec3 uProbePosition;
uniform vec3 uRoomMin;
uniform vec3 uRoomMax;

#ifdef OUTSIDE
  uniform sampler2D uOutside;
  uniform vec3 uOutTop;
  uniform vec3 uOutHorizon;
  uniform vec3 uOutGround;
  uniform float uOutNight;
#endif

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 probe(vec3 dir, float lod) {
  // The probe with the lamp on holds only lamp light, so the two add up.
  dir = envMapRotation * dir;
  return uIndoors * textureLod(envMap, dir, lod).rgb + (uSky + 0.3 * (uSunLow + uSunHigh)) * textureLod(uDayEnv, dir, lod).rgb + uLamp * textureLod(uLampEnv, dir, lod).rgb;
}

/** Whether the way from here to the sun goes through the window: the opening on this side of the wall, and on the other. */
float throughWindow(vec3 place) {
  if (uSunWay.x > -0.001) return 0.0;
  float seen = 1.0;
  for (int i = 0; i < 2; i++) {
    float far = (uWindow.x - 0.2 * float(i) - place.x) / uSunWay.x;
    vec3 at = place + far * uSunWay;
    float past = max(abs(at.z) - uWindow.y, max(uWindow.z - at.y, at.y - uWindow.w));
    seen *= smoothstep(0.012, -0.012, past) * step(0.0, far + float(i));
  }
  return seen;
}
`

/** After the sun, which three.js works out with its shadow. Nothing else shines on the room live. */
// three softens shadows with a few samples scattered at random, which shows as grain on this
// still picture. A fixed grid, heavier in the middle, gives an even soft edge.
const EVEN_SHADOWS = ShaderChunk.shadowmap_pars_fragment.replace(/float phi = interleaved[^]*?\) \* 0\.2;/, /* glsl */ `
  shadow = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
    shadow += float((2 - abs(i)) * (2 - abs(j))) / 16.0 * texture(shadowMap, vec3(shadowCoord.xy + 0.5 * vec2(i, j) * radius, shadowCoord.z));`)

const SUN = /* glsl */ `
{
  float sunny = (1.0 - uHeld) * throughWindow(cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition);
  reflectedLight.directDiffuse *= sunny;
  reflectedLight.directSpecular *= sunny;
}
`

const LIGHTING = /* glsl */ `
#ifndef USE_LIGHTMAP
{ // Bare metal: reflections only.
  vec3 dir = transpose(mat3(viewMatrix)) * reflect(-geometryViewDir, normal);
  radiance += probe(dir, roughnessToMip(material.roughness));
}
#else
{
  mat3 toWorld = transpose(mat3(viewMatrix));
  vec3 worldPosition = cameraPosition - toWorld * vViewPosition;
  float up = (toWorld * nonPerturbedNormal).y;
  vec3 bakedLamp = uLamp * beside(uLampMap, texture2D(uLampMap, vLightMapUv).rgb, worldPosition, up);
  vec3 bakedSoft = uIndoors * beside(lightMap, texture2D(lightMap, vLightMapUv).rgb, worldPosition, up)
    + uSky * beside(uDayMap, texture2D(uDayMap, vLightMapUv).rgb, worldPosition, up)
    + uSunLow * beside(uSunLowMap, texture2D(uSunLowMap, vLightMapUv).rgb, worldPosition, up)
    + uSunHigh * beside(uSunHighMap, texture2D(uSunHighMap, vLightMapUv).rgb, worldPosition, up)
    + uLamp * beside(uBounceMap, texture2D(uBounceMap, vLightMapUv).rgb, worldPosition, up);
  // A neighbour was baked right against it. When that is gone, some light gets in.
  bakedSoft = max(bakedSoft, uLoose * vec3(0.075, 0.06, 0.046));
  // In the visitor's hand: soft warm light from above and from their side.
  vec3 inHand = mix(vec3(0.88, 0.75, 0.62), vec3(1.0, 0.98, 0.95), uDay) * (0.55 + 0.25 * dot(normal, geometryViewDir) + 0.2 * (toWorld * normal).y);
  bakedSoft = mix(bakedSoft, inHand, uHeld);
  bakedLamp *= 1.0 - uHeld;

  // The bake saw a smooth surface. Tilt the lamp's share by the fine relief.
  vec3 lampDir = normalize(mat3(viewMatrix) * (uLampPosition - worldPosition));
  float flatNL = dot(nonPerturbedNormal, lampDir);
  float relief = clamp(max(dot(normal, lampDir), 0.0) / max(flatNL, 0.06), 0.0, 2.5);
  irradiance += PI * (bakedSoft + bakedLamp * relief);

  // Lamp highlight, shadowed by the bake.
  vec3 lampAtSurface = PI * bakedLamp / max(flatNL, 0.06);
  reflectedLight.directSpecular += lampAtSurface * saturate(dot(normal, lampDir)) * BRDF_GGX(lampDir, geometryViewDir, normal, material);

  // Reflections: bend them towards the real walls, then dim them where the
  // bake says less light arrives than at the spot the probe was taken.
  vec3 dir = reflect(-geometryViewDir, normal);
  dir = toWorld * normalize(mix(dir, normal, pow4(material.roughness)));
  vec3 far = max((uRoomMax - worldPosition) / dir, (uRoomMin - worldPosition) / dir);
  dir = worldPosition + dir * min(min(far.x, far.y), far.z) - uProbePosition;
  vec3 around = probe(toWorld * normal, ENVMAP_MAX_LOD);
  float occlusion = clamp(luma(bakedSoft) / max(luma(around), 1e-4), 0.0, 1.0);
  vec3 mirrored = occlusion * probe(dir, roughnessToMip(material.roughness));
  #ifdef SHELTERED
    // Under the desk top the bright wall is out of sight, though the probe,
    // taken above it, says otherwise.
    float limit = 1.2 * luma(bakedSoft) / max(luma(mirrored), 1e-4);
    if ((toWorld * normal).y < 0.5) mirrored *= min(1.0, limit);
  #endif
  // Matte surfaces reflect the average of what reaches them, which the bake
  // knows better than a probe taken somewhere else.
  radiance += mix(mirrored, bakedSoft, smoothstep(0.45, 0.8, material.roughness));
}
#endif
`

/**
 * Pixels on the edge of a surface would read the light map outside the surface's
 * own patch, which shows as dark dashes in corners. Centroid keeps them inside.
 */
const insidePatch = (chunk: string) => chunk.replace('varying vec2 vLightMapUv', 'centroid varying vec2 vLightMapUv')

type Options = {
  layers: Layers | null
  probe: Probe
  /** Where the probe was taken, and the walls its picture is projected onto. */
  probePosition: Vector3
  room: { min: Vector3; max: Vector3 }
  /** The x of its wall, half its width, its foot and its top. */
  window: Vector4
  /** The object has parts that hide below its own top. */
  sheltered?: boolean
  /** It stands between things that can be taken away. */
  loose?: boolean
  /** What lies on it and can be picked up. */
  spots?: Spot[]
  /** The height of its top. */
  high?: number
  drink?: Drink
  /** A curtain, for the wind to move. */
  breeze?: Breeze
  /** Of the keyboard, whose lights shine from below. */
  board?: BoardUniforms
  /** The camera may come this way: make room for it. */
  gives?: boolean
  /** Daylight on it, what it reflects by day, and the view by day if it is the window. */
  day: { map?: IUniform<Texture>; suns?: [IUniform<Texture>, IUniform<Texture>]; env: IUniform<Texture>; outside?: IUniform<Texture | null> }
}

const white = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
white.colorSpace = SRGBColorSpace
white.needsUpdate = true

/**
 * The graphics card needs a program for each kind of material, and the visitor waits outside for all of them.
 * So those that hardly differ are made the same kind, which looks the same.
 */
function alike(source: MeshStandardMaterial) {
  if (source.transparent) return source.clone()
  const material = source instanceof MeshPhysicalMaterial ? source.clone() : new MeshPhysicalMaterial()
  if (!(source instanceof MeshPhysicalMaterial)) {
    MeshStandardMaterial.prototype.copy.call(material, source)
    material.defines = { STANDARD: '', PHYSICAL: '' }
  }
  material.map ??= white
  return material
}

/** Light a material from the baked layers instead of live lights. */
export function applyBake(source: MeshStandardMaterial, uniforms: LampUniforms & TouchUniforms, { layers, probe, probePosition, room, window, sheltered, loose, spots, high, drink, breeze, board, gives, day }: Options) {
  const material = alike(source)
  material.envMap = probe.room
  material.lightMap = layers?.room ?? null
  material.defines = { ...material.defines, ...(sheltered && { SHELTERED: '' }), ...(spots?.length && { SPOTS: spots.length }), ...(day.outside && { OUTSIDE: '' }), ...(gives && { GIVES: '' }), ...(board && { BOARD: '', ...(source.name === 'kb_plate' && { PLATE: '' }) }), ...(drink && (drink.place === 'surface' ? { WALL: drink.uniforms.uWall.value.length } : { DRINK: '' })), ...(source.transparent && { CLEAR: '' }) }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, {
      ...(layers && { uLampMap: { value: layers.lamp }, uBounceMap: { value: layers.bounce }, uDayMap: day.map, uSunLowMap: day.suns![0], uSunHighMap: day.suns![1] }),
      uDayEnv: day.env,
      uLoose: { value: loose ? 1 : 0 },
      ...(day.outside && { uOutside: day.outside }),
      uLampEnv: { value: probe.lamp },
      uProbePosition: { value: probePosition },
      uWindow: { value: window },
      uRoomMin: { value: room.min },
      uRoomMax: { value: room.max },
      ...(spots?.length && {
        uSpotBox: { value: spots.map((s) => s.box) },
        uSpotMap: { value: spots.map((s) => s.map) },
        uSpotFloor: { value: high! - 0.005 },
        // Read again for every picture.
        uSpotGone: { get value() { return spots.map((s) => s.gone.value) } },
      }),
      ...drink?.uniforms,
      ...breeze?.uniforms,
      ...board,
      ...(drink && drink.place !== 'surface' && { uInCup: { value: drink.place } }),
    })
    shader.vertexShader = shader.vertexShader.replace('#include <uv_pars_vertex>', insidePatch(ShaderChunk.uv_pars_vertex))
    if (breeze) {
      shader.vertexShader = shader.vertexShader.replace('void main() {', `${BLOW}\nvoid main() {`)
        .replace('#include <project_vertex>', `
  vec4 blown = modelMatrix * vec4(transformed, 1.0);
  vec3 by = blow(blown.xyz);
  vec3 turned = normalize(mat3(modelMatrix) * objectNormal);
  float e = 0.01;
  vec2 slope = vec2(blow(blown.xyz + vec3(0.0, e, 0.0)).x, blow(blown.xyz + vec3(0.0, 0.0, e)).x) - by.x;
  turned -= turned.x * vec3(0.0, slope / e);
  // The baked light knows nothing of the waves: what turns up gets lighter, what turns down darker.
  vFold = 1.0 - 0.42 * clamp(slope.x / e, -0.7, 0.7);
  vNormal = normalize(mat3(viewMatrix) * turned);
  blown.xyz += by;
  vec4 mvPosition = viewMatrix * blown;
  gl_Position = projectionMatrix * mvPosition;`)
    }
    if (board) shader.vertexShader = shader.vertexShader.replace('void main() {', `${BOARD.vertexPars}\nvoid main() {`).replace('#include <project_vertex>', BOARD.vertex)
    // As far away as can be, so that the open window stands in front of it.
    if (day.outside) shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.z = 0.99999 * gl_Position.w;')
    if (drink?.place === 'surface') {
      shader.vertexShader = shader.vertexShader.replace('void main() {', `${COFFEE}${SURFACE}
void main() {
  // Find where the surface meets the wall, which is closer to the middle further down.
  vec2 across = position.xz;
  float high = uLevel, wide = 0.0;
  for (int i = 0; i < 4; i++) {
    wide = wallAt(high);
    high = clamp(uLevel + dot(uTilt, across * wide) + wavesAt(across), uWall[0].x, uWall[WALL - 1].x);
  }
  vec2 rise = uTilt + vec2(uWave.x * across.x + uWave.y * across.y, uWave.y * across.x - uWave.x * across.y) * 2.0 / wide - uWave.z * 4.0 * across / wide;`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = position.y > 0.0 ? vec3(across.x, 0.0, across.y) : normalize(vec3(-rise.x, 1.0, -rise.y));')
        .replace('#include <begin_vertex>', 'vec3 transformed = vec3(across.x * (wide + 0.0001), high - 0.0022 * position.y, across.y * (wide + 0.0001));')
    } else if (drink) {
      shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform mat4 uInCup;\nvarying vec3 vInCup;\nvoid main() {\n  vInCup = (uInCup * vec4(position, 1.0)).xyz;')
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', EVEN_SHADOWS)
      .replace('#include <uv_pars_fragment>', insidePatch(ShaderChunk.uv_pars_fragment))
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${PARS}${SPOTS}`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>\n${SUN}`)
      .replace('#include <lights_fragment_maps>', LIGHTING)
      .replace('void main() {', `#ifdef DRINK\n  varying vec3 vInCup;\n${COFFEE}#endif\n#ifdef BOARD\n${BOARD.fragmentPars}#endif\nvoid main() {`)
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef DRINK
  if (vInCup.y > uLevel + dot(uTilt, vInCup.xz) + wavesAt(vInCup.xz / max(length(vInCup.xz), 0.039)) - 0.0004) discard;
#endif
#ifdef GIVES
  // Right in front of the camera, dissolve instead of filling the picture from inside.
  if (uHeld < 0.01 && smoothstep(0.14, 0.32, length(vViewPosition)) < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
#endif`)
      .replace('void main() {', breeze ? 'varying float vFold;\nvoid main() {' : 'void main() {')
      .replace('#include <color_fragment>', breeze ? '#include <color_fragment>\n  diffuseColor.rgb *= vFold;' : '#include <color_fragment>')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef BOARD
${BOARD.fragment}
#endif
#ifdef OUTSIDE
  // The picture is half see-through where it is not the sky.
  // It is far away, so it moves along with whoever looks out.
  vec3 away = transpose(mat3(viewMatrix)) * -vViewPosition;
  vec2 lean = clamp(vec2(-away.z, -away.y) / max(-away.x, 0.2), -1.0, 1.0);
  vec2 far = clamp(vec2(0.5) + (vEmissiveMapUv - 0.5) * 0.84 + lean * 0.075, 0.002, 0.998);
  vec4 view = texture2D(uOutside, far);
  vec3 hour = mix(uOutGround, mix(uOutTop, uOutHorizon, smoothstep(0.05, 0.62, far.y)), clamp(2.0 * view.a - 1.0, 0.0, 1.0));
  totalEmissiveRadiance = emissive * texture2D(emissiveMap, far).rgb * uOutNight + 1.9 * hour * view.rgb;
#endif`)
      .replace('#include <opaque_fragment>', `outgoingLight *= 1.0 + 0.4 * uGlow;
#ifdef CLEAR
  // Thin plastic: a faint haze that grows where it is seen along its side, and full reflections on top.
  float haze = min(0.9, diffuseColor.a + 0.35 * pow3(1.0 - abs(dot(normal, geometryViewDir))));
  // In the hand, a soft light from the upper left runs down its side.
  vec3 mirror = reflect(-geometryViewDir, normal);
  float strip = smoothstep(0.10, 0.04, abs(mirror.x + 0.62)) * smoothstep(-0.55, 0.1, mirror.y) + 0.35 * smoothstep(0.05, 0.02, abs(mirror.x - 0.80)) * smoothstep(-0.4, 0.2, mirror.y);
  vec3 shine = totalSpecular * (1.0 + 0.4 * uGlow) + (gl_FrontFacing ? 0.42 : 0.08) * uHeld * strip;
  diffuseColor.a = 1.0 - (1.0 - haze) * (1.0 - min(0.95, luma(shine)));
  outgoingLight = (totalDiffuse * (1.0 + 0.4 * uGlow) * haze + shine) / diffuseColor.a;
#endif
#include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => (breeze ? 'baked-breeze' : 'baked')
  return material
}
