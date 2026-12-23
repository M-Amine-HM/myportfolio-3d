# The AI Lab: 3D portfolio

A walkable 3D version of [my portfolio](https://aminehm-portfolio.vercel.app). Scrolling moves the
camera through a lab where each featured project has its own station.

Built with React, Vite and React Three Fiber.

```bash
npm install
npm run dev
npm run build
```

- `src/data/projects.js`: project content. Projects with a `featured` number get a station, in that order
  (a new one also needs an exhibit in `src/lab/Lab.jsx` and a panel). The others go on the wall,
  with a 640x360 cover in `src/assets/covers/<id>.webp`.
- `src/data/stops.js`: where each station and camera stop is.
- `src/ui/Panels.jsx`: what visitors can try at each station.
- `src/lab/`: the 3D scene, one `*Station.jsx` per exhibit.
- `src/data/match.json`, `machines.js`, `comments.js`, `review.js`, `museum.json`: real outputs exported from the projects. The chest at the MedVisionAI station is generated in `chest.js`.
- `src/ui/`: the page text, menu and project details.
