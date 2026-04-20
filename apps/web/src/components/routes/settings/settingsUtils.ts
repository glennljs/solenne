export const getInitials = (name: string | undefined | null): string => {
	if (!name) return "?";

	return name
		.trim()
		.split(/\s+/)
		.map((part) => part[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();
};
