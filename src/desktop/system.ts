/** What the parts of the desktop share. */
export const APPS = {
  browser: { title: 'Browser' },
  terminal: { title: 'Terminal' },
  files: { title: 'Files' },
  settings: { title: 'Settings' },
}
export type AppName = keyof typeof APPS
export type Look = 'auto' | 'dark' | 'light'
/** Things in the room that can be reached from the desktop. */
export type RoomAction = 'piano' | 'radio' | 'rain' | 'lamp' | 'day' | 'console'

/** What the desktop can do, for its apps. */
export type System = {
  openPage: (page: string) => void
  openApp: (app: AppName) => void
  room: (action: RoomAction) => void
  leave: () => void
}
