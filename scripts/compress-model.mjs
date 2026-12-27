// Shrinks a .glb for the web: node scripts/compress-model.mjs in.glb [out.glb]
// Shapes are packed with meshopt, pictures are made smaller.
import { renameSync, statSync } from 'node:fs'
import { Logger, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { compactPrimitive, dedup, meshopt, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const [input, output = input] = process.argv.slice(2)
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const before = statSync(input).size
const model = (await io.read(input)).setLogger(new Logger(Logger.Verbosity.ERROR))
// Surface relief has to stay smooth; for the rest a little less will do.
await Promise.all(model.getRoot().listTextures().map(async (texture) => {
  const relief = texture.getName().endsWith('_nor')
  texture.setImage(await sharp(texture.getImage()).webp({ quality: relief ? 82 : 78, effort: 6, smartSubsample: true }).toBuffer()).setMimeType('image/webp')
}))
/**
 * Leaves out triangles that change a shape by less than 1/5000 of its size. Unlike the ready-made step,
 * it also looks at the shading: otherwise flat sides end up with corners that belong to a rounded edge.
 */
const SHADING = 0.2
function simplify(document) {
  for (const mesh of document.getRoot().listMeshes()) for (const primitive of mesh.listPrimitives()) {
    const [position, normal, indices] = [primitive.getAttribute('POSITION'), primitive.getAttribute('NORMAL'), primitive.getIndices()]
    const [points, normals] = [position, normal].map((a) => new Float32Array(Array.from({ length: a.getCount() }, (_, i) => a.getElement(i, [])).flat()))
    const [left] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(indices.getArray()), points, 3, normals, 3, [SHADING, SHADING, SHADING], null, 0, 0.0002, ['LockBorder'])
    primitive.setIndices(indices.clone().setArray(left))
    compactPrimitive(primitive)
  }
}
// Light maps need exact texture coordinates, so those keep 16 bits.
await model.transform(dedup(), weld(), simplify, meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 16 }))
await io.write(`${output}.tmp.glb`, model)
renameSync(`${output}.tmp.glb`, output)
console.log(`model: ${(before / 1e6).toFixed(1)} MB -> ${(statSync(output).size / 1e6).toFixed(1)} MB`)
