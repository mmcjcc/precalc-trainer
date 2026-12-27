import { SITE_NAME, STORE_NAME } from '../names.ts'

/**
 * index.html as the store app ships it (vite.config.ts): without the lines that fetch Inter from Google, without the web
 * app manifest (no phone reads it inside an app, and it has the site's name), and with the store app's name. The app has
 * to work without a connection, and it must not tell Google each time it opens: the phone's own letters stand in. A
 * screen reader may say the name before the first page has set its own title.
 */
export const storePage = (html: string): string =>
  html
    .replace(/\s*<link\b[^>]*\bfonts\.(?:googleapis|gstatic)\.com[^>]*>/g, '')
    .replace(/\s*<link\b[^>]*\brel="manifest"[^>]*>/, '')
    .replaceAll(SITE_NAME, STORE_NAME)
