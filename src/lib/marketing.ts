/** One place to replace the web URL with the store/download landing URL later. */
export const VOICEMUNSHI_WEB_URL = "https://vmwebfrontend.amplify.app";
export const VOICEMUNSHI_DOWNLOAD_URL = VOICEMUNSHI_WEB_URL;

export function withVoiceMunshiLink(message: string): string {
  const footer = `Made with VoiceMunshi — manage your business:\n${VOICEMUNSHI_DOWNLOAD_URL}`;
  if (message.includes(footer)) return message;
  return `${message.trim()}\n\n${footer}`.trim();
}

export function referralLink(code: string): string {
  return `${VOICEMUNSHI_WEB_URL}/register?ref=${encodeURIComponent(code)}`;
}

export function whatsappShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(withVoiceMunshiLink(message))}`;
}
