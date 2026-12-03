export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = "request_failed",
  ) {
    super(message);
  }
}
export function publicError(error: unknown) {
  if (error instanceof AppError)
    return {
      status: error.status,
      body: { error: error.message, code: error.code },
    };
  console.error(
    "ResolveOS operation failed",
    error instanceof Error ? error.name : "UnknownError",
  );
  return {
    status: 500,
    body: {
      error: "This operation could not finish. Please try again.",
      code: "internal_error",
    },
  };
}
export async function fetchJson(
  url: string,
  init: RequestInit = {},
  timeout = 25000,
): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeout),
      cache: "no-store",
    });
  } catch {
    throw new AppError(
      504,
      "The connected service timed out or could not be reached. Please try again.",
      "provider_timeout",
    );
  }
  if (!res.ok)
    throw new AppError(
      res.status === 429 ? 429 : 502,
      `The connected service returned HTTP ${res.status}. Check the integration configuration or usage allowance.`,
      "provider_error",
    );
  return res.json();
}
