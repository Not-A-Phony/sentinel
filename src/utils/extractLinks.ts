export function extractLinks(text: string): string[] {
  if (!text) return [];
  const regex = /https?:\/\/[^\s]+/g;
  return text.match(regex) || [];
}
