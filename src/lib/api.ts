// In-memory session store (never persisted in localStorage/sessionStorage for security)
let voterBearerToken: string | null = null;
let voterSingleUseToken: string | null = null;
let adminBearerToken: string | null = null;

export function setVoterSession(bearer: string | null, votingToken: string | null) {
  voterBearerToken = bearer;
  voterSingleUseToken = votingToken;
}

export function getVoterSession() {
  return { bearer: voterBearerToken, votingToken: voterSingleUseToken };
}

export function clearVoterSession() {
  voterBearerToken = null;
  voterSingleUseToken = null;
}

export function setAdminToken(token: string | null) {
  adminBearerToken = token;
}

export function getAdminToken() {
  return adminBearerToken;
}

export function clearAdminToken() {
  adminBearerToken = null;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    authRole?: 'voter' | 'admin' | 'none';
    overrideToken?: string;
  } = {},
): Promise<T> {
  const method = options.method || 'GET';
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const token =
    options.overrideToken ??
    (options.authRole === 'voter'
      ? voterBearerToken
      : options.authRole === 'admin'
        ? adminBearerToken
        : null);

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data.error || `Terjadi kesalahan (${res.status})`,
      res.status,
      data.code,
    );
  }
  return data as T;
}
