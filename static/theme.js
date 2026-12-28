// Runs before the first paint, so the window never flashes in the wrong
// colours. themeStore.svelte.ts takes over once the app has loaded.
(function () {
	var theme = localStorage.getItem('scriptty-theme');
	if (theme !== 'dark' && theme !== 'light')
		theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
	document.documentElement.setAttribute('data-theme', theme);
})();
