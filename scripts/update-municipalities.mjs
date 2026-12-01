import { writeFile } from 'node:fs/promises';

const response = await fetch('https://servicodados.ibge.gov.br/api/v1/localidades/municipios');
if (!response.ok) throw new Error(`IBGE respondeu ${response.status}`);
const municipalities = await response.json();
if (!Array.isArray(municipalities) || municipalities.length < 5500) {
  throw new Error('Catálogo de municípios incompleto');
}
const catalog = municipalities.map((municipality) => ({
  id: String(municipality.id),
  name: municipality.nome,
  state: municipality['regiao-imediata']['regiao-intermediaria'].UF.sigla,
}));
if (
  new Set(catalog.map((municipality) => municipality.id)).size !== catalog.length ||
  catalog.some(
    (municipality) => !/^\d{7}$/.test(municipality.id) || !municipality.name || !municipality.state,
  )
) {
  throw new Error('Dados de municípios inválidos');
}
catalog.sort((a, b) => a.id.localeCompare(b.id));
await writeFile(
  new URL('../src/lib/calendar/municipalities.json', import.meta.url),
  `${JSON.stringify(catalog, null, 2)}\n`,
);
