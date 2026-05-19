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
  event: 'ReportSubmit',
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
  onPress: async (event, context) => {
    const subreddit = await context.reddit.getCurrentSubreddit();
    const post = await context.reddit.submitPost({
      title: 'Sentinel Command Center [LIVE]',
      subredditName: subreddit.name,
      preview: 'Loading Sentinel Dashboard...' // JSX is not valid in .ts files
    });
    context.ui.showToast('Dashboard spawned successfully!');
    context.ui.navigateTo(post);
  },
});

export default Devvit;
