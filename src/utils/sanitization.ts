/**
 * Input Sanitization Utilities
 * Requirement 11.5: Sanitize and validate all input to prevent injection attacks
 */

/**
 * HTML entities map for XSS prevention
 */
const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
  '`': '&#x60;',
  '=': '&#x3D;',
};

/**
 * SQL injection patterns to detect
 */
const SQL_INJECTION_PATTERNS = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE|EXEC|EXECUTE)\b)/gi,
  /(\b(UNION|JOIN|WHERE|FROM|INTO|VALUES)\b.*\b(SELECT|INSERT|UPDATE|DELETE)\b)/gi,
  /(--|#|\/\*|\*\/)/g,
  /(\b(OR|AND)\b\s+\d+\s*=\s*\d+)/gi,
  /(\b(OR|AND)\b\s+['"]?\w+['"]?\s*=\s*['"]?\w+['"]?)/gi,
  /(;\s*(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE))/gi,
];

/**
 * XSS attack patterns to detect
 */
const XSS_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /javascript:/gi,
  /on\w+\s*=/gi,
  /<iframe/gi,
  /<object/gi,
  /<embed/gi,
  /<link/gi,
  /<meta/gi,
];


/**
 * Sanitization result
 */
export interface SanitizationResult {
  value: string;
  wasModified: boolean;
  threats: string[];
}

/**
 * Validation error
 */
export class ValidationError extends Error {
  constructor(
    message: string,
    public readonly field: string,
    public readonly code: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Escape HTML entities to prevent XSS
 */
export function escapeHtml(input: string): string {
  return input.replace(/[&<>"'`=\/]/g, (char) => HTML_ENTITIES[char] || char);
}

/**
 * Check if string contains potential SQL injection
 */
export function containsSqlInjection(input: string): boolean {
  return SQL_INJECTION_PATTERNS.some((pattern) => pattern.test(input));
}

/**
 * Check if string contains potential XSS attack
 */
export function containsXss(input: string): boolean {
  return XSS_PATTERNS.some((pattern) => pattern.test(input));
}

/**
 * Sanitize a string input
 * - Escapes HTML entities
 * - Trims whitespace
 * - Removes null bytes
 */
export function sanitizeString(input: string): SanitizationResult {
  const threats: string[] = [];
  let wasModified = false;

  // Check for threats before sanitization
  if (containsXss(input)) {
    threats.push('XSS_DETECTED');
  }
  if (containsSqlInjection(input)) {
    threats.push('SQL_INJECTION_DETECTED');
  }

  // Remove null bytes
  let sanitized = input.replace(/\0/g, '');
  if (sanitized !== input) {
    wasModified = true;
  }

  // Trim whitespace
  sanitized = sanitized.trim();
  if (sanitized.length !== input.trim().length) {
    wasModified = true;
  }

  // Escape HTML entities
  const escaped = escapeHtml(sanitized);
  if (escaped !== sanitized) {
    wasModified = true;
  }

  return {
    value: escaped,
    wasModified,
    threats,
  };
}


/**
 * Sanitize an object recursively
 * Sanitizes all string values in the object
 */
export function sanitizeObject<T extends Record<string, unknown>>(
  obj: T
): { value: T; wasModified: boolean; threats: string[] } {
  const threats: string[] = [];
  let wasModified = false;

  function sanitizeValue(value: unknown): unknown {
    if (typeof value === 'string') {
      const result = sanitizeString(value);
      if (result.wasModified) {
        wasModified = true;
      }
      threats.push(...result.threats);
      return result.value;
    }

    if (Array.isArray(value)) {
      return value.map(sanitizeValue);
    }

    if (value !== null && typeof value === 'object') {
      const sanitized: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(value)) {
        sanitized[key] = sanitizeValue(val);
      }
      return sanitized;
    }

    return value;
  }

  const sanitized = sanitizeValue(obj) as T;

  return {
    value: sanitized,
    wasModified,
    threats: [...new Set(threats)], // Remove duplicates
  };
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone number format (E.164 format)
 */
export function isValidPhoneNumber(phone: string): boolean {
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
}

/**
 * Validate date format (YYYY-MM-DD)
 */
export function isValidDateFormat(date: string): boolean {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) {
    return false;
  }
  const parsed = new Date(date);
  return !isNaN(parsed.getTime());
}

/**
 * Validate time format (HH:mm)
 */
export function isValidTimeFormat(time: string): boolean {
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  return timeRegex.test(time);
}

/**
 * Validate UUID format
 */
export function isValidUuid(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}


/**
 * Validate and sanitize request body
 * Throws ValidationError if malicious content is detected
 */
export function validateAndSanitize<T extends Record<string, unknown>>(
  input: T,
  options: {
    rejectOnThreat?: boolean;
    fieldName?: string;
  } = {}
): T {
  const { rejectOnThreat = true, fieldName = 'input' } = options;

  const result = sanitizeObject(input);

  if (rejectOnThreat && result.threats.length > 0) {
    throw new ValidationError(
      `Potentially malicious content detected: ${result.threats.join(', ')}`,
      fieldName,
      'MALICIOUS_INPUT'
    );
  }

  return result.value;
}

/**
 * Sanitize a single field value
 * Returns sanitized value or throws if malicious
 */
export function sanitizeField(
  value: string,
  fieldName: string,
  options: {
    rejectOnThreat?: boolean;
    maxLength?: number;
    minLength?: number;
    required?: boolean;
  } = {}
): string {
  const {
    rejectOnThreat = true,
    maxLength,
    minLength,
    required = false,
  } = options;

  // Check required
  if (required && (!value || value.trim().length === 0)) {
    throw new ValidationError(
      `${fieldName} is required`,
      fieldName,
      'REQUIRED_FIELD'
    );
  }

  if (!value) {
    return '';
  }

  const result = sanitizeString(value);

  // Check for threats
  if (rejectOnThreat && result.threats.length > 0) {
    throw new ValidationError(
      `Potentially malicious content detected in ${fieldName}`,
      fieldName,
      'MALICIOUS_INPUT'
    );
  }

  // Check length constraints
  if (minLength !== undefined && result.value.length < minLength) {
    throw new ValidationError(
      `${fieldName} must be at least ${minLength} characters`,
      fieldName,
      'MIN_LENGTH'
    );
  }

  if (maxLength !== undefined && result.value.length > maxLength) {
    throw new ValidationError(
      `${fieldName} must be at most ${maxLength} characters`,
      fieldName,
      'MAX_LENGTH'
    );
  }

  return result.value;
}

/**
 * Mask sensitive data for logging
 * Requirement 11.6: Mask or redact PII in logs
 */
export function maskSensitiveData(data: Record<string, unknown>): Record<string, unknown> {
  const sensitiveFields = [
    'password',
    'token',
    'accessToken',
    'refreshToken',
    'secret',
    'apiKey',
    'creditCard',
    'ssn',
    'phoneNumber',
    'email',
  ];

  const masked: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();
    
    if (sensitiveFields.some((field) => lowerKey.includes(field.toLowerCase()))) {
      if (typeof value === 'string') {
        masked[key] = value.length > 4 
          ? `${value.slice(0, 2)}***${value.slice(-2)}`
          : '****';
      } else {
        masked[key] = '[REDACTED]';
      }
    } else if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      masked[key] = maskSensitiveData(value as Record<string, unknown>);
    } else {
      masked[key] = value;
    }
  }

  return masked;
}
