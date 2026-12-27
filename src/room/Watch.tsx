import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { arrived } from './loading'

/** The size of the picture, for the parts that live outside it. */
export function Measure({ onSize }: { onSize: (size: { width: number; height: number }) => void }) {
  const { width, height } = useThree((s) => s.size)
  useEffect(() => onSize({ width, height }), [width, height, onSize])
  return null
}

/** Says when the room is on screen for the first time, so that it can be uncovered. */
export function FirstPicture({ onShown }: { onShown: () => void }) {
  const drawn = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [invalidate])
  useFrame(() => {
    if (++drawn.current > 2) return
    if (drawn.current < 2) return invalidate()
    arrived({ ready: true })
    onShown()
  })
  return null
}
