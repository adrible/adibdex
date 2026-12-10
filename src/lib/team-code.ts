/*
 * The Team Builder link code without any app imports, so the Cloudflare functions that draw
 * the link preview can read it too. "z" + base64url(deflate-raw(text)), or "t" + base64url(text)
 * where the browser has no CompressionStream.
 */
const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const body = new Response(new Uint8Array(bytes)).body!.pipeThrough(stream);
  return new Uint8Array(await new Response(body).arrayBuffer());
}

const canCompress = () =>
  typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

export async function textToCode(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  if (!canCompress()) return `t${toBase64Url(bytes)}`;
  return `z${toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw')))}`;
}

export async function codeToText(code: string): Promise<string | null> {
  try {
    const kind = code[0];
    let bytes = fromBase64Url(code.slice(1));
    if (kind === 'z') {
      if (!canCompress()) return null;
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    } else if (kind !== 't') return null;
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/** Species of each member and the header fields, without validating them. */
export function readTeamText(text: string) {
  const [version, second = '', ...parts] = text.split('~');
  if (version !== '1' && version !== 'c') return null;
  return {
    mode: version === '1' ? ('competitive' as const) : ('casual' as const),
    format: version === '1' ? second : '',
    game: version === 'c' ? second : 'champions',
    members: parts.slice(0, 6).map((part) => {
      const fields = part.split(',');
      return { species: fields[0] ?? '', item: fields[1] ?? '', shiny: fields[6] === 's' };
    }),
  };
}
