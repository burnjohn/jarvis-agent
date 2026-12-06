/**
 * ADR-0033: the page the worker draws is agent-written HTML with script. It is served with a
 * Content-Security-Policy that sandboxes it (an opaque origin, no request of any kind), so it can neither
 * read the owner API nor send data out. These helpers make it work inside that sandbox.
 */

export const EXPLAIN_CSP = [
  'sandbox allow-scripts',
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "script-src 'unsafe-inline'",
  'img-src data:',
  'font-src data:',
].join('; ');

/** The `source` field of the message the page posts to its parent frame. */
export const EXPLAIN_MESSAGE_SOURCE = 'jarvis-explain';

/** Web-font links the renderer adds: the policy blocks them, and a page must name no network address. */
const FONT_LINK = /<link\b[^>]*\bhref=["']https?:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*/gi;

/**
 * The skill's reply code sends through `window.glimpse.send` when a `[data-send-back]` element exists, and
 * copies the text otherwise. Here the reply goes to the parent frame, which puts it in the composer.
 */
const REPLY_BRIDGE = `<meta data-send-back>
<script>
window.glimpse = { send: function (message) {
  parent.postMessage({ source: '${EXPLAIN_MESSAGE_SOURCE}', message: message }, '*');
} };
</script>`;

export function prepareExplainPage(html: string): string {
  const clean = html.replace(FONT_LINK, '');
  return /<\/body>/i.test(clean)
    ? clean.replace(/<\/body>/i, () => `${REPLY_BRIDGE}\n</body>`)
    : `${clean}\n${REPLY_BRIDGE}`;
}
