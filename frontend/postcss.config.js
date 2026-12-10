export default {
	plugins: {
		tailwindcss: {},
		autoprefixer: {},
		// Tailwind goes into a cascade layer, so CSS module styles always win (see the plugin file).
		'./postcss/wrap-tailwind-in-layer.cjs': {},
	},
};
