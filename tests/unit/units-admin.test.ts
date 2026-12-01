// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { prisma, session } = vi.hoisted(() => ({
	prisma: {
		folder: {
			findUnique: vi.fn(),
			findMany: vi.fn(),
			findFirst: vi.fn(),
			create: vi.fn(),
			update: vi.fn(),
		},
		user: { findUnique: vi.fn(), update: vi.fn() },
		unitAccessLog: { createMany: vi.fn(), findMany: vi.fn(), count: vi.fn() },
		$transaction: vi.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
	},
	session: { current: null as null | { user: Record<string, unknown> } },
}));

vi.mock("@/libs/prismaDb", () => ({ prisma }));
vi.mock("@/libs/auth", () => ({ authOptions: {} }));
vi.mock("next-auth", () => ({
	getServerSession: vi.fn(async () => session.current),
}));
vi.mock("@/libs/revalidate", () => ({ revalidateResourcePages: vi.fn() }));

import { PATCH, POST } from "@/app/api/folder/route";
import { GET as listUnits } from "@/app/api/units/route";
import { GET as listAccessLog } from "@/app/api/unit-access-log/route";
import { GET as getUnitsLog } from "@/app/api/user/[id]/units/log/route";
import { PUT as setUnits } from "@/app/api/user/[id]/units/route";
import { unitAccessEnd } from "@/libs/access";

const ROOT = "a".repeat(24);
const UNIT = "b".repeat(24);
const LESSON = "c".repeat(24);
const USER = "e".repeat(24);
const CLASS = "f".repeat(24);

const json = (method: string, body: unknown) =>
	new Request("http://x", {
		method,
		body: JSON.stringify(body),
		headers: { "content-type": "application/json" },
	}) as never;
const ADMIN = "d".repeat(24);
const asAdmin = () =>
	(session.current = {
		user: { id: ADMIN, role: "ADMIN", name: "Admin", email: "admin@x.com" },
	});
const asStudent = () => (session.current = { user: { id: "2", role: "USER" } });

const folders: Record<string, object> = {
	[ROOT]: { id: ROOT, isRoot: true, parentFolderId: null },
	[UNIT]: { id: UNIT, isRoot: false, parentFolderId: ROOT },
	[LESSON]: { id: LESSON, isRoot: false, parentFolderId: UNIT },
};

beforeEach(() => {
	session.current = null;
	prisma.folder.findUnique.mockImplementation(
		async ({ where }: { where: { id: string } }) => folders[where.id] ?? null
	);
	// Priced folders; only those whose parent is the class root are units.
	const priced = [
		{
			id: UNIT,
			name: "الوحدة 1",
			price: 100,
			rank: "a",
			classId: CLASS,
			parentFolderId: ROOT,
			parentClass: { name: "الحادي عشر" },
		},
		{
			id: LESSON,
			name: "درس مسعّر بالغلط",
			price: 50,
			rank: "a",
			classId: CLASS,
			parentFolderId: UNIT,
			parentClass: { name: "الحادي عشر" },
		},
	];
	// Emulates the `parentFolder: { is: { isRoot: true } }` relation filter.
	prisma.folder.findMany.mockImplementation(
		async ({
			where,
		}: {
			where: { parentFolder?: { is?: { isRoot?: boolean } } };
		}) =>
			where.parentFolder?.is?.isRoot
				? priced.filter((folder) => folder.parentFolderId === ROOT)
				: priced
	);
	prisma.folder.update.mockImplementation(async ({ data }) => data);
	prisma.user.findUnique.mockResolvedValue({ id: USER });
	prisma.user.update.mockImplementation(async ({ data }) => data);
	prisma.unitAccessLog.createMany.mockReset();
	prisma.unitAccessLog.findMany.mockResolvedValue([]);
});

describe("PATCH /api/folder (unit price)", () => {
	it("is admin-only", async () => {
		expect(
			(await PATCH(json("PATCH", { folderId: UNIT, price: 100 }))).status
		).toBe(401);
		asStudent();
		expect(
			(await PATCH(json("PATCH", { folderId: UNIT, price: 100 }))).status
		).toBe(403);
	});

	it("prices first-level folders only", async () => {
		asAdmin();
		expect(
			(await PATCH(json("PATCH", { folderId: ROOT, price: 100 }))).status
		).toBe(400);
		expect(
			(await PATCH(json("PATCH", { folderId: LESSON, price: 100 }))).status
		).toBe(400);
		const ok = await PATCH(json("PATCH", { folderId: UNIT, price: 100 }));
		expect(ok.status).toBe(200);
		expect(prisma.folder.update).toHaveBeenCalledWith({
			where: { id: UNIT },
			data: { price: 100 },
		});
	});

	it("rejects bad prices and clears with null", async () => {
		asAdmin();
		for (const price of [0, -5, 1.5, "100", 100001]) {
			expect(
				(await PATCH(json("PATCH", { folderId: UNIT, price }))).status
			).toBe(400);
		}
		expect(
			(await PATCH(json("PATCH", { folderId: UNIT, price: null }))).status
		).toBe(200);
		expect(prisma.folder.update).toHaveBeenLastCalledWith({
			where: { id: UNIT },
			data: { price: null },
		});
	});
});

describe("POST /api/folder with a price", () => {
	const create = (parentFolderId: string, price?: unknown) =>
		POST(
			json("POST", { name: "الوحدة 2", classId: CLASS, parentFolderId, price })
		);

	beforeEach(() => {
		asAdmin();
		folders[ROOT] = { ...folders[ROOT], classId: CLASS };
		folders[UNIT] = { ...folders[UNIT], classId: CLASS };
		prisma.folder.findFirst.mockResolvedValue(null);
		prisma.folder.create.mockImplementation(async ({ data }) => data);
	});

	it("creates a paid unit directly under the class root", async () => {
		expect((await create(ROOT, 120)).status).toBe(201);
		expect(prisma.folder.create.mock.lastCall?.[0].data.price).toBe(120);
	});

	it("keeps folders free without a price, and rejects nested or bad prices", async () => {
		expect((await create(ROOT)).status).toBe(201);
		expect(prisma.folder.create.mock.lastCall?.[0].data).not.toHaveProperty(
			"price"
		);
		expect((await create(UNIT, 50)).status).toBe(400);
		expect((await create(ROOT, 0)).status).toBe(400);
		expect((await create(ROOT, "50")).status).toBe(400);
	});
});

describe("GET /api/units", () => {
	it("lists only priced first-level folders, grouped by class", async () => {
		asAdmin();
		const res = await listUnits();
		expect(await res.json()).toEqual([
			{
				classId: CLASS,
				className: "الحادي عشر",
				units: [{ id: UNIT, name: "الوحدة 1", price: 100 }],
			},
		]);
	});

	it("is admin-only", async () => {
		asStudent();
		expect((await listUnits()).status).toBe(403);
	});
});

describe("PUT /api/user/[id]/units", () => {
	const put = (unitIds: unknown, id = USER, expiresAt?: unknown) =>
		setUnits(json("PUT", { unitIds, expiresAt }), {
			params: Promise.resolve({ id }),
		});

	it("is admin-only", async () => {
		asStudent();
		expect((await put([UNIT])).status).toBe(403);
	});

	it("rejects anything that is not a paid unit", async () => {
		asAdmin();
		expect((await put("x")).status).toBe(400);
		expect((await put([LESSON])).status).toBe(400);
		expect((await put(["zzz"])).status).toBe(400);
		expect((await put([UNIT], "bad")).status).toBe(400);
	});

	it("lets the admin set an end date by hand (23:59 Jerusalem)", async () => {
		asAdmin();
		prisma.user.findUnique.mockResolvedValueOnce({ unitGrants: [] });
		expect((await put([UNIT], USER, { [UNIT]: "2027-06-30" })).status).toBe(
			200
		);
		expect(prisma.user.update.mock.lastCall![0].data.unitGrants).toEqual([
			{ unitId: UNIT, expiresAt: new Date("2027-06-30T20:59:00.000Z") },
		]);
	});

	it("rejects bad end dates or dates for units not being saved", async () => {
		asAdmin();
		expect((await put([UNIT], USER, { [UNIT]: "2027-02-30" })).status).toBe(
			400
		);
		expect((await put([UNIT], USER, { [UNIT]: "soon" })).status).toBe(400);
		expect((await put([], USER, { [UNIT]: "2027-06-30" })).status).toBe(400);
		expect((await put([UNIT], USER, ["2027-06-30"])).status).toBe(400);
	});

	it("404 for unknown users", async () => {
		asAdmin();
		prisma.user.findUnique.mockResolvedValueOnce(null);
		expect((await put([UNIT])).status).toBe(404);
	});

	it("opens each unit until the cutoff, deduplicated; [] removes all", async () => {
		asAdmin();
		prisma.user.findUnique.mockResolvedValueOnce({ unitGrants: [] });
		expect((await put([UNIT, UNIT])).status).toBe(200);
		const { where, data } = prisma.user.update.mock.lastCall![0];
		expect(where).toEqual({ id: USER });
		expect(data.unitGrants).toEqual([
			{ unitId: UNIT, expiresAt: unitAccessEnd() },
		]);

		prisma.user.findUnique.mockResolvedValueOnce({ unitGrants: [] });
		expect((await put([])).status).toBe(200);
		expect(prisma.user.update).toHaveBeenLastCalledWith(
			expect.objectContaining({ data: { unitGrants: [] } })
		);
	});
});

describe("unit access log", () => {
	const put = (unitIds: string[]) =>
		setUnits(json("PUT", { unitIds }), {
			params: Promise.resolve({ id: USER }),
		});

	it("records who opened which unit for whom, with snapshots", async () => {
		asAdmin();
		prisma.user.findUnique.mockResolvedValueOnce({
			name: "Student",
			email: "s@x.com",
			unitGrants: [],
		});
		expect((await put([UNIT])).status).toBe(200);
		expect(prisma.unitAccessLog.createMany).toHaveBeenCalledWith({
			data: [
				{
					action: "OPENED",
					unitId: UNIT,
					unitName: "الوحدة 1",
					className: "الحادي عشر",
					price: 100,
					expiresAt: unitAccessEnd(),
					previousExpiresAt: null,
					studentId: USER,
					studentName: "Student",
					studentEmail: "s@x.com",
					adminId: ADMIN,
					adminName: "Admin",
					adminEmail: "admin@x.com",
				},
			],
		});
	});

	it("records closing, and writes nothing when nothing changed", async () => {
		asAdmin();
		const open = [{ unitId: UNIT, expiresAt: new Date(Date.now() + 864e5) }];
		prisma.user.findUnique.mockResolvedValueOnce({ unitGrants: open });
		await put([UNIT]);
		expect(prisma.unitAccessLog.createMany).not.toHaveBeenCalled();

		prisma.user.findUnique.mockResolvedValueOnce({ unitGrants: open });
		await put([]);
		expect(
			prisma.unitAccessLog.createMany.mock.lastCall![0].data[0]
		).toMatchObject({ action: "CLOSED", unitId: UNIT, expiresAt: null });
	});

	it("GET is admin-only and lists the student's history", async () => {
		const get = (id = USER) =>
			getUnitsLog(new Request("http://x") as never, {
				params: Promise.resolve({ id }),
			});
		asStudent();
		expect((await get()).status).toBe(403);
		asAdmin();
		expect((await get("bad")).status).toBe(400);
		expect((await get()).status).toBe(200);
		expect(prisma.unitAccessLog.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: { studentId: USER },
				orderBy: { createdAt: "desc" },
			})
		);
	});
});

describe("GET /api/unit-access-log", () => {
	const get = (query = "") =>
		listAccessLog({
			nextUrl: new URL(`http://x/api/unit-access-log?${query}`),
		} as never);

	it("is admin-only", async () => {
		expect((await get()).status).toBe(401);
		asStudent();
		expect((await get()).status).toBe(403);
	});

	it("pages newest first, filtered by action and search", async () => {
		asAdmin();
		prisma.unitAccessLog.count.mockResolvedValueOnce(45);
		const res = await get("q=ahmad&action=CLOSED&page=3&pageSize=20");
		expect(await res.json()).toEqual({
			entries: [],
			total: 45,
			page: 3,
			pageSize: 20,
		});
		const args = prisma.unitAccessLog.findMany.mock.lastCall![0];
		expect(args).toMatchObject({
			orderBy: { createdAt: "desc" },
			skip: 40,
			take: 20,
		});
		expect(args.where.action).toBe("CLOSED");
		expect(args.where.OR).toContainEqual({
			studentName: { contains: "ahmad", mode: "insensitive" },
		});
	});

	it("ignores unknown actions and clamps a page past the end", async () => {
		asAdmin();
		prisma.unitAccessLog.count.mockResolvedValueOnce(5);
		const res = await get("action=DELETED&page=9");
		expect((await res.json()).page).toBe(1);
		expect(prisma.unitAccessLog.findMany.mock.lastCall![0].where).toEqual({});
	});
});
