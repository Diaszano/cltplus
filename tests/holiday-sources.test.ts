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
