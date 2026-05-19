const blacklist = [
  "bit.ly",
  "tinyurl.com",
  "t.me",
  "discord.gg",
  "suspicious-crypto.io"
];

export class LinkReputationService {
  scoreLinks(urls: string[]): number {
    let risk = 0;
    for (const url of urls) {
      try {
        const domain = new URL(url).hostname;
        if (blacklist.some(d => domain.includes(d))) {
          risk += 35;
        }
      } catch (e) {
        // Invalid URL
      }
    }
    return risk;
  }
}
