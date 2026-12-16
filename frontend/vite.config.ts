import { execFile } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const CAR_MODULE = 'virtual:car-drawing'
const CAR_DIR = resolve(import.meta.dirname, 'src/car')

/** The /car page's drawing, built in Node instead of the browser: it takes
 *  about 1.5 s, nearly all in the rear wing's gap solver. A fresh child
 *  process each time, so a dev server always sees the newest drawing files;
 *  changing one reloads the page. */
function carDrawing(): Plugin {
  const resolved = '\0' + CAR_MODULE
  // Locally the page is car.html; on Vercel, /car (vercel.json rewrites it).
  // This makes the navbar's /car link work in `npm run dev` and `preview` too.
  const rewrite: Connect.NextHandleFunction = (req, _res, next) => {
    if (req.url === '/car' || req.url?.startsWith('/car?')) req.url = req.url.replace('/car', '/car.html')
    next()
  }
  return {
    name: 'car-drawing',
    resolveId: (id) => (id === CAR_MODULE ? resolved : undefined),
    async load(id) {
      if (id !== resolved) return
      for (const file of readdirSync(CAR_DIR)) if (file.endsWith('.ts')) this.addWatchFile(resolve(CAR_DIR, file))
      const { stdout } = await promisify(execFile)(
        process.execPath,
        ['--experimental-strip-types', '--no-warnings', 'scripts/car-build.ts'],
        { cwd: import.meta.dirname, maxBuffer: 32 * 1024 * 1024 },
      )
      const parts: Record<string, unknown> = JSON.parse(stdout)
      return Object.entries(parts).map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};`).join('\n')
    },
    configureServer(server) {
      server.middlewares.use(rewrite)
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), carDrawing()],
  build: {
    rolldownOptions: {
      // admin.html is a second entry (served at /admin via vercel.json) so
      // the admin page never touches the public bundle. car.html is the
      // third (/car), so the home page doesn't carry the car drawing.
      input: {
        index: 'index.html',
        admin: 'admin.html',
        car: 'car.html',
      },
    },
  },
})
