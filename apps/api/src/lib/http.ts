import { HttpError } from "./errors.ts";

/** Calls an outside service. Failures are logged by status only, because bodies can hold private data. */
export async function fetchJson(service: string, url: string, init: RequestInit, message: string, timeout = 20_000): Promise<unknown> {
  let failure: string;
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeout) });
    if (response.ok) return await response.json();
    failure = `HTTP ${response.status}`;
  } catch (error) {
    failure = error instanceof Error ? error.name : "network error";
  }
  console.error(`${service} failed: ${failure}`);
  throw new HttpError(502, `${service}_unavailable`, message);
}
