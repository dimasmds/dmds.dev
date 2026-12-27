import { CustomToneMapping, ShaderChunk } from 'three'

/**
 * Blender's AgX colour curve. The version built into three.js follows it only
 * loosely and washes out dark areas. This one is measured from Blender 5.3's own
 * output, so the browser and a Blender render show the same colours. The points
 * are evenly spaced in stops, from darkest to brightest.
 */
const CURVE = [
  0.0000, 0.0020, 0.0033, 0.0052, 0.0073, 0.0096, 0.0122, 0.0148, 0.0177, 0.0208, 0.0242, 0.0279, 0.0317,
  0.0360, 0.0405, 0.0455, 0.0508, 0.0566, 0.0629, 0.0696, 0.0772, 0.0852, 0.0941, 0.1037, 0.1142, 0.1259,
  0.1383, 0.1526, 0.1677, 0.1846, 0.2033, 0.2233, 0.2462, 0.2702, 0.2977, 0.3268, 0.3586, 0.3930, 0.4289,
  0.4667, 0.5046, 0.5414, 0.5771, 0.6114, 0.6435, 0.6748, 0.7031, 0.7307, 0.7559, 0.7799, 0.8024, 0.8231,
  0.8431, 0.8609, 0.8782, 0.8941, 0.9091, 0.9233, 0.9362, 0.9487, 0.9601, 0.9710, 0.9812, 0.9905, 0.9994,
]

ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  /* glsl */ `
const float FILMIC[${CURVE.length}] = float[](${CURVE.map((v) => v.toFixed(4)).join(', ')});
float filmicCurve(float x) {
  float at = x * ${(CURVE.length - 1).toFixed(1)};
  int i = min(int(at), ${CURVE.length - 2});
  return mix(FILMIC[i], FILMIC[i + 1], at - float(i));
}
vec3 CustomToneMapping(vec3 color) {
  const mat3 inset = mat3(
    vec3(0.856627153315983, 0.137318972929847, 0.11189821299995),
    vec3(0.0951212405381588, 0.761241990602591, 0.0767994186031903),
    vec3(0.0482516061458583, 0.101439036467562, 0.811302368396859));
  const mat3 outset = mat3(
    vec3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826),
    vec3(-0.11060664309660323, 1.157823702216272, -0.11060664309660294),
    vec3(-0.016493938717834573, -0.016493938717834257, 1.2519364065950405));
  color = inset * (LINEAR_SRGB_TO_LINEAR_REC2020 * (color * toneMappingExposure));
  vec3 x = clamp((log2(max(color, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
  color = vec3(filmicCurve(x.r), filmicCurve(x.g), filmicCurve(x.b));
  color = pow(max(outset * color, 0.0), vec3(2.2));
  return clamp(LINEAR_REC2020_TO_LINEAR_SRGB * color, 0.0, 1.0);
}`,
)

export const filmic = CustomToneMapping
