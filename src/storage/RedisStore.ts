import type { RedisClient } from '@devvit/public-api';
import type { Incident } from '../types/index.js';

export class RedisStore {
  constructor(private redis: RedisClient) {}

  async incrementCommentVelocity(threadId: string): Promise<number> {
    const key = `thread:${threadId}:v_cnt`;
    const count = await this.redis.incrBy(key, 1);
    if (count === 1) {
      await this.redis.expire(key, 3600); // 1 hour TTL
    }
    return count;
  }

  async getCommentVelocity(threadId: string): Promise<number> {
    const val = await this.redis.get(`thread:${threadId}:v_cnt`);
    return val ? parseInt(val, 10) : 0;
  }

  async incrementReportVelocity(threadId: string): Promise<number> {
    const key = `thread:${threadId}:r_cnt`;
    const count = await this.redis.incrBy(key, 1);
    if (count === 1) {
      await this.redis.expire(key, 3600); // 1 hour TTL
    }
    return count;
  }

  async getReportVelocity(threadId: string): Promise<number> {
    const val = await this.redis.get(`thread:${threadId}:r_cnt`);
    return val ? parseInt(val, 10) : 0;
  }

  async saveIncident(incident: any): Promise<void> {
    await this.redis.set(`incident:${incident.threadId}`, JSON.stringify(incident));
    // 7 days TTL for historical record
    await this.redis.expire(`incident:${incident.threadId}`, 86400 * 7); 
    
    if (incident.state === 'CRITICAL' || incident.state === 'ELEVATING' || incident.state === 'WATCH') {
      await this.redis.zAdd('dashboard:active', { member: incident.threadId, score: incident.score.overallRisk });
    } else if (incident.state === 'RESOLVED') {
      await this.redis.zRem('dashboard:active', [incident.threadId]);
    }
  }

  async getActiveIncidents(): Promise<Incident[]> {
    const activeIds = await this.redis.zRange('dashboard:active', 0, -1, { by: 'rank' });
    const incidents: Incident[] = [];
    if (!activeIds || activeIds.length === 0) return incidents;

    for (const member of activeIds) {
      const data = await this.redis.get(`incident:${member.member}`);
      if (data) {
        incidents.push(JSON.parse(data));
      } else {
        // Cleanup orphaned records
        await this.redis.zRem('dashboard:active', [member.member]);
      }
    }
    return incidents.sort((a, b) => b.score.overallRisk - a.score.overallRisk);
  }
}
