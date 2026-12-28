import { isFetchNetworkError } from '@/lib/api/network-error';

import type { ApiResponse } from './response';

/**
 * Custom error class for API errors with status code
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Type-safe API client wrapper that handles standardized API responses
 * @param endpoint - API endpoint URL
 * @param options - Fetch options (method, body, headers, etc.)
 * @returns Promise resolving to the data from the API response
 * @throws ApiError if the request fails or response indicates failure
 */
export async function apiClient<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(endpoint, options);
  } catch (error) {
    if (isFetchNetworkError(error)) {
      throw new ApiError(0, 'Network request failed', error);
    }
    throw error;
  }

  const json = await readApiResponseJson<ApiResponse<T>>(response);

  if (!response.ok || !json.success) {
    throw new ApiError(
      response.status,
      json.error || 'Request failed',
      json.details
    );
  }

  return json.data as T;
}

/** Parse standardized API JSON without bubbling raw SyntaxError on empty/truncated bodies. */
export async function readApiResponseJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!text.trim()) {
    throw new ApiError(
      response.status,
      response.ok ? 'Empty response body' : 'Request failed'
    );
  }

  try {
    return JSON.parse(text) as T;
  } catch (error) {
    throw new ApiError(response.status, 'Invalid JSON response', {
      parseError: error instanceof Error ? error.message : String(error),
      bodyPreview: text.slice(0, 200),
    });
  }
}
