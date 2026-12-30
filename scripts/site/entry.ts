// The parts of the app that also run on the website: Malayalam typing and the
// front page of a script. `npm run site` puts them in docs/scriptty.js.
export { MozhiEngine } from '$lib/editor/input/mozhi';
export { fontsReady, setFrontPage } from '$lib/frontPage';
export { LAYOUTS, pageArtSvg, surpriseArt, svgUrl } from '$lib/titleArt';
