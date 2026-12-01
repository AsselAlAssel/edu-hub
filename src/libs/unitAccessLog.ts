import { prisma } from "./prismaDb";
import {
	unitAccessLogWhere,
	type UnitAccessLogQuery,
} from "./unitAccessLogQuery";

/** One page of the unit access log, newest first; a page past the end returns the last page. */
export async function listUnitAccessLogPage(query: UnitAccessLogQuery) {
	const where = unitAccessLogWhere(query);
	const total = await prisma.unitAccessLog.count({ where });
	const pageCount = Math.max(1, Math.ceil(total / query.pageSize));
	const page = Math.min(query.page, pageCount);
	const entries = await prisma.unitAccessLog.findMany({
		where,
		orderBy: { createdAt: "desc" },
		skip: (page - 1) * query.pageSize,
		take: query.pageSize,
	});
	return { entries, total, page, pageSize: query.pageSize };
}

export type UnitAccessLogPage = Awaited<
	ReturnType<typeof listUnitAccessLogPage>
>;
