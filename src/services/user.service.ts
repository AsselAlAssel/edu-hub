import type { RoleName, UserStats, UsersPage } from "@/libs/users";
import type { UnitAccessLogPage } from "@/libs/unitAccessLog";
import type { UnitAccessLog } from "@prisma/client";
import axios from "axios";

export const USERS_URL = "/api/user";
export const USER_STATS_URL = "/api/user/stats";

export async function fetchUsersPage(key: string): Promise<UsersPage> {
	const response = await axios.get(key);
	return response.data;
}

export async function fetchUserStats(key: string): Promise<UserStats> {
	const response = await axios.get(key);
	return response.data;
}

export async function changeUserRoleRequest(arg: {
	id: string;
	role: RoleName;
}) {
	const response = await axios.patch(USERS_URL, arg);
	return response.data;
}

export async function deleteUserRequest(arg: { id: string }) {
	await axios.delete(USERS_URL, { data: arg });
}

export const unitAccessLogUrl = (userId: string) =>
	`${USERS_URL}/${userId}/units/log`;

export async function fetchUnitAccessLog(
	key: string
): Promise<UnitAccessLogEntry[]> {
	const response = await axios.get(key);
	return response.data;
}

/** Dates arrive as ISO strings over JSON. */
export type UnitAccessLogEntry = Omit<
	UnitAccessLog,
	"createdAt" | "expiresAt" | "previousExpiresAt"
> & {
	createdAt: string;
	expiresAt: string | null;
	previousExpiresAt: string | null;
};

export const UNIT_ACCESS_LOG_URL = "/api/unit-access-log";

export async function fetchUnitAccessLogPage(
	key: string
): Promise<
	Omit<UnitAccessLogPage, "entries"> & { entries: UnitAccessLogEntry[] }
> {
	const response = await axios.get(key);
	return response.data;
}
