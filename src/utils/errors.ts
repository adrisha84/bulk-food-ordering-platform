/**
 * Error Handling Utilities
 * Requirements: 1.5, 2.4, 6.6
 */

import type { APIGatewayProxyResult } from 'aws-lambda';

/**
 * Base application error
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/**
 * Error response format
 */
export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: ErrorDetail[];
    requestId?: string;
  };
}

export interface ErrorDetail {
  field?: string;
  code: string;
  message: string;
}

/**
 * Create standardized error response
 */
export function createErrorResponse(
  statusCode: number,
  code: string,
  message: string,
  details?: ErrorDetail[],
  requestId?: string
): APIGatewayProxyResult {
  const body: ErrorResponse = {
    error: { code, message, details, requestId },
  };

  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify(body),
  };
}
