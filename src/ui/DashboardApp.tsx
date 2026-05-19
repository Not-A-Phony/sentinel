import { Devvit, useState, useInterval } from '@devvit/public-api';
import { RedisStore } from '../storage/RedisStore.js';
import { Incident } from '../types/index.js';
import { IncidentCard } from './components/IncidentCard.js';

export const DashboardApp = (context: Devvit.Context) => {
  const { redis, reddit, ui } = context;
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [lastUpdated, setLastUpdated] = useState<number>(Date.now());

  const fetchIncidents = async () => {
    const store = new RedisStore(redis);
    const active = await store.getActiveIncidents();
    setIncidents(active);
    setLastUpdated(Date.now());
  };

  const lockThread = async (threadId: string) => {
    try {
      const post = await reddit.getPostById(threadId);
      await post.lock();
      ui.showToast('Thread locked successfully to prevent further escalation.');
    } catch (e) {
      console.error(e);
      ui.showToast('Failed to lock thread. Please check app permissions.');
    }
  };

  const removePost = async (threadId: string) => {
    try {
      const post = await reddit.getPostById(threadId);
      await post.remove();
      ui.showToast('Post removed successfully.');
    } catch (e) {
      console.error(e);
      ui.showToast('Failed to remove post.');
    }
  };

  const stickyWarning = async (threadId: string) => {
    try {
      const comment = await reddit.submitComment({
        id: threadId,
        text: '⚠️ **Moderator Note:** Sentinel has detected escalated activity in this thread. Please keep the discussion civil and adhere to community rules.'
      });
      await comment.distinguish(true);
      ui.showToast('Warning stickied successfully.');
    } catch (e) {
      console.error(e);
      ui.showToast('Failed to post warning.');
    }
  };

  const resolveIncident = async (threadId: string) => {
    try {
      const incident = incidents.find(i => i.threadId === threadId);
      if (incident) {
        incident.state = 'RESOLVED';
        const store = new RedisStore(redis);
        await store.saveIncident(incident);
        ui.showToast('Alert dismissed.');
        fetchIncidents();
      }
    } catch (e) {
      console.error(e);
      ui.showToast('Failed to dismiss alert.');
    }
  };

  // Poll for real-time updates without user interaction
  useInterval(() => {
    fetchIncidents();
  }, 10000).start();

  // Initial load
  if (incidents.length === 0 && lastUpdated === Date.now()) {
    fetchIncidents();
  }

  return (
    <vstack width="100%" height="100%" padding="medium" gap="medium">
      <hstack alignment="middle">
        <text size="xlarge" weight="bold" grow>Sentinel Dashboard</text>
        <text size="small" color="gray">Live Updates</text>
      </hstack>
      
      <scrollview>
        <vstack gap="medium">
          {incidents.length === 0 ? (
            <text color="gray">No active threats detected.</text>
          ) : (
            incidents.map(incident => (
              <IncidentCard 
                incident={incident} 
                onLockThread={lockThread} 
                onRemovePost={removePost}
                onStickyWarning={stickyWarning}
                onResolve={resolveIncident}
              />
            ))
          )}
        </vstack>
      </scrollview>
    </vstack>
  );
};
