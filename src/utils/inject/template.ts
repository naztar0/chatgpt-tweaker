import { render, html } from 'uhtml';

export function makeElement<T extends Element>(hole: ReturnType<typeof html>) {
  const t = document.createElement('template');
  render(t.content, () => hole);
  return t.content.firstElementChild as T;
}
