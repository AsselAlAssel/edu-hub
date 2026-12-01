import type { UnitAccessAction } from "@/libs/unitGrants";
import type { UnitAccessLogEntry } from "@/services/user.service";
import {
	Chip,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Typography,
	type SxProps,
	type Theme,
} from "@mui/material";
import type { ReactNode } from "react";
import {
	formatDay,
	formatTime,
	UNIT_ACCESS_ACTION_COLORS,
	UNIT_ACCESS_ACTION_LABELS,
} from "../unitAccessLogFormat";

const COLUMNS = ["الطالب", "الإجراء", "الوحدة", "الانتهاء", "بواسطة", "الوقت"];

const muted: SxProps<Theme> = { color: "text.secondary", display: "block" };

/** A bold line with a smaller muted line under it. */
function TwoLines({
	primary,
	secondary,
	ltrSecondary = false,
}: {
	primary: ReactNode;
	secondary?: ReactNode;
	ltrSecondary?: boolean;
}) {
	return (
		<>
			<Typography variant='body2' sx={{ fontWeight: 700 }} noWrap>
				<bdi>{primary}</bdi>
			</Typography>
			{secondary ? (
				<Typography
					variant='caption'
					sx={muted}
					noWrap
					// Emails read left to right and are cut at their end.
					dir={ltrSecondary ? "ltr" : undefined}
					textAlign={ltrSecondary ? "end" : undefined}
				>
					{secondary}
				</Typography>
			) : null}
		</>
	);
}

function EndDate({ entry }: { entry: UnitAccessLogEntry }) {
	const previous = formatDay(entry.previousExpiresAt);
	const next = formatDay(entry.expiresAt);
	if (entry.action === "CLOSED") {
		return (
			<TwoLines primary='—' secondary={previous && `كانت حتى ${previous}`} />
		);
	}
	if (entry.action === "END_CHANGED") {
		return <TwoLines primary={next} secondary={`كانت ${previous}`} />;
	}
	return <TwoLines primary={next} />;
}

/** Admin: the unit access log as a table; scrolls sideways on small screens. */
export default function UnitAccessLogTable({
	entries,
}: {
	entries: UnitAccessLogEntry[];
}) {
	return (
		<TableContainer>
			<Table size='small' sx={{ minWidth: 820 }}>
				<TableHead>
					<TableRow>
						{COLUMNS.map((column) => (
							<TableCell
								key={column}
								sx={{
									fontWeight: 800,
									color: "text.secondary",
									whiteSpace: "nowrap",
								}}
							>
								{column}
							</TableCell>
						))}
					</TableRow>
				</TableHead>
				<TableBody>
					{entries.map((entry) => {
						const action = entry.action as UnitAccessAction;
						return (
							<TableRow key={entry.id} hover>
								<TableCell sx={{ maxWidth: 240 }}>
									<TwoLines
										primary={entry.studentName || "بدون اسم"}
										secondary={entry.studentEmail}
										ltrSecondary
									/>
								</TableCell>
								<TableCell>
									<Chip
										size='small'
										variant='outlined'
										color={UNIT_ACCESS_ACTION_COLORS[action] ?? "default"}
										label={UNIT_ACCESS_ACTION_LABELS[action] ?? entry.action}
									/>
								</TableCell>
								<TableCell sx={{ maxWidth: 200 }}>
									<TwoLines
										primary={entry.unitName}
										secondary={entry.className}
									/>
								</TableCell>
								<TableCell sx={{ whiteSpace: "nowrap" }}>
									<EndDate entry={entry} />
								</TableCell>
								<TableCell sx={{ maxWidth: 240 }}>
									<TwoLines
										primary={entry.adminName || entry.adminEmail || "مشرف"}
										secondary={entry.adminName ? entry.adminEmail : null}
										ltrSecondary
									/>
								</TableCell>
								<TableCell sx={{ whiteSpace: "nowrap" }}>
									<TwoLines
										primary={formatDay(entry.createdAt)}
										secondary={formatTime(entry.createdAt)}
									/>
								</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
		</TableContainer>
	);
}
