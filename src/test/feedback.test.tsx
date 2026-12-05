import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FeedbackLink } from '@/components/FeedbackDialog';
import { checkFeedback, feedbackEmail, toBase64 } from '@/lib/feedback';
import { shrinkScreenshot } from '@/lib/shrink-screenshot';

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

describe('shrinking screenshots', () => {
  it('keeps the original when the browser cannot re-encode it, and always for GIFs', async () => {
    const shot = png();
    expect(await shrinkScreenshot(shot)).toBe(shot);
    const gif = new File([new Uint8Array(10)], 'a.gif', { type: 'image/gif' });
    expect(await shrinkScreenshot(gif)).toBe(gif);
  });

  it('re-encodes large screenshots as a smaller JPEG', async () => {
    const close = vi.fn();
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 4000, height: 1000, close }),
    );
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillRect: vi.fn(),
      drawImage,
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (callback) {
      callback(new Blob([new Uint8Array(5)], { type: 'image/jpeg' }));
    });
    const result = await shrinkScreenshot(png(1000));
    expect(result.type).toBe('image/jpeg');
    expect(result.name).toBe('print.jpg');
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 2000, 500);
    expect(close).toHaveBeenCalled();
    vi.unstubAllGlobals();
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
