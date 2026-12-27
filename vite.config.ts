import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			// Tauri serves plain files, so build a static single-page app.
			adapter: adapter({
				fallback: 'index.html'
			}),
			// SvelteKit 3 dropped the built-in `$lib` alias; the app imports use it.
			alias: { $lib: 'src/lib' }
		})
	]
});
