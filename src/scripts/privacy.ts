import { isTemporarySimulation, simulationClearRevision, SIMULATION_CLEAR_KEY } from './persist';

/** Resets every form and reloads the page; `notice` is shown by the settings page afterwards. */
export function restart(notice?: string) {
  for (const form of document.forms) {
    form.autocomplete = 'off';
    form.reset();
  }
  history.replaceState({ ...history.state, privacyNotice: notice }, '', location.pathname);
  location.reload();
}

/**
 * Runs on every page. Temporary mode turns autocomplete off and shows the header chip; a page
 * restored from the back/forward cache or open in another tab after a privacy change restarts.
 */
export function guardPrivacy() {
  const temporary = isTemporarySimulation();
  const clearRevision = simulationClearRevision();
  if (temporary) for (const form of document.forms) form.autocomplete = 'off';
  document.querySelector('[data-temporary-chip]')?.toggleAttribute('hidden', !temporary);

  window.addEventListener('storage', (event) => {
    if (event.key === SIMULATION_CLEAR_KEY && event.newValue !== clearRevision) restart();
  });
  window.addEventListener('pageshow', (event) => {
    if (
      event.persisted &&
      (temporary !== isTemporarySimulation() || clearRevision !== simulationClearRevision())
    ) {
      restart();
    }
  });
}
