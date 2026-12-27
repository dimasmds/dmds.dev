import { type DataTexture, type IUniform, PMREMGenerator, SRGBColorSpace, type Texture, TextureLoader, Vector3, type WebGLRenderer } from 'three'
import { DayLoader, SunLoader } from './LightLoader'
import { refine, SMALL } from '../room/loading'

/** What the hour does to the light, the same for everything in the room. */
export const hourUniforms = () => ({
  /** 0 at night, 1 by day. */
  uDay: { value: 0 },
  /** The lights in the room, apart from the desk lamp. */
  uIndoors: { value: 1 },
  uSky: { value: new Vector3() },
  /** What the sun gives back from the walls, when it is low and when it is high. */
  uSunLow: { value: new Vector3() },
  uSunHigh: { value: new Vector3() },
  /** The way to the sun. */
  uSunWay: { value: new Vector3(0, 1, 0) },
  uOutTop: { value: new Vector3() },
  uOutHorizon: { value: new Vector3() },
  uOutGround: { value: new Vector3() },
  uOutNight: { value: 1 },
})
export type HourUniforms = ReturnType<typeof hourUniforms>

/** Everything that only the day needs. Until it has arrived, the slots hold the night. */
export type Daylight = {
  hour: HourUniforms
  maps: Record<string, IUniform<Texture>>
  /** What comes back from the walls with a low and with a high sun. */
  suns: Record<string, [IUniform<Texture>, IUniform<Texture>]>
  probes: Record<string, IUniform<Texture>>
  /** The view from the window. */
  outside: IUniform<Texture | null>
  loading?: Promise<void>
}

/** EXR rows start at the bottom, glTF texture coordinates at the top. */
export function layOut(texture: DataTexture) {
  texture.channel = 1
  texture.repeat.set(1, -1)
  texture.offset.set(0, 1)
  texture.onUpdate = () => {
    texture.image.data = null // now in graphics memory
  }
  return texture
}

type Fetched = [maps: DataTexture[][], suns: DataTexture[][], panoramas: DataTexture[][], outside: Texture]
let fetched: Promise<Fetched> | undefined

/** Only the files, so that they can come together with the rest of the room. */
export function fetchDaylight(base: string, names: string[], captures: string[]) {
  const loader = new DayLoader()
  const sunLoader = new SunLoader()
  fetched ??= Promise.all([
    Promise.all(names.map((name) => loader.loadAsync(`${base}light/${name}.day.small.webp`))),
    Promise.all(names.map((name) => sunLoader.loadAsync(`${base}light/${name}.sun.webp`))),
    Promise.all(captures.map((name) => loader.loadAsync(`${base}light/probe_${name}.day.webp`))),
    new TextureLoader().loadAsync(`${base}day.webp`),
  ])
  fetched.catch(() => (fetched = undefined)) // another try next time
  return fetched
}

/** Put it in the room, once. If only some objects are `seen` for now, by their light map, the others follow when they are drawn. */
export function loadDaylight(daylight: Daylight, gl: WebGLRenderer, base: string, onChange: () => void, seen?: Set<Texture | null>) {
  daylight.loading ??= (async () => {
    const names = Object.keys(daylight.maps)
    const captures = Object.keys(daylight.probes)
    const [maps, suns, panoramas, outside] = await fetchDaylight(base, names, captures)
    outside.colorSpace = SRGBColorSpace
    outside.flipY = false
    daylight.outside.value = outside
    const pmrem = new PMREMGenerator(gl)
    captures.forEach((name, i) => (daylight.probes[name].value = pmrem.fromEquirectangular(panoramas[i][0]).texture))
    pmrem.dispose()
    // Into graphics memory a few at a time, so that nothing stutters.
    for (const [i, [map]] of maps.entries()) {
      const now = !seen || seen.has(daylight.maps[names[i]].value)
      layOut(map)
      if (now) gl.initTexture(map)
      daylight.maps[names[i]].value = map
      suns[i].forEach((sun, k) => {
        layOut(sun)
        if (now) gl.initTexture(sun)
        daylight.suns[names[i]][k].value = sun
      })
      if (now && i % 6 === 5) await new Promise((r) => requestAnimationFrame(r))
    }
    if (!SMALL) setTimeout(() => void refine(names.map((name) => `${base}light/${name}.day.webp`), maps, () => false, onChange, new DayLoader()), 2500)
  })()
  daylight.loading.catch(() => (daylight.loading = undefined)) // another try next time
  return daylight.loading
}
