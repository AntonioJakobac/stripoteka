import axios, { type AxiosRequestConfig } from 'axios';
import type { components } from '@/lib/api-types';
import { apiUrl } from '@/lib/api-url';

export type Schemas = components['schemas'];

export class ApiError extends Error {
  constructor(
    message: string,
    /** Missing when the server never answered. */
    readonly status?: number,
    /** What the server said is wrong. Not checked, because a broken server can send anything. */
    readonly errors?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const TIMEOUT_MS = 5000;

/** For sending a form. */
export const FORM = { timeoutMs: 10_000 };

/** For pages made on the server, which have to pass on the visitor's cookie. */
export const onServer = (cookie: string) => ({
  timeoutMs: 2000,
  headers: { Cookie: cookie },
});

const client = axios.create({
  // The browser does not know the address of the API; src/proxy.ts passes /api on to it.
  baseURL: typeof window === 'undefined' ? apiUrl() : '/api',
  // Both are needed, or axios returns a broken body as plain text.
  responseType: 'json',
  transitional: { silentJSONParsing: false },
});

type Options = {
  timeoutMs?: number;
  headers?: Record<string, string>;
  params?: Record<string, string | undefined>;
};

export abstract class ApiBase {
  protected get<T>(path: string, options?: Options) {
    return this.request<T>({ method: 'GET', url: path }, options);
  }

  protected post<T>(path: string, data?: unknown, options?: Options) {
    return this.request<T>({ method: 'POST', url: path, data }, options);
  }

  protected put<T>(path: string, data?: unknown, options?: Options) {
    return this.request<T>({ method: 'PUT', url: path, data }, options);
  }

  protected delete<T>(path: string, options?: Options, data?: unknown) {
    return this.request<T>({ method: 'DELETE', url: path, data }, options);
  }

  private async request<T>(
    config: AxiosRequestConfig,
    { timeoutMs = TIMEOUT_MS, headers, params }: Options = {},
  ): Promise<T> {
    const name = `${config.method} ${config.url}`;
    try {
      const { data, status } = await client.request<T | ''>({
        ...config,
        headers,
        params,
        // The axios `timeout` option keeps waiting while data trickles in.
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (data === '' && status !== 204) {
        throw new ApiError(`${name}: empty response`, status);
      }
      return data as T;
    } catch (error) {
      if (axios.isAxiosError<{ errors?: unknown } | null>(error)) {
        throw new ApiError(
          `${name}: ${error.message}`,
          error.response?.status,
          error.response?.data?.errors,
        );
      }
      throw error;
    }
  }
}
