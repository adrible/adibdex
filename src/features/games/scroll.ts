/**
 * Playing again (a free round, a new match, a new journey) brings the game's top back to the top
 * of the screen, after the new round has rendered.
 */
export function scrollToGameTop() {
  window.requestAnimationFrame(() => {
    const page = document.querySelector('.gm-page');
    const top = page ? page.getBoundingClientRect().top + window.scrollY - 8 : 0;
    window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
  });
}
