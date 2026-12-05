// @vitest-environment node
// Runs in Node, not jsdom: the Pages Function and the Worker use the runtime's own Request,
// FormData and File, which do not accept jsdom's File objects.
import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error -- plain JavaScript Pages Function, no type declarations.
import { onRequestPost } from '../../functions/api/feedback.js';
// @ts-expect-error -- plain JavaScript Worker, no type declarations.
import mailer from '../../workers/feedback-mailer/index.js';

const png = (size = 10) => new File([new Uint8Array(size)], 'print.png', { type: 'image/png' });

describe('feedback Pages Function', () => {
  const post = (form: FormData, env: Record<string, unknown>, origin = 'https://adibdex.com') =>
    onRequestPost({
      request: new Request('https://adibdex.com/api/feedback', {
        method: 'POST',
        headers: { Origin: origin },
        body: form,
      }),
      env,
    }) as Promise<Response>;
  const mailerFetch = vi.fn();
  const env = { FEEDBACK_MAILER: { fetch: mailerFetch } };
  const form = (fields: Record<string, string>, files: File[] = []) => {
    const data = new FormData();
    Object.entries(fields).forEach(([name, value]) => data.set(name, value));
    files.forEach((file) => data.append('screenshots', file));
    return data;
  };

  it('says when the destination email is not set up yet', async () => {
    const response = await post(form({ message: 'Oi' }), {});
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'not_configured' });
  });

  it('refuses other sites and invalid forms', async () => {
    expect((await post(form({ message: 'Oi' }), env, 'https://evil.test')).status).toBe(403);
    const response = await post(form({ message: '' }), env);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'empty' });
  });

  it('hands the message and screenshots to the mailer Worker', async () => {
    mailerFetch.mockResolvedValue(Response.json({ ok: true }));
    const response = await post(
      form({ message: 'Bug na busca', email: 'fã@exemplo.com', page: '/' }, [png(), png()]),
      env,
    );
    expect(response.status).toBe(200);
    const body = JSON.parse(String(mailerFetch.mock.calls[0][1].body));
    expect(body.subject).toBe('Feedback AdibDex: Bug na busca');
    expect(body.replyTo).toBe('fã@exemplo.com');
    expect(body.attachments.map((file: { filename: string }) => file.filename)).toEqual([
      'print-1.png',
      'print-2.png',
    ]);
  });

  it('reports a mailer that is not set up or fails', async () => {
    mailerFetch.mockResolvedValue(Response.json({ error: 'not_configured' }, { status: 503 }));
    expect(await (await post(form({ message: 'Oi' }), env)).json()).toEqual({
      error: 'not_configured',
    });
    mailerFetch.mockResolvedValue(new Response('boom', { status: 500 }));
    expect(await (await post(form({ message: 'Oi' }), env)).json()).toEqual({
      error: 'send_failed',
    });
  });

  it('quietly drops bot submissions', async () => {
    mailerFetch.mockReset();
    const response = await post(form({ message: 'spam', website: 'http://spam' }), env);
    expect(response.status).toBe(200);
    expect(mailerFetch).not.toHaveBeenCalled();
  });
});

describe('feedback mailer Worker', () => {
  const request = (body: unknown) =>
    new Request('https://feedback-mailer/send', { method: 'POST', body: JSON.stringify(body) });
  const message = {
    subject: 'Feedback AdibDex: Oi',
    text: 'Oi',
    replyTo: 'fã@exemplo.com',
    attachments: [{ filename: 'print-1.png', type: 'image/png', content: 'AAAA' }],
  };

  it('sends to the configured inbox, never to an address from the request', async () => {
    const send = vi.fn().mockResolvedValue({ messageId: '1' });
    const env = { EMAIL: { send }, FEEDBACK_TO: 'eu@exemplo.com', FEEDBACK_FROM: 'f@adibdex.com' };
    const response = await mailer.fetch(request({ ...message, to: 'outro@x.com' }), env);
    expect(response.status).toBe(200);
    expect(send).toHaveBeenCalledWith({
      from: { email: 'f@adibdex.com', name: 'AdibDex' },
      to: 'eu@exemplo.com',
      subject: message.subject,
      text: 'Oi',
      replyTo: 'fã@exemplo.com',
      attachments: [
        {
          filename: 'print-1.png',
          type: 'image/png',
          content: new Uint8Array([0, 0, 0]),
          disposition: 'attachment',
        },
      ],
    });
  });

  it('answers not configured without an inbox, and send_failed on errors', async () => {
    const send = vi.fn().mockRejectedValue(new Error('E_RECIPIENT_NOT_ALLOWED'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await mailer.fetch(request(message), { EMAIL: { send } })).status).toBe(503);
    const failed = await mailer.fetch(request(message), { EMAIL: { send }, FEEDBACK_TO: 'a@b.co' });
    expect(failed.status).toBe(502);
  });
});
