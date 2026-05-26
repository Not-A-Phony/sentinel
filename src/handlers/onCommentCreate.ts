import { Devvit } from '@devvit/public-api';
import { RedisStore } from '../storage/RedisStore.js';

export const onCommentCreate = async (event: any, context: any) => {
  const threadId = event.post?.id;
  const text = event.comment?.body;
  const authorName = event.comment?.authorName || event.author?.name;
  if (!threadId) return;

  const store = new RedisStore(context.redis);
  
  // O(1) increment of derived metric
  const vCnt = await store.incrementCommentVelocity(threadId);

  // Deterministic trigger: if velocity spikes or random sampling captures it
  // FOR TESTING/DEMO: Triggering on EVERY comment so you can see it instantly!
  if (vCnt > 0 || Math.random() < 1.0) {
    await context.scheduler.runJob({
      name: 'evaluateThreatJob',
      data: { threadId, text, authorName }
    });
  }
};
