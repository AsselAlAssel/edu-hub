/* eslint-disable no-console -- CLI migration script: console output is its UI. */
// Seeds UnitAccessLog with an OPENED entry for every unit open right now that
// has no log entry yet, attributed to the given admin (the log started after
// these units were opened, so their real date and admin are unknown; the
// entry's createdAt is the time of the backfill). Dry run by default.
//   npx tsx scripts/backfill-unit-access-log.ts --admin teacher@x.com [--apply]
import { PrismaClient } from "@prisma/client";
import { listPaidUnits } from "../src/libs/access";
import { isGrantActive } from "../src/libs/unitGrants";

const prisma = new PrismaClient();
const args = process.argv.slice(2);
const apply = args.includes("--apply");
const adminEmail = args[args.indexOf("--admin") + 1];

async function main() {
	const admins = await prisma.user.findMany({
		where: { role: "ADMIN" },
		select: { id: true, name: true, email: true },
	});
	const admin = admins.find((user) => user.email === adminEmail);
	if (!admin) {
		console.log("Pass --admin <email>, one of:");
		for (const user of admins) console.log(" ", user.email, user.name ?? "");
		process.exitCode = 1;
		return;
	}

	const units = new Map(
		(await listPaidUnits()).flatMap(({ className, units }) =>
			units.map((unit) => [unit.id, { ...unit, className }] as const)
		)
	);
	const students = await prisma.user.findMany({
		where: { unitGrants: { isEmpty: false } },
		select: { id: true, name: true, email: true, unitGrants: true },
	});
	const logged = new Set(
		(
			await prisma.unitAccessLog.findMany({
				select: { studentId: true, unitId: true },
			})
		).map(({ studentId, unitId }) => `${studentId}:${unitId}`)
	);

	const data = students.flatMap((student) =>
		student.unitGrants
			.filter(
				(grant) =>
					isGrantActive(grant) && !logged.has(`${student.id}:${grant.unitId}`)
			)
			.map((grant) => {
				const unit = units.get(grant.unitId);
				return {
					action: "OPENED",
					studentId: student.id,
					studentName: student.name,
					studentEmail: student.email,
					adminId: admin.id,
					adminName: admin.name,
					adminEmail: admin.email,
					unitId: grant.unitId,
					unitName: unit?.name ?? grant.unitId,
					className: unit?.className ?? "",
					price: unit?.price ?? null,
					expiresAt: grant.expiresAt,
					previousExpiresAt: null,
				};
			})
	);

	console.log(
		`${data.length} open unit(s) across ${new Set(data.map((d) => d.studentId)).size} student(s) to log as opened by ${admin.email}.`
	);
	for (const entry of data) {
		console.log(
			" ",
			entry.studentEmail,
			"→",
			`${entry.className}: ${entry.unitName}`,
			"until",
			entry.expiresAt.toISOString()
		);
	}
	if (!apply) {
		console.log("Dry run. Rerun with --apply to write.");
		return;
	}
	if (data.length) {
		const { count } = await prisma.unitAccessLog.createMany({ data });
		console.log("Written:", count);
	}
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
