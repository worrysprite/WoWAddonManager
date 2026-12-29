import { convertFileSrc } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import * as api from "../api";
import { resolveExternalHref, sanitizeAddonHtml } from "../addonDetail";
import { useI18n, type MessageKey } from "../i18n";
import { translateInstallLabel } from "../i18n/catalogLabels";
import type { LocaleCode } from "../i18n/messages";
import type { AddonDetail, AddonJobProgress, AddonSummary, WowInstall } from "../types";
import { compatibleInstalls, formatDate, formatDownloads } from "../utils";
import type { BrowseInstallState } from "./AddonCard";

async function openDescriptionLink(href: string): Promise<void> {
	const url = resolveExternalHref(href);
	if (!url) return;
	try {
		await openUrl(url);
	} catch (err) {
		console.error("failed to open external url", url, err);
	}
}

function descriptionLinkFromEvent(event: ReactMouseEvent): string | null {
	const target = event.target;
	if (!(target instanceof Element)) return null;
	const anchor = target.closest("a");
	if (!anchor) return null;
	return anchor.getAttribute("href");
}

/** Left / middle click on description anchors → system browser (not in-app WebView). */
function onDescriptionActivate(event: ReactMouseEvent<HTMLDivElement>): void {
	const href = descriptionLinkFromEvent(event);
	if (!href) return;
	const isPrimary = event.type === "click" && event.button === 0;
	const isMiddle = event.type === "auxclick" && event.button === 1;
	if (!isPrimary && !isMiddle) return;
	event.preventDefault();
	event.stopPropagation();
	void openDescriptionLink(href);
}

type Props = {
	modId: number;
	fallbackTitle?: string;
	onClose: () => void;
	/** Browse detail shows version dropdown + Install; Installed detail shows Delete. */
	actionMode?: "browse" | "installed";
	installs?: WowInstall[];
	/** Same flavor filter as the Browse list item; empty = no extra filter. */
	selectedFlavorTypeIds?: number[];
	/** List-item addon used for version filtering and header fallback. */
	listingAddon?: AddonSummary | null;
	installStateById?: Record<string, BrowseInstallState>;
	onInstall?: (addon: AddonSummary, installId: string) => void;
	onDelete?: () => void;
	deleteBusy?: boolean;
};

function resolveMediaSrc(url: string): string {
	if (/^https?:\/\//i.test(url) || url.startsWith("data:") || url.startsWith("asset:")) {
		return url;
	}
	try {
		return convertFileSrc(url);
	} catch {
		return url;
	}
}

/** Same human label as「安装到 {label}」(flavor Chinese name / client label). */
function installVersionLabel(install: WowInstall, locale: LocaleCode): string {
	return translateInstallLabel(install.flavorKey, install.label, locale).trim();
}

function jobProgressLabel(
	t: (key: MessageKey, vars?: Record<string, string | number>) => string,
	progress: AddonJobProgress | null | undefined,
): string | null {
	if (!progress) return null;
	if (progress.stage === "extract") return t("card.updatingExtract");
	if (progress.stage === "install") return t("card.updatingInstall");
	const pct = progress.percent;
	if (typeof pct === "number") {
		return t("card.updatingDownloadPct", { percent: String(pct) });
	}
	return t("card.updatingDownload");
}

function jobProgressPct(progress: AddonJobProgress | null | undefined): number {
	if (!progress) return 0;
	if (progress.stage === "download" && typeof progress.percent === "number") {
		return Math.max(0, Math.min(100, progress.percent));
	}
	if (progress.stage === "extract" || progress.stage === "install") {
		return 100;
	}
	return 0;
}

function canInstallAddon(addon: AddonSummary | null | undefined): addon is AddonSummary {
	return Boolean(addon && addon.id > 0 && addon.slug.trim());
}

function DetailThumb({ url, name }: { url?: string | null; name: string }) {
	const [failed, setFailed] = useState(false);
	const initial = name.slice(0, 1).toUpperCase() || "?";
	useEffect(() => {
		setFailed(false);
	}, [url]);
	if (!url || failed) {
		return (
			<span className="detail-modal-thumb detail-modal-thumb-fallback" aria-hidden="true">
				{initial}
			</span>
		);
	}
	return (
		<img
			className="detail-modal-thumb"
			src={resolveMediaSrc(url)}
			alt=""
			onError={() => setFailed(true)}
		/>
	);
}

export function AddonDetailModal({
	modId,
	fallbackTitle,
	onClose,
	actionMode = "browse",
	installs = [],
	selectedFlavorTypeIds = [],
	listingAddon = null,
	installStateById = {},
	onInstall,
	onDelete,
	deleteBusy = false,
}: Props) {
	const { t, locale } = useI18n();
	const [detail, setDetail] = useState<AddonDetail | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [activeShot, setActiveShot] = useState(0);
	const [loadedShotSrc, setLoadedShotSrc] = useState("");
	const [showShotSpinner, setShowShotSpinner] = useState(false);
	const [selectedInstallId, setSelectedInstallId] = useState("");

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		setError(null);
		setDetail(null);
		setActiveShot(0);
		setLoadedShotSrc("");
		setShowShotSpinner(false);
		api
			.getAddonDetail(modId)
			.then((data) => {
				if (!cancelled) setDetail(data);
			})
			.catch((err) => {
				if (!cancelled) setError(String(err));
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [modId]);

	useEffect(() => {
		function onKey(event: KeyboardEvent) {
			if (event.key === "Escape") onClose();
		}
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onClose]);

	const title = detail?.addon.name || fallbackTitle || t("detail.title");
	const shots = detail?.screenshots ?? [];
	const active = shots[activeShot] ?? null;
	const activeShotSrc = active ? resolveMediaSrc(active.url) : "";
	const shotLoading = Boolean(activeShotSrc) && loadedShotSrc !== activeShotSrc;
	const descriptionHtml = sanitizeAddonHtml(detail?.descriptionHtml || "");
	// Match the list item: reuse listing flavors when present so unsupported /
	// uninstalled clients stay hidden the same way as the Browse card buttons.
	const filterAddon = listingAddon ?? detail?.addon ?? null;
	const installAddon = canInstallAddon(detail?.addon)
		? detail.addon
		: canInstallAddon(listingAddon)
			? listingAddon
			: null;
	const targets =
		filterAddon && installs.length > 0
			? compatibleInstalls(filterAddon, installs, selectedFlavorTypeIds)
			: [];
	const targetIdsKey = targets.map((install) => install.id).join("\0");

	useEffect(() => {
		const ids = targetIdsKey ? targetIdsKey.split("\0") : [];
		if (ids.length === 0) {
			setSelectedInstallId("");
			return;
		}
		setSelectedInstallId((prev) => {
			if (prev && ids.includes(prev)) return prev;
			return ids[0];
		});
	}, [targetIdsKey]);

	useEffect(() => {
		if (!activeShotSrc) {
			setLoadedShotSrc("");
			setShowShotSpinner(false);
			return;
		}
		let cancelled = false;
		let spinnerTimer: ReturnType<typeof setTimeout> | undefined;
		const markLoaded = () => {
			if (cancelled) return;
			setLoadedShotSrc(activeShotSrc);
			setShowShotSpinner(false);
			if (spinnerTimer !== undefined) clearTimeout(spinnerTimer);
		};
		const probe = new Image();
		probe.onload = markLoaded;
		probe.onerror = markLoaded;
		probe.src = activeShotSrc;
		// Cached images are often already complete; skip the spinner flash.
		if (probe.complete) {
			markLoaded();
		} else {
			// Delay the spinner so warm-cache loads do not flicker.
			spinnerTimer = setTimeout(() => {
				if (!cancelled) setShowShotSpinner(true);
			}, 80);
		}
		return () => {
			cancelled = true;
			probe.onload = null;
			probe.onerror = null;
			if (spinnerTimer !== undefined) clearTimeout(spinnerTimer);
		};
	}, [activeShotSrc]);

	const selectedInstall =
		targets.find((install) => install.id === selectedInstallId) ?? targets[0] ?? null;
	const selectedState = selectedInstall
		? installStateById[selectedInstall.id]
		: undefined;
	const busy = Boolean(selectedState?.busy);
	const progress = selectedState?.progress ?? null;
	const progressLabel = jobProgressLabel(t, progress);
	const versionLabel = selectedInstall
		? installVersionLabel(selectedInstall, locale)
		: "";
	const installed = selectedState?.installed ?? null;
	const needsUpdate = Boolean(selectedState?.needsUpdate);

	return (
		<div
			className="modal-backdrop"
			role="presentation"
			onClick={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}
		>
			<div
				className="modal-card detail-modal"
				role="dialog"
				aria-modal="true"
				aria-labelledby="addon-detail-title"
			>
				<div className="detail-modal-header">
					<div className="detail-modal-heading">
						<DetailThumb
							url={detail?.addon.thumbnailUrl || listingAddon?.thumbnailUrl}
							name={title}
						/>
						<div>
							<h3 id="addon-detail-title">{title}</h3>
							{detail || listingAddon ? (
								<p className="muted">
									{t("card.by", {
										author:
											detail?.addon.author ||
											listingAddon?.author ||
											t("card.unknownAuthor"),
									})}
								</p>
							) : null}
						</div>
					</div>
					<div className="detail-modal-actions">
						{actionMode === "installed" ? (
							onDelete ? (
								<button
									className="btn danger"
									type="button"
									disabled={deleteBusy}
									onClick={onDelete}
								>
									{t("card.delete")}
								</button>
							) : null
						) : installs.length === 0 ? (
							<span className="muted detail-modal-install-hint">
								{t("card.needWowPath")}
							</span>
						) : filterAddon && targets.length === 0 ? (
							<span className="muted detail-modal-install-hint">
								{t("card.noCompatibleInstall")}
							</span>
						) : targets.length > 0 ? (
							<>
								<label className="detail-modal-version">
									<span className="sr-only">{t("detail.gameVersion")}</span>
									<select
										value={selectedInstall?.id ?? ""}
										aria-label={t("detail.gameVersion")}
										disabled={busy}
										onChange={(event) =>
											setSelectedInstallId(event.target.value)
										}
									>
										{targets.map((install) => (
											<option key={install.id} value={install.id}>
												{installVersionLabel(install, locale) ||
													install.label}
											</option>
										))}
									</select>
								</label>
								{busy && progressLabel ? (
									<div
										className="update-progress detail-modal-progress"
										role="status"
										aria-live="polite"
										aria-label={progressLabel}
									>
										<div
											className="update-progress-bar"
											style={{ width: `${jobProgressPct(progress)}%` }}
										/>
										<span className="update-progress-label">
											{progressLabel}
										</span>
									</div>
								) : installed && !needsUpdate ? (
									<button
										className="btn"
										type="button"
										disabled
										title={versionLabel}
									>
										{t("card.versionInstalled", {
											version: versionLabel || "—",
										})}
									</button>
								) : (
									<button
										className="btn primary"
										type="button"
										disabled={
											busy || !installAddon || !selectedInstall || !onInstall
										}
										title={versionLabel}
										onClick={() => {
											if (!installAddon || !selectedInstall || !onInstall) {
												return;
											}
											onInstall(installAddon, selectedInstall.id);
										}}
									>
										{installed && needsUpdate
											? versionLabel
												? t("card.updateToVersion", {
														version: versionLabel,
													})
												: t("card.update")
											: t("detail.install")}
									</button>
								)}
							</>
						) : null}
						<button className="btn" type="button" onClick={onClose}>
							{t("detail.close")}
						</button>
					</div>
				</div>

				<div className="detail-modal-scroll">
					{loading ? (
						<div className="list-loading" role="status" aria-live="polite">
							<div className="list-loading-spinner" aria-hidden="true" />
							<span>{t("detail.loading")}</span>
						</div>
					) : null}

					{error ? <div className="banner">{error}</div> : null}

					{detail ? (
						<div className="detail-modal-body">
							<div className="meta-row detail-meta">
								<span className="meta-item">
									↓ {formatDownloads(detail.addon.downloadCount)}
								</span>
								<span className="meta-item">
									⏱ {formatDate(detail.addon.updatedAt)}
								</span>
								<span className="meta-item">
									🎮 {detail.addon.latestGameVersion || "-"}
								</span>
								{detail.addon.categories[0] ? (
									<span className="tag">{detail.addon.categories[0]}</span>
								) : null}
								{detail.addon.flavors.length > 0 ? (
									<span className="meta-item">
										{detail.addon.flavors.slice(0, 3).join(" · ")}
										{detail.addon.flavors.length > 3
											? ` +${detail.addon.flavors.length - 3}`
											: ""}
									</span>
								) : null}
							</div>

							{detail.addon.summary ? (
								<p className="detail-summary">{detail.addon.summary}</p>
							) : null}

							{shots.length > 0 ? (
								<section className="detail-shots">
									<h4>{t("detail.screenshots")}</h4>
									{active ? (
										<div className="detail-shot-main">
											{showShotSpinner ? (
												<div
													className="detail-shot-loading"
													role="status"
													aria-live="polite"
												>
													<div
														className="list-loading-spinner"
														aria-hidden="true"
													/>
													<span className="sr-only">{t("detail.loading")}</span>
												</div>
											) : null}
											<img
												key={activeShotSrc}
												src={activeShotSrc}
												alt={active.title || title}
												className={shotLoading ? "is-loading" : undefined}
												onLoad={() => setLoadedShotSrc(activeShotSrc)}
												onError={() => setLoadedShotSrc(activeShotSrc)}
											/>
										</div>
									) : null}
									{shots.length > 1 ? (
										<div className="detail-shot-strip">
											{shots.map((shot, index) => (
												<button
													key={`${shot.id}-${index}`}
													type="button"
													className={`detail-shot-thumb${
														index === activeShot ? " active" : ""
													}`}
													onClick={() => setActiveShot(index)}
												>
													<img
														src={resolveMediaSrc(
															shot.thumbnailUrl || shot.url,
														)}
														alt={shot.title || `${index + 1}`}
													/>
												</button>
											))}
										</div>
									) : null}
								</section>
							) : null}

							<section className="detail-description">
								<h4>{t("detail.description")}</h4>
								{descriptionHtml.trim() ? (
									<div
										className="detail-description-html"
										// CurseForge returns HTML; sanitized above.
										dangerouslySetInnerHTML={{ __html: descriptionHtml }}
										onClick={onDescriptionActivate}
										onAuxClick={onDescriptionActivate}
									/>
								) : (
									<p className="muted">{t("detail.noDescription")}</p>
								)}
							</section>
						</div>
					) : null}
				</div>
			</div>
		</div>
	);
}
