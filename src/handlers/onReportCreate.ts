import { Devvit } from '@devvit/public-api';
import { RedisStore } from '../storage/RedisStore.js';

export const onReportCreate = async (event: any, context: Devvit.Context) => {
  const threadId = event.target?.postId || event.target?.id; 
  const text = event.report?.reason;
  if (!threadId) return;

  const store = new RedisStore(context.redis);
  
  // O(1) increment of derived metric
  const rCnt = await store.incrementReportVelocity(threadId);

  // Reports are high-signal, trigger deterministic job faster
  if (rCnt >= 3 || Math.random() < 0.3) {
    await context.scheduler.runJob({
      name: 'evaluateThreatJob',
      data: { threadId, text: text || 'Reported Content' }
    });
  }
};
