import type { AddonSummary, InstalledAddon } from "./types";

/** Resolve a CurseForge mod id from browse/installed card fields. */
export function resolveAddonModId(options: {
	id?: number | null;
	curseforgeId?: number | null;
}): number | null {
	if (typeof options.id === "number" && options.id > 0) {
		return options.id;
	}
	if (typeof options.curseforgeId === "number" && options.curseforgeId > 0) {
		return options.curseforgeId;
	}
	return null;
}

/** Header fallback used while Installed-tab detail is loading. */
export function listingAddonFromInstalled(
	addon: InstalledAddon,
	modId: number,
): AddonSummary {
	return {
		id: modId,
		slug: addon.curseforgeSlug?.trim() || "",
		name: addon.title,
		author: addon.author || "",
		summary: addon.notes || "",
		thumbnailUrl: addon.thumbnailUrl || "",
		downloadCount: addon.downloadCount ?? 0,
		updatedAt: addon.updatedAt || "",
		latestGameVersion: addon.latestGameVersion || "",
		categories: addon.categories,
		flavors: addon.flavors,
		websiteUrl: addon.websiteUrl || "",
		latestFileId: addon.fileId ?? null,
	};
}

/** Lightweight HTML cleanup before rendering CurseForge description. */
export function sanitizeAddonHtml(html: string): string {
	return html
		.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
		.replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
		.replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, "")
		.replace(/<embed[\s\S]*?>/gi, "")
		.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
		.replace(/javascript:/gi, "");
}

const CURSEFORGE_ORIGIN = "https://www.curseforge.com";

/** Resolve http(s) URLs from description markup (relative → CurseForge). */
export function resolveExternalHref(href: string): string | null {
	const trimmed = href.trim();
	if (!trimmed || trimmed.startsWith("#")) return null;
	try {
		const url = new URL(trimmed, CURSEFORGE_ORIGIN);
		if (url.protocol !== "http:" && url.protocol !== "https:") return null;
		return url.toString();
	} catch {
		return null;
	}
}
