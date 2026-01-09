/**
 * Authentication Service with AWS Cognito Integration
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5
 */

import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  InitiateAuthCommand,
  ConfirmSignUpCommand,
  ResendConfirmationCodeCommand,
  GetUserCommand,
  AdminGetUserCommand,
  AdminUpdateUserAttributesCommand,
  AuthFlowType,
} from '@aws-sdk/client-cognito-identity-provider';
import { v4 as uuidv4 } from 'uuid';
import type { AuthTokens, TokenPayload, UserRole } from '../models/types';

/**
 * Customer registration input
 */
export interface CustomerRegistrationInput {
  name: string;
  phoneNumber: string;
  email: string;
  password: string;
  address?: string;
}

/**
 * Restaurant registration input
 */
export interface RestaurantRegistrationInput {
  restaurantName: string;
  ownerName: string;
  phoneNumber: string;
  email: string;
  password: string;
  address: string;
  cuisineTypes: string[];
}

/**
 * Authentication result
 */
export interface AuthResult {
  userId: string;
  email: string;
  message: string;
  requiresVerification: boolean;
}

/**
 * Authentication error
 */
export class AuthenticationError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 401
  ) {
    super(message);
    this.name = 'AuthenticationError';
  }
}


/**
 * Authentication Service
 * Handles user registration, login, and token management via AWS Cognito
 */
export class AuthService {
  private readonly cognitoClient: CognitoIdentityProviderClient;
  private readonly userPoolId: string;
  private readonly clientId: string;

  constructor(config?: {
    region?: string;
    userPoolId?: string;
    clientId?: string;
  }) {
    this.cognitoClient = new CognitoIdentityProviderClient({
      region: config?.region || process.env.AWS_REGION || 'us-east-1',
    });
    this.userPoolId = config?.userPoolId || process.env.COGNITO_USER_POOL_ID || '';
    this.clientId = config?.clientId || process.env.COGNITO_CLIENT_ID || '';
  }

  /**
   * Register a new customer
   * Requirement 1.1: Create customer account and send email verification
   */
  async registerCustomer(input: CustomerRegistrationInput): Promise<AuthResult> {
    const userId = uuidv4();

    try {
      const command = new SignUpCommand({
        ClientId: this.clientId,
        Username: input.email,
        Password: input.password,
        UserAttributes: [
          { Name: 'email', Value: input.email },
          { Name: 'name', Value: input.name },
          { Name: 'phone_number', Value: input.phoneNumber },
          { Name: 'custom:userId', Value: userId },
          { Name: 'custom:role', Value: 'customer' },
          { Name: 'custom:isApproved', Value: 'true' },
          ...(input.address ? [{ Name: 'address', Value: input.address }] : []),
        ],
      });

      await this.cognitoClient.send(command);

      return {
        userId,
        email: input.email,
        message: 'Registration successful. Please verify your email.',
        requiresVerification: true,
      };
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }

  /**
   * Register a new restaurant
   * Requirement 2.1: Create restaurant account pending admin approval
   */
  async registerRestaurant(input: RestaurantRegistrationInput): Promise<AuthResult> {
    const userId = uuidv4();

    try {
      const command = new SignUpCommand({
        ClientId: this.clientId,
        Username: input.email,
        Password: input.password,
        UserAttributes: [
          { Name: 'email', Value: input.email },
          { Name: 'name', Value: input.ownerName },
          { Name: 'phone_number', Value: input.phoneNumber },
          { Name: 'address', Value: input.address },
          { Name: 'custom:userId', Value: userId },
          { Name: 'custom:role', Value: 'restaurant' },
          { Name: 'custom:isApproved', Value: 'false' }, // Pending admin approval
          { Name: 'custom:restaurantName', Value: input.restaurantName },
          { Name: 'custom:cuisineTypes', Value: JSON.stringify(input.cuisineTypes) },
        ],
      });

      await this.cognitoClient.send(command);

      return {
        userId,
        email: input.email,
        message: 'Registration successful. Your account is pending admin approval.',
        requiresVerification: true,
      };
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }


  /**
   * Login with email and password
   * Requirements 1.4, 2.2: Authenticate and issue JWT token
   */
  async loginWithEmail(email: string, password: string): Promise<AuthTokens> {
    try {
      const command = new InitiateAuthCommand({
        ClientId: this.clientId,
        AuthFlow: AuthFlowType.USER_PASSWORD_AUTH,
        AuthParameters: {
          USERNAME: email,
          PASSWORD: password,
        },
      });

      const response = await this.cognitoClient.send(command);

      if (!response.AuthenticationResult) {
        throw new AuthenticationError(
          'Authentication failed',
          'AUTH_FAILED',
          401
        );
      }

      return {
        accessToken: response.AuthenticationResult.AccessToken || '',
        refreshToken: response.AuthenticationResult.RefreshToken || '',
        expiresIn: response.AuthenticationResult.ExpiresIn || 3600,
      };
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }

  /**
   * Login with Google OAuth
   * Requirement 1.2: Authenticate with Google OAuth credentials
   */
  async loginWithGoogle(idToken: string): Promise<AuthTokens> {
    // Google OAuth is handled via Cognito Identity Pool
    // The idToken from Google is exchanged for Cognito tokens
    try {
      const command = new InitiateAuthCommand({
        ClientId: this.clientId,
        AuthFlow: AuthFlowType.CUSTOM_AUTH,
        AuthParameters: {
          USERNAME: 'google',
          CHALLENGE_NAME: 'CUSTOM_CHALLENGE',
        },
        ClientMetadata: {
          idToken,
          provider: 'Google',
        },
      });

      const response = await this.cognitoClient.send(command);

      if (!response.AuthenticationResult) {
        throw new AuthenticationError(
          'Google authentication failed',
          'GOOGLE_AUTH_FAILED',
          401
        );
      }

      return {
        accessToken: response.AuthenticationResult.AccessToken || '',
        refreshToken: response.AuthenticationResult.RefreshToken || '',
        expiresIn: response.AuthenticationResult.ExpiresIn || 3600,
      };
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }

  /**
   * Login with Facebook OAuth
   * Requirement 1.3: Authenticate with Facebook OAuth credentials
   */
  async loginWithFacebook(accessToken: string): Promise<AuthTokens> {
    // Facebook OAuth is handled via Cognito Identity Pool
    try {
      const command = new InitiateAuthCommand({
        ClientId: this.clientId,
        AuthFlow: AuthFlowType.CUSTOM_AUTH,
        AuthParameters: {
          USERNAME: 'facebook',
          CHALLENGE_NAME: 'CUSTOM_CHALLENGE',
        },
        ClientMetadata: {
          accessToken,
          provider: 'Facebook',
        },
      });

      const response = await this.cognitoClient.send(command);

      if (!response.AuthenticationResult) {
        throw new AuthenticationError(
          'Facebook authentication failed',
          'FACEBOOK_AUTH_FAILED',
          401
        );
      }

      return {
        accessToken: response.AuthenticationResult.AccessToken || '',
        refreshToken: response.AuthenticationResult.RefreshToken || '',
        expiresIn: response.AuthenticationResult.ExpiresIn || 3600,
      };
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }


  /**
   * Refresh authentication tokens
   * Requirements 1.6, 2.5: Handle token refresh
   */
  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      const command = new InitiateAuthCommand({
        ClientId: this.clientId,
        AuthFlow: AuthFlowType.REFRESH_TOKEN_AUTH,
        AuthParameters: {
          REFRESH_TOKEN: refreshToken,
        },
      });

      const response = await this.cognitoClient.send(command);

      if (!response.AuthenticationResult) {
        throw new AuthenticationError(
          'Token refresh failed',
          'REFRESH_FAILED',
          401
        );
      }

      return {
        accessToken: response.AuthenticationResult.AccessToken || '',
        refreshToken: refreshToken, // Refresh token remains the same
        expiresIn: response.AuthenticationResult.ExpiresIn || 3600,
      };
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }

  /**
   * Verify access token and extract payload
   * Used by JWT validation middleware
   */
  async verifyToken(accessToken: string): Promise<TokenPayload> {
    try {
      const command = new GetUserCommand({
        AccessToken: accessToken,
      });

      const response = await this.cognitoClient.send(command);

      const attributes = response.UserAttributes || [];
      const getAttribute = (name: string): string | undefined =>
        attributes.find((attr) => attr.Name === name)?.Value;

      const userId = getAttribute('custom:userId') || getAttribute('sub') || '';
      const email = getAttribute('email') || '';
      const role = (getAttribute('custom:role') || 'customer') as UserRole;
      const isApproved = getAttribute('custom:isApproved') === 'true';

      return {
        userId,
        email,
        role,
        isApproved,
      };
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }

  /**
   * Verify email with confirmation code
   */
  async verifyEmail(email: string, code: string): Promise<void> {
    try {
      const command = new ConfirmSignUpCommand({
        ClientId: this.clientId,
        Username: email,
        ConfirmationCode: code,
      });

      await this.cognitoClient.send(command);
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }

  /**
   * Resend email verification code
   */
  async resendVerification(email: string): Promise<void> {
    try {
      const command = new ResendConfirmationCodeCommand({
        ClientId: this.clientId,
        Username: email,
      });

      await this.cognitoClient.send(command);
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }

  /**
   * Check if a restaurant is approved
   * Requirement 2.3: Deny access to unapproved restaurants
   */
  async isRestaurantApproved(userId: string): Promise<boolean> {
    try {
      const command = new AdminGetUserCommand({
        UserPoolId: this.userPoolId,
        Username: userId,
      });

      const response = await this.cognitoClient.send(command);
      const attributes = response.UserAttributes || [];
      const isApproved = attributes.find(
        (attr) => attr.Name === 'custom:isApproved'
      )?.Value;

      return isApproved === 'true';
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }

  /**
   * Approve a restaurant (admin only)
   */
  async approveRestaurant(userId: string): Promise<void> {
    try {
      const command = new AdminUpdateUserAttributesCommand({
        UserPoolId: this.userPoolId,
        Username: userId,
        UserAttributes: [{ Name: 'custom:isApproved', Value: 'true' }],
      });

      await this.cognitoClient.send(command);
    } catch (error: any) {
      throw this.handleCognitoError(error);
    }
  }


  /**
   * Handle Cognito errors and convert to AuthenticationError
   * Requirements 1.5, 2.4: Return error message within 2 seconds
   */
  private handleCognitoError(error: any): AuthenticationError {
    const errorCode = error.name || error.code || 'UNKNOWN_ERROR';
    
    switch (errorCode) {
      case 'NotAuthorizedException':
        return new AuthenticationError(
          'Invalid credentials',
          'INVALID_CREDENTIALS',
          401
        );
      case 'UserNotFoundException':
        return new AuthenticationError(
          'User not found',
          'USER_NOT_FOUND',
          401
        );
      case 'UserNotConfirmedException':
        return new AuthenticationError(
          'Email not verified',
          'EMAIL_NOT_VERIFIED',
          401
        );
      case 'UsernameExistsException':
        return new AuthenticationError(
          'User already exists',
          'USER_EXISTS',
          409
        );
      case 'InvalidPasswordException':
        return new AuthenticationError(
          'Password does not meet requirements',
          'INVALID_PASSWORD',
          400
        );
      case 'CodeMismatchException':
        return new AuthenticationError(
          'Invalid verification code',
          'INVALID_CODE',
          400
        );
      case 'ExpiredCodeException':
        return new AuthenticationError(
          'Verification code has expired',
          'CODE_EXPIRED',
          400
        );
      case 'TokenExpiredException':
      case 'NotAuthorizedException':
        if (error.message?.includes('expired')) {
          return new AuthenticationError(
            'Token has expired',
            'TOKEN_EXPIRED',
            401
          );
        }
        return new AuthenticationError(
          'Invalid credentials',
          'INVALID_CREDENTIALS',
          401
        );
      default:
        return new AuthenticationError(
          error.message || 'Authentication failed',
          errorCode,
          500
        );
    }
  }
}
