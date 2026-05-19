export class SafeBrowsingService {
  async checkLinks(urls: string[], apiKey: string): Promise<number> {
    if (!urls || urls.length === 0 || !apiKey) return 0;

    let risk = 0;
    try {
      const response = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: {
            clientId: "sentinel",
            clientVersion: "1.0"
          },
          threatInfo: {
            threatTypes: ["SOCIAL_ENGINEERING", "MALWARE"],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: urls.map(url => ({ url }))
          }
        })
      });

      if (!response.ok) {
        return 0; // Fail gracefully
      }

      const data = await response.json();
      if (data && data.matches && data.matches.length > 0) {
        risk += 50; // Found malicious link
      }
    } catch (e) {
      console.error('Safe Browsing API failed:', e);
      // Fail gracefully
    }
    return risk;
  }
}
