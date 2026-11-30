/** Opens the closed "optional" sections that hold a field with an error, so it is never hidden. */
export function openDetailsFor(ids: Iterable<string>) {
  for (const id of ids) {
    const details = document.getElementById(id)?.closest('details');
    if (details) details.open = true;
  }
}
