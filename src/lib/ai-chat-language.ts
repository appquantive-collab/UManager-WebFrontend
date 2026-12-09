/** Only reuse suggestions saved in the selected language. Legacy replies have no language guarantee. */
export function replyMatchesLanguage(
  message: { language?: string } | undefined,
  language: string,
): boolean {
  return Boolean(message?.language && message.language === language);
}
