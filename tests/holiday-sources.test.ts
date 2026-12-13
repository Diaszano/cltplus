import { expect, test } from 'bun:test';
import { checkHolidaySources } from '../scripts/check-holiday-sources';

const source = { id: 'lei-sp', url: 'https://example.com/lei', sha256: 'previous', marker: 'lei' };

test('reports a changed source and preserves a stable fingerprint', async () => {
  const fetchPage = async () => new Response('Texto da lei', { status: 200 });
  const first = await checkHolidaySources([source], fetchPage);
  expect(first.changed).toEqual(['lei-sp']);
  const second = await checkHolidaySources(first.sources, fetchPage);
  expect(second.changed).toEqual([]);
});

test('rejects unavailable and empty official sources', async () => {
  await expect(
    checkHolidaySources([source], async () => new Response('', { status: 503 })),
  ).rejects.toThrow();
  await expect(checkHolidaySources([source], async () => new Response('  '))).rejects.toThrow();
});

test('ignores tracking script changes while retaining changes to the law', async () => {
  const first = await checkHolidaySources(
    [source],
    async () => new Response('<script>tracking=1</script><p>lei vigente</p>'),
  );
  const same = await checkHolidaySources(
    first.sources,
    async () => new Response('<script>tracking=2</script><p>lei vigente</p>'),
  );
  expect(same.changed).toEqual([]);
  const changed = await checkHolidaySources(
    first.sources,
    async () => new Response('<script>tracking=2</script><p>lei alterada</p>'),
  );
  expect(changed.changed).toEqual(['lei-sp']);
});

test('tracks the relevant table without unrelated page changes', async () => {
  const scoped = { ...source, scope: 'table' as const };
  const first = await checkHolidaySources(
    [scoped],
    async () => new Response('<p>one</p><table><tr><td>lei vigente</td></tr></table>'),
  );
  const same = await checkHolidaySources(
    first.sources,
    async () => new Response('<p>two</p><table><tr><td>lei vigente</td></tr></table>'),
  );
  expect(same.changed).toEqual([]);
  const changed = await checkHolidaySources(
    first.sources,
    async () => new Response('<p>two</p><table><tr><td>lei alterada</td></tr></table>'),
  );
  expect(changed.changed).toEqual(['lei-sp']);
  await expect(
    checkHolidaySources([scoped], async () => new Response('<p>lei fora da tabela</p>')),
  ).rejects.toThrow();
});

test('retries a transient fetch error without losing the source fingerprint', async () => {
  let attempts = 0;
  const result = await checkHolidaySources([source], async () => {
    attempts++;
    if (attempts === 1) throw new DOMException('Request timed out', 'TimeoutError');
    return new Response('Texto da lei');
  });
  expect(attempts).toBe(2);
  expect(result.changed).toEqual(['lei-sp']);
});

test('retries a timed out response body', async () => {
  let attempts = 0;
  const stream = new ReadableStream({
    start(controller) {
      controller.error(new DOMException('Body timed out', 'TimeoutError'));
    },
  });

  const result = await checkHolidaySources([source], async () => {
    attempts++;
    return attempts === 1 ? new Response(stream) : new Response('Texto da lei');
  });
  expect(attempts).toBe(2);
  expect(result.changed).toEqual(['lei-sp']);
});

test('reports the source when a retry also times out', async () => {
  let attempts = 0;
  await expect(
    checkHolidaySources([source], async () => {
      attempts++;
      throw new DOMException('Request timed out', 'TimeoutError');
    }),
  ).rejects.toThrow('lei-sp: Request timed out');
  expect(attempts).toBe(2);
});

test('retries HTTP 503 once, but does not retry HTTP 404', async () => {
  for (const [status, expectedAttempts] of [
    [503, 2],
    [404, 1],
  ] as const) {
    let attempts = 0;
    await expect(
      checkHolidaySources([source], async () => {
        attempts++;
        return new Response(null, { status });
      }),
    ).rejects.toThrow(`lei-sp: HTTP ${status}`);
    expect(attempts).toBe(expectedAttempts);
  }
});
