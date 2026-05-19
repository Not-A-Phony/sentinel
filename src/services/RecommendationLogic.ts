export class RecommendationLogic {
  getRecommendations(overallRisk: number): string[] {
    const recs: string[] = [];
    if (overallRisk > 80) {
      recs.push('LOCK_TEMPORARILY');
      recs.push('ALERT_MODERATORS');
    } else if (overallRisk > 60) {
      recs.push('ENABLE_SLOW_MODE');
      recs.push('INCREASE_CROWD_CONTROL');
    } else if (overallRisk > 40) {
      recs.push('WATCH_THREAD');
    }
    return recs;
  }
}
