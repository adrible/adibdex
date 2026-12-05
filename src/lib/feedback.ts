// Feedback form rules, shared by the dialog (src/components/FeedbackDialog.tsx) and the Pages
// Function that emails it (functions/api/feedback.js). Keep this file free of '@/' imports and
// browser-only APIs.

export const FEEDBACK_ENDPOINT = '/api/feedback';
export const FEEDBACK_MAX_MESSAGE = 4000;
export const FEEDBACK_MAX_SCREENSHOTS = 3;
export const FEEDBACK_MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;
export const FEEDBACK_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export type FeedbackError =
  'empty' | 'too_long' | 'bad_email' | 'too_many_files' | 'bad_file_type' | 'file_too_big';

export interface FeedbackFileInfo {
  type: string;
  size: number;
}

export interface FeedbackInput {
  message: string;
  email: string;
  screenshots: FeedbackFileInfo[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function checkScreenshot(file: FeedbackFileInfo): FeedbackError | null {
  if (!FEEDBACK_IMAGE_TYPES.includes(file.type)) return 'bad_file_type';
  if (file.size > FEEDBACK_MAX_SCREENSHOT_BYTES) return 'file_too_big';
  return null;
}

/** The first problem with the form, or null when it can be sent. */
export function checkFeedback({
  message,
  email,
  screenshots,
}: FeedbackInput): FeedbackError | null {
  const text = message.trim();
  if (!text) return 'empty';
  if (text.length > FEEDBACK_MAX_MESSAGE) return 'too_long';
  const address = email.trim();
  if (address && (address.length > 254 || !EMAIL.test(address))) return 'bad_email';
  if (screenshots.length > FEEDBACK_MAX_SCREENSHOTS) return 'too_many_files';
  for (const file of screenshots) {
    const problem = checkScreenshot(file);
    if (problem) return problem;
  }
  return null;
}

export interface FeedbackEmailInput {
  message: string;
  email: string;
  page: string;
  language: string;
  userAgent: string;
  screenshots: number;
}

/** Subject and plain-text body of the email the site owner receives. */
export function feedbackEmail(input: FeedbackEmailInput): { subject: string; text: string } {
  const message = input.message.trim();
  const preview = message.replace(/\s+/g, ' ').slice(0, 60);
  const subject = `Feedback AdibDex: ${preview}${message.length > 60 ? '…' : ''}`;
  const text = [
    message,
    '',
    '—',
    `Página: ${input.page.slice(0, 300) || '(desconhecida)'}`,
    `Idioma: ${input.language.slice(0, 20) || '(desconhecido)'}`,
    `Responder para: ${input.email.trim() || '(não informado)'}`,
    `Prints: ${input.screenshots}`,
    `Navegador: ${input.userAgent.slice(0, 300) || '(desconhecido)'}`,
  ].join('\n');
  return { subject, text };
}

/** Base64 of binary data, in chunks so large screenshots do not overflow the call stack. */
export function toBase64(data: ArrayBuffer): string {
  const bytes = new Uint8Array(data);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}
