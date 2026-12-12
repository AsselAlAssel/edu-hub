import { revalidateResourcePages } from "@/libs/revalidate";
import {
	cleanString,
	isObjectId,
	jsonError,
	readJson,
	requireAdmin,
} from "@/libs/api";
import { parseBunnyUrl, parseBunnyVideoId } from "@/libs/bunnyUrl";
import { getYouTubeVideoID } from "@/libs/constant";
import { getRankAfterLast } from "@/libs/lexorank";
import { prisma } from "@/libs/prismaDb";
import { NextRequest, NextResponse } from "next/server";

export const POST = async (req: NextRequest) => {
	const denied = await requireAdmin();
	if (denied) return denied;

	const body = await readJson(req);
	const name = cleanString(body.name, 255);
	const url = cleanString(body.url, 500);
	const bunnyInput = cleanString(body.bunnyVideoId, 500);
	const { folderId, classId } = body;

	if (
		!name ||
		!(url || bunnyInput) ||
		!isObjectId(folderId) ||
		!isObjectId(classId)
	) {
		return jsonError("Missing Fields", 400);
	}

	// Derive the id server-side instead of trusting the client-supplied one.
	// Paid videos come as a Bunny video id (or a legacy Bunny link) and are
	// embedded from our library; their thumbnails are token-protected, so the
	// card shows a placeholder (empty thumbnailUrl).
	const libraryId = process.env.BUNNY_LIBRARY_ID?.trim();
	const bunnyLink = url ? parseBunnyUrl(url) : null;
	if (bunnyLink && bunnyLink.libraryId !== libraryId) {
		return jsonError("Bunny video from another library", 400);
	}
	const bunnyId = bunnyInput ? parseBunnyVideoId(bunnyInput) : null;
	if (bunnyInput && !bunnyId) return jsonError("Invalid Bunny video id", 400);
	if (bunnyId && !libraryId) {
		return jsonError("Bunny library is not configured", 500);
	}

	const paidVideoId = bunnyId ?? bunnyLink?.videoId ?? null;
	const videoId = paidVideoId ?? getYouTubeVideoID(url ?? "");
	if (!videoId) return jsonError("Invalid video url", 400);
	const bunnyEmbed = `https://iframe.mediadelivery.net/embed/${libraryId}/${paidVideoId}`;
	const youtubeThumb = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
	const media = {
		url: paidVideoId ? bunnyEmbed : (url ?? ""),
		thumbnailUrl: paidVideoId ? "" : youtubeThumb,
	};

	const folder = await prisma.folder.findUnique({ where: { id: folderId } });
	if (!folder) return jsonError("Folder not found", 404);
	if (folder.classId !== classId) return jsonError("Class not found", 404);

	const lastVideo = await prisma.video.findFirst({
		where: { folderId },
		orderBy: { rank: "desc" },
		select: { rank: true },
	});

	const video = await prisma.video.create({
		data: {
			name,
			folderId,
			classId,
			videoId,
			...media,
			rank: getRankAfterLast(lastVideo?.rank),
		},
	});
	revalidateResourcePages();
	return NextResponse.json(video, { status: 201 });
};

export const PUT = async (req: NextRequest) => {
	const denied = await requireAdmin();
	if (denied) return denied;

	const body = await readJson(req);
	const name = cleanString(body.name, 255);
	if (!isObjectId(body.videoId) || !name) {
		return jsonError("Missing Fields", 400);
	}

	const video = await prisma.video.findUnique({ where: { id: body.videoId } });
	if (!video) return jsonError("Video not found", 404);

	await prisma.video.update({ where: { id: body.videoId }, data: { name } });

	revalidateResourcePages();
	return new NextResponse(null, { status: 204 });
};

export const DELETE = async (req: NextRequest) => {
	const denied = await requireAdmin();
	if (denied) return denied;

	const { videoId } = await readJson(req);
	if (!isObjectId(videoId)) return jsonError("Missing Fields", 400);

	const video = await prisma.video.findUnique({ where: { id: videoId } });
	if (!video) return jsonError("Video not found", 404);

	await prisma.video.delete({ where: { id: videoId } });

	revalidateResourcePages();
	return new NextResponse(null, { status: 204 });
};
