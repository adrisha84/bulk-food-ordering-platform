/**
 * Auth Lambda Handlers
 * Requirements: 1.1, 1.4, 2.1, 2.2
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { AuthService, AuthenticationError } from '../services/auth.service';

const authService = new AuthService();

/**
 * Response helper
 */
function response(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
    body: JSON.stringify(body),
  };
}

/**
 * POST /auth/register/customer
 * Requirement 1.1
 */
export async function registerCustomer(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const body = JSON.parse(event.body || '{}');
    const result = await authService.registerCustomer(body);
    return response(201, result);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return response(error.statusCode, { error: { code: error.code, message: error.message } });
    }
    return response(500, { error: { code: 'INTERNAL_ERROR', message: 'Registration failed' } });
  }
}

/**
 * POST /auth/register/restaurant
 * Requirement 2.1
 */
export async function registerRestaurant(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const body = JSON.parse(event.body || '{}');
    const result = await authService.registerRestaurant(body);
    return response(201, result);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return response(error.statusCode, { error: { code: error.code, message: error.message } });
    }
    return response(500, { error: { code: 'INTERNAL_ERROR', message: 'Registration failed' } });
  }
}


/**
 * POST /auth/login
 * Requirements 1.4, 2.2
 */
export async function login(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const body = JSON.parse(event.body || '{}');
    const { email, password, provider, token } = body;

    let tokens;
    if (provider === 'google') {
      tokens = await authService.loginWithGoogle(token);
    } else if (provider === 'facebook') {
      tokens = await authService.loginWithFacebook(token);
    } else {
      tokens = await authService.loginWithEmail(email, password);
    }

    return response(200, tokens);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return response(error.statusCode, { error: { code: error.code, message: error.message } });
    }
    return response(500, { error: { code: 'INTERNAL_ERROR', message: 'Login failed' } });
  }
}

/**
 * POST /auth/refresh
 */
export async function refreshToken(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const body = JSON.parse(event.body || '{}');
    const tokens = await authService.refreshToken(body.refreshToken);
    return response(200, tokens);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return response(error.statusCode, { error: { code: error.code, message: error.message } });
    }
    return response(500, { error: { code: 'INTERNAL_ERROR', message: 'Token refresh failed' } });
  }
}

/**
 * POST /auth/verify
 */
export async function verifyEmail(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  try {
    const body = JSON.parse(event.body || '{}');
    await authService.verifyEmail(body.email, body.code);
    return response(200, { message: 'Email verified successfully' });
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return response(error.statusCode, { error: { code: error.code, message: error.message } });
    }
    return response(500, { error: { code: 'INTERNAL_ERROR', message: 'Verification failed' } });
  }
}
