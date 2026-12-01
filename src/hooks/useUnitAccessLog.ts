import {
	UNIT_ACCESS_LOG_PAGE_SIZE,
	unitAccessLogQueryString,
	type UnitAccessLogFilters,
} from "@/libs/unitAccessLogQuery";
import {
	fetchUnitAccessLog,
	fetchUnitAccessLogPage,
	UNIT_ACCESS_LOG_URL,
	unitAccessLogUrl,
} from "@/services/user.service";
import useSWR from "swr";
import useDebounced from "./useDebounced";

const SEARCH_DELAY_MS = 350;

/** A student's unit access history; `null` skips the request. */
export const useUnitAccessLog = (userId: string | null) =>
	useSWR(userId ? unitAccessLogUrl(userId) : null, fetchUnitAccessLog);

/** One page of everyone's unit access log; search waits for a typing pause. */
export const useUnitAccessLogPage = (
	filters: UnitAccessLogFilters,
	page: number
) => {
	const query = useDebounced(filters.query.trim(), SEARCH_DELAY_MS);
	const key = `${UNIT_ACCESS_LOG_URL}?${unitAccessLogQueryString({
		...filters,
		query,
		page,
		pageSize: UNIT_ACCESS_LOG_PAGE_SIZE,
	})}`;
	const { data, error, isLoading, mutate } = useSWR(
		key,
		fetchUnitAccessLogPage,
		{ keepPreviousData: true }
	);
	return {
		data,
		error,
		isLoading,
		isFetching: isLoading || query !== filters.query.trim(),
		refresh: mutate,
	};
};
