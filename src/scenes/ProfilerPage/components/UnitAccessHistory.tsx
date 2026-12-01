"use client";
import { ErrorState } from "@/components/ui/States";
import { useUnitAccessLog } from "@/hooks/useUnitAccessLog";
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
import UnitAccessLogItem from "./UnitAccessLogItem";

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
				<UnitAccessLogItem key={entry.id} entry={entry} />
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
