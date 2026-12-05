import * as Dialog from '@radix-ui/react-dialog';
import { CheckCircle2, ImagePlus, Loader2, Send, X } from 'lucide-react';
import {
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  FEEDBACK_ENDPOINT,
  FEEDBACK_IMAGE_TYPES,
  FEEDBACK_MAX_MESSAGE,
  FEEDBACK_MAX_SCREENSHOTS,
  checkFeedback,
  checkScreenshot,
  type FeedbackError,
} from '@/lib/feedback';
import { localized } from '@/lib/language';
import { shrinkScreenshot } from '@/lib/shrink-screenshot';
import { CONTACT_EMAIL, FEEDBACK_MAILTO } from '@/lib/site-info';
import './feedback-dialog.css';

type SendError = FeedbackError | 'not_configured' | 'send_failed';

/** Errors the server may answer with that have their own text. */
const SERVER_ERRORS: SendError[] = [
  'not_configured',
  'empty',
  'too_long',
  'bad_email',
  'too_many_files',
  'bad_file_type',
  'file_too_big',
];

interface Screenshot {
  id: number;
  file: File;
  preview: string;
}

function errorText(error: SendError): string {
  switch (error) {
    case 'empty':
      return localized('Escreva sua mensagem antes de enviar.', 'Write your message first.');
    case 'too_long':
      return localized(
        `A mensagem pode ter até ${FEEDBACK_MAX_MESSAGE} caracteres.`,
        `The message can be up to ${FEEDBACK_MAX_MESSAGE} characters long.`,
      );
    case 'bad_email':
      return localized(
        'Confira o e-mail, ou deixe o campo vazio.',
        'Check the email, or leave it empty.',
      );
    case 'too_many_files':
      return localized(
        `Dá para anexar até ${FEEDBACK_MAX_SCREENSHOTS} prints.`,
        `You can attach up to ${FEEDBACK_MAX_SCREENSHOTS} screenshots.`,
      );
    case 'bad_file_type':
      return localized(
        'Os prints precisam ser imagens PNG, JPG, WebP ou GIF.',
        'Screenshots must be PNG, JPG, WebP or GIF images.',
      );
    case 'file_too_big':
      return localized('Cada print pode ter até 5 MB.', 'Each screenshot can be up to 5 MB.');
    case 'not_configured':
      return localized(
        `O envio pelo site ainda não está disponível. Escreva para ${CONTACT_EMAIL}.`,
        `Sending from the site is not available yet. Write to ${CONTACT_EMAIL}.`,
      );
    case 'send_failed':
      return localized(
        'Não deu para enviar agora. Tente de novo em instantes.',
        "It couldn't be sent right now. Try again in a moment.",
      );
  }
}

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

function FeedbackForm({ onDone }: { onDone: () => void }) {
  const ids = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
  const [error, setError] = useState<SendError | null>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const full = screenshots.length >= FEEDBACK_MAX_SCREENSHOTS;

  async function addFiles(files: File[]) {
    if (!files.length) return;
    const room = FEEDBACK_MAX_SCREENSHOTS - screenshots.length;
    // Shrink first, so a large phone screenshot still fits the size limit and uploads quickly.
    const prepared = await Promise.all(
      files.map((file) =>
        checkScreenshot(file) === 'bad_file_type' ? file : shrinkScreenshot(file),
      ),
    );
    const accepted = prepared.filter((file) => !checkScreenshot(file)).slice(0, room);
    const rejected = prepared.find((file) => checkScreenshot(file));
    if (rejected) setError(checkScreenshot(rejected));
    else if (files.length > room) setError('too_many_files');
    else setError(null);
    const added = await Promise.all(
      accepted.map(async (file) => ({
        id: nextId.current++,
        file,
        preview: await readAsDataUrl(file),
      })),
    );
    setScreenshots((current) => [...current, ...added].slice(0, FEEDBACK_MAX_SCREENSHOTS));
  }

  function onPaste(event: ClipboardEvent) {
    const images = Array.from(event.clipboardData.files).filter((file) =>
      file.type.startsWith('image/'),
    );
    if (!images.length) return;
    event.preventDefault();
    void addFiles(images);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const files = screenshots.map((shot) => shot.file);
    const problem = checkFeedback({ message, email, screenshots: files });
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStatus('sending');
    const body = new FormData();
    body.set('message', message);
    body.set('email', email);
    body.set('website', website);
    body.set('page', `${window.location.pathname}${window.location.search}`);
    body.set('language', navigator.language ?? '');
    files.forEach((file) => body.append('screenshots', file, file.name));
    try {
      const response = await fetch(FEEDBACK_ENDPOINT, { method: 'POST', body });
      if (response.ok) {
        setStatus('sent');
        return;
      }
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      setError(SERVER_ERRORS.find((code) => code === result.error) ?? 'send_failed');
    } catch {
      setError('send_failed');
    }
    setStatus('idle');
  }

  if (status === 'sent') {
    return (
      <div className="feedback-sent" role="status">
        <CheckCircle2 aria-hidden="true" />
        <p>
          {localized(
            'Obrigado! Sua mensagem foi enviada e será lida.',
            'Thank you! Your message was sent and will be read.',
          )}
        </p>
        <button type="button" className="feedback-button" onClick={onDone}>
          {localized('Fechar', 'Close')}
        </button>
      </div>
    );
  }

  return (
    <form className="feedback-form" onSubmit={onSubmit} noValidate>
      <label htmlFor={`${ids}-message`}>{localized('Mensagem', 'Message')}</label>
      <textarea
        id={`${ids}-message`}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        onPaste={onPaste}
        maxLength={FEEDBACK_MAX_MESSAGE}
        rows={6}
        required
        placeholder={localized(
          'Conte o que aconteceu, onde, ou qual é a sua ideia.',
          'Tell us what happened, where, or what your idea is.',
        )}
      />
      <span className="feedback-count" aria-hidden="true">
        {message.length}/{FEEDBACK_MAX_MESSAGE}
      </span>

      <label htmlFor={`${ids}-email`}>
        {localized('Seu e-mail (opcional, para resposta)', 'Your email (optional, for a reply)')}
      </label>
      <input
        id={`${ids}-email`}
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />

      {/* Honeypot for bots: hidden from people and screen readers. */}
      <input
        className="feedback-honeypot"
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(event) => setWebsite(event.target.value)}
      />

      <div className="feedback-shots">
        <span className="feedback-shots-label">
          {localized(
            `Prints (até ${FEEDBACK_MAX_SCREENSHOTS}, opcional)`,
            `Screenshots (up to ${FEEDBACK_MAX_SCREENSHOTS}, optional)`,
          )}
        </span>
        <ul>
          {screenshots.map((shot, index) => (
            <li key={shot.id}>
              <img
                src={shot.preview}
                alt={localized(`Print ${index + 1}`, `Screenshot ${index + 1}`)}
              />
              <button
                type="button"
                className="feedback-remove"
                onClick={() => {
                  setScreenshots((current) => current.filter((item) => item.id !== shot.id));
                  setError(null);
                }}
                aria-label={localized(
                  `Remover print ${index + 1}`,
                  `Remove screenshot ${index + 1}`,
                )}
              >
                <X aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <input
          ref={fileInput}
          className="sr-only"
          type="file"
          accept={FEEDBACK_IMAGE_TYPES.join(',')}
          multiple
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            void addFiles(Array.from(event.target.files ?? []));
            event.target.value = '';
          }}
        />
        <button
          type="button"
          className="feedback-button"
          disabled={full}
          onClick={() => fileInput.current?.click()}
        >
          <ImagePlus aria-hidden="true" />
          {full
            ? localized('Limite de prints atingido', 'Screenshot limit reached')
            : localized('Anexar print', 'Attach screenshot')}
        </button>
        <p className="feedback-hint">
          {localized(
            'Você também pode colar um print direto na mensagem. Até 5 MB cada.',
            'You can also paste a screenshot into the message. Up to 5 MB each.',
          )}
        </p>
      </div>

      {error && (
        <p className="feedback-error" role="alert">
          {errorText(error)}
          {error === 'not_configured' && (
            <>
              {' '}
              <a href={FEEDBACK_MAILTO}>{localized('Abrir e-mail', 'Open email')}</a>
            </>
          )}
        </p>
      )}

      <button
        type="submit"
        className="feedback-button feedback-submit"
        disabled={status === 'sending'}
      >
        {status === 'sending' ? (
          <Loader2 aria-hidden="true" className="animate-spin" />
        ) : (
          <Send aria-hidden="true" />
        )}
        {status === 'sending' ? localized('Enviando…', 'Sending…') : localized('Enviar', 'Send')}
      </button>
    </form>
  );
}

/**
 * The "Enviar feedback" link: opens the feedback form. Stays a mailto link, so it still works
 * (and keeps its look) if the script never runs.
 */
export function FeedbackLink({ className, children }: { className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <a
        className={className}
        href={FEEDBACK_MAILTO}
        onClick={(event: MouseEvent) => {
          event.preventDefault();
          setOpen(true);
        }}
        aria-haspopup="dialog"
      >
        {children}
      </a>
      <Dialog.Portal>
        <Dialog.Overlay className="feedback-overlay" />
        {/* Closing unmounts the form, so it opens empty next time. */}
        <Dialog.Content className="feedback-dialog">
          <Dialog.Title className="feedback-title">
            {localized('Enviar feedback', 'Send feedback')}
          </Dialog.Title>
          <Dialog.Description className="feedback-description">
            {localized(
              'Encontrou um erro ou tem uma ideia? Conte aqui. Toda mensagem é lida.',
              'Found a mistake or have an idea? Tell us here. Every message is read.',
            )}
          </Dialog.Description>
          <FeedbackForm onDone={() => setOpen(false)} />
          <Dialog.Close className="feedback-close">
            <X aria-hidden="true" />
            <span className="sr-only">{localized('Fechar', 'Close')}</span>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
