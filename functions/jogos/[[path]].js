// The games have no prerendered pages: give crawlers and link previews their own title and
// description instead of the home page's (the app sets the same ones, see src/lib/seo.ts), and the
// game's guide as the page's content before JavaScript (see src/lib/guides.ts).
import { renderGuideHtml } from '../../src/lib/guides';
import { previewImageFor } from '../../src/lib/link-preview';

const PAGES = {
  '': [
    'Jogos de Pokémon — AdibDex',
    'Jogos de Pokémon: Sudomon (grade com raridade), Pokrillion (a resposta rara vale mais), Quem é esse Pokémon? (pela silhueta), Dailymon (pelas pistas), Tic Poke Toe (jogo da velha) e Mestre Pokémon (monte o time e enfrente ginásios, liga e campeão).',
  ],
  'mestre-pokemon': [
    'Mestre Pokémon: será que você consegue? — AdibDex',
    'Escolha a região, monte o time entre opções aleatórias e veja até onde ele chega: ginásios, liga e campeão. Na mega região, 18 ginásios e uma liga de campeões históricos.',
  ],
  'tic-poke-toe': [
    'Tic Poke Toe — AdibDex',
    'Jogo da velha de Pokémon: Vermelho contra Azul numa grade do Sudomon. Três em linha vence; se der velha, ganha quem deu as respostas mais raras.',
  ],
  sudomon: [
    'Sudomon, o desafio diário de Pokémon — AdibDex',
    'Uma grade 3 × 3 por dia: um Pokémon para cada cruzamento de condições. Quanto menos lembrado, mais raro. Modos normal e difícil.',
  ],
  pokrillion: [
    'Pokrillion, perguntas diárias de Pokémon — AdibDex',
    'Seis perguntas por dia com muitas respostas certas e uma chance cada: quanto menos lembrado o Pokémon, mais pontos.',
  ],
  'quem-e-esse-pokemon': [
    'Quem é esse Pokémon? Desafio diário — AdibDex',
    'Descubra o Pokémon do dia pela silhueta, que começa bem de perto e se afasta a cada erro. Na Nacional ou numa região.',
  ],
  randomizer: [
    'Randomizer de times Pokémon — AdibDex',
    'Sorteie um time de 6 Pokémon, sem critério ou com os filtros da Pokédex: tipo, região, jogo, estágio, lendários e mais. Trave os que quiser manter e abra o time no Team Builder.',
  ],
  dailymon: [
    'Dailymon, o Pokémon do dia pelas pistas — AdibDex',
    'Um Pokémon secreto por dia: cada palpite revela pistas de tipos, região, estágio, altura, peso e número. Na Nacional ou numa região.',
  ],
};

export async function onRequestGet({ request, params, env }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/', url));
  const segments = [params.path ?? []].flat().filter(Boolean);
  const game = segments[0] ?? '';
  const meta = PAGES[game];
  // An unknown address must not answer 200 with the app's page: Google counts it as a soft 404.
  // The app still opens and shows its "not found" screen.
  const known =
    segments.length <= 1 ||
    (game === 'mestre-pokemon' &&
      ['mestre-pokemon/monte-prateado', 'mestre-pokemon/monte-prateado/arceus'].includes(
        segments.join('/'),
      ));
  if (!meta || !known) return new Response(page.body, { status: 404, headers: page.headers });
  const [title, description] = meta;
  const path = game ? `/jogos/${game}/` : '/jogos/';
  // The page comes from the home page, whose picture is the latest feature's: set this page's own.
  const preview = previewImageFor(path.slice(0, -1));
  const content = (value) => ({
    element(element) {
      element.setAttribute('content', value);
    },
  });
  return new HTMLRewriter()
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
        element.setInnerContent(renderGuideHtml(game || 'jogos', description), { html: true });
      },
    })
    .transform(page);
}
