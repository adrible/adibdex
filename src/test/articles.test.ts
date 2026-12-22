import { describe, expect, it } from 'vitest';
import { ARTICLES, GUIDES_PATH, findArticle } from '../lib/articles';
import { getPageMetadata } from '../lib/seo';

describe('guides (Guias)', () => {
  it('has unique slugs and the same structure in Portuguese and English', () => {
    expect(new Set(ARTICLES.map(({ slug }) => slug)).size).toBe(ARTICLES.length);
    for (const { pt, en, related, updated } of ARTICLES) {
      expect(updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(related.length).toBeGreaterThan(0);
      expect(en.sections).toHaveLength(pt.sections.length);
      pt.sections.forEach((section, index) => {
        expect(en.sections[index].paragraphs).toHaveLength(section.paragraphs.length);
        expect(en.sections[index].list?.length).toBe(section.list?.length);
      });
    }
  });

  it('gives every guide its own search title and description', () => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const { slug } of [{ slug: '' }, ...ARTICLES]) {
      const meta = getPageMetadata(slug ? `${GUIDES_PATH}/${slug}/` : `${GUIDES_PATH}/`);
      expect(meta.indexable).toBe(true);
      expect(meta.canonical).toBe(`https://adibdex.com${GUIDES_PATH}${slug ? `/${slug}` : ''}/`);
      titles.add(meta.title);
      descriptions.add(meta.description);
    }
    expect(titles.size).toBe(ARTICLES.length + 1);
    expect(descriptions.size).toBe(ARTICLES.length + 1);
  });

  it('keeps unknown guides out of search', () => {
    expect(findArticle('nao-existe')).toBeUndefined();
    expect(getPageMetadata('/guias/nao-existe/').indexable).toBe(false);
  });

  it('links only to pages that exist on the site', () => {
    const known =
      /^\/(teambuilder|national|regional-forms|mega|gmax|generation\/\d+|jogos\/[a-z-]+|extras\/[a-z]+|guias\/[a-z-]+)\/$/;
    for (const { related } of ARTICLES) {
      for (const { path } of related) {
        expect(path).toMatch(known);
        if (path.startsWith('/guias/')) expect(findArticle(path.split('/')[2])).toBeDefined();
      }
    }
  });
});
