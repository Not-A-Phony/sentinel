import { Devvit } from '@devvit/public-api';
import { onCommentCreate } from './handlers/onCommentCreate.js';
import { onReportCreate } from './handlers/onReportCreate.js';
import { evaluateThreatJob } from './jobs/evaluateThreatJob.js';
import { DashboardApp } from './ui/DashboardApp.js';

Devvit.configure({
  redditAPI: true,
  redis: true,
  http: true // Required for AI fetch calls
});

Devvit.addSettings([
  {
    type: 'string',
    name: 'gemini_api_key',
    label: 'Gemini API Key',
    isSecret: true,
    helpText: 'Enter your Gemini API Key for toxicity analysis',
    scope: 'app',
  },
]);

// Real-time Event Handlers (Fast Path)
Devvit.addTrigger({
  event: 'CommentSubmit',
  onEvent: onCommentCreate,
});

Devvit.addTrigger({
  event: 'PostReport',
  onEvent: onReportCreate,
});

Devvit.addTrigger({
  event: 'CommentReport',
  onEvent: onReportCreate,
});

// Asynchronous Worker (Slow Path)
Devvit.addSchedulerJob({
  name: 'evaluateThreatJob',
  onRun: evaluateThreatJob,
});

// UI Dashboard
Devvit.addCustomPostType({
  name: 'Sentinel Command Center',
  height: 'tall',
  render: DashboardApp,
});

// Menu Action to Spawn the Dashboard
Devvit.addMenuItem({
  location: 'subreddit',
  label: 'Spawn Sentinel Dashboard',
  onPress: async (_event, context) => {
    try {
      const subreddit = await context.reddit.getCurrentSubreddit();
      const post = await context.reddit.submitPost({
        title: 'Sentinel Command Center [LIVE]',
        subredditName: subreddit.name,
        preview: (
          <vstack padding="medium" cornerRadius="medium">
            <text>Loading Sentinel Dashboard...</text>
          </vstack>
        )
      });
      // MAGIC TRICK: Immediately remove the post so normal users can't see it!
      // Moderators can still see removed posts and interact with the Devvit App inside them.
      await post.remove();
      context.ui.showToast('Dashboard spawned successfully!');
      context.ui.navigateTo(post);
    } catch (e: any) {
      context.ui.showToast(`Error: ${e.message}`);
    }
  },
});

export default Devvit;
