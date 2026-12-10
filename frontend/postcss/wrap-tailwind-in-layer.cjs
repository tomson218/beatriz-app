const path = require('node:path');

/**
 * PostCSS plugin: wraps all CSS generated from `src/tailwind.css` in `@layer tailwind`.
 *
 * Unlayered styles (CSS modules, `src/index.css`) always beat layered ones, so module styles
 * override Tailwind regardless of their order in the bundle. Tailwind only serves shadcn/ui.
 *
 * @type {import('postcss').PluginCreator<void>}
 */
const wrapTailwindInLayer = () => ({
	postcssPlugin: 'wrap-tailwind-in-layer',
	OnceExit(root, { AtRule }) {
		const file = root.source?.input.file;
		if (!file || path.basename(file) !== 'tailwind.css') return;

		const layer = new AtRule({ name: 'layer', params: 'tailwind' });
		layer.append(root.nodes.slice()); // copy: append() moves nodes out of root while iterating
		root.append(layer);
	},
});
wrapTailwindInLayer.postcss = true;

module.exports = wrapTailwindInLayer;
