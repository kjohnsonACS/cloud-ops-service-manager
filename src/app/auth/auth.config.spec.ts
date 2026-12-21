import { describe, expect, it } from 'vitest';
import { resolveAuthMode } from './auth.config';

describe('resolveAuthMode', () => {
  const localDevelopment = { production: false, allowLocalDemoAuth: true };
  it.each(['localhost', '127.0.0.1', '::1', '[::1]'])(
    'allows demo auth on %s only in development',
    (hostname) => {
      expect(resolveAuthMode(localDevelopment, hostname)).toBe('demo');
    },
  );
  it.each(['ec2.example.org', 'staging.example.org', '192.168.1.7', 'localhost.evil.test'])(
    'never allows demo auth on remote hostname %s',
    (hostname) => {
      expect(resolveAuthMode(localDevelopment, hostname)).toBe('live');
    },
  );
  it('always requires live auth in a production build, even on loopback', () => {
    expect(resolveAuthMode({ production: true, allowLocalDemoAuth: true }, 'localhost')).toBe(
      'live',
    );
    expect(resolveAuthMode({ production: true, allowLocalDemoAuth: false }, 'localhost')).toBe(
      'live',
    );
  });
});
