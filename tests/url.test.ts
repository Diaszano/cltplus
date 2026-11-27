import { describe, expect, test } from 'bun:test';
import { withBase } from '../src/lib/url';

describe('withBase', () => {
  test('resolves root path with and without subpath base', () => {
    expect(withBase('/', '/cltplus')).toBe('/cltplus/');
    expect(withBase('/', '/cltplus/')).toBe('/cltplus/');
    expect(withBase('/', '/')).toBe('/');
  });

  test('resolves subpaths, assets, and query strings', () => {
    expect(withBase('/ferias', '/cltplus')).toBe('/cltplus/ferias');
    expect(withBase('ferias', '/cltplus/')).toBe('/cltplus/ferias');
    expect(withBase('/favicon.svg', '/cltplus')).toBe('/cltplus/favicon.svg');
    expect(withBase('/salario-mes-ferias?dias=15', '/cltplus')).toBe(
      '/cltplus/salario-mes-ferias?dias=15',
    );
    expect(withBase('/ferias', '/')).toBe('/ferias');
  });
});
