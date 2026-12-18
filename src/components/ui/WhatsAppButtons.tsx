"use client";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import {
	Button,
	Stack,
	Typography,
	type SxProps,
	type Theme,
} from "@mui/material";

const asList = (sx?: SxProps<Theme>) =>
	(Array.isArray(sx) ? sx : [sx]) as Extract<
		SxProps<Theme>,
		readonly unknown[]
	>;

/**
 * WhatsApp call to action: the main number as a filled button and, when the
 * backup number is set, an outlined one beside it (stacked on phones).
 */
export default function WhatsAppButtons({
	number,
	backupNumber,
	href,
	label,
	backupLabel = "الرقم الاحتياطي",
	sx,
	mainSx,
}: {
	number: string;
	backupNumber?: string | null;
	href: (number: string) => string;
	label: string;
	backupLabel?: string;
	/** Both buttons (shape, padding). */
	sx?: SxProps<Theme>;
	/** The main button only (its fill). */
	mainSx?: SxProps<Theme>;
}) {
	const link = { target: "_blank", rel: "noopener noreferrer" } as const;
	const shared = [{ fontWeight: 800, minWidth: 180 }, ...asList(sx)];
	return (
		<Stack spacing={1} alignItems='center' sx={{ width: "100%" }}>
			<Stack
				direction={{ xs: "column", sm: "row" }}
				gap={1.25}
				justifyContent='center'
				sx={{ width: { xs: "100%", sm: "auto" } }}
			>
				<Button
					variant='contained'
					color='success'
					startIcon={<WhatsAppIcon />}
					href={href(number)}
					{...link}
					sx={[...shared, ...asList(mainSx)]}
				>
					{label}
				</Button>
				{backupNumber ? (
					<Button
						variant='outlined'
						color='success'
						startIcon={<WhatsAppIcon />}
						href={href(backupNumber)}
						{...link}
						sx={[
							...shared,
							{ borderWidth: 1.5, "&:hover": { borderWidth: 1.5 } },
						]}
					>
						{backupLabel}
					</Button>
				) : null}
			</Stack>
			{backupNumber ? (
				<Typography variant='caption' sx={{ color: "text.secondary" }}>
					إذا تأخّر الرد على الرقم الأساسي، راسلنا على الرقم الاحتياطي.
				</Typography>
			) : null}
		</Stack>
	);
}
