import { readSimulationItem, writeSimulationItem } from './persist';

const KEY = 'cltplus:compare:view';
const views = ['clt-pj', 'clt-clt'] as const;
type View = (typeof views)[number];
const radios = document.querySelectorAll<HTMLInputElement>('input[name="comparison"]');
const asView = (value: string | null) => views.find((view) => view === value) ?? null;

function show(view: View) {
  for (const id of views) document.getElementById(id)!.hidden = id !== view;
  radios.forEach((radio) => {
    radio.checked = radio.value === view;
  });
}

// A link with #clt-pj or #clt-clt wins over the last choice; CLT x PJ is the default
show(asView(location.hash.slice(1)) ?? asView(readSimulationItem(KEY)) ?? 'clt-pj');

radios.forEach((radio) =>
  radio.addEventListener('change', () => {
    show(asView(radio.value)!);
    writeSimulationItem(KEY, radio.value);
    history.replaceState(null, '', location.pathname + location.search);
  }),
);
window.addEventListener('hashchange', () => {
  const view = asView(location.hash.slice(1));
  if (view) show(view);
});
