# dmds.dev

My home page: a tour of my workspace in 3D, and my notebooks. Three.js and React, with a room made and lit in Blender.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build
```

Netlify builds every push to `master` and puts it live. A pull request gets a preview first.

## Add a notebook

Copy `content/notebooks/_contoh.md` to `content/notebooks/<address>.md` and write. An audio version is a file with the same name beside it: `<address>.mp3`. Pictures go to `content/notebooks/pictures/`.

The notebook is then a page of its own at `/notebooks/<address>/`, complete without a script, with what search engines want to know. It is also in the list, on the computer in the room, in `rss.xml` and in `sitemap.xml`.

| At the top | |
| --- | --- |
| `title`, `date` | Needed. The date looks like `2026-12-31`. |
| `about` | Needed: `Leadership`, `Family`, `Faith`, `Technology` or `Stories`. |
| `tags` | With commas between them. They decide what is under "Baca juga". |
| `summary` | For search engines and previews of the link. Without it, the first lines. |

## Add a portfolio article

Copy `content/portfolio/_example.md` to `content/portfolio/<address>.md` and write. That is all: the page, the list of my work, the files, the terminal and the text for search engines follow by themselves. The address is then `/#monitor-<address>`.

| At the top | |
| --- | --- |
| `title`, `summary` | Needed. |
| `order` | Its place among the others. Without it, last. |
| `figure` | A number and what it counts: `150,000+ \| submissions graded` |
| `next` | Where to go on, and why: `monolith \| The codebase behind it.` Without it, the article after this one. |
| `role`, `tagline` | Only for the articles that tell the story on the page "My work". Others are listed below it. |

Pictures lie next to the file. A file whose name starts with `_` is a draft. The build stops with the name of the file if something is missing or a link leads nowhere.

Special blocks are fenced code with one of these names: `figures`, `bars`, `points`, `history`, `courses`, `autograder`, `risk`. The first five show what is in them, one row for each line; the last two are small programs of their own. To add one, write a component and put it in `src/desktop/blocks/index.ts`.

## Where things are

| | |
| --- | --- |
| `content/` | Notebooks and portfolio articles |
| `src/App.tsx` | The tour: where the visitor is, and what happens when they touch something |
| `src/tour/` | Its parts: music, sounds, light, keyboard, address |
| `src/room/` | The scene: loading it, and making it ready to be drawn |
| `src/light/` | The baked light and the materials that use it |
| `src/objects/` | Things that do something: cup, keyboard, lanyard, curtains, games, music book |
| `src/camera/`, `src/sound/`, `src/ui/` | Moving around, what is heard, and the words and buttons |
| `src/reading/` | The pages for reading: styles, and the diagrams |
| `src/desktop/` | The computer on the monitor, with its browser and terminal |
| `src/cards/` | The card table on the MacBook |
| `src/things.ts` | What can be touched, and which view leads to which |
| `vite/` | What happens while building: notebooks and articles are read, their pages, feed and sitemap written |
| `public/room/` | What the room loads: model, light, music, pictures. Made by the scripts below |
| `blender/` | The room itself: `npm run model` |
| `scripts/` | Packing the model and the light |
