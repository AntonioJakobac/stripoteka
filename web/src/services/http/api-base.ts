import axios from 'axios';
import type { components } from '@/lib/api-types';

export type Schemas = components['schemas'];

export class ApiError extends Error {
  constructor(
    message: string,
    /** Missing when the server never answered. */
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const TIMEOUT_MS = 5000;

const client = axios.create({
  baseURL: process.env.API_URL ?? 'http://localhost:3000',
  // Both are needed, or axios returns a broken body as plain text.
  responseType: 'json',
  transitional: { silentJSONParsing: false },
});

export abstract class ApiBase {
  protected async get<T>(path: string): Promise<T> {
    try {
      const { data, status } = await client.get<T | ''>(path, {
        // The axios `timeout` option keeps waiting while data trickles in.
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (data === '') {
        throw new ApiError(`GET ${path}: empty response`, status);
      }
      return data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new ApiError(
          `GET ${path}: ${error.message}`,
          error.response?.status,
        );
      }
      throw error;
    }
  }
}
