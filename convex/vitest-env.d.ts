interface ImportMeta {
	glob<Module = unknown>(
		pattern: string,
	): Record<string, () => Promise<Module>>;
}
