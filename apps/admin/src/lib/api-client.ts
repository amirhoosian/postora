import { HealthResponse, HealthResponseSchema } from '@postora/contracts';
import { ADMIN_CONFIG } from './config';

export class ApiClientError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export class ApiClient {
  private readonly baseUrl: string;

  constructor(baseUrl = ADMIN_CONFIG.apiBaseUrl) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async getHealth(): Promise<HealthResponse> {
    const response = await fetch(`${this.baseUrl}/health`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new ApiClientError(response.status, `Health check failed with HTTP ${response.status}`);
    }

    const json = await response.json();
    return HealthResponseSchema.parse(json);
  }
}

export const apiClient = new ApiClient();
