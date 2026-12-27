import { useEffect, useRef, useState } from 'react'
import { roomTime } from '../roomTime'

/** The time of day in the room, and the lamp that goes with it. */
export function useLight(at: string) {
  const [phase, setPhase] = useState(roomTime.phase)
  const [day, setDay] = useState(roomTime.light) // it is light outside
  const [wish, setWish] = useState<boolean | null>(null) // until someone switches the lamp, it goes with the light
  const [clockText, setClockText] = useState('') // while someone looks at the clock
  const lampOn = wish ?? !day
  useEffect(() => {
    const look = () => {
      setPhase(roomTime.phase)
      setDay((old) => {
        if (old !== roomTime.light) setWish(null)
        return roomTime.light
      })
      setClockText(at === 'Clock' ? roomTime.text : '')
    }
    look()
    const timer = setInterval(look, 2000)
    const stop = roomTime.watch(look)
    return () => {
      clearInterval(timer)
      stop()
    }
  }, [at])

  // The lights of the keyboard are at their best without the lamp, which comes back on afterwards.
  const dimmed = useRef<{ wish: boolean | null } | null>(null)
  useEffect(() => {
    if (at === 'Keyboard') {
      if (!lampOn) return
      dimmed.current = { wish }
      setWish(false)
    } else if (dimmed.current) {
      if (wish === false) setWish(dimmed.current.wish)
      dimmed.current = null
    }
  }, [at]) // only on the way there and back

  return { phase, day, lampOn, setLampOn: setWish, clockText, /** On to the next part of the day. */ turnDay: () => roomTime.travel(roomTime.next.minute) }
}
