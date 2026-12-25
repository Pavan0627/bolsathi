"use client";

import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api<T = unknown>(path: string, method: "GET" | "POST" | "PUT" | "DELETE" = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(0, "offline", "Cannot reach BolSathi. Check your connection.");
  }
  const data = (await response.json().catch(() => null)) as { code?: string; message?: string } | null;
  if (!response.ok) {
    throw new ApiError(response.status, data?.code ?? "server_error", data?.message ?? "BolSathi is not responding. Please try again.");
  }
  return data as T;
}

export function useApi<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<ApiError>();
  const reload = useCallback(() => {
    setError(undefined);
    return api<T>(path).then(setData, (reason: ApiError) => setError(reason));
  }, [path]);
  useEffect(() => void reload(), [reload]);
  return { data, error, reload, setData };
}
