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

const client = axios.create({
  baseURL: process.env.API_URL ?? 'http://localhost:3000',
  timeout: 5000,
});

export abstract class ApiBase {
  protected async get<T>(path: string): Promise<T> {
    try {
      const { data } = await client.get<T>(path);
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
