import type { Prisma } from "@prisma/client";
import { UNIT_ACCESS_ACTIONS, type UnitAccessAction } from "./unitGrants";

export type UnitAccessLogFilters = {
	/** Student, admin (name or email) or unit name. */
	query: string;
	action: "ALL" | UnitAccessAction;
};
export type UnitAccessLogQuery = UnitAccessLogFilters & {
	page: number;
	pageSize: number;
};

export const DEFAULT_UNIT_ACCESS_LOG_FILTERS: UnitAccessLogFilters = {
	query: "",
	action: "ALL",
};
export const UNIT_ACCESS_LOG_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MAX_QUERY_LENGTH = 100;

const positiveInt = (value: string | null, fallback: number) => {
	const number = Number(value);
	return Number.isInteger(number) && number > 0 ? number : fallback;
};

/** Unknown or missing params fall back to the defaults instead of failing. */
export function parseUnitAccessLogQuery(
	params: URLSearchParams
): UnitAccessLogQuery {
	const action = params.get("action");
	return {
		query: (params.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH),
		action: UNIT_ACCESS_ACTIONS.includes(action as UnitAccessAction)
			? (action as UnitAccessAction)
			: "ALL",
		page: positiveInt(params.get("page"), 1),
		pageSize: Math.min(
			positiveInt(params.get("pageSize"), UNIT_ACCESS_LOG_PAGE_SIZE),
			MAX_PAGE_SIZE
		),
	};
}

export function unitAccessLogQueryString({
	query,
	action,
	page,
	pageSize,
}: UnitAccessLogQuery) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});
	if (query.trim()) params.set("q", query.trim());
	if (action !== "ALL") params.set("action", action);
	return params.toString();
}

const SEARCHED_FIELDS = [
	"studentName",
	"studentEmail",
	"adminName",
	"adminEmail",
	"unitName",
	"className",
] as const;

export function unitAccessLogWhere({
	query,
	action,
}: UnitAccessLogFilters): Prisma.UnitAccessLogWhereInput {
	const where: Prisma.UnitAccessLogWhereInput = {};
	if (action !== "ALL") where.action = action;
	if (query) {
		where.OR = SEARCHED_FIELDS.map((field) => ({
			[field]: { contains: query, mode: "insensitive" as const },
		}));
	}
	return where;
}
