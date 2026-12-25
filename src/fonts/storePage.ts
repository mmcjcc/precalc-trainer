/**
 * index.html as the store app ships it (vite.config.ts): without the lines that fetch Inter from Google. The app has to
 * work without a connection, and it must not tell Google each time it opens. The phone's own letters stand in.
 */
export const withoutGoogleFonts = (html: string): string => html.replace(/\s*<link\b[^>]*\bfonts\.(?:googleapis|gstatic)\.com[^>]*>/g, '')
