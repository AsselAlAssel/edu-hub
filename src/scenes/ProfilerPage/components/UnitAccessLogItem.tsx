import type { UnitAccessAction } from "@/libs/unitGrants";
import type { UnitAccessLogEntry } from "@/services/user.service";
import { Stack, Typography } from "@mui/material";

const dayFormat = new Intl.DateTimeFormat("ar", { dateStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat("ar", {
	dateStyle: "medium",
	timeStyle: "short",
});
const day = (iso: string | null) =>
	iso ? dayFormat.format(new Date(iso)) : "";

const ACTION_COLORS: Record<UnitAccessAction, string> = {
	OPENED: "success.main",
	CLOSED: "error.main",
	END_CHANGED: "warning.main",
};

export const UNIT_ACCESS_ACTION_LABELS: Record<UnitAccessAction, string> = {
	OPENED: "فتح",
	CLOSED: "إغلاق",
	END_CHANGED: "تغيير الانتهاء",
};

const describe = (entry: UnitAccessLogEntry) => {
	const unit = entry.className
		? `«${entry.className}: ${entry.unitName}»`
		: `«${entry.unitName}»`;
	const sentences: Record<UnitAccessAction, string> = {
		OPENED: `فُتحت ${unit} حتى ${day(entry.expiresAt)}`,
		CLOSED: `أُغلقت ${unit}`,
		END_CHANGED: `تغيّر انتهاء ${unit} من ${day(entry.previousExpiresAt)} إلى ${day(entry.expiresAt)}`,
	};
	return sentences[entry.action as UnitAccessAction] ?? unit;
};

/** One log line: what changed, by whom, when; `showStudent` adds who it was for. */
export default function UnitAccessLogItem({
	entry,
	showStudent = false,
}: {
	entry: UnitAccessLogEntry;
	showStudent?: boolean;
}) {
	return (
		<Stack
			component='li'
			sx={{
				borderInlineStart: 3,
				borderColor:
					ACTION_COLORS[entry.action as UnitAccessAction] ?? "divider",
				ps: 1.25,
			}}
		>
			{showStudent ? (
				<Typography variant='body2' sx={{ fontWeight: 800 }}>
					{entry.studentName || "طالب"}{" "}
					<Typography
						component='span'
						variant='caption'
						dir='ltr'
						sx={{ color: "text.secondary", fontWeight: 400 }}
					>
						{entry.studentEmail}
					</Typography>
				</Typography>
			) : null}
			<Typography variant='body2' sx={{ fontWeight: 600 }}>
				{describe(entry)}
			</Typography>
			<Typography variant='caption' sx={{ color: "text.secondary" }}>
				{entry.adminName || entry.adminEmail || "مشرف"} ·{" "}
				{timeFormat.format(new Date(entry.createdAt))}
			</Typography>
		</Stack>
	);
}
