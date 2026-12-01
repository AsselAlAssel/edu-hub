"use client";
import { SearchField } from "@/components/ui/FormField";
import { EmptyState, ErrorState } from "@/components/ui/States";
import Surface from "@/components/ui/Surface";
import { useUnitAccessLogPage } from "@/hooks/useUnitAccessLog";
import {
	DEFAULT_UNIT_ACCESS_LOG_FILTERS,
	type UnitAccessLogFilters,
} from "@/libs/unitAccessLogQuery";
import { UNIT_ACCESS_ACTIONS } from "@/libs/unitGrants";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import {
	Button,
	LinearProgress,
	MenuItem,
	Pagination,
	Select,
	Skeleton,
	Stack,
	Typography,
} from "@mui/material";
import { useState } from "react";
import UnitAccessLogItem, {
	UNIT_ACCESS_ACTION_LABELS,
} from "./UnitAccessLogItem";

/** Admin: every paid unit opened, closed or re-dated, for any student. Read-only. */
export default function UnitAccessLogPanel() {
	const [filters, setFilters] = useState<UnitAccessLogFilters>(
		DEFAULT_UNIT_ACCESS_LOG_FILTERS
	);
	const [page, setPage] = useState(1);
	const { data, error, isLoading, isFetching, refresh } = useUnitAccessLogPage(
		filters,
		page
	);

	const setFilter = <K extends keyof UnitAccessLogFilters>(
		key: K,
		value: UnitAccessLogFilters[K]
	) => {
		setFilters((current) => ({ ...current, [key]: value }));
		setPage(1);
	};

	if (error && !data) {
		return (
			<ErrorState
				title='تعذّر تحميل السجل'
				action={
					<Button variant='outlined' onClick={() => void refresh()}>
						إعادة المحاولة
					</Button>
				}
			/>
		);
	}

	const entries = data?.entries ?? [];
	const total = data?.total ?? 0;
	const pageCount = data ? Math.max(1, Math.ceil(total / data.pageSize)) : 1;
	const currentPage = data?.page ?? page;
	const firstShown = data ? (data.page - 1) * data.pageSize + 1 : 0;
	const isFiltered =
		filters.query.trim() !== "" ||
		filters.action !== DEFAULT_UNIT_ACCESS_LOG_FILTERS.action;

	return (
		<Stack spacing={2.5}>
			<Stack direction={{ xs: "column", md: "row" }} gap={1.5}>
				<SearchField
					label='ابحث باسم الطالب أو المشرف أو الوحدة'
					value={filters.query}
					onChange={(event) => setFilter("query", event.target.value)}
				/>
				<Select
					size='small'
					value={filters.action}
					onChange={(event) =>
						setFilter(
							"action",
							event.target.value as UnitAccessLogFilters["action"]
						)
					}
					inputProps={{ "aria-label": "تصفية حسب نوع التغيير" }}
					sx={{ minWidth: { md: 150 }, flexShrink: 0 }}
				>
					<MenuItem value='ALL'>كل التغييرات</MenuItem>
					{UNIT_ACCESS_ACTIONS.map((action) => (
						<MenuItem key={action} value={action}>
							{UNIT_ACCESS_ACTION_LABELS[action]}
						</MenuItem>
					))}
				</Select>
			</Stack>

			{data ? (
				<Stack direction='row' alignItems='center' gap={1}>
					<Typography
						variant='body2'
						sx={{ color: "text.secondary" }}
						aria-live='polite'
					>
						{total === 0
							? "لا نتائج"
							: `عرض ${firstShown}–${firstShown + entries.length - 1} من ${total}`}
					</Typography>
					{isFiltered ? (
						<Button
							size='small'
							onClick={() => {
								setFilters(DEFAULT_UNIT_ACCESS_LOG_FILTERS);
								setPage(1);
							}}
						>
							مسح الفلاتر
						</Button>
					) : null}
				</Stack>
			) : null}

			{data && isFetching ? (
				<LinearProgress aria-label='جارٍ تحميل السجل' />
			) : null}

			{!data && isLoading ? (
				<Stack spacing={1.5} aria-hidden>
					{[0, 1, 2].map((index) => (
						<Skeleton key={index} variant='rounded' height={64} />
					))}
				</Stack>
			) : entries.length === 0 ? (
				<EmptyState
					compact
					icon={<HistoryRoundedIcon />}
					title={isFiltered ? "لا توجد نتائج مطابقة" : "لا توجد تغييرات بعد"}
					description={
						isFiltered ? undefined : "كل وحدة تفتحها أو تغلقها لطالب تظهر هنا."
					}
				/>
			) : (
				<Surface sx={{ p: 2, opacity: isFetching ? 0.55 : 1 }}>
					<Stack
						component='ol'
						spacing={2}
						aria-busy={isFetching}
						sx={{ m: 0, p: 0, listStyle: "none" }}
					>
						{entries.map((entry) => (
							<UnitAccessLogItem key={entry.id} entry={entry} showStudent />
						))}
					</Stack>
				</Surface>
			)}

			{pageCount > 1 ? (
				<Pagination
					count={pageCount}
					page={currentPage}
					onChange={(_, value) => setPage(value)}
					color='primary'
					sx={{ alignSelf: "center" }}
				/>
			) : null}
		</Stack>
	);
}
