export class GeminiService {
  async analyzeToxicity(text: string, apiKey: string): Promise<{ toxicity: number, fraud_risk: number, fraud_signals: string[], explanation: string, aiUnavailable: boolean, aiConfidence: number }> {
    try {
      if (!text || text.trim() === '') {
        return { toxicity: 0, fraud_risk: 0, fraud_signals: [], explanation: 'No text provided.', aiUnavailable: false, aiConfidence: 1.0 };
      }

      if (!apiKey) {
        throw new Error('Missing Gemini API Key');
      }

      const prompt = `Analyze this Reddit comment.

Return ONLY valid JSON:

{
  "toxicity":0-100,
  "fraud_risk":0-100,
  "fraud_signals":[]
}

Fraud indicators include:
- cryptocurrency scams
- fake investment opportunities
- suspicious financial promises
- "DM me"
- requests to continue privately
- affiliate schemes
- drop-shipping promotions
- fake giveaways
- urgency manipulation
- phishing behavior
- Discord/Telegram funneling
- suspicious product promotions
- account recovery scams
- impersonation attempts
- manipulative persuasion
- external links requesting action
- unrealistic earnings claims

Increase fraud_risk if:
Text creates urgency: "act now", "limited time", "don't miss out"
Text requests off-platform contact: "message me", "DM me", "Telegram"
Text promises money: "guaranteed returns", "easy income", "100x"
Text pressures users into clicking links.

Output ONLY JSON.
Comment: "${text}"`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini error: ${response.status}`);
      }

      const data = await response.json();
      
      const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawJson) {
         throw new Error('Invalid Gemini response format');
      }
      
      const result = JSON.parse(rawJson);

      return {
        toxicity: result.toxicity || 0,
        fraud_risk: result.fraud_risk || 0,
        fraud_signals: result.fraud_signals || [],
        explanation: 'Analyzed via AI.',
        aiUnavailable: false,
        aiConfidence: 0.9
      };
    } catch (e) {
      console.error('Gemini Request Failed:', e);
      return { toxicity: 0, fraud_risk: 0, fraud_signals: [], explanation: 'AI Offline. Score based on velocity metrics only.', aiUnavailable: true, aiConfidence: 0.0 };
    }
  }
}
