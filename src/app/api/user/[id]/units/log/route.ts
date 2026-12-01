import { isObjectId, jsonError, requireAdmin } from "@/libs/api";
import { prisma } from "@/libs/prismaDb";
import { NextRequest, NextResponse } from "next/server";

const LIMIT = 100;

/** Admin: a student's unit access history, newest first. Read-only by design. */
export const GET = async (
	_req: NextRequest,
	props: { params: Promise<{ id: string }> }
) => {
	const denied = await requireAdmin();
	if (denied) return denied;

	const { id } = await props.params;
	if (!isObjectId(id)) return jsonError("Invalid user", 400);

	const logs = await prisma.unitAccessLog.findMany({
		where: { studentId: id },
		orderBy: { createdAt: "desc" },
		take: LIMIT,
	});
	return NextResponse.json(logs);
};
