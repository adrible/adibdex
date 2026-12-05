import { describe, expect, it } from 'vitest';
import { GUIDE_PATHS, GUIDES, renderGuideHtml, type GuideId } from '../lib/guides';

const ids = Object.keys(GUIDES) as GuideId[];

describe('game and Team Builder guides', () => {
  it('has the same structure in Portuguese and English', () => {
    for (const id of ids) {
      const { pt, en } = GUIDES[id];
      expect(en.sections).toHaveLength(pt.sections.length);
      pt.sections.forEach((section, index) => {
        expect(en.sections[index].paragraphs).toHaveLength(section.paragraphs.length);
        expect(en.sections[index].list?.length).toBe(section.list?.length);
      });
    }
  });

  it('renders readable HTML that links the other games and the Team Builder', () => {
    const html = renderGuideHtml('sudomon', 'Uma grade <3 × 3> por dia.');
    const doc = new DOMParser().parseFromString(`<div id="root">${html}</div>`, 'text/html');
    expect(doc.querySelector('main.prerender h1')!.textContent).toBe('Sudomon');
    expect(doc.querySelector('main p')!.textContent).toBe('Uma grade <3 × 3> por dia.');
    expect(doc.body.textContent).toContain('São 9 palpites para 9 quadrados');
    for (const id of ids.filter((other) => other !== 'sudomon')) {
      expect(doc.querySelector(`a[href="${GUIDE_PATHS[id]}"]`)).not.toBeNull();
    }
    expect(doc.querySelector('a[href="/jogos/sudomon/"]')).toBeNull();
  });
});
