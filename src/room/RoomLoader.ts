import { FileLoader, ImageBitmapLoader, Loader, Mesh, type MeshStandardMaterial, type Object3D, type Texture } from 'three'
import { type GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { quiet } from './loading'

/** Loads the room, which scripts/pack-room.mjs deflated as a whole. */
export class RoomLoader extends Loader<GLTF> {
  load(url: string, onLoad: (room: GLTF) => void, onProgress?: (event: ProgressEvent) => void, onError?: (error: unknown) => void) {
    new FileLoader(this.manager).setResponseType('arraybuffer').load(url, (packed) => {
      const whole = new Blob([packed as ArrayBuffer]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
      new Response(whole).arrayBuffer().then((glb) => new GLTFLoader(this.manager).setMeshoptDecoder(MeshoptDecoder).parseAsync(glb, '')).then(onLoad, onError)
    }, onProgress, onError)
  }
}

const MAPS = ['map', 'normalMap', 'roughnessMap', 'emissiveMap'] as const

/** The large pictures came in small. Swaps them for the sharp ones, one at a time while nothing moves. */
export async function sharpen(room: Object3D, names: string[], base: string, stopped: () => boolean, onChange: () => void) {
  const found = new Map<string, Set<Texture>>()
  room.traverse((o) => {
    if (!(o instanceof Mesh)) return
    for (const map of MAPS) {
      const texture = (o.material as MeshStandardMaterial)[map]
      if (texture && names.includes(texture.name)) found.set(texture.name, (found.get(texture.name) ?? new Set()).add(texture))
    }
  })
  // Read in the same way as GLTFLoader does.
  const loader = new ImageBitmapLoader().setOptions({ colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  for (const [name, textures] of found) {
    await quiet()
    if (stopped()) return
    const picture = await loader.loadAsync(`${base}models/${name}.webp`).catch(() => null)
    if (!picture) continue // the small one does the job as well
    await quiet()
    if (stopped()) return
    for (const texture of textures) {
      texture.dispose() // of another size in graphics memory
      texture.image = picture
      texture.needsUpdate = true
    }
    onChange()
  }
}
