import { useEffect, useMemo, useRef, useState } from 'react'
import { Radio, STATIONS } from '../sound/radio'
import { Rain } from '../sound/rain'

/** The radio in the speaker. `onNews` runs when it has something to say about what it plays. */
export function useRadio(onNews: () => void) {
  const radio = useMemo(() => new Radio(), [])
  const [state, setState] = useState(radio.state)
  const [, setStation] = useState(0)
  const news = useRef(onNews)
  news.current = onNews
  useEffect(() => {
    radio.onChange = () => {
      setState(radio.state)
      setStation(radio.station)
      if (radio.state !== 'off') news.current()
    }
    return () => radio.stop()
  }, [radio])
  return { radio, state, on: state === 'on' || state === 'tuning', station: STATIONS[radio.station], isLast: radio.station === STATIONS.length - 1 }
}

/** The rain in the headphones. */
export function useRain(wake: () => AudioContext) {
  const rain = useMemo(() => new Rain(), [])
  const [raining, setRaining] = useState(false)
  const turnRain = (on: boolean) => {
    if (on) rain.start(wake())
    else rain.stop()
    setRaining(on)
  }
  return { raining, turnRain }
}
