// The Extras have no prerendered pages: give crawlers and link previews their own title and
// description instead of the home page's (the app sets the same ones, see src/lib/seo.ts), and the
// tool's guide as the page's content before JavaScript (see src/lib/guides.ts).
import { renderGuideHtml } from '../../src/lib/guides';
import { previewImageFor } from '../../src/lib/link-preview';

const PAGES = {
  '': [
    'Extras: Nuzlocke Tracker e Calculadora de Captura — AdibDex',
    'Ferramentas para os jogos de Pokémon: acompanhe um desafio Nuzlocke rota por rota e veja a chance de captura de cada Poké Ball.',
    'extras',
  ],
  nuzlocke: [
    'Nuzlocke Tracker — AdibDex',
    'Acompanhe seu desafio Nuzlocke de Kanto a Paldea: o encontro de cada rota, quem está vivo, na Box ou derrotado, e os sobreviventes direto no Team Builder. Salvo no link, sem login.',
    'nuzlocke',
  ],
  captura: [
    'Calculadora de Captura de Pokémon — AdibDex',
    'Chance exata de captura de cada Poké Ball em cada jogo de Pokémon, com a fórmula da geração: nível, HP restante, status, turno, noite, pesca e mais.',
    'captura',
  ],
};

export async function onRequestGet({ request, params, env }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/', url));
  const segments = [params.path ?? []].flat().filter(Boolean);
  const tool = segments[0] ?? '';
  const meta = PAGES[tool];
  // A run's link (/extras/nuzlocke/<code>) is the tracker with that run open.
  const known = segments.length <= 1 || (tool === 'nuzlocke' && segments.length === 2);
  // An unknown address must not answer 200 with the app's page: Google counts it as a soft 404.
  // The app still opens and shows its "not found" screen.
  if (!meta || !known) return new Response(page.body, { status: 404, headers: page.headers });
  const [title, description, guide] = meta;
  const path = tool ? `/extras/${tool}/` : '/extras/';
  const preview = previewImageFor(path.slice(0, -1));
  const content = (value) => ({
    element(element) {
      element.setAttribute('content', value);
    },
  });
  let rewriter = new HTMLRewriter()
    .on('title', {
      element(element) {
        element.setInnerContent(title);
      },
    })
    .on('meta[name="description"]', content(description))
    .on('meta[property="og:title"]', content(title))
    .on('meta[name="twitter:title"]', content(title))
    .on('meta[property="og:description"]', content(description))
    .on('meta[name="twitter:description"]', content(description))
    .on('meta[property="og:url"]', content(`${url.origin}${path}`))
    .on('meta[property="og:image"]', content(preview.image))
    .on('meta[name="twitter:image"]', content(preview.image))
    .on('meta[property="og:image:alt"]', content(preview.alt))
    .on('link[rel="canonical"]', {
      element(element) {
        element.setAttribute('href', `${url.origin}${path}`);
      },
    })
    .on('div#root', {
      element(element) {
        element.setInnerContent(renderGuideHtml(guide, description), { html: true });
      },
    });
  // A shared run is not a page of its own for search engines.
  if (segments.length === 2)
    rewriter = rewriter.on('meta[name="robots"]', content('noindex,follow'));
  return rewriter.transform(page);
}
