import type { ThreatScorePayload, IncidentState } from '../types/index.js';

export class RiskEngine {
  computeScore(
    commentVelocity: number, 
    reportVelocity: number, 
    aiToxicity: number,
    fraudRisk: number,
    linkRisk: number,
    trustMultiplier: number,
    fraudSignals: string[],
    aiUnavailable: boolean, 
    aiExplanation: string
  ): { payload: ThreatScorePayload, state: IncidentState } {
    
    // Scale fraud risk by trust multiplier
    let finalFraudRisk = Math.min(fraudRisk * trustMultiplier, 100);

    let velocityScore = Math.min((commentVelocity * 2) + (reportVelocity * 10), 100);
    let overallRisk = 0;
    
    if (aiUnavailable) {
      // Scale velocity up to ensure we don't drop threats if AI fails
      overallRisk = velocityScore;
    } else {
      // Give fraud a much higher weight to ensure it pops up 
      let finalThreat = (aiToxicity * 0.4) + (finalFraudRisk * 0.8) + linkRisk;
      overallRisk = Math.min(100, Math.round(finalThreat));
      
      // Ensure velocity still plays a role if needed, or if overallRisk is low but velocity is very high
      if (velocityScore > 80 && overallRisk < 50) {
          overallRisk = Math.max(overallRisk, velocityScore * 0.8);
      }
    }
    
    const payload: ThreatScorePayload = {
      velocityScore,
      aiToxicity: aiUnavailable ? 0 : aiToxicity,
      fraudRisk: aiUnavailable ? 0 : finalFraudRisk,
      linkRisk,
      trustMultiplier,
      fraudSignals: aiUnavailable ? [] : fraudSignals,
      aiConfidence: aiUnavailable ? 0.0 : 0.9,
      aiUnavailable,
      overallRisk,
      explanation: aiExplanation
    };

    let state: IncidentState = 'SAFE';
    if (overallRisk >= 80) state = 'CRITICAL';
    else if (overallRisk >= 55) state = 'ELEVATING';
    else if (overallRisk >= 30) state = 'WATCH';
    
    // Additional forced escalation based on severe fraud signals
    if (fraudSignals.includes('phishing') || fraudSignals.includes('impersonation')) {
        state = 'CRITICAL';
        payload.overallRisk = Math.max(80, payload.overallRisk);
    }
    
    return { payload, state };
  }
}
