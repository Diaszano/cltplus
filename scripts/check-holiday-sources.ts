import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';

export type HolidaySource = {
  id: string;
  url: string;
  marker: string;
  sha256: string;
  scope?: 'table';
};

type FetchPage = (url: string) => Promise<Response>;

async function readSource(
  source: HolidaySource,
  fetchPage: FetchPage,
  retry = true,
): Promise<ArrayBuffer> {
  let response: Response;
  try {
    response = await fetchPage(source.url);
    if (response.ok) return await response.arrayBuffer();
  } catch (cause) {
    if (retry) return readSource(source, fetchPage, false);
    const message = cause instanceof Error ? cause.message : String(cause);
    throw new Error(`${source.id}: ${message}`, { cause });
  }

  if (retry && [408, 500, 502, 503, 504].includes(response.status)) {
    await response.body?.cancel().catch(() => undefined);
    return readSource(source, fetchPage, false);
  }
  throw new Error(`${source.id}: HTTP ${response.status}`);
}

export async function checkHolidaySources(sources: HolidaySource[], fetchPage: FetchPage) {
  const checked: HolidaySource[] = [];
  const changed: string[] = [];
  for (const source of sources) {
    const body = await readSource(source, fetchPage);
    const text = new TextDecoder('windows-1252').decode(body);
    if (!text.toLowerCase().includes(source.marker.toLowerCase())) {
      throw new Error(`${source.id}: conteúdo oficial não reconhecido`);
    }
    let content = text.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
    if (source.scope === 'table') {
      const tables = content.match(/<table\b[^>]*>[\s\S]*?<\/table\s*>/gi) ?? [];
      const matches = tables.filter((table) =>
        table.toLowerCase().includes(source.marker.toLowerCase()),
      );
      if (matches.length !== 1) throw new Error(`${source.id}: tabela oficial não reconhecida`);
      content = matches[0];
    }
    const sha256 = createHash('sha256').update(content).digest('hex');
    if (sha256 !== source.sha256) changed.push(source.id);
    checked.push({ ...source, sha256 });
  }
  return { sources: checked, changed };
}

if (import.meta.main) {
  const path = new URL('./holiday-sources.json', import.meta.url);
  const sources: HolidaySource[] = JSON.parse(await readFile(path, 'utf8'));
  const result = await checkHolidaySources(sources, (url) =>
    fetch(url, { signal: AbortSignal.timeout(30000), redirect: 'follow' }),
  );
  if (result.changed.length === 0) {
    console.log('Fontes oficiais sem alterações.');
  } else {
    console.log(`Fontes alteradas, revisão necessária: ${result.changed.join(', ')}`);
    if (process.argv.includes('--write')) {
      const temporary = new URL('./holiday-sources.json.tmp', import.meta.url);
      await writeFile(temporary, `${JSON.stringify(result.sources, null, 2)}\n`);
      await rename(temporary, path);
    } else {
      process.exitCode = 1;
    }
  }
}
