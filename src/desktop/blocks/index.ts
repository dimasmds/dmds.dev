import type { ComponentType } from 'react'
import { Autograder } from './Autograder'
import { Bars, Courses, Figures, History, Points } from './lists'
import { Risk } from './Risk'

/** What a fenced block in an article can be. Any other name is code, shown as it is. */
export const BLOCKS: Record<string, ComponentType<{ text: string }>> = {
  figures: Figures, bars: Bars, points: Points, history: History, courses: Courses, autograder: Autograder, risk: Risk,
}
