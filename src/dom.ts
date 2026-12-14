import { course } from './content/course.ts';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', style = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (style) node.className = style;
  return node;
}

export function box(style: string, ...children: Element[]): HTMLDivElement {
  const node = el('div', '', style);
  node.append(...children);
  return node;
}

export function svg(viewBox: string, ...paths: readonly (readonly [string, string])[]): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const image = document.createElementNS(ns, 'svg');
  image.setAttribute('viewBox', viewBox);
  image.setAttribute('aria-hidden', 'true');
  for (const [d, style] of paths) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', style);
    image.append(path);
  }
  return image;
}

export function button(label: string, action: () => void, style = 'primary'): HTMLButtonElement {
  const control = el('button', label, style);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

export function anchor(text: string, href: string): HTMLAnchorElement {
  const link = el('a', text);
  link.setAttribute('href', href);
  if (href.startsWith('https://')) link.rel = 'noopener noreferrer';
  return link;
}

export function live(style: string): HTMLDivElement {
  const region = box(style);
  region.setAttribute('aria-live', 'polite');
  region.setAttribute('aria-atomic', 'true');
  return region;
}

export function snippet(lines: readonly string[], highlight: number): HTMLPreElement {
  const pre = el('pre');
  const code = el('code');
  lines.forEach((line, index) => {
    if (index) code.append(el('span', '\n'));
    code.append(el(index === highlight ? 'mark' : 'span', line));
  });
  pre.append(code);
  return pre;
}

export function values(...pairs: readonly (readonly [string, string | bigint])[]): HTMLDListElement {
  const list = el('dl');
  for (const [name, value] of pairs) {
    list.append(el('dt', name), el('dd', String(value)));
  }
  return list;
}

export function panel(
  id: keyof typeof course, number: string, topic: string, heading: string,
  example: HTMLElement, setup: HTMLElement, result: HTMLElement, fix: HTMLElement,
): HTMLElement {
  const section = el('section');
  section.id = id;
  const title = el('h2', heading);
  title.id = id + '-title';
  section.setAttribute('aria-labelledby', title.id);
  const link = anchor(course[id].text, course[id].href);
  link.append(svg('0 0 20 20', ['M4 16 16 4M5 4h11v11', 'line']));
  section.append(
    box('topic', el('span', number), el('p', topic)), title,
    box('split', example, setup), result, fix, link,
  );
  return section;
}
