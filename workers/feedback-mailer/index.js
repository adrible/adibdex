// Sends one feedback email. Called only by the Pages Function functions/api/feedback.js (service
// binding), which has already checked the form. The recipient comes from the FEEDBACK_TO variable,
// so the body cannot choose where the email goes.

// Attachments arrive as base64 (JSON) and go to send() as bytes: with the base64 string, the
// screenshots arrived as files that would not open.
const toBytes = (base64) => Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    if (!env.FEEDBACK_TO) return Response.json({ error: 'not_configured' }, { status: 503 });
    const { subject, text, replyTo, attachments = [] } = await request.json();
    try {
      await env.EMAIL.send({
        from: { email: env.FEEDBACK_FROM || 'feedback@adibdex.com', name: 'AdibDex' },
        to: env.FEEDBACK_TO,
        subject,
        text,
        ...(replyTo ? { replyTo } : {}),
        attachments: attachments.map(({ filename, type, content }) => ({
          filename,
          type,
          content: toBytes(content),
          disposition: 'attachment',
        })),
      });
    } catch (error) {
      console.error('send_email failed', error);
      return Response.json({ error: 'send_failed' }, { status: 502 });
    }
    return Response.json({ ok: true });
  },
};
