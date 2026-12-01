import { fetchUnitAccessLog, unitAccessLogUrl } from "@/services/user.service";
import useSWR from "swr";

/** A student's unit access history; `null` skips the request. */
export const useUnitAccessLog = (userId: string | null) =>
	useSWR(userId ? unitAccessLogUrl(userId) : null, fetchUnitAccessLog);
