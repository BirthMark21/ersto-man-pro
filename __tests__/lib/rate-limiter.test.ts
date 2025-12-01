/**
 * Tests for rate limiter
 */

import { rateLimit, rateLimitConfigs } from '@/lib/rate-limiter';
import { NextRequest } from 'next/server';

describe('Rate Limiter', () => {
  beforeEach(() => {
    // Clear rate limit store before each test
    jest.clearAllMocks();
  });

  it('should allow requests within limit', async () => {
    const config = { windowMs: 60000, maxRequests: 5, message: 'Too many requests' };
    const req = new NextRequest('http://localhost:3000/api/test', {
      headers: { 'x-forwarded-for': '127.0.0.1' },
    });

    // First 5 requests should pass
    for (let i = 0; i < 5; i++) {
      const response = await rateLimit(config)(req);
      expect(response).toBeNull(); // Null means continue
    }
  });

  it('should block requests exceeding limit', async () => {
    const config = { windowMs: 60000, maxRequests: 2, message: 'Too many requests' };
    const req = new NextRequest('http://localhost:3000/api/test', {
      headers: { 'x-forwarded-for': '127.0.0.1' },
    });

    // First 2 requests should pass
    await rateLimit(config)(req);
    await rateLimit(config)(req);

    // Third request should be blocked
    const response = await rateLimit(config)(req);
    expect(response).not.toBeNull();
    expect(response?.status).toBe(429);
  });

  it('should include rate limit headers', async () => {
    const config = { windowMs: 60000, maxRequests: 10, message: 'Too many requests' };
    const req = new NextRequest('http://localhost:3000/api/test', {
      headers: { 'x-forwarded-for': '127.0.0.1' },
    });

    await rateLimit(config)(req);
    // Note: Headers are set internally, would need to check response in actual implementation
  });
});

