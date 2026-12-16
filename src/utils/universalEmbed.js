// Keep these preview restrictions aligned with backend src/utils/isolatedEmbed.js.
// iframe sandbox is enforced by the browser; the CSP meta further limits resources.
export const MAX_EMBED_BYTES = 256 * 1024;
export const WIDGET_SANDBOX = "allow-scripts allow-forms allow-popups allow-presentation";
export const WIDGET_RESOURCE_POLICY = [
  "default-src 'none'",
  "script-src https: 'unsafe-inline'",
  "style-src https: 'unsafe-inline'",
  "img-src https: data: blob:",
  "font-src https: data:",
  "connect-src https:",
  "frame-src https: about:",
  "media-src https: blob:",
  "object-src 'none'",
  "worker-src 'none'",
  "base-uri 'none'",
  "form-action https:",
].join("; ");

export function validateUniversalEmbed(value) {
  if (typeof value !== "string" || !value.trim()) return "Embed code is required";
  if (new TextEncoder().encode(value).length > MAX_EMBED_BYTES) return "Embed code must not exceed 256 KB";
  if (value.includes("\0")) return "Embed code contains an invalid null character";
  const code = value.trim();
  if (code.startsWith("<")) return "";
  if (!/^(https:\/\/|\/\/)/i.test(code) || /\s/.test(code)) return "Paste HTML (including script tags) or a valid HTTPS embed URL";
  try {
    const url = new URL(code.startsWith("//") ? "https:" + code : code);
    if (url.protocol === "https:" && !url.username && !url.password) return "";
  } catch { /* Show the same validation message as the server. */ }
  return "Paste HTML (including script tags) or a valid HTTPS embed URL";
}
