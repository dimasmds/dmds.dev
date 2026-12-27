import { type Camera, Frustum, Group, Matrix4, Mesh, type MeshStandardMaterial, type Object3D, PerspectiveCamera, type Scene, type Texture, type WebGLRenderer } from 'three'
import { quiet } from './loading'

/**
 * The graphics card needs a while for each kind of material and for each picture. The visitor waits only for
 * what they see first. The rest follows once they are there, a little at a time.
 */
export type Split = { seen: Mesh[]; rest: Mesh[] }

export function split(root: Object3D, camera: Camera): Split {
  // A little wider, for when the view moves along with the mouse.
  const wide = camera.clone()
  if (wide instanceof PerspectiveCamera) {
    wide.fov *= 1.12
    wide.updateProjectionMatrix()
  }
  wide.updateMatrixWorld()
  const sight = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(wide.projectionMatrix, wide.matrixWorldInverse))
  const both: Split = { seen: [], rest: [] }
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (o instanceof Mesh) both[!o.frustumCulled || sight.intersectsObject(o) ? 'seen' : 'rest'].push(o)
  })
  return both
}

/** Gets the materials of these ready, in the background. */
export function prepare(gl: WebGLRenderer, scene: Scene, camera: Camera, meshes: Mesh[]) {
  const some = new Group()
  some.children = meshes // not add(), which would take them out of the room
  return gl.compileAsync(some, camera, scene)
}

const MAPS = ['map', 'lightMap', 'normalMap', 'roughnessMap', 'emissiveMap'] as const
const AT_ONCE = 3 // pictures for one frame

export async function prepareRest(gl: WebGLRenderer, scene: Scene, camera: Camera, { seen, rest }: Split, invalidate: () => void) {
  const mapsOf = (mesh: Mesh) => MAPS.map((map) => (mesh.material as MeshStandardMaterial)[map]).filter((map): map is Texture => !!map)
  await quiet()
  await prepare(gl, scene, camera, rest).catch(() => {})
  const there = new Set(seen.flatMap(mapsOf))
  for (let i = 0; i < rest.length; ) {
    // Drawn once out of sight, which brings all they need into graphics memory.
    const now: Mesh[] = []
    for (let fresh = 0; i < rest.length && fresh < AT_ONCE && now.length < 80; i++) {
      for (const map of mapsOf(rest[i])) if (!there.has(map)) fresh += there.add(map) ? 1 : 0
      now.push(rest[i])
    }
    await quiet()
    for (const mesh of now) mesh.frustumCulled = false
    invalidate()
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    for (const mesh of now) mesh.frustumCulled = true
  }
}
