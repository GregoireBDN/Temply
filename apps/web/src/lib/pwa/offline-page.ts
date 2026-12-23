import { colors } from '@temply/tokens'
import { APP_NAME } from './manifest'

const theme = ({
  background,
  foreground,
  muted,
  mutedForeground,
  primary,
  primaryForeground,
}: typeof colors.light) =>
  `--bg:${background};--fg:${foreground};--disc:${muted};--icon:${mutedForeground};--key:${primary};--on-key:${primaryForeground}`

/**
 * What a full page load shows without a connection. Complete in itself, since
 * nothing else can be loaded, and with nothing of the user in it.
 */
export const offlinePage = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="${colors.light.background}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${colors.dark.background}" media="(prefers-color-scheme: dark)">
<title>Hors ligne · ${APP_NAME}</title>
<style>
:root{color-scheme:light dark;${theme(colors.light)}}
@media (prefers-color-scheme:dark){:root{${theme(colors.dark)}}}
body{margin:0;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;background:var(--bg);color:var(--fg);font-family:system-ui,sans-serif;text-align:center}
span{display:grid;place-items:center;width:96px;height:96px;border-radius:50%;background:var(--disc);color:var(--icon)}
h1{margin:0;font-size:24px}
button{min-height:48px;padding:0 20px;border:0;border-radius:12px;background:var(--key);color:var(--on-key);font:inherit;font-weight:500}
</style>
</head>
<body>
<span aria-hidden="true"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 2 20 20"/><path d="M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193"/><path d="M21.532 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07"/></svg></span>
<h1>Hors ligne</h1>
<button type="button" onclick="location.reload()">Réessayer</button>
<script>
addEventListener('online',function(){location.reload()})
// The network is there, the server is not: try again by itself.
if(navigator.onLine)setTimeout(function(){location.reload()},5000)
</script>
</body>
</html>`
