"use client";
import { ErrorState } from "@/components/ui/States";
import { useUnitAccessLog } from "@/hooks/useUnitAccessLog";
import type { UnitAccessAction } from "@/libs/unitGrants";
import type { UnitAccessLogEntry } from "@/services/user.service";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import {
	Accordion,
	AccordionDetails,
	AccordionSummary,
	Skeleton,
	Stack,
	Typography,
} from "@mui/material";
import { useState } from "react";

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

function Entries({ userId }: { userId: string }) {
	const { data, error } = useUnitAccessLog(userId);
	if (error) return <ErrorState title='تعذّر تحميل السجل' />;
	if (!data) {
		return (
			<Stack spacing={1} aria-hidden>
				{[0, 1].map((index) => (
					<Skeleton key={index} variant='rounded' height={40} />
				))}
			</Stack>
		);
	}
	if (!data.length) {
		return (
			<Typography variant='body2' sx={{ color: "text.secondary" }}>
				لا توجد تغييرات مسجّلة بعد.
			</Typography>
		);
	}
	return (
		<Stack component='ol' spacing={1.25} sx={{ m: 0, p: 0, listStyle: "none" }}>
			{data.map((entry) => (
				<Stack
					key={entry.id}
					component='li'
					sx={{
						borderInlineStart: 3,
						borderColor:
							ACTION_COLORS[entry.action as UnitAccessAction] ?? "divider",
						ps: 1.25,
					}}
				>
					<Typography variant='body2' sx={{ fontWeight: 600 }}>
						{describe(entry)}
					</Typography>
					<Typography variant='caption' sx={{ color: "text.secondary" }}>
						{entry.adminName || entry.adminEmail || "مشرف"} ·{" "}
						{timeFormat.format(new Date(entry.createdAt))}
					</Typography>
				</Stack>
			))}
		</Stack>
	);
}

/** Who opened or closed which unit for this student, and when. Read-only. */
export default function UnitAccessHistory({ userId }: { userId: string }) {
	const [expanded, setExpanded] = useState(false);
	return (
		<Accordion
			disableGutters
			elevation={0}
			expanded={expanded}
			onChange={(_, open) => setExpanded(open)}
			sx={{ "&::before": { display: "none" }, bgcolor: "transparent" }}
		>
			<AccordionSummary expandIcon={<ExpandMoreRoundedIcon />} sx={{ px: 0 }}>
				<Stack direction='row' alignItems='center' gap={1}>
					<HistoryRoundedIcon
						fontSize='small'
						sx={{ color: "text.secondary" }}
					/>
					<Typography sx={{ fontWeight: 700 }}>سجل التغييرات</Typography>
				</Stack>
			</AccordionSummary>
			<AccordionDetails sx={{ px: 0 }}>
				{expanded ? <Entries userId={userId} /> : null}
			</AccordionDetails>
		</Accordion>
	);
}
