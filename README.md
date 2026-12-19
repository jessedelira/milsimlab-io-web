# MilSim Lab Web

Browser front-end for MilSim Lab. Built with Vite 8 and SolidJS 2, designed for desktop and laptop use.

Use Node.js 26.15.0 and run `npm ci` to install dependencies.

## Stack

- SolidJS 2 (`solid-js` + `@solidjs/web`) with Solid Router 2
- Vite 8 with `@solidjs/vite-plugin` and Tailwind CSS 4
- Icons are vendored in `src/components/icon` (Heroicons outline), because
  `solid-heroicons` is built against Solid 1.

## Available Scripts

In the project directory, you can run:

### `npm run dev` or `npm start`

Runs the app in development mode.<br>
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.

### `npm run build`

Builds the app for production to the `dist` folder.<br>
It correctly bundles Solid in production mode and optimizes the build for the best performance.

## Deployment

The app is deployed via docker container (see `Dockerfile`) and served with Caddy. You can also deploy the `dist` folder to any static host provider.

- ideas you can share links that a user or org can set as public to view
