import { anchor, box, el, svg } from './dom.ts';
import { noncePanel } from './panels/nonce.ts';
import { passwordPanel } from './panels/passwords.ts';
import { rsaPanel } from './panels/rsa.ts';

function navigation() {
  const logo = svg('0 0 32 32',
    ['M6 23 16 6l10 17ZM6 23h20', 'line'],
    ['M16 2a4 4 0 1 0 .01 0M6 19a4 4 0 1 0 .01 0M26 19a4 4 0 1 0 .01 0', 'solid'],
  );
  const nav = el('nav');
  nav.setAttribute('aria-label', 'Panels');
  nav.append(anchor('Nonce reuse', '#nonce'), anchor('Tiny RSA', '#rsa'), anchor('Passwords', '#passwords'));
  return box('bar', box('brand', logo, el('strong', 'Crypto Lab')), nav);
}

function illustration() {
  const lock = svg('0 0 360 220',
    ['M179 16a94 94 0 1 0 2 0Z', 'halo'],
    ['M181 5a105 105 0 1 0 1 0Z', 'orbit'],
    ['M23 75h63l32 32h26M56 157h30l19-19h25M224 115h33l38-38h38M217 145h45l21 21h24', 'wire'],
    ['M23 70a5 5 0 1 0 .1 0M56 152a5 5 0 1 0 .1 0M333 72a5 5 0 1 0 .1 0M307 161a5 5 0 1 0 .1 0', 'pin'],
    ['M108 189q-16 9 57 9t85-9q1-7-66-7t-76 7', 'shade'],
    ['M144 109V78a37 37 0 1 1 74 0', 'shackle'],
    ['M142 109V76a37 37 0 1 1 74 0', 'steel'],
    ['M134 95h97q10 0 10 10v66q0 11-11 11h-98q-10 0-10-11v-66q0-10 12-10', 'edge'],
    ['M129 95h90q11 0 11 11v65q0 11-11 11h-90q-11 0-11-11v-65q0-11 11-11', 'face'],
    ['M128 110v-2q0-4 5-4h24', 'glint'],
    ['M169 140a11 11 0 1 1 12 0l3 17h-18Z', 'hole'],
    ['M211 85l-9 4m27-8 10 4m-16 0 3 6M71 51h14m-7-7v14m190 72h14m-7-7v14', 'spark'],
    ['M277 38l-9 9 9 9m17-18 9 9-9 9m-6-23-6 28M57 99l-4 26m15-26-4 26m-16-17h26m-28 9h26', 'spark'],
  );
  return box('art', lock);
}

function hero() {
  const title = el('h1', 'Break it yourself: ');
  title.append(el('span', 'three crypto mistakes and their fixes'));
  const intro = el('p', 'Three small mistakes. Each one hands over the secret. Each one has a known fix.');
  const safety = el('p', 'Every key and password here is made up by the page. ' +
    'Nothing touches real keys, real wallets or real password lists.', 'safety');
  const top = box('hero', box('intro', title, intro, safety), illustration());
  top.id = 'top';
  return top;
}

const header = el('header');
header.append(navigation(), hero());
const main = el('main');
main.append(noncePanel(), rsaPanel(), passwordPanel());
const footer = el('footer');
footer.append(
  el('p', 'Built with OpenAI Codex. The two attack steps and this review by Claude.'),
  anchor('Back to top', '#top'),
);
document.body.append(header, main, footer);
