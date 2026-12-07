// /teambuilder has no prerendered page: give crawlers its own title and description instead of
// the home page's (the app sets the same ones in the browser, see src/lib/seo.ts), and the guide
// as the page's content before JavaScript (see src/lib/guides.ts).
import { renderGuideHtml } from '../../src/lib/guides';
import { DEFAULT_PREVIEW_IMAGE, DEFAULT_PREVIEW_IMAGE_ALT } from '../../src/lib/link-preview';

const TITLE = 'Team Builder de Pokémon — AdibDex';
const DESCRIPTION =
  'Monte times para qualquer jogo de Pokémon e para Pokémon Champions (VGC e simples): fraquezas, cobertura, Stat Points, funções em duplas, velocidade e sugestões de parceiros.';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/', url));
  const content = (value) => ({
    element(element) {
      element.setAttribute('content', value);
    },
  });
  return (
    new HTMLRewriter()
      .on('title', {
        element(element) {
          element.setInnerContent(TITLE);
        },
      })
      .on('meta[name="description"]', content(DESCRIPTION))
      .on('meta[property="og:title"]', content(TITLE))
      .on('meta[name="twitter:title"]', content(TITLE))
      .on('meta[property="og:description"]', content(DESCRIPTION))
      .on('meta[name="twitter:description"]', content(DESCRIPTION))
      .on('meta[property="og:url"]', content(`${url.origin}/teambuilder/`))
      // The page comes from the home page, whose picture is the latest feature's.
      .on('meta[property="og:image"]', content(DEFAULT_PREVIEW_IMAGE))
      .on('meta[name="twitter:image"]', content(DEFAULT_PREVIEW_IMAGE))
      .on('meta[property="og:image:alt"]', content(DEFAULT_PREVIEW_IMAGE_ALT))
      .on('link[rel="canonical"]', {
        element(element) {
          element.setAttribute('href', `${url.origin}/teambuilder/`);
        },
      })
      .on('div#root', {
        element(element) {
          element.setInnerContent(renderGuideHtml('teambuilder', DESCRIPTION), { html: true });
        },
      })
      .transform(page)
  );
}
