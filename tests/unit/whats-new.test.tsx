import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "../utils";
import WhatsNewDialog from "@/components/WhatsNew/WhatsNewDialog";

const { closeWhatsNew } = vi.hoisted(() => ({ closeWhatsNew: vi.fn() }));

vi.mock("@/components/WhatsNew/useWhatsNew", () => ({
	default: () => ({ open: true, close: closeWhatsNew }),
}));

describe("what's new dialog", () => {
	it("shows only the contact-numbers slide, dismissable right away", () => {
		renderWithTheme(<WhatsNewDialog whatsAppNumber='972597408236' />);

		expect(
			screen.getByRole("heading", { name: "للاشتراك بالوحدات" })
		).toBeVisible();
		expect(screen.queryByRole("button", { name: "التالي" })).toBeNull();
		expect(screen.queryByRole("progressbar")).toBeNull();
		expect(screen.getByRole("button", { name: "إغلاق" })).toBeEnabled();
		expect(screen.getByRole("button", { name: "تخطّي" })).toBeVisible();
		expect(
			screen.getByRole("link", { name: "راسلنا على واتساب" })
		).toHaveAttribute("href", "https://wa.me/972597408236");
		expect(screen.queryByRole("link", { name: "الرقم الاحتياطي" })).toBeNull();
	});

	it("offers a second WhatsApp button for the backup number", () => {
		renderWithTheme(
			<WhatsNewDialog
				whatsAppNumber='972597408236'
				whatsAppNumber2='970591112223'
			/>
		);
		expect(
			screen.getByRole("link", { name: "راسلنا على واتساب" })
		).toHaveAttribute("href", "https://wa.me/972597408236");
		expect(
			screen.getByRole("link", { name: "الرقم الاحتياطي" })
		).toHaveAttribute("href", "https://wa.me/970591112223");
	});
});
