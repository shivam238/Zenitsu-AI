import React from 'react';
import { AssistantState } from '../types';

interface LightningVisualizerProps {
  state: AssistantState;
  audioActive: boolean;
}

export const LightningVisualizer: React.FC<LightningVisualizerProps> = ({ state, audioActive }) => {
  return (
    <div className="relative w-full h-48 flex items-center justify-center">
      {/* Core Energy Ball */}
      <div 
        className={`relative z-10 rounded-full flex items-center justify-center transition-all duration-300
          ${state === AssistantState.IDLE ? 'w-24 h-24 bg-gray-900 border border-gray-700' : ''}
          ${state === AssistantState.LISTENING ? 'w-32 h-32 bg-gray-900 border-2 border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.3)]' : ''}
          ${state === AssistantState.THINKING ? 'w-28 h-28 bg-gray-900 border-2 border-blue-400 shadow-[0_0_30px_rgba(96,165,250,0.4)] animate-pulse' : ''}
          ${state === AssistantState.SPEAKING ? 'w-40 h-40 bg-gray-900 border-4 border-yellow-400 shadow-[0_0_50px_rgba(250,204,21,0.6)]' : ''}
        `}
      >
        <i className={`fa-solid fa-bolt text-5xl transition-all duration-300
          ${state === AssistantState.IDLE ? 'text-gray-700' : 'text-yellow-400'}
          ${state === AssistantState.SPEAKING ? 'scale-125 drop-shadow-[0_0_10px_rgba(250,204,21,0.8)]' : ''}
        `}></i>
        
        {/* Ripples */}
        {(state === AssistantState.LISTENING || state === AssistantState.SPEAKING) && (
          <>
             <div className="absolute inset-0 rounded-full border border-yellow-400/30 animate-[ping_1.5s_ease-in-out_infinite]"></div>
             <div className="absolute inset-0 rounded-full border border-yellow-400/20 animate-[ping_2s_ease-in-out_infinite_0.5s]"></div>
          </>
        )}
      </div>

      {/* Lightning Arcs (Simulated with CSS) */}
      {audioActive && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
           <div className="w-[120%] h-[2px] bg-yellow-400/50 absolute rotate-45 blur-sm"></div>
           <div className="w-[120%] h-[2px] bg-yellow-400/50 absolute -rotate-45 blur-sm"></div>
           <div className="w-[120%] h-[1px] bg-yellow-200 absolute rotate-12 opacity-50"></div>
           <div className="w-[120%] h-[1px] bg-yellow-200 absolute -rotate-12 opacity-50"></div>
        </div>
      )}
    </div>
  );
};