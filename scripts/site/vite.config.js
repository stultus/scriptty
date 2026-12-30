import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const path = (to) => fileURLToPath(new URL(to, import.meta.url));

// Writes docs/scriptty.js and touches nothing else in docs/
export default defineConfig({
	configFile: false,
	publicDir: false,
	resolve: { alias: { $lib: path('../../src/lib') } },
	build: {
		target: 'es2022',
		outDir: path('../../docs'),
		emptyOutDir: false,
		lib: { entry: path('entry.ts'), formats: ['es'], fileName: () => 'scriptty.js' }
	}
});
