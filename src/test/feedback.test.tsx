import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FeedbackLink } from '@/components/FeedbackDialog';
import { checkFeedback, feedbackEmail, toBase64 } from '@/lib/feedback';
// @ts-expect-error -- plain JavaScript Pages Function, no type declarations.
import { onRequestPost } from '../../functions/api/feedback.js';
// @ts-expect-error -- plain JavaScript Worker, no type declarations.
import mailer from '../../workers/feedback-mailer/index.js';

const MB = 1024 * 1024;
const png = (size = 10) => new File([new Uint8Array(size)], 'print.png', { type: 'image/png' });

describe('feedback rules', () => {
  it('accepts a message with up to 3 small images', () => {
    const shots = [png(), png(), png()];
    expect(checkFeedback({ message: 'Oi', email: '', screenshots: shots })).toBeNull();
    expect(checkFeedback({ message: 'Oi', email: 'a@b.co', screenshots: [] })).toBeNull();
  });

  it('rejects empty messages, bad emails and wrong or too many files', () => {
    const ok = { message: 'Oi', email: '', screenshots: [] };
    expect(checkFeedback({ ...ok, message: '   ' })).toBe('empty');
    expect(checkFeedback({ ...ok, message: 'a'.repeat(4001) })).toBe('too_long');
    expect(checkFeedback({ ...ok, email: 'nope' })).toBe('bad_email');
    expect(checkFeedback({ ...ok, screenshots: [png(), png(), png(), png()] })).toBe(
      'too_many_files',
    );
    expect(checkFeedback({ ...ok, screenshots: [{ type: 'application/pdf', size: 1 }] })).toBe(
      'bad_file_type',
    );
    expect(checkFeedback({ ...ok, screenshots: [{ type: 'image/png', size: 6 * MB }] })).toBe(
      'file_too_big',
    );
  });

  it('builds the email and encodes attachments', () => {
    const { subject, text } = feedbackEmail({
      message: 'O sprite do Pikachu sumiu',
      email: '',
      page: '/pokemon/25',
      language: 'pt-BR',
      userAgent: 'Test',
      screenshots: 2,
    });
    expect(subject).toBe('Feedback AdibDex: O sprite do Pikachu sumiu');
    expect(text).toContain('Página: /pokemon/25');
    expect(text).toContain('Prints: 2');
    expect(toBase64(new TextEncoder().encode('AdibDex').buffer)).toBe(btoa('AdibDex'));
  });
});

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
        { filename: 'print-1.png', type: 'image/png', content: 'AAAA', disposition: 'attachment' },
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

describe('feedback dialog', () => {
  const open = () => {
    render(<FeedbackLink className="footer-feedback">Enviar feedback</FeedbackLink>);
    fireEvent.click(screen.getByRole('link', { name: 'Enviar feedback' }));
  };

  it('opens the form, attaches screenshots and sends them', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
    open();
    expect(screen.getByRole('dialog', { name: 'Enviar feedback' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Mensagem'), { target: { value: 'Achei um erro' } });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [png(), png(), png(), png()] } });
    await waitFor(() => expect(screen.getAllByRole('img')).toHaveLength(3));
    expect(screen.getByRole('alert')).toHaveTextContent('até 3 prints');
    expect(screen.getByRole('button', { name: 'Limite de prints atingido' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Remover print 1' }));
    expect(screen.getAllByRole('img')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await screen.findByText('Obrigado! Sua mensagem foi enviada e será lida.');
    const body = (fetchMock.mock.calls[0][1] as RequestInit).body as FormData;
    expect(body.get('message')).toBe('Achei um erro');
    expect(body.getAll('screenshots')).toHaveLength(2);
  });

  it('points to email while sending is not set up', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('{"error":"not_configured"}', { status: 503 }),
    );
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva sua mensagem');
    fireEvent.change(screen.getByLabelText('Mensagem'), { target: { value: 'Oi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByRole('link', { name: 'Abrir e-mail' })).toHaveAttribute(
      'href',
      expect.stringContaining('mailto:'),
    );
  });
});
