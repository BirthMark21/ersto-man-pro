/**
 * Tests for validation utilities
 */

import { sanitizeString, validateObjectId, sanitizeNumber, validateEmail } from '@/lib/validation';

describe('Validation Utilities', () => {
  describe('sanitizeString', () => {
    it('should remove HTML tags', () => {
      expect(sanitizeString('<script>alert("xss")</script>')).toBe('alert("xss")');
      expect(sanitizeString('<div>Hello</div>')).toBe('Hello');
    });

    it('should remove dangerous characters', () => {
      expect(sanitizeString('javascript:alert(1)')).toBe('alert(1)');
      expect(sanitizeString('onclick=evil()')).toBe('evil()');
    });

    it('should handle null bytes', () => {
      expect(sanitizeString('test\0string')).toBe('teststring');
    });

    it('should trim whitespace', () => {
      expect(sanitizeString('  test  ')).toBe('test');
    });
  });

  describe('validateObjectId', () => {
    it('should validate correct MongoDB ObjectId', () => {
      const validId = '507f1f77bcf86cd799439011';
      expect(validateObjectId(validId)).toBe(validId);
    });

    it('should reject invalid ObjectIds', () => {
      expect(validateObjectId('invalid')).toBeNull();
      expect(validateObjectId('123')).toBeNull();
      expect(validateObjectId('')).toBeNull();
      expect(validateObjectId(null as any)).toBeNull();
    });
  });

  describe('sanitizeNumber', () => {
    it('should validate numbers', () => {
      expect(sanitizeNumber(123)).toBe(123);
      expect(sanitizeNumber('456')).toBe(456);
      expect(sanitizeNumber('123.45')).toBe(123.45);
    });

    it('should reject invalid numbers', () => {
      expect(sanitizeNumber('abc')).toBeNull();
      expect(sanitizeNumber(null)).toBeNull();
      expect(sanitizeNumber(undefined)).toBeNull();
    });
  });

  describe('validateEmail', () => {
    it('should validate correct emails', () => {
      expect(validateEmail('test@example.com')).toBe(true);
      expect(validateEmail('user.name@domain.co.uk')).toBe(true);
    });

    it('should reject invalid emails', () => {
      expect(validateEmail('invalid')).toBe(false);
      expect(validateEmail('@example.com')).toBe(false);
      expect(validateEmail('test@')).toBe(false);
    });
  });
});

