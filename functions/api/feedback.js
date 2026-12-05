// Feedback form: checks the message and up to 3 screenshots, then hands them to the
// adibdex-feedback-mailer Worker (workers/feedback-mailer), which emails them through Cloudflare
// Email Routing. Pages Functions cannot send email themselves, hence the service binding.
// Set up in Cloudflare Pages > Settings > Bindings: Service binding FEEDBACK_MAILER ->
// adibdex-feedback-mailer. Until it exists, the form answers "not configured" and points to email.
import { checkFeedback, feedbackEmail, toBase64 } from '../../src/lib/feedback';

const MAX_BODY_BYTES = 20 * 1024 * 1024;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const text = (form, name) => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};

export async function onRequestPost({ request, env }) {
  // Only the site's own pages may post here.
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'forbidden' }, 403);
  if (!env.FEEDBACK_MAILER) return json({ error: 'not_configured' }, 503);
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY_BYTES) {
    return json({ error: 'file_too_big' }, 413);
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  // Honeypot: people never see this field, bots fill it in. Pretend it worked.
  if (text(form, 'website')) return json({ ok: true });

  const message = text(form, 'message');
  const email = text(form, 'email');
  const screenshots = form.getAll('screenshots').filter((file) => typeof file !== 'string');
  const problem = checkFeedback({ message, email, screenshots });
  if (problem) return json({ error: problem }, 400);

  const attachments = await Promise.all(
    screenshots.map(async (file, index) => ({
      filename: `print-${index + 1}.${file.type.split('/')[1].replace('jpeg', 'jpg')}`,
      type: file.type,
      content: toBase64(await file.arrayBuffer()),
    })),
  );
  const { subject, text: body } = feedbackEmail({
    message,
    email,
    page: text(form, 'page'),
    language: text(form, 'language'),
    userAgent: request.headers.get('User-Agent') ?? '',
    screenshots: screenshots.length,
  });

  const sent = await env.FEEDBACK_MAILER.fetch('https://feedback-mailer/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subject,
      text: body,
      replyTo: email.trim() || undefined,
      attachments,
    }),
  });
  if (!sent.ok) {
    const { error } = await sent.json().catch(() => ({}));
    console.error('Feedback mailer error', sent.status, error);
    return json({ error: error === 'not_configured' ? error : 'send_failed' }, sent.status);
  }
  return json({ ok: true });
}
