import type { UnitAccessAction } from "@/libs/unitGrants";

const dayFormat = new Intl.DateTimeFormat("ar", { dateStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat("ar", { timeStyle: "short" });

export const formatDay = (iso: string | null) =>
	iso ? dayFormat.format(new Date(iso)) : "";
export const formatTime = (iso: string) => timeFormat.format(new Date(iso));

export const UNIT_ACCESS_ACTION_LABELS: Record<UnitAccessAction, string> = {
	OPENED: "فتح",
	CLOSED: "إغلاق",
	END_CHANGED: "تغيير الانتهاء",
};

export const UNIT_ACCESS_ACTION_COLORS: Record<
	UnitAccessAction,
	"success" | "error" | "warning"
> = {
	OPENED: "success",
	CLOSED: "error",
	END_CHANGED: "warning",
};
