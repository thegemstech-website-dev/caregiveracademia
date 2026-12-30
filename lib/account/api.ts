import "server-only";
import { cmsSite } from "../cms-address";

/**
 * The customer API: the CMS website address, or ACCOUNT_API_URL while the CMS
 * endpoints are being built (for example the local mock on port 4010).
 */
const base = process.env.ACCOUNT_API_URL?.trim().replace(/\/$/, "") || cmsSite;
export const accountsReady = !!base;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** One call to the customer API. Never cached: answers are per customer. FormData goes as multipart. */
export async function api<T>(
  path: string,
  { method = "GET", token, body }: { method?: string; token?: string; body?: unknown } = {},
): Promise<T> {
  const multipart = body instanceof FormData;
  if (!base) throw new ApiError(503, "Online booking is not available yet.");
  let response: Response;
  try {
    response = await fetch(base + path, {
      method,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(body !== undefined && !multipart && { "Content-Type": "application/json" }),
        ...(token && { Authorization: "Bearer " + token }),
      },
      body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(multipart ? 120000 : 15000),
    });
  } catch {
    throw new ApiError(503, "We could not reach the booking system. Please try again shortly.");
  }
  const json = (await response.json().catch(() => ({}))) as { data?: T; error?: unknown; message?: unknown };
  if (!response.ok) {
    const said = [json.error, json.message].find((m) => typeof m === "string") as string | undefined;
    throw new ApiError(response.status, said || "Something went wrong (" + response.status + ").");
  }
  return json.data as T;
}

