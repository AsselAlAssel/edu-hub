import { isObjectId } from "@/libs/api";
import { signBunnyEmbedUrl } from "@/libs/bunny";
import { parseBunnyUrl } from "@/libs/bunnyUrl";
import { isHiddenFrom } from "@/libs/class";
import { prisma } from "@/libs/prismaDb";
import { SITE_URL } from "@/libs/site";
import { NextRequest, NextResponse } from "next/server";

const PLACEHOLDER = "/images/video-placeholder.svg";
const PLAYER_ORIGIN = "https://player.mediadelivery.net/";
const CACHE_SECONDS = 3600;

/**
 * Bunny thumbnails sit behind CDN token auth, signed with a key we do not
 * hold. The player page signs them for us: sign an embed URL, read the
 * thumbnail link from the page, fetch it server-side and stream the image.
 * The thumbnail is a public teaser (no access check); the CDN caches it.
 * ponytail: scrapes the player HTML; if Bunny changes it we fall back to the
 * placeholder. Upgrade path: Bunny Stream API key + its thumbnail endpoint.
 */
export const GET = async (
	req: NextRequest,
	props: { params: Promise<{ id: string }> }
) => {
	const fallback = (reason?: string) => {
		if (reason) console.warn(`[bunny-thumbnail] ${id}: ${reason}`);
		return NextResponse.redirect(new URL(PLACEHOLDER, req.url), {
			headers: { "Cache-Control": "public, max-age=300" },
		});
	};

	const { id } = await props.params;
	if (!isObjectId(id)) return fallback();
	const video = await prisma.video.findUnique({
		where: { id },
		select: { url: true, folderId: true },
	});
	const bunny = video && parseBunnyUrl(video.url);
	const libraryId = process.env.BUNNY_LIBRARY_ID?.trim();
	const tokenKey = process.env.BUNNY_TOKEN_KEY?.trim();
	if (!bunny) return fallback(video ? "not a Bunny video" : undefined);
	if (!libraryId || !tokenKey) return fallback("Bunny env vars missing");
	// Checked as a guest, admins included: the image is cached publicly, so an
	// admin's copy would reach everyone. Hidden classes get the placeholder.
	if (await isHiddenFrom(video.folderId, null)) return fallback();

	try {
		// The route is public, so Bunny is fetched at most once per video per
		// hour: `expires` is bucketed (stable URL, 1-2h left) and both fetches go
		// through Next's data cache, whatever query string a caller adds.
		const hour = Math.floor(Date.now() / 1000 / CACHE_SECONDS);
		const embed = signBunnyEmbedUrl({
			libraryId,
			videoId: bunny.videoId,
			tokenKey,
			expires: (hour + 2) * CACHE_SECONDS,
		});
		const cached = { next: { revalidate: CACHE_SECONDS } };
		// Bunny's allowed-domains check rejects (403) a request without our referrer.
		const page = await fetch(embed, {
			headers: { Referer: `${SITE_URL}/` },
			...cached,
		});
		const html = await page.text();
		const thumbnail = html
			.match(/https:\/\/vz-[^"'\s<>]*token_path[^"'\s<>]*thumbnail\.jpg/)?.[0]
			?.replace(/&amp;/g, "&");
		if (!thumbnail) {
			return fallback(
				`no thumbnail link in player page (HTTP ${page.status}, ${html.length} chars)`
			);
		}

		const image = await fetch(thumbnail, {
			headers: { Referer: PLAYER_ORIGIN },
			...cached,
		});
		if (!image.ok) return fallback(`thumbnail fetch HTTP ${image.status}`);
		return new NextResponse(image.body, {
			headers: {
				"Content-Type": image.headers.get("content-type") ?? "image/jpeg",
				"Cache-Control": "public, max-age=86400, s-maxage=604800",
			},
		});
	} catch (error) {
		return fallback(`error: ${error instanceof Error ? error.message : error}`);
	}
};
