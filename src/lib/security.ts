/**
 * Security utilities for input validation, sanitization, and CSRF protection
 */

// XSS Protection - HTML sanitization
export function sanitizeInput(input: string): string {
  if (typeof input !== 'string') return '';
  
  return input
    // Remove HTML tags
    .replace(/<[^>]*>/g, '')
    // Escape special characters
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    // Remove potential script injections
    .replace(/javascript:/gi, '')
    .replace(/vbscript:/gi, '')
    .replace(/on\w+=/gi, '')
    // Trim whitespace
    .trim();
}

// Input validation schemas
export interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  customValidator?: (value: string) => boolean;
  errorMessage?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  sanitizedValue: string;
}

// Validate and sanitize input based on rules
export function validateInput(input: string, rules: ValidationRule): ValidationResult {
  const errors: string[] = [];
  const sanitizedValue = sanitizeInput(input);
  
  // Required validation
  if (rules.required && (!sanitizedValue || sanitizedValue.length === 0)) {
    errors.push(rules.errorMessage || 'This field is required');
    return { isValid: false, errors, sanitizedValue: '' };
  }
  
  // Skip other validations if field is not required and empty
  if (!rules.required && !sanitizedValue) {
    return { isValid: true, errors: [], sanitizedValue };
  }
  
  // Min length validation
  if (rules.minLength && sanitizedValue.length < rules.minLength) {
    errors.push(rules.errorMessage || `Minimum length is ${rules.minLength} characters`);
  }
  
  // Max length validation
  if (rules.maxLength && sanitizedValue.length > rules.maxLength) {
    errors.push(rules.errorMessage || `Maximum length is ${rules.maxLength} characters`);
  }
  
  // Pattern validation
  if (rules.pattern && !rules.pattern.test(sanitizedValue)) {
    errors.push(rules.errorMessage || 'Invalid format');
  }
  
  // Custom validation
  if (rules.customValidator && !rules.customValidator(sanitizedValue)) {
    errors.push(rules.errorMessage || 'Invalid input');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue
  };
}

// Predefined validation rules for common use cases
export const ValidationRules = {
  // Text feedback validation
  feedback: {
    required: true,
    minLength: 25,
    maxLength: 1000,
    errorMessage: 'Please enter at least 25 characters'
  } as ValidationRule,
  
  // Cancellation reason validation
  cancellationReason: {
    required: true,
    pattern: /^[a-zA-Z0-9\s\-'.,!?]+$/,
    maxLength: 100,
    errorMessage: 'Please select a valid reason'
  } as ValidationRule,
  
  // Cancellation description validation
  cancellationDescription: {
    required: true,
    minLength: 10,
    maxLength: 500,
    errorMessage: 'Please provide at least 10 characters'
  } as ValidationRule,
  
  // Visa type validation
  visaType: {
    required: true,
    pattern: /^[a-zA-Z0-9\-]+$/,
    maxLength: 20,
    errorMessage: 'Please enter a valid visa type'
  } as ValidationRule,
  
  // Price input validation (for "too expensive" reason)
  priceInput: {
    required: true,
    pattern: /^\$?\d+(\.\d{0,2})?$/,
    maxLength: 20,
    errorMessage: 'Please enter a valid price (e.g., $15.00)'
  } as ValidationRule
};

// CSRF Protection
export interface CSRFToken {
  token: string;
  timestamp: number;
  expires: number;
}

// Generate cryptographically secure random token
export function generateCSRFToken(): CSRFToken {
  const array = new Uint8Array(32);
  if (typeof window !== 'undefined' && window.crypto) {
    window.crypto.getRandomValues(array);
  } else {
    // Fallback for server-side
    for (let i = 0; i < array.length; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  
  const token = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  const timestamp = Date.now();
  const expires = timestamp + (30 * 60 * 1000); // 30 minutes
  
  return { token, timestamp, expires };
}

// Validate CSRF token
export function validateCSRFToken(storedToken: CSRFToken | null, submittedToken: string): boolean {
  if (!storedToken || !submittedToken) return false;
  if (Date.now() > storedToken.expires) return false;
  return storedToken.token === submittedToken;
}

// Rate limiting for form submissions
interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();

export function checkRateLimit(identifier: string, maxAttempts = 5, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(identifier);
  
  if (!entry || now > entry.resetTime) {
    // First attempt or window has reset
    rateLimitMap.set(identifier, { count: 1, resetTime: now + windowMs });
    return true;
  }
  
  if (entry.count >= maxAttempts) {
    return false; // Rate limit exceeded
  }
  
  entry.count++;
  return true;
}

// Sanitize object with all string values
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  const sanitized = { ...obj };
  
  for (const key in sanitized) {
    if (typeof sanitized[key] === 'string') {
      (sanitized as any)[key] = sanitizeInput(sanitized[key] as string);
    }
  }
  
  return sanitized;
}

// Content Security Policy headers (for Next.js middleware)
export const securityHeaders = {
  'Content-Security-Policy': 
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https:; " +
    "font-src 'self'; " +
    "connect-src 'self' https:; " +
    "frame-ancestors 'none';",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};