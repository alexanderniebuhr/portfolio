export interface LinkItem {
	readonly label: string;
	readonly href: string;
	readonly description?: string;
}

export interface FocusArea {
	readonly title: string;
	readonly summary: string;
	readonly meta: string;
}

export interface ExperienceEntry {
	readonly role: string;
	readonly organization: string;
	readonly organizationUrl?: string;
	readonly period: string;
	readonly location: string;
	readonly summary: string;
	readonly highlights: readonly string[];
}

export interface ProjectItem {
	readonly name: string;
	readonly role: string;
	readonly href: string;
	readonly summary: string;
	readonly tags: readonly string[];
}

export interface CapabilityGroup {
	readonly title: string;
	readonly items: string;
}

export interface CertificationItem {
	readonly title: string;
	readonly issuer: string;
	readonly kind: "certification" | "course";
	readonly issued: string;
	readonly expires?: string;
	readonly summary: string;
	readonly courseUrl: string;
	readonly credentialUrl?: string;
	readonly pdfHref: string;
	readonly pdfFilename: string;
	readonly featured?: boolean;
}

export const SITE = {
	name: "Alexander Niebuhr",
	role: "Staff Engineer & Astro Core Maintainer",
	location: "Lübeck, Germany",
	url: "https://alexanderniebuhr.me",
	email: "alexander@craftlions.com",
	description:
		"Staff Engineer with 10+ years of experience in web platforms, cloud-native developer tooling, modern CSS, and accessible interfaces. Astro Core Maintainer and founder of craftlions.",
	summary:
		"Staff Engineer with 10+ years of experience building scalable backend systems, cloud-native developer infrastructure, modern browser-native web platforms, and accessible user interfaces. Core Maintainer of Astro and founder of craftlions. Collaborated with engineers from Google, Meta, Cloudflare, and Vercel, including early foundational work that later evolved into Cloudflare Software Factory.",
} as const;

export const IMPRINT = {
	name: "Alexander Niebuhr",
	street: "Amandus-Voigt-Str. 8",
	city: "23617 Stockelsdorf",
	country: "Germany",
	email: "alexander@craftlions.com",
	company: "craftlions UG (haftungsbeschränkt)",
} as const;

export const LINKS = {
	github: "https://github.com/alexanderniebuhr",
	linkedin: "https://www.linkedin.com/in/alexanderniebuhr/",
	x: "https://x.com/realalexniebuhr",
	craftlions: "https://craftlions.com",
	garden: "https://alexanderniebuhr.garden",
} as const;

export const SOCIAL_LINKS: readonly LinkItem[] = [
	{
		label: "GitHub",
		href: LINKS.github,
		description: "Open-source work and repositories",
	},
	{
		label: "LinkedIn",
		href: LINKS.linkedin,
		description: "Career history and professional updates",
	},
	{
		label: "X",
		href: LINKS.x,
		description: "Short notes on web platforms and tooling",
	},
	{
		label: "craftlions",
		href: LINKS.craftlions,
		description: "Technical advisory and software engineering",
	},
	{
		label: "Garden",
		href: LINKS.garden,
		description: "Digital garden and technical notes",
	},
] as const;

export const FOCUS_AREAS: readonly FocusArea[] = [
	{
		title: "Web Platforms & Developer Infrastructure",
		summary:
			"Core maintainer of Astro, partnering with Cloudflare and AWS to improve hosting adapters, Vite Environment API workflows, and local-to-production parity.",
		meta: "Astro · Cloudflare Workers · AWS",
	},
	{
		title: "AI-Enabled Engineering Workflows",
		summary:
			"Contributed early foundational work that later evolved into Cloudflare Software Factory, alongside production triage and security automation for open-source ecosystems.",
		meta: "Automation · Tooling · Reliability",
	},
	{
		title: "Modern CSS & Browser-Native Features",
		summary:
			"Intrinsic fluid layouts grounded in Every Layout, Cascade Layers, Container Queries, Subgrid, View Transitions, and progressive enhancement with minimal client JavaScript.",
		meta: "Every Layout · Subgrid · Container Queries",
	},
	{
		title: "Accessibility & Inclusive Design",
		summary:
			"Semantic landmarks, keyboard-first interactions, WCAG contrast and Forced Colors Mode support, OS text scaling, and layouts resilient from 320px to 400% zoom.",
		meta: "WCAG · Semantic HTML · Inclusive UX",
	},
] as const;

export const EXPERIENCE: readonly ExperienceEntry[] = [
	{
		role: "Founder & Staff Engineer",
		organization: "craftlions",
		organizationUrl: "https://craftlions.com",
		period: "May 2024 – Present",
		location: "Lübeck, Germany",
		summary:
			"Independent technical advisory, platform engineering, and hands-on product delivery for teams building durable web and cloud systems.",
		highlights: [
			"Partnered with Cloudflare and AWS engineering teams to streamline deployment workflows and improve developer experience across Astro hosting adapters.",
			"Collaborated with engineers from Google, Meta, Cloudflare, and Vercel on open-source web platform architecture, standards alignment, and developer tooling.",
			"Engineered early foundational automation workflows and architecture patterns that later evolved into Cloudflare Software Factory.",
			"Advised engineering teams on adopting production AI-enabled internal workflows, cloud-native infrastructure, and maintainable full-stack delivery.",
		],
	},
	{
		role: "Core Maintainer",
		organization: "Astro",
		organizationUrl: "https://github.com/withastro/astro",
		period: "Jun 2025 – Present · Contributor since Aug 2023",
		location: "Open Source",
		summary:
			"Core framework steward shaping Astro's technical roadmap, edge runtime integrations, and open-source ecosystem health.",
		highlights: [
			"Reduced open issue backlog by 50%+ (from 200+ to under 100) by building and integrating an AI triage bot into Astro's maintenance workflow.",
			"Identified and resolved dozens of high and critical security vulnerabilities by contributing automated AI security-scanning workflows.",
			"Partnered with Cloudflare to integrate Vite's Environment API into @astrojs/cloudflare, closing the local dev-to-production runtime gap and enabling custom Worker / Durable Object entrypoints.",
			"Stewarded framework roadmap planning, architectural RFCs, and community pull requests while co-maintaining astro-tips.dev under Astrolicious.",
		],
	},
	{
		role: "Senior Software Engineer (DevOps)",
		organization: "Cense AG",
		period: "Sep 2023 – Oct 2023",
		location: "Remote",
		summary:
			"Cloud infrastructure and CI/CD automation for a Glassnode spin-off building automated, scalable crypto compliance and AML solutions.",
		highlights: [
			"Cut production cloud infrastructure costs by 2× by provisioning and right-sizing Terraform-managed infrastructure.",
			"Accelerated deployment speed by 50% and raised code quality metrics by 25% by engineering GitLab CI pipelines with automated static code analysis.",
		],
	},
	{
		role: "Senior Backend Engineer (Platform)",
		organization: "Glassnode",
		period: "Jan 2023 – Aug 2023",
		location: "Remote",
		summary:
			"Backend performance engineering and persistence-layer scaling for high-throughput on-chain analytics systems.",
		highlights: [
			"Reduced latency on hot backend operations from O(n) to O(1) by profiling production bottlenecks and redesigning core data structures.",
			"Increased supported customer portfolio scale by 50% through database index optimization, schema simplification, and batched persistence patterns.",
			"Elevated team-wide backend maintainability via code reviews, engineering guidance, and shared backend best practices across the team.",
			"Evaluated and introduced technical improvements based on emerging tools and patterns to strengthen platform performance and developer efficiency.",
		],
	},
	{
		role: "Senior Software Engineer",
		organization: "Fricke Holding GmbH",
		period: "Jul 2021 – Dec 2022",
		location: "Hamburg, Germany (Hybrid)",
		summary:
			"End-to-end architecture, global cloud delivery, and Agile team leadership for an international agricultural machinery platform.",
		highlights: [
			"Developed and launched a multi-brand agricultural machinery database across 10 countries for 2,500+ clients, generating $300k in annual revenue using PostgreSQL, GraphQL, TypeScript, Web Components, and Svelte.",
			"Executed end-to-end full-stack delivery and globally distributed cloud deployment on AWS RDS, Cloudflare Workers and Pages, containers, and global load balancers.",
			"Formalized best practices into templates, authored an internal knowledge base, and trained junior engineers on algorithms and code standards, improving team effectiveness by 50%.",
			"Led weekly Agile/Scrum sprints for a team of six — identifying and prioritizing blockers, delegating estimated tasks, and triaging backlogs — reducing meeting times by 2 hours.",
		],
	},
	{
		role: "Developer",
		organization: "Fricke Holding GmbH",
		period: "May 2019 – Jul 2021",
		location: "Hamburg, Germany (Hybrid)",
		summary:
			"Cloud-native platform modernization, mobile product features, and engineering quality practices across web and mobile applications.",
		highlights: [
			"Led the system transition from Kubernetes to edge computing using Infrastructure as Code with Pulumi and GitHub Actions across AWS, GCP, and Azure, cutting costs by 50% and reducing deployment times from 30 to 5 minutes.",
			"Researched user requirements with business owners and converted design mockups into interactive prototypes.",
			"Established code reviews, pair programming, unit test plans, and technical documentation to reduce outages and bugs, improving uptime and lowering support requests.",
			"Built and deployed a text recognition feature using Swift's and Google's text recognition APIs in iOS and Android apps, reducing average search time for 20,000+ clients by 4×.",
		],
	},
	{
		role: "Full Stack Developer",
		organization: "Tales of Taste GmbH",
		period: "Feb 2018 – Apr 2019",
		location: "Hamburg, Germany",
		summary:
			"Cross-platform mobile development, eCommerce delivery, deployment standardization, and business intelligence reporting.",
		highlights: [
			"Engineered, implemented, and maintained a React Native wine search app supporting iOS and Android.",
			"Standardized company-wide deployment processes with CI/CD, code reviews, automated testing, and infrastructure monitoring, lowering deployment times by 50%.",
			"Delivered multiple eCommerce websites using Shopware and WordPress, backed by a PHP and Drupal CRM, over a 12-month roadmap.",
			"Built an interactive SQL-backed business intelligence reporting function and Metabase KPI dashboards to identify anomalies, trends, and sales opportunities.",
		],
	},
	{
		role: "Developer (Part-time)",
		organization: "Tales of Taste GmbH",
		period: "Apr 2016 – Jan 2018",
		location: "Hamburg, Germany",
		summary:
			"Backend web development and UX/UI collaboration focused on user retention and product concepting.",
		highlights: [
			"Co-developed the website backend using PHP and identified critical design components required to improve user retention rates.",
			"Collaborated with designers to conduct UX/UI analysis and create concept mockups.",
		],
	},
] as const;

export const PROJECTS: readonly ProjectItem[] = [
	{
		name: "withastro/astro",
		role: "Core Maintainer",
		href: "https://github.com/withastro/astro",
		summary:
			"Core framework maintenance, Cloudflare adapter architecture, Durable Object & custom Worker entrypoints, Vite Environment API integration, and automated triage/security workflows.",
		tags: ["TypeScript", "Vite", "Cloudflare Workers"],
	},
	{
		name: "astrolicious/astro-tips.dev",
		role: "Co-creator & Maintainer",
		href: "https://github.com/astrolicious/astro-tips.dev",
		summary:
			"Community-driven handbook of practical recipes, deep dives, and architecture patterns that go beyond the official Astro documentation.",
		tags: ["Astro", "MDX", "Community"],
	},
	{
		name: "astro-cloudflare-template",
		role: "Author",
		href: "https://github.com/alexanderniebuhr/astro-cloudflare-template",
		summary:
			"Opinionated, production-ready template pairing Astro with Cloudflare Workers, modern CSS tooling, strict type-checking, and automated CI previews.",
		tags: ["Astro", "Cloudflare", "Template"],
	},
	{
		name: "prettier-plugin-unocss",
		role: "Author",
		href: "https://github.com/alexanderniebuhr/prettier-plugin-unocss",
		summary:
			"Prettier plugin for deterministic class sorting across UnoCSS codebases, continuing earlier open-source work with the WindiCSS organization.",
		tags: ["CSS Tooling", "Prettier", "OSS"],
	},
	{
		name: "mclimate (Home Assistant)",
		role: "Author",
		href: "https://github.com/alexanderniebuhr/mclimate",
		summary:
			"Open-source Home Assistant integration for MClimate LoRaWAN devices via ChirpStack and The Things Stack, starting with the Vicki smart radiator thermostat.",
		tags: ["Python", "LoRaWAN", "IoT"],
	},
	{
		name: "craftlions",
		role: "Founder",
		href: "https://craftlions.com",
		summary:
			"Focused software engineering, architecture advisory, and team workshops centered on legible systems, async collaboration, and long-term maintainability.",
		tags: ["Advisory", "Architecture", "Workshops"],
	},
] as const;

export const CAPABILITIES: readonly CapabilityGroup[] = [
	{
		title: "Platforms & Cloud",
		items:
			"Cloudflare Workers & Images, AWS (RDS, Amplify, serverless), Terraform, Containers, GitLab CI / GitHub Actions, distributed observability.",
	},
	{
		title: "Web & Frontend Architecture",
		items:
			"Astro, TypeScript, Modern CSS (Cascade Layers, Container Queries, Subgrid, View Transitions), Every Layout, Web Components, Accessibility (WCAG).",
	},
	{
		title: "Backend & Data Systems",
		items:
			"Node.js, PostgreSQL, GraphQL, performance profiling, algorithmic optimization, schema design, high-throughput APIs.",
	},
	{
		title: "Languages",
		items:
			"German (Native), English (Full professional proficiency), French & Spanish (Elementary).",
	},
] as const;

export const CERTIFICATIONS: readonly CertificationItem[] = [
	{
		title: "Claude Certified Architect – Professional",
		issuer: "Anthropic",
		kind: "certification",
		issued: "Dec 2026",
		expires: "Dec 2027",
		summary:
			"Enterprise-scale Claude solution architecture spanning integration design, evaluation suites, observability, layered guardrails, and production governance.",
		courseUrl:
			"https://anthropic-partners.skilljar.com/claude-certified-architect-professional-certification",
		credentialUrl:
			"https://www.credly.com/badges/3c91c4f7-89c4-41eb-9e68-e2269d2ba904",
		pdfHref: "/certifications/claude-certified-architect-professional.pdf",
		pdfFilename:
			"alexander-niebuhr-claude-certified-architect-professional.pdf",
		featured: true,
	},
	{
		title: "Model Context Protocol: Advanced Topics",
		issuer: "Anthropic Academy",
		kind: "course",
		issued: "Dec 2026",
		summary:
			"Production MCP server patterns including sampling, progress and logging notifications, roots-based file access, and stdio / StreamableHTTP transports.",
		courseUrl:
			"https://anthropic.skilljar.com/model-context-protocol-advanced-topics",
		pdfHref: "/certifications/model-context-protocol-advanced-topics.pdf",
		pdfFilename: "alexander-niebuhr-model-context-protocol-advanced-topics.pdf",
	},
	{
		title: "Claude Code in Action",
		issuer: "Anthropic Academy",
		kind: "course",
		issued: "Dec 2026",
		summary:
			"Steering long Claude Code sessions with CLAUDE.md, skills, hooks, permission modes, headless CI automation, and autonomous run verification.",
		courseUrl: "https://anthropic.skilljar.com/claude-code-in-action",
		pdfHref: "/certifications/claude-code-in-action.pdf",
		pdfFilename: "alexander-niebuhr-claude-code-in-action.pdf",
	},
	{
		title: "Introduction to Model Context Protocol",
		issuer: "Anthropic Academy",
		kind: "course",
		issued: "Dec 2026",
		summary:
			"Building Model Context Protocol servers and clients from scratch around tools, resources, and prompts.",
		courseUrl:
			"https://anthropic.skilljar.com/introduction-to-model-context-protocol",
		pdfHref: "/certifications/introduction-to-model-context-protocol.pdf",
		pdfFilename: "alexander-niebuhr-introduction-to-model-context-protocol.pdf",
	},
	{
		title: "Claude with the Anthropic API",
		issuer: "Anthropic Academy",
		kind: "course",
		issued: "Dec 2026",
		summary:
			"End-to-end Claude API engineering covering prompt evaluation, tool use, RAG pipelines, prompt caching, multimodal inputs, and agent workflows.",
		courseUrl: "https://anthropic.skilljar.com/claude-with-the-anthropic-api",
		pdfHref: "/certifications/claude-with-the-anthropic-api.pdf",
		pdfFilename: "alexander-niebuhr-claude-with-the-anthropic-api.pdf",
	},
	{
		title: "Claude with Amazon Bedrock",
		issuer: "Anthropic Academy",
		kind: "course",
		issued: "Dec 2026",
		summary:
			"Deploying and integrating Claude models on AWS Bedrock with structured outputs, tool calling, RAG, prompt caching, and evaluation workflows.",
		courseUrl: "https://anthropic.skilljar.com/claude-in-amazon-bedrock",
		pdfHref: "/certifications/claude-with-amazon-bedrock.pdf",
		pdfFilename: "alexander-niebuhr-claude-with-amazon-bedrock.pdf",
	},
	{
		title: "Claude with Google Vertex AI",
		issuer: "Anthropic Academy",
		kind: "course",
		issued: "Dec 2026",
		summary:
			"Integrating and operating Claude models on Google Cloud Vertex AI across streaming APIs, tool use, retrieval pipelines, and production patterns.",
		courseUrl: "https://anthropic.skilljar.com/claude-with-google-vertex",
		pdfHref: "/certifications/claude-with-google-vertex-ai.pdf",
		pdfFilename: "alexander-niebuhr-claude-with-google-vertex-ai.pdf",
	},
	{
		title: "Claude 101",
		issuer: "Anthropic Academy",
		kind: "course",
		issued: "Dec 2026",
		summary:
			"Core Claude features, projects, artifacts, skills, tool integrations, and research workflows.",
		courseUrl: "https://anthropic.skilljar.com/claude-101",
		pdfHref: "/certifications/claude-101.pdf",
		pdfFilename: "alexander-niebuhr-claude-101.pdf",
	},
	{
		title: "AI Fluency: Framework & Foundations",
		issuer: "Anthropic Academy",
		kind: "course",
		issued: "Dec 2026",
		summary:
			"Practical 4D collaboration framework (Delegation, Description, Discernment, Diligence) developed with UCC and Ringling College for responsible AI use.",
		courseUrl:
			"https://anthropic.skilljar.com/ai-fluency-framework-foundations",
		pdfHref: "/certifications/ai-fluency-framework-and-foundations.pdf",
		pdfFilename: "alexander-niebuhr-ai-fluency-framework-and-foundations.pdf",
	},
] as const;
