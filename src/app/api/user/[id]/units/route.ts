import { listPaidUnits, unitAccessEnd, unitAccessEndOn } from "@/libs/access";
import {
	getSessionUser,
	isObjectId,
	jsonError,
	readJson,
	requireAdmin,
} from "@/libs/api";
import { prisma } from "@/libs/prismaDb";
import { nextUnitGrants, unitGrantChanges } from "@/libs/unitGrants";
import { publicUserSelect } from "@/libs/users";
import { NextRequest, NextResponse } from "next/server";

/**
 * Admin: sets the paid units a student can open ([] removes all). Newly opened
 * (or expired) units close at the yearly cutoff; units already open keep their
 * end date. `expiresAt` ({ unitId: "YYYY-MM-DD" }) sets end dates by hand.
 * Every change is recorded in UnitAccessLog in the same transaction.
 */
export const PUT = async (
	req: NextRequest,
	props: { params: Promise<{ id: string }> }
) => {
	const denied = await requireAdmin();
	if (denied) return denied;

	const { id } = await props.params;
	const { unitIds, expiresAt = {} } = await readJson(req);
	if (
		!isObjectId(id) ||
		!Array.isArray(unitIds) ||
		!unitIds.every(isObjectId) ||
		typeof expiresAt !== "object" ||
		expiresAt === null ||
		Array.isArray(expiresAt)
	) {
		return jsonError("Missing Fields", 400);
	}

	const wanted = Array.from(new Set<string>(unitIds));
	const overrides: Record<string, Date> = {};
	for (const [unitId, day] of Object.entries(expiresAt)) {
		const end = unitAccessEndOn(day);
		if (!wanted.includes(unitId) || !end) {
			return jsonError("Invalid end date", 400);
		}
		overrides[unitId] = end;
	}
	const onSale = new Map(
		(await listPaidUnits()).flatMap(({ className, units }) =>
			units.map((unit) => [unit.id, { ...unit, className }] as const)
		)
	);
	if (!wanted.every((unitId) => onSale.has(unitId))) {
		return jsonError("Not a paid unit", 400);
	}

	const target = await prisma.user.findUnique({
		where: { id },
		select: { name: true, email: true, unitGrants: true },
	});
	if (!target) return jsonError("User not found", 404);

	const now = Date.now();
	const current = target.unitGrants ?? [];
	const unitGrants = nextUnitGrants(current, wanted, {
		freshEnd: unitAccessEnd(),
		overrides,
		now,
	});
	const admin = (await getSessionUser())!;
	const logs = unitGrantChanges(current, unitGrants, wanted, now).map(
		(change) => {
			const unit = onSale.get(change.unitId);
			return {
				...change,
				studentId: id,
				studentName: target.name,
				studentEmail: target.email,
				adminId: admin.id,
				adminName: admin.name ?? null,
				adminEmail: admin.email ?? null,
				// A unit taken off sale since it was opened is logged by id only.
				unitName: unit?.name ?? change.unitId,
				className: unit?.className ?? "",
				price: unit?.price ?? null,
			};
		}
	);

	const [user] = await prisma.$transaction([
		prisma.user.update({
			where: { id },
			data: { unitGrants },
			select: publicUserSelect,
		}),
		...(logs.length ? [prisma.unitAccessLog.createMany({ data: logs })] : []),
	]);
	return NextResponse.json(user);
};
