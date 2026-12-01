import type { UnitAccessAction } from "@/libs/unitGrants";
import type { UnitAccessLogEntry } from "@/services/user.service";
import { Stack, Typography } from "@mui/material";
import {
	formatDay,
	formatTime,
	UNIT_ACCESS_ACTION_COLORS,
} from "../unitAccessLogFormat";

const describe = (entry: UnitAccessLogEntry) => {
	const unit = entry.className
		? `«${entry.className}: ${entry.unitName}»`
		: `«${entry.unitName}»`;
	const sentences: Record<UnitAccessAction, string> = {
		OPENED: `فُتحت ${unit} حتى ${formatDay(entry.expiresAt)}`,
		CLOSED: `أُغلقت ${unit}`,
		END_CHANGED: `تغيّر انتهاء ${unit} من ${formatDay(entry.previousExpiresAt)} إلى ${formatDay(entry.expiresAt)}`,
	};
	return sentences[entry.action as UnitAccessAction] ?? unit;
};

/** One line of a student's history: what changed, by whom, when. */
export default function UnitAccessLogItem({
	entry,
}: {
	entry: UnitAccessLogEntry;
}) {
	const color = UNIT_ACCESS_ACTION_COLORS[entry.action as UnitAccessAction];
	return (
		<Stack
			component='li'
			sx={{
				borderInlineStart: 3,
				borderColor: color ? `${color}.main` : "divider",
				ps: 1.25,
			}}
		>
			<Typography variant='body2' sx={{ fontWeight: 600 }}>
				{describe(entry)}
			</Typography>
			<Typography variant='caption' sx={{ color: "text.secondary" }}>
				{formatDay(entry.createdAt)}، {formatTime(entry.createdAt)} · بواسطة{" "}
				<bdi>{entry.adminName || entry.adminEmail || "مشرف"}</bdi>
			</Typography>
		</Stack>
	);
}
