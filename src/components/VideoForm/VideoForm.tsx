"use client";
import AppDialog from "@/components/ui/AppDialog";
import { FormField } from "@/components/ui/FormField";
import { parseBunnyVideoId } from "@/libs/bunnyUrl";
import { getYouTubeVideoID } from "@/libs/constant";
import type { VideoSubmitValues } from "@/services/resource.service";
import { SecondaryButton } from "@/components/ui/buttons";
import LoadingButton from "@mui/lab/LoadingButton";
import { Box, Stack, ToggleButton, ToggleButtonGroup } from "@mui/material";
import Image from "next/image";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";

export type VideoAccess = "free" | "paid";

export type VideoFormValues = {
	access: VideoAccess;
	name: string;
	url: string;
};

type VideoFormProps = {
	open: boolean;
	handleClose: () => void;
	title?: string;
	onSubmit: (values: VideoSubmitValues) => Promise<void>;
	busy: boolean;
};

const emptyValues: VideoFormValues = { access: "free", name: "", url: "" };

const SOURCE = {
	free: {
		label: "رابط يوتيوب",
		placeholder: "https://www.youtube.com/watch?v=…",
		hint: "فيديو مجاني من يوتيوب، متاح للجميع.",
		required: "رابط الفيديو مطلوب",
		invalid: "أدخل رابط فيديو صالحاً من يوتيوب",
		parse: getYouTubeVideoID,
	},
	paid: {
		label: "معرّف فيديو Bunny (Video ID)",
		placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
		hint: "فيديو مدفوع من Bunny، يظهر للمشتركين فقط.",
		required: "معرّف الفيديو مطلوب",
		invalid: "أدخل معرّف فيديو Bunny صالحاً",
		parse: parseBunnyVideoId,
	},
} as const;

/** Returns an Arabic error for an invalid YouTube link / Bunny id, or true. */
export function validateVideoSource(value: string, access: VideoAccess) {
	const source = SOURCE[access];
	if (!value.trim()) return source.required;
	return source.parse(value.trim()) ? true : source.invalid;
}

export default function VideoForm({
	open,
	handleClose,
	title = "إضافة فيديو",
	onSubmit,
	busy,
}: VideoFormProps) {
	const { control, handleSubmit, reset, watch, setValue, clearErrors } =
		useForm<VideoFormValues>({
			defaultValues: emptyValues,
			// Errors only after a submit attempt, then live while fixing them.
			mode: "onSubmit",
			reValidateMode: "onChange",
		});
	const access = watch("access");
	const source = SOURCE[access];
	const url = (watch("url") ?? "").trim();
	const previewId = access === "free" ? getYouTubeVideoID(url) : null;

	useEffect(() => {
		if (open) reset(emptyValues);
	}, [open, reset]);

	const changeAccess = (next: VideoAccess | null) => {
		if (!next || next === access) return;
		setValue("access", next);
		setValue("url", "");
		clearErrors("url");
	};

	const submit = handleSubmit(async ({ access, name, url }) => {
		const value = url.trim();
		const videoId = SOURCE[access].parse(value);
		if (!videoId) return;
		await onSubmit(
			access === "paid"
				? { name: name.trim(), bunnyVideoId: videoId, videoId }
				: { name: name.trim(), url: value, videoId }
		);
	});

	return (
		<AppDialog
			open={open}
			onClose={handleClose}
			busy={busy}
			title={title}
			description='اختر نوع الفيديو: مجاني من يوتيوب أو مدفوع من Bunny.'
			onSubmit={() => void submit()}
			actions={
				<>
					<SecondaryButton onClick={handleClose} disabled={busy}>
						إلغاء
					</SecondaryButton>
					<LoadingButton type='submit' variant='contained' loading={busy}>
						إضافة الفيديو
					</LoadingButton>
				</>
			}
		>
			<Stack spacing={2.5}>
				<ToggleButtonGroup
					exclusive
					size='small'
					color='primary'
					value={access}
					onChange={(_, value: VideoAccess | null) => changeAccess(value)}
					aria-label='نوع الفيديو'
					disabled={busy}
					sx={{
						alignSelf: "flex-start",
						"& .MuiToggleButton-root": { px: 2, py: 0.5, fontWeight: 600 },
					}}
				>
					<ToggleButton value='free'>مجاني</ToggleButton>
					<ToggleButton value='paid'>مدفوع</ToggleButton>
				</ToggleButtonGroup>
				<Controller
					key={access}
					name='url'
					control={control}
					rules={{ validate: (value) => validateVideoSource(value, access) }}
					render={({ field, fieldState: { error } }) => (
						<FormField
							{...field}
							label={source.label}
							placeholder={source.placeholder}
							type={access === "free" ? "url" : "text"}
							inputMode={access === "free" ? "url" : "text"}
							autoFocus
							required
							autoComplete='off'
							inputProps={{ dir: "ltr" }}
							error={!!error}
							helperText={error?.message ?? source.hint}
						/>
					)}
				/>
				<Controller
					name='name'
					control={control}
					rules={{
						validate: (value) => !!value.trim() || "اسم الفيديو مطلوب",
						maxLength: { value: 200, message: "الحد الأقصى 200 حرف" },
					}}
					render={({ field, fieldState: { error } }) => (
						<FormField
							{...field}
							label='عنوان الفيديو'
							placeholder='مثال: قوانين نيوتن للحركة'
							required
							error={!!error}
							helperText={error?.message}
						/>
					)}
				/>
				{previewId ? (
					<Box
						sx={(theme) => ({
							position: "relative",
							aspectRatio: "16 / 9",
							borderRadius: `${theme.tokens.radii.md}px`,
							overflow: "hidden",
							border: `1px solid ${theme.tokens.colors.border}`,
						})}
					>
						<Image
							src={`https://i.ytimg.com/vi/${previewId}/hqdefault.jpg`}
							unoptimized
							alt='معاينة صورة الفيديو'
							fill
							sizes='400px'
							style={{ objectFit: "cover" }}
						/>
					</Box>
				) : null}
			</Stack>
		</AppDialog>
	);
}
