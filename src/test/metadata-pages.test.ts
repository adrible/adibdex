import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { PokemonBasic } from '../lib/pokemon/types';
const generatorPath = '../../scripts/generate-metadata-pages.mjs';
import { LINK_PREVIEW } from '../lib/link-preview';
import { getPageMetadata } from '../lib/seo';

// Use the full checked-in catalog: every species and alternate form must be crawlable.
describe('generated Pokémon search pages', () => {
  it('ships unique metadata, visible facts and crawlable links before JavaScript', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'adibdex-seo-'));
    try {
      await writeFile(join(outDir, 'index.html'), await readFile('index.html', 'utf8'));
      const { generateMetadataPages } = await import(generatorPath);
      await generateMetadataPages({ outDir });
      const { entries }: { entries: PokemonBasic[] } = JSON.parse(
        await readFile('public/data/catalog.json', 'utf8'),
      );
      const canonicals = new Set();
      for (const entry of entries) {
        const html = await readFile(join(outDir, `pokemon/${entry.id}/index.html`), 'utf8');
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const canonical = doc.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href;
        expect(canonical).toBe(`https://adibdex.com/pokemon/${entry.id}/`);
        canonicals.add(canonical);
        expect(doc.querySelector('#root h1')!.textContent).not.toBe('');
        expect(doc.querySelector('title')!.textContent).toContain('AdibDex');
        expect(doc.querySelector<HTMLMetaElement>('meta[name="description"]')!.content).toContain(
          '#',
        );
        expect(doc.querySelector('meta[name="robots"][content*="noindex"]')).toBeNull();
      }
      expect(canonicals.size).toBe(entries.length);
      const html = await readFile(join(outDir, 'pokemon/7/index.html'), 'utf8');
      const doc = new DOMParser().parseFromString(html, 'text/html');
      expect(doc.querySelector('#root h1')!.textContent).toBe('Squirtle #0007');
      // Hidden behind the loader until React replaces it (see index.css).
      expect(doc.querySelector('#root > main.prerender')).not.toBeNull();
      expect(doc.querySelector('#root')!.textContent).toContain('Pokémon do tipo Água');
      expect(doc.querySelector('#root')!.textContent).toContain('0,5 m');
      expect(doc.querySelector('#root')!.textContent).toContain('Torrent');
      expect(doc.querySelectorAll('#root dl dt')).toHaveLength(6);
      const squirtleText = doc.querySelector('#root')!.textContent;
      expect(squirtleText).toContain('Estágio evolutivo: Básico');
      expect(squirtleText).toContain('Fraquezas: Planta (2×), Elétrico (2×)');
      expect(squirtleText).toMatch(/Ataques aprendidos \(\d+\)/);
      expect(squirtleText).toContain('Red / Blue');
      // "Na AdibDex": the site's own comparisons, Champions legality and the games' fame.
      expect(squirtleText).toContain('Na AdibDex');
      expect(squirtleText).toMatch(
        /Com 314 pontos de atributos base no total, Squirtle supera \d+%/,
      );
      expect(squirtleText).toContain('Outros Pokémon só do tipo Água');
      expect(squirtleText).toMatch(/Squirtle tem fama \d+ de 100/);
      const incineroar = await readFile(join(outDir, 'pokemon/727/index.html'), 'utf8');
      expect(incineroar).toContain('pode ser usado no Pokémon Champions');
      expect(incineroar).toMatch(/No VGC \(duplas\), apareceu em [\d,]+% dos times/);
      expect(doc.querySelector('#root a[href="/generation/1/"]')).not.toBeNull();
      const megaCharizard = new DOMParser().parseFromString(
        await readFile(join(outDir, 'pokemon/10034/index.html'), 'utf8'),
        'text/html',
      );
      expect(megaCharizard.querySelector('#root a[href="/pokemon/6/"]')).not.toBeNull();
      expect(megaCharizard.querySelector('#root a[href="/pokemon/10035/"]')).not.toBeNull();
      const entry = entries.find(({ id }) => id === 7)!;
      expect(doc.querySelector<HTMLMetaElement>('meta[name="description"]')!.content).toBe(
        getPageMetadata('/pokemon/7', { ...entry, speciesId: 7 }).description,
      );
      const national = new DOMParser().parseFromString(
        await readFile(join(outDir, 'national/index.html'), 'utf8'),
        'text/html',
      );
      expect(national.querySelectorAll('a[href^="/pokemon/"]')).toHaveLength(entries.length);
      // Generation 10 is the upcoming one, not Meltan and Melmetal (now listed in Alola).
      const nextGeneration = new DOMParser().parseFromString(
        await readFile(join(outDir, 'generation/10/index.html'), 'utf8'),
        'text/html',
      );
      expect(nextGeneration.querySelector('#root h1')!.textContent).toContain('Geração 10');
      expect(nextGeneration.querySelectorAll('#root a[href^="/pokemon/"]')).toHaveLength(0);
      expect(
        nextGeneration.querySelector<HTMLMetaElement>('meta[name="description"]')!.content,
      ).toContain('Pokémon Winds e Pokémon Waves');
      expect(nextGeneration.querySelector('#root')!.textContent).toContain(
        'Browt, Pombon e Gecqua',
      );
      const alola = await readFile(join(outDir, 'generation/7/index.html'), 'utf8');
      expect(alola).toContain('href="/pokemon/809/"');
      const meltan = await readFile(join(outDir, 'pokemon/808/index.html'), 'utf8');
      expect(meltan).toContain('<a href="/generation/7/">Alola</a>');
      const home = new DOMParser().parseFromString(
        await readFile(join(outDir, 'index.html'), 'utf8'),
        'text/html',
      );
      expect(home.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href).toBe(
        'https://adibdex.com/',
      );
      expect(home.querySelector('a[href="/pokemon/7/"]')).not.toBeNull();
      // A shared link shows the latest big feature; search results keep the site's own text.
      const meta = (key: string) =>
        home.querySelector<HTMLMetaElement>(`meta[property="${key}"], meta[name="${key}"]`)!
          .content;
      expect(meta('og:title')).toBe(LINK_PREVIEW.title);
      expect(meta('twitter:description')).toBe(LINK_PREVIEW.description);
      expect(meta('og:image')).toBe(`https://adibdex.com/previa/${LINK_PREVIEW.image}`);
      expect(meta('twitter:image')).toBe(meta('og:image'));
      expect(home.title).toBe('AdibDex — Uma Pokédex de visual único');
      expect(meta('description')).not.toBe(LINK_PREVIEW.description);
      expect(meta('og:image')).not.toBe(
        national.querySelector<HTMLMetaElement>('meta[property="og:image"]')!.content,
      );
      // The site's own tools are described and linked on the home before JavaScript.
      expect(home.querySelector('#root a[href="/teambuilder/"]')).not.toBeNull();
      expect(home.querySelector('#root a[href="/jogos/sudomon/"]')).not.toBeNull();
      // Portuguese pages: the upcoming generation is not named in English, and the old
      // "Unknown" region of Meltan and Melmetal (now in Alola) is gone.
      expect(home.querySelector('#root')!.textContent).toContain('Geração 10');
      expect(home.querySelector('#root')!.textContent).not.toContain('Generation 10');
      expect(home.querySelector('#root')!.textContent).not.toContain('Desconhecida');
      const sitemap = new DOMParser().parseFromString(
        await readFile(join(outDir, 'sitemap.xml'), 'utf8'),
        'text/xml',
      );
      expect(sitemap.querySelector('parsererror')).toBeNull();
      const urls = [...sitemap.querySelectorAll('url > loc')].map((loc) => loc.textContent);
      // 16 catalogs, "Sobre", "Privacidade" and "Contato", the guides index and its 7 guides,
      // and 12 pages served by Cloudflare Functions.
      expect(urls).toHaveLength(entries.length + 39);
      expect(urls).toEqual(
        expect.arrayContaining([
          'https://adibdex.com/privacidade/',
          'https://adibdex.com/sobre/',
          'https://adibdex.com/contato/',
          'https://adibdex.com/guias/',
          'https://adibdex.com/guias/tabela-de-tipos/',
          'https://adibdex.com/teambuilder/',
          'https://adibdex.com/jogos/sudomon/',
          'https://adibdex.com/jogos/dailymon/',
          'https://adibdex.com/extras/nuzlocke/',
          'https://adibdex.com/extras/captura/',
        ]),
      );
      const privacy = new DOMParser().parseFromString(
        await readFile(join(outDir, 'privacidade/index.html'), 'utf8'),
        'text/html',
      );
      expect(privacy.querySelector('#root h1')!.textContent).toBe('Política de Privacidade');
      expect(privacy.querySelector('#root')!.textContent).toContain('Google AdSense');
      expect(privacy.querySelector('a[href^="mailto:contato@adibdex.com"]')).not.toBeNull();
      // Guides: the whole article in the initial HTML, linked from the home and every info page.
      const guide = new DOMParser().parseFromString(
        await readFile(join(outDir, 'guias/tabela-de-tipos/index.html'), 'utf8'),
        'text/html',
      );
      expect(guide.querySelector('#root h1')!.textContent).toContain('Tabela de tipos');
      expect(guide.querySelector('#root')!.textContent).toContain('Dragão não afeta Fada.');
      expect(guide.querySelector('#root a[href="/guias/nuzlocke/"]')).not.toBeNull();
      expect(home.querySelector('#root a[href="/guias/"]')).not.toBeNull();
      expect(privacy.querySelector('#root a[href="/contato/"]')).not.toBeNull();
      expect(new Set(urls).size).toBe(urls.length);
      expect(urls).toEqual(expect.arrayContaining([...canonicals, 'https://adibdex.com/']));
      const regional = await readFile(join(outDir, 'regional-forms/index.html'), 'utf8');
      for (const id of [10162, 10164, 10178]) {
        expect(regional).toContain(`href="/pokemon/${id}/"`);
      }
      const missing = await readFile(join(outDir, '404.html'), 'utf8');
      expect(missing).toContain('noindex,follow');
      expect(missing).not.toContain('Squirtle #0007');
    } finally {
      await rm(outDir, { recursive: true, force: true });
    }
  }, 30000);
});
