export type IncidentState = 'SAFE' | 'WATCH' | 'ELEVATING' | 'CRITICAL' | 'STABLE' | 'RESOLVED';

export interface ThreatScorePayload {
  velocityScore: number; // 0-100
  aiToxicity: number; // 0-100
  fraudRisk: number; // 0-100
  linkRisk: number; // 0-100
  trustMultiplier: number;
  fraudSignals: string[];
  aiConfidence: number; // 0.0 - 1.0
  aiUnavailable: boolean;
  overallRisk: number; // 0-100
  explanation: string;
}

export interface Incident {
  threadId: string;
  threadTitle: string;
  state: IncidentState;
  score: ThreatScorePayload;
  recommendations: string[];
  updatedAt: number;
}
