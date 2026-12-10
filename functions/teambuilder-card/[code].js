// Picture for shared Team Builder links: the team's sprites in a row on the Pokédex screen.
import { decodePng, encodePng } from '../../src/lib/png';
import { codeToText, readTeamText } from '../../src/lib/team-code';
import { drawTeamCard, teamMembers } from '../../src/lib/team-preview';

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

export async function onRequestGet({ request, params, env, waitUntil }) {
  const cache = caches.default;
  const cached = await cache.match(request);
  if (cached) return cached;

  const url = new URL(request.url);
  const text = await codeToText(String(params.code).replace(/\.png$/, ''));
  const team = text && readTeamText(text);
  if (!team) return new Response('Not found', { status: 404 });
  const getJson = (path) => env.ASSETS.fetch(new URL(path, url)).then((r) => r.json());
  const members = await teamMembers(team, getJson);
  const sprites = (
    await Promise.all(
      members.map(async ({ dexId, shiny }) => {
        try {
          const response = await fetch(`${SPRITES}${shiny ? 'shiny/' : ''}${dexId}.png`, {
            cf: { cacheTtl: 86400, cacheEverything: true },
          });
          return response.ok ? await decodePng(new Uint8Array(await response.arrayBuffer())) : null;
        } catch {
          return null;
        }
      }),
    )
  ).filter(Boolean);
  const png = await encodePng(drawTeamCard(sprites));
  const response = new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      // The code is the team: the same link always draws the same picture.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
  waitUntil(cache.put(request, response.clone()));
  return response;
}
