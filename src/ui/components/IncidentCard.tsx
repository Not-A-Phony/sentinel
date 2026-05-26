import { Devvit } from '@devvit/public-api';
import type { Incident } from '../../types/index.js';

interface Props {
  incident: Incident;
  onLockThread: (threadId: string) => Promise<void>;
  onRemovePost: (threadId: string) => Promise<void>;
  onStickyWarning: (threadId: string) => Promise<void>;
  onResolve: (threadId: string) => Promise<void>;
}

export const IncidentCard = ({ incident, onLockThread, onRemovePost, onStickyWarning, onResolve }: Props) => {
  const color = incident.state === 'CRITICAL' ? 'red' : 'orange';

  return (
    <vstack padding="medium" backgroundColor={color} cornerRadius="medium" gap="small">
      <hstack alignment="middle">
        <text weight="bold" color="white" grow>{incident.threadTitle}</text>
        <text color="white" size="small">{incident.state}</text>
      </hstack>
      <text color="white">Toxicity: {Math.round(incident.score.aiToxicity)} | Fraud Risk: {Math.round(incident.score.fraudRisk)} | Link Risk: {Math.round(incident.score.linkRisk)}</text>
      <text color="white" size="small">Overall Threat Score: {Math.round(incident.score.overallRisk)} | Trust Multiplier: {incident.score.trustMultiplier}x</text>
      
      {incident.score.fraudSignals && incident.score.fraudSignals.length > 0 && (
          <text color="white" size="small" weight="bold">Fraud Signals: {incident.score.fraudSignals.join(', ')}</text>
      )}

      <text color="white" size="small">AI Explanation: {incident.score.explanation}</text>
      
      {incident.recommendations.length > 0 && (
        <vstack padding="small" backgroundColor="white" cornerRadius="small" gap="small">
          <text weight="bold" size="small" color="black">Action Items:</text>
          {incident.recommendations.map(r => (
            <text size="small" color="black">• {r.replace(/_/g, ' ')}</text>
          ))}
          <spacer size="small" />
          <hstack gap="small" alignment="middle">
            <button 
              onPress={() => onLockThread(incident.threadId)} 
              appearance="secondary" 
              size="small"
            >
              Lock Thread
            </button>
            <button 
              onPress={() => onStickyWarning(incident.threadId)} 
              appearance="secondary" 
              size="small"
            >
              Sticky Warning
            </button>
            <button 
              onPress={() => onRemovePost(incident.threadId)} 
              appearance="destructive" 
              size="small"
            >
              Remove Post
            </button>
            <button 
              onPress={() => onResolve(incident.threadId)} 
              appearance="primary" 
              size="small"
            >
              Dismiss Alert
            </button>
          </hstack>
        </vstack>
      )}
    </vstack>
  );
};
