# Saloni Asthana · Software Engineer

My portfolio as an explorable 3D world: a floating academy where each place shows one part of my work. There is also a plain version (`#/plain`) for a quick read.

<!-- Live site: add the Vercel link here after deploying -->

## Features

- 3D island with six walk-in places: About, Skills, Experience, Projects, Achievements and Contact
- The Experience staircase climbs floor by floor as you scroll
- A guided tour, a map, keyboard controls (`1`–`6`, `←` `→`, `M`, `Esc`) and shareable links such as `#/archives/quickgpt`
- Plain, accessible version for phones and browsers without WebGL
- Contact form that saves messages to MongoDB and emails them via Resend

## Tech stack

React 19 · TypeScript · Vite · Three.js (React Three Fiber, drei) · Tailwind CSS · GSAP · Motion · Zustand · Vercel serverless functions · MongoDB · Resend · Vitest · Playwright

Every 3D model is built in code. No downloaded models or images are used.

## Run locally

```bash
npm install
npm run dev        # start the dev server
npm run build      # type-check and build into dist/
npm test           # unit tests
npm run test:e2e   # browser tests (run npm run build first)
```

## Project structure

| Folder | What's inside |
|---|---|
| `src/data/` | All content: profile, experience, projects, skills, links |
| `src/world/` | The 3D island and buildings |
| `src/rooms/` | The six walk-in places |
| `src/ui/` | Intro screen, panels, menus |
| `api/` | Contact form backend |
| `tests/` | Unit and end-to-end tests |

## Contact form setup

Copy `.env.example` to `.env.local` and set `MONGODB_URI`, `RESEND_API_KEY` and `OWL_TO`. On Vercel, add the same variables in the project's Environment Variables settings. If they aren't set, the form shows the email address instead.

## Credits

Fonts and icons are listed in [CREDITS.md](CREDITS.md).
