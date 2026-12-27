import { Box3, BufferAttribute, type BufferGeometry, BufferGeometry as Geometry, Matrix4, Mesh, Sphere, Vector3 } from 'three'
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh'

// Looking up what is under the pointer has to be quick with 350,000 triangles.
Mesh.prototype.raycast = acceleratedRaycast

/** Prepare a shape for being pointed at. */
export function makePickable(geometry: BufferGeometry) {
  if (geometry.index && geometry.index.count > 1500 && !geometry.boundsTree) geometry.boundsTree = new MeshBVH(geometry)
}

/**
 * Blender numbers the vertices of each book, game or piano key. Cut a mesh into
 * one piece per number; the pieces share the vertex data of the original.
 */
export function splitItems(geometry: BufferGeometry): Map<number, BufferGeometry> {
  const numbers = geometry.getAttribute('_item')
  const index = geometry.index!
  const corners = new Map<number, number[]>()
  for (let i = 0; i < index.count; i += 3) {
    const number = Math.round(numbers.getX(index.getX(i)))
    let list = corners.get(number)
    if (!list) corners.set(number, (list = []))
    list.push(index.getX(i), index.getX(i + 1), index.getX(i + 2))
  }
  const position = geometry.getAttribute('position')
  const point = new Vector3()
  return new Map([...corners].map(([number, list]) => {
    const piece = new Geometry()
    for (const [name, attribute] of Object.entries(geometry.attributes)) if (name !== '_item') piece.setAttribute(name, attribute)
    piece.setIndex(new BufferAttribute(new Uint32Array(list), 1))
    // three.js would measure the whole original, so do it here.
    piece.boundingBox = new Box3()
    for (const i of list) piece.boundingBox.expandByPoint(point.fromBufferAttribute(position, i))
    piece.boundingSphere = piece.boundingBox.getBoundingSphere(new Sphere())
    return [number, piece]
  }))
}

/** The same mesh, placed so that it turns around `pivot` once it is inside a group standing there. */
export function placeAround(mesh: Mesh, world: Matrix4, pivot: Vector3) {
  new Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z).multiply(world).decompose(mesh.position, mesh.quaternion, mesh.scale)
  return mesh
}
