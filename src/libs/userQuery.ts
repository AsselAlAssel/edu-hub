import type { Prisma } from "@prisma/client";
import type { RoleName } from "./users";

export type RoleFilter = "ALL" | RoleName;
export type SubscriptionFilter = "ALL" | "PAID";
export type UserFilters = {
	query: string;
	role: RoleFilter;
	/** Unit ids: students with an open grant on any of them. Empty = no filter. */
	units: string[];
	/** PAID: students with at least one unit still on sale. */
	subscription: SubscriptionFilter;
};
export type UsersQuery = UserFilters & { page: number; pageSize: number };

export const DEFAULT_USER_FILTERS: UserFilters = {
	query: "",
	role: "ALL",
	units: [],
	subscription: "ALL",
};
export const USERS_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;
const MAX_QUERY_LENGTH = 100;
const MAX_UNITS = 50;
const DAY = 86_400_000;

const oneOf = <T extends string>(
	value: string | null,
	allowed: readonly T[],
	fallback: T
): T => (allowed.includes(value as T) ? (value as T) : fallback);

const positiveInt = (value: string | null, fallback: number) => {
	const number = Number(value);
	return Number.isInteger(number) && number > 0 ? number : fallback;
};

/** Unknown or missing params fall back to the defaults instead of failing. */
export function parseUsersQuery(params: URLSearchParams): UsersQuery {
	return {
		query: (params.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH),
		role: oneOf(params.get("role"), ["ALL", "ADMIN", "USER"], "ALL"),
		units: (params.get("units") ?? "")
			.split(",")
			// unitId is an ObjectId: anything else would make Prisma throw (500).
			.filter((id) => /^[a-f\d]{24}$/i.test(id))
			.slice(0, MAX_UNITS),
		subscription: oneOf(params.get("subscription"), ["ALL", "PAID"], "ALL"),
		page: positiveInt(params.get("page"), 1),
		pageSize: Math.min(
			positiveInt(params.get("pageSize"), USERS_PAGE_SIZE),
			MAX_PAGE_SIZE
		),
	};
}

export function usersQueryString({
	query,
	role,
	units,
	subscription,
	page,
	pageSize,
}: UsersQuery) {
	const params = new URLSearchParams({
		page: String(page),
		pageSize: String(pageSize),
	});
	if (query.trim()) params.set("q", query.trim());
	if (role !== "ALL") params.set("role", role);
	if (units.length) params.set("units", units.join(","));
	if (subscription !== "ALL") params.set("subscription", subscription);
	return params.toString();
}

/** A missing or null role counts as a student, like `roleOf`. */
const STUDENT_ROLE: Prisma.UserWhereInput = {
	OR: [{ role: { not: "ADMIN" } }, { role: null }, { role: { isSet: false } }],
};

/** `onSaleIds`: units still on sale; ids of deleted or free units don't count. */
export function usersWhere(
	{ query, role, units, subscription }: UserFilters,
	onSaleIds: string[],
	now = Date.now()
): Prisma.UserWhereInput {
	const and: Prisma.UserWhereInput[] = [];
	if (query) {
		and.push({
			OR: [
				{ name: { contains: query, mode: "insensitive" } },
				{ email: { contains: query, mode: "insensitive" } },
			],
		});
	}
	if (role === "ADMIN") and.push({ role: "ADMIN" });
	if (role === "USER") and.push(STUDENT_ROLE);
	if (units.length) {
		and.push({
			unitGrants: {
				some: { unitId: { in: units }, expiresAt: { gt: new Date(now) } },
			},
		});
	}
	if (subscription === "PAID") {
		const activeGrant = {
			unitGrants: {
				some: {
					unitId: { in: onSaleIds },
					expiresAt: { gt: new Date(now) },
				},
			},
		};
		and.push(onSaleIds.length ? activeGrant : { id: { in: [] } });
	}
	return and.length ? { AND: and } : {};
}

// Newest first; the id tiebreak keeps pages stable when sign-up times match.
export const USERS_ORDER_BY: Prisma.UserOrderByWithRelationInput[] = [
	{ createdAt: "desc" },
	{ id: "desc" },
];

/**
 * First day of each of the last `months` calendar months, oldest first, then
 * the first day of next month (where the last bucket ends).
 */
export function monthStarts(now = Date.now(), months = 6) {
	const today = new Date(now);
	return Array.from(
		{ length: months + 1 },
		(_, index) =>
			new Date(today.getFullYear(), today.getMonth() - (months - 1 - index), 1)
	);
}

export const newUsersSince = (now = Date.now()) => new Date(now - 30 * DAY);
