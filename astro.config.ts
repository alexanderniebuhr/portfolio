import cloudflare from "@astrojs/cloudflare";
import sitemap from "@astrojs/sitemap";
import { defineConfig, logHandlers, svgoOptimizer } from "astro/config";
import browserslist from "browserslist";
import {
	browserslistToTargets,
	type Targets,
	transform as transformCss,
} from "lightningcss";

const isProductionBuild =
	process.argv.includes("build") || process.env.CI === "true";

const cssTargets = browserslistToTargets(
	browserslist(["baseline widely available"]),
);

function lightningCssMinifyPlugin(targets: Targets) {
	return {
		name: "lightningcss-minify-targets",
		enforce: "post" as const,
		generateBundle(
			_options: unknown,
			bundle: Record<
				string,
				{ type: string; fileName: string; source?: string | Uint8Array }
			>,
		) {
			for (const output of Object.values(bundle)) {
				if (
					output.type !== "asset" ||
					!output.fileName.endsWith(".css") ||
					output.source === undefined
				) {
					continue;
				}
				const sourceBytes =
					typeof output.source === "string"
						? Buffer.from(output.source)
						: Buffer.from(output.source);
				const { code } = transformCss({
					filename: output.fileName,
					code: sourceBytes,
					targets,
					minify: true,
					drafts: {
						customMedia: true,
					},
				});
				output.source = Buffer.from(code).toString("utf8");
			}
		},
	};
}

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
			cssMinify: false,
		},
		plugins: [lightningCssMinifyPlugin(cssTargets)],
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
