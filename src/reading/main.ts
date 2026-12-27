import '@fontsource-variable/schibsted-grotesk/wght.css'
import './reading.css'
import './text.css'
import { drawDiagrams } from './drawDiagrams'

/** The pages for reading are complete without this. It only draws the diagrams in them. */
drawDiagrams(document.body)
