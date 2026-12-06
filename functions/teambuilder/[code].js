// Shared Team Builder links: the page is the normal app, but the head gets "Veja meu time",
// the team's names and a picture of its sprites, so chat apps show a real preview.
import { codeToText, readTeamText } from '../../src/lib/team-code';
import { previewText, teamMembers } from '../../src/lib/team-preview';

const escape = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export async function onRequestGet({ request, params, env }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/', url));
  const code = String(params.code);
  const text = await codeToText(code);
  const team = text && readTeamText(text);
  // A code that is not a team would answer 200 with the home page: Google counts it as a soft 404.
  if (!team || !team.members.length) {
    return new Response(page.body, { status: 404, headers: page.headers });
  }
  const getJson = (path) => env.ASSETS.fetch(new URL(path, url)).then((r) => r.json());
  let members;
  try {
    members = await teamMembers(team, getJson);
  } catch {
    return page;
  }
  if (!members.length) return page;
  const { title, description } = previewText(team, members);
  const image = `${url.origin}/teambuilder-card/${code}.png`;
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
    .on('meta[property="og:image"]', content(image))
    .on('meta[name="twitter:image"]', content(image))
    .on('meta[property="og:image:alt"]', content(members.map((m) => m.name).join(', ')))
    .on('meta[property="og:url"]', content(url.href))
    .on('meta[name="robots"]', content('noindex,follow'))
    .on('link[rel="canonical"]', {
      element(element) {
        element.setAttribute('href', `${url.origin}/teambuilder/`);
      },
    })
    .on('head', {
      element(element) {
        element.append(
          `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta name="adibdex-team" content="${escape(members.map((m) => m.name).join(', '))}" />`,
          { html: true },
        );
      },
    })
    .transform(page);
}
