import { requireAdmin } from "@/libs/api";
import { listUnitAccessLogPage } from "@/libs/unitAccessLog";
import { parseUnitAccessLogQuery } from "@/libs/unitAccessLogQuery";
import { NextRequest, NextResponse } from "next/server";

/** Admin: every unit opened/closed/re-dated, paginated and searchable. Read-only by design. */
export const GET = async (req: NextRequest) => {
	const denied = await requireAdmin();
	if (denied) return denied;

	const query = parseUnitAccessLogQuery(req.nextUrl.searchParams);
	return NextResponse.json(await listUnitAccessLogPage(query));
};
