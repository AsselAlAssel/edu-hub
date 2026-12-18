import { cleanString } from "./api";
import { getYouTubeVideoID } from "./constant";

const optional = (value: unknown, maxLength = 2000) =>
	typeof value === "string" && value.trim()
		? value.trim().slice(0, maxLength)
		: null;

const PHONE = /^\d{6,15}$/;

const phoneDigits = (value: unknown) =>
	cleanString(value, 30)?.replace(/[\s+-]/g, "");

/** Validates the CMS payload; returns an error message or the data to persist. */
export function parseLandingPayload(body: Record<string, any>) {
	const headerTitle = cleanString(body.headerTitle, 200);
	const aboutTitle = cleanString(body.aboutTitle, 200);
	const address = cleanString(body.address, 300);
	const email = cleanString(body.email, 200);
	const whatsAppNumber = phoneDigits(body.whatsAppNumber);
	const whatsAppNumber2 = phoneDigits(body.whatsAppNumber2);

	if (!headerTitle || !aboutTitle || !whatsAppNumber || !address || !email) {
		return { error: "Missing Fields" } as const;
	}
	if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
		return { error: "Invalid email" } as const;
	}
	if (!PHONE.test(whatsAppNumber)) {
		return { error: "Invalid WhatsApp number" } as const;
	}
	if (whatsAppNumber2 && !PHONE.test(whatsAppNumber2)) {
		return { error: "Invalid backup WhatsApp number" } as const;
	}

	const landingVideo = optional(body.landingVideo, 500);
	const landingVideoId = landingVideo ? getYouTubeVideoID(landingVideo) : null;
	if (landingVideo && !landingVideoId) {
		return { error: "Invalid YouTube url" } as const;
	}

	return {
		data: {
			headerTitle,
			headerSubtitle: optional(body.headerSubtitle, 600),
			headerImage: optional(body.headerImage),
			landingVideo,
			landingVideoId,
			aboutTitle,
			aboutSubtitle: optional(body.aboutSubtitle, 3000),
			aboutImage: optional(body.aboutImage),
			whatsAppNumber,
			whatsAppNumber2: whatsAppNumber2 || null,
			address,
			email,
		},
	} as const;
}
