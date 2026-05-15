import React from 'react';
import { GeneratedVideo } from '../types';

interface VideoPreviewProps {
  video: GeneratedVideo;
  onClose: () => void;
  apiKey: string;
}

export const VideoPreview: React.FC<VideoPreviewProps> = ({ video, onClose, apiKey }) => {
  return (
    <div className="absolute inset-0 z-40 bg-[#0a0a0a]/95 backdrop-blur-sm flex flex-col animate-in zoom-in-95 duration-300">
      <div className="h-14 border-b border-yellow-500/20 flex items-center justify-between px-6 bg-[#050505]">
        <div className="flex items-center gap-4">
          <h2 className="text-yellow-400 font-bold tracking-wider uppercase text-sm flex items-center gap-2">
            <i className="fa-solid fa-film"></i> VIDEO GENERATION
          </h2>
          <span className="text-xs text-gray-500 max-w-md truncate border-l border-white/10 pl-4">
            "{video.prompt}"
          </span>
        </div>
        <div className="flex items-center gap-4">
            <a 
                href={`${video.uri}&key=${apiKey}`} 
                download={`zenitsu-video-${video.id}.mp4`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-yellow-400 hover:text-white transition-colors uppercase font-bold tracking-widest flex items-center gap-2"
            >
                <i className="fa-solid fa-download"></i> Download
            </a>
            <button onClick={onClose} className="text-gray-500 hover:text-red-500 transition-colors">
            <i className="fa-solid fa-xmark text-xl"></i>
            </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 overflow-hidden">
        <div className="relative group w-full max-w-4xl shadow-[0_0_50px_rgba(250,204,21,0.1)]">
            <video 
                controls 
                autoPlay 
                loop
                className="w-full rounded-lg border border-white/10"
                src={`${video.uri}&key=${apiKey}`}
            >
                Your browser does not support the video tag.
            </video>
            <div className="absolute inset-0 ring-1 ring-yellow-400/20 rounded-lg pointer-events-none"></div>
        </div>
      </div>
    </div>
  );
};