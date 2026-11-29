import cloudflare from "@astrojs/cloudflare";
import sitemap from "@astrojs/sitemap";
import { defineConfig, logHandlers, svgoOptimizer } from "astro/config";
import browserslist from "browserslist";
import { browserslistToTargets } from "lightningcss";

const isProductionBuild =
	process.argv.includes("build") || process.env.CI === "true";

const cssTargets = browserslistToTargets(
	browserslist(["baseline widely available"]),
);

// Vite's CSS minifier ignores `css.lightningcss.targets` and compiles for `build.cssTarget`
// (esbuild format, defaulting to Vite's own older baseline list), so give it the same targets.
const ESBUILD_BROWSERS = [
	["chrome", "chrome"],
	["edge", "edge"],
	["firefox", "firefox"],
	["safari", "safari"],
	["ios_saf", "ios"],
] as const;
const cssTarget = ESBUILD_BROWSERS.flatMap(([key, name]) => {
	const version = cssTargets[key];
	return version === undefined
		? []
		: [`${name}${version >> 16}.${(version >> 8) & 0xff}`];
});

export default defineConfig({
	site: "https://alexanderniebuhr.me",
	output: "server",
	adapter: cloudflare({
		imageService: {
			build: "compile",
			runtime: "cloudflare-binding",
		},
	}),
	session: false,
	...(isProductionBuild ? { logger: logHandlers.json() } : {}),
	experimental: {
		contentIntellisense: true,
		svgOptimizer: svgoOptimizer(),
		incrementalBuild: true,
	},
	integrations: [sitemap()],
	devToolbar: {
		enabled: false,
	},
	vite: {
		build: {
			cssTarget,
		},
		css: {
			transformer: "lightningcss",
			lightningcss: {
				targets: cssTargets,
				drafts: {
					customMedia: true,
				},
			},
		},
	},
});
