import { Devvit } from '@devvit/public-api';
import { RedisStore } from '../storage/RedisStore.js';
import { GeminiService } from '../services/GeminiService.js';
import { RiskEngine } from '../services/RiskEngine.js';
import { RecommendationLogic } from '../services/RecommendationLogic.js';
import { LinkReputationService } from '../services/LinkReputationService.js';
import { extractLinks } from '../utils/extractLinks.js';

function calculateTrustScore(user: any): number {
  let multiplier = 1;
  const accountAgeDays = (Date.now() - user.createdAt) / 86400000;
  
  if (accountAgeDays < 10) multiplier *= 2;
  if (user.commentKarma === 0) multiplier *= 1.5;
  if (user.linkKarma === 0) multiplier *= 1.25;
  
  return multiplier;
}

export const evaluateThreatJob = async (event: any, context: Devvit.Context) => {
  const { redis, reddit } = context;
  const threadId = event.data?.threadId;
  const text = event.data?.text || '';
  const authorName = event.data?.authorName;
  
  if (!threadId) return;

  const store = new RedisStore(redis);
  const gemini = new GeminiService();
  const riskEngine = new RiskEngine();
  const recLogic = new RecommendationLogic();
  const linkService = new LinkReputationService();

  // 1. Fetch live metrics
  const vCnt = await store.getCommentVelocity(threadId);
  const rCnt = await store.getReportVelocity(threadId);

  // 2. Fetch AI toxicity & fraud signals
  const apiKey = await context.settings.get('gemini_api_key') as string;
  const aiResult = await gemini.analyzeToxicity(text, apiKey);

  // 3. User Reputation
  let trustMultiplier = 1;
  if (authorName) {
    try {
      const user = await reddit.getUserByUsername(authorName);
      if (user) trustMultiplier = calculateTrustScore(user);
    } catch (e) {
      // User might be deleted/shadowbanned
      trustMultiplier = 2;
    }
  }

  // 4. Link Checking
  const links = extractLinks(text);
  const linkRisk = linkService.scoreLinks(links);

  // 5. Compute Risk
  const { payload, state } = riskEngine.computeScore(
    vCnt, 
    rCnt, 
    aiResult.toxicity,
    aiResult.fraud_risk,
    linkRisk,
    trustMultiplier,
    aiResult.fraud_signals,
    aiResult.aiUnavailable, 
    aiResult.explanation
  );

  // 6. Check if it's an incident
  if (state === 'CRITICAL' || state === 'ELEVATING' || state === 'WATCH') {
    const post = await reddit.getPostById(threadId);
    
    await store.saveIncident({
      threadId,
      threadTitle: post.title,
      state,
      score: payload,
      recommendations: recLogic.getRecommendations(payload.overallRisk),
      updatedAt: Date.now()
    });
  }
};
