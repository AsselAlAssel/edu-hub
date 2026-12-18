"use client";
import AppDialog from "@/components/ui/AppDialog";
import { SecondaryButton } from "@/components/ui/buttons";
import ImageInput from "@/scenes/ProfilerPage/components/ImageInput";
import LoadingButton from "@mui/lab/LoadingButton";
import type { Video } from "@prisma/client";
import { useEffect, useState } from "react";

/** Admin: uploads, replaces or removes the image shown on a video's card. */
export default function VideoCoverDialog({
	video,
	busy,
	onClose,
	onSave,
}: {
	video: Video | null;
	busy: boolean;
	onClose: () => void;
	onSave: (coverImage: string | null) => void;
}) {
	const [cover, setCover] = useState<string | null>(null);
	useEffect(() => {
		if (video) setCover(video.coverImage ?? null);
	}, [video]);

	const unchanged = cover === (video?.coverImage ?? null);

	return (
		<AppDialog
			open={!!video}
			onClose={onClose}
			busy={busy}
			title={`صورة غلاف «${video?.name ?? ""}»`}
			description='تظهر على بطاقة الفيديو بدل الصورة التلقائية. يُفضّل مقاس 16:9 (مثلاً 1280×720). أزلها لتعود الصورة التلقائية.'
			onSubmit={() => onSave(cover)}
			actions={
				<>
					<SecondaryButton onClick={onClose} disabled={busy}>
						إلغاء
					</SecondaryButton>
					<LoadingButton
						type='submit'
						variant='contained'
						loading={busy}
						disabled={unchanged}
					>
						حفظ
					</LoadingButton>
				</>
			}
		>
			<ImageInput
				inputLabel='صورة الغلاف'
				imageSrc={cover}
				onChangeImage={setCover}
			/>
		</AppDialog>
	);
}
