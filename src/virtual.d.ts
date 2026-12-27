/** Where the files of the room are: public/room, see vite/roomFiles.ts. */
declare const __ROOM__: string

/** The list of content/notebooks, the newest first: see vite/reading.ts. */
declare module 'virtual:notebooks' {
  const notebooks: import('../vite/notebooks').NotebookEntry[]
  export default notebooks
}
