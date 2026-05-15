import React, { useState, useRef, useEffect } from 'react';
import { AssistantState } from '../types';

interface AvatarVisualizerProps {
  state: AssistantState;
  audioActive: boolean;
  onClose: () => void;
  onVideoFrame?: (base64Data: string) => void;
}

// Helper to proxy images to avoid CORS/Hotlink 403 errors
const toProxy = (url: string) => `https://wsrv.nl/?url=${encodeURIComponent(url)}&output=webp&q=80`;

// Curated high-quality frames for "Animation" using Proxy
const IDLE_FRAMES = [
    toProxy("https://static.wikia.nocookie.net/kimetsu-no-yaiba/images/8/81/Zenitsu_Anime.png"),
    toProxy("https://static1.cbrimages.com/wordpress/wp-content/uploads/2019/10/Zenitsu-Thunder-Breathing-Demon-Slayer.jpg"),
    toProxy("https://static1.srcdn.com/wordpress/wp-content/uploads/2021/07/Zenitsu-sleeping.jpg"),
    toProxy("https://i.pinimg.com/originals/16/06/c9/1606c9f6567232321484255140552554.gif"), // GIF support via proxy
    toProxy("https://w0.peakpx.com/wallpaper/479/378/HD-wallpaper-zenitsu-agatsuma-kimetsu-no-yaiba-lightning-demon-slayer.jpg")
];

const ACTION_FRAMES = [
    toProxy("https://beebom.com/wp-content/uploads/2023/04/Demon-Slayer-Thunder-Breathing-Techniques-explained.jpg"),
    toProxy("https://images5.alphacoders.com/132/1329241.jpeg"),
    toProxy("https://wallpapers.com/images/hd/zenitsu-agatsuma-4k-lightning-strike-h898516104951616.jpg"),
    toProxy("https://c4.wallpaperflare.com/wallpaper/582/38/546/kimetsu-no-yaiba-zenitsu-agatsuma-lightning-sword-weapon-hd-wallpaper-preview.jpg"),
    toProxy("https://images.wallpapersden.com/image/download/zenitsu-agatsuma-demon-slayer_bmdnam6UmZqaraWkpJRmbmdlrWZlbWU.jpg")
];

export const AvatarVisualizer: React.FC<AvatarVisualizerProps> = ({ state, audioActive, onClose, onVideoFrame }) => {
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [activeFrames, setActiveFrames] = useState<string[]>(IDLE_FRAMES);
  const [cameraError, setCameraError] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  
  // Webcam Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Preload images to prevent flickering
  useEffect(() => {
    const allImages = [...IDLE_FRAMES, ...ACTION_FRAMES];
    allImages.forEach(src => {
        const img = new Image();
        img.src = src;
    });
  }, []);

  // Update active frames based on state
  useEffect(() => {
    let frames = (state === AssistantState.SPEAKING || state === AssistantState.THINKING) 
        ? ACTION_FRAMES 
        : IDLE_FRAMES;
    
    // Filter out failed images
    const validFrames = frames.filter(f => !failedImages.has(f));
    
    // If all failed, keep original so we at least try or show alt
    const finalFrames = validFrames.length > 0 ? validFrames : frames;
    setActiveFrames(finalFrames);
    setCurrentFrameIndex(0);
  }, [state, failedImages]);

  // Animation Loop (The "Video" Feel)
  useEffect(() => {
    // Faster frame rate for action, slower for idle
    const speed = (state === AssistantState.SPEAKING) ? 150 : 800;
    
    const interval = setInterval(() => {
        if (activeFrames.length > 0) {
            setCurrentFrameIndex(prev => (prev + 1) % activeFrames.length);
        }
    }, speed);

    return () => clearInterval(interval);
  }, [activeFrames, state]);

  // Handle Image Load Error
  const handleImageError = () => {
    const badSrc = activeFrames[currentFrameIndex];
    // console.warn("Frame failed to load:", badSrc); 
    setFailedImages(prev => {
        const newSet = new Set(prev);
        newSet.add(badSrc);
        return newSet;
    });
  };

  // Initialize Camera
  useEffect(() => {
    let stream: MediaStream | null = null;
    let intervalId: any = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: 320, 
                height: 240,
                facingMode: "user" 
            } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        setCameraError(false);

        if (onVideoFrame) {
            intervalId = setInterval(() => {
                if (videoRef.current && canvasRef.current) {
                    const ctx = canvasRef.current.getContext('2d');
                    if (ctx && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
                        ctx.drawImage(videoRef.current, 0, 0, 320, 240);
                        const base64 = canvasRef.current.toDataURL('image/jpeg', 0.6).split(',')[1];
                        onVideoFrame(base64);
                    }
                }
            }, 500);
        }

      } catch (err) {
        console.error("Camera access denied", err);
        setCameraError(true);
      }
    };

    startCamera();

    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
      if (intervalId) clearInterval(intervalId);
    };
  }, [onVideoFrame]);

  // Dynamic Class for "Shake" effect during frame swaps
  const getAnimationClass = () => {
     if (state === AssistantState.SPEAKING) return "animate-electric-shake";
     return "animate-gentle-breathe";
  };

  const currentSrc = activeFrames[currentFrameIndex];

  return (
    <div className="relative w-full h-[600px] max-h-[80vh] bg-[#1a1a1a] rounded-2xl overflow-hidden border border-yellow-500/30 shadow-[0_0_30px_rgba(250,204,21,0.1)] flex flex-col animate-in zoom-in-95 duration-300">
      
      {/* Hidden Canvas for processing frames */}
      <canvas ref={canvasRef} width="320" height="240" className="hidden" />

      {/* CSS for Animations */}
      <style>{`
        @keyframes electric-shake {
          0% { transform: translate(1px, 1px) scale(1.05); filter: contrast(1.2) brightness(1.1); }
          10% { transform: translate(-1px, -2px) scale(1.05); }
          20% { transform: translate(-3px, 0px) scale(1.05); filter: contrast(1.4) brightness(1.3) hue-rotate(-10deg); }
          30% { transform: translate(3px, 2px) scale(1.05); }
          40% { transform: translate(1px, -1px) scale(1.05); }
          50% { transform: translate(-1px, 2px) scale(1.05); filter: contrast(1.2) brightness(1.1); }
          60% { transform: translate(-3px, 1px) scale(1.05); }
          70% { transform: translate(3px, 1px) scale(1.05); }
          80% { transform: translate(-1px, -1px) scale(1.05); }
          90% { transform: translate(1px, 2px) scale(1.05); }
          100% { transform: translate(1px, -2px) scale(1.05); }
        }
        @keyframes gentle-breathe {
          0%, 100% { transform: scale(1.02); filter: brightness(1); }
          50% { transform: scale(1.05); filter: brightness(1.1); }
        }
        
        .animate-electric-shake { animation: electric-shake 0.2s infinite; }
        .animate-gentle-breathe { animation: gentle-breathe 4s infinite ease-in-out; }
        
        .mask-gradient {
            -webkit-mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
            mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
        }
      `}</style>

      {/* Video Feed Header */}
      <div className="absolute top-0 left-0 right-0 p-4 z-20 flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent h-24">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center border border-yellow-500/50">
            <i className="fa-solid fa-bolt text-yellow-400 text-xs"></i>
          </div>
          <div>
            <h3 className="text-white font-bold text-sm tracking-wide font-mono">ZENITSU AGATSUMA</h3>
            <p className="text-[10px] text-yellow-400 uppercase tracking-widest font-mono">
              {state === AssistantState.IDLE ? 'Thunder Breathing: First Form' : state}
            </p>
          </div>
        </div>
        <div className="px-3 py-1 bg-red-500/20 border border-red-500/50 rounded text-[10px] text-red-400 font-mono flex items-center gap-2 animate-pulse">
          <div className="w-2 h-2 bg-red-500 rounded-full"></div> LIVE
        </div>
      </div>

      {/* Main Avatar Area */}
      <div className="flex-1 relative flex items-center justify-center bg-gray-900 overflow-hidden">
        {/* Background Effect */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#222_0%,_#000_100%)]"></div>
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #facc15 1px, transparent 1px)', backgroundSize: '30px 30px' }}></div>

        {/* The Avatar Sequencer */}
        <div className="relative z-10 w-full h-full flex items-center justify-center">
            {/* Glow behind avatar */}
            <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full blur-[80px] transition-all duration-300 opacity-60
                ${state === AssistantState.SPEAKING ? 'bg-yellow-500 opacity-80' : 'bg-yellow-600/40'}
                ${state === AssistantState.THINKING ? 'bg-blue-500' : ''}
            `}></div>

            {/* Render Current Frame */}
            {currentSrc ? (
                 <img 
                 key={currentSrc} 
                 src={currentSrc}
                 onError={handleImageError}
                 alt="Zenitsu Frame"
                 className={`h-full w-full object-cover mask-gradient transition-none ${getAnimationClass()}`}
               />
            ) : (
                // Fallback if all images fail
                <div className="flex flex-col items-center justify-center opacity-50 animate-pulse">
                    <i className="fa-solid fa-bolt text-9xl text-yellow-500/50"></i>
                    <p className="text-yellow-500/50 font-mono text-sm mt-4">VISUAL LINK UNSTABLE</p>
                </div>
            )}
           
            
            {/* Audio Wave Visualization */}
            {audioActive && (
                 <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex gap-1.5 h-20 items-end z-20">
                    {[...Array(15)].map((_, i) => (
                        <div 
                            key={i} 
                            className="w-1.5 bg-yellow-400 rounded-full shadow-[0_0_20px_rgba(250,204,21,0.8)]"
                            style={{ 
                                height: `${10 + Math.random() * 90}%`,
                                transition: 'height 0.05s ease'
                            }}
                        ></div>
                    ))}
                 </div>
            )}
        </div>

        {/* User Webcam Feed (PIP) */}
        <div className="absolute bottom-24 right-6 w-40 h-56 bg-black border-2 border-yellow-500/30 rounded-lg shadow-xl overflow-hidden z-20 group">
             {!cameraError ? (
                 <video 
                    ref={videoRef}
                    autoPlay 
                    muted 
                    playsInline
                    onLoadedMetadata={() => videoRef.current?.play().catch(console.error)}
                    className="w-full h-full object-cover transform scale-x-[-1]"
                 />
             ) : (
                 <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 text-gray-500 p-2 text-center">
                     <i className="fa-solid fa-video-slash mb-2"></i>
                     <span className="text-[10px]">Camera Blocked</span>
                 </div>
             )}
             
             <div className="absolute top-2 right-2 w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_5px_#22c55e]"></div>
             <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                <p className="text-[10px] text-yellow-500 font-bold uppercase tracking-wider text-center">YOU</p>
             </div>
             
             <div className="absolute inset-0 bg-yellow-400/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" style={{ backgroundImage: 'linear-gradient(to bottom, transparent 50%, rgba(250,204,21,0.1) 50%)', backgroundSize: '100% 4px' }}></div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="h-20 bg-[#111] border-t border-white/10 flex items-center justify-center gap-6 z-30">
        <button className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all">
          <i className="fa-solid fa-microphone-slash"></i>
        </button>
        <button className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all">
           <i className="fa-solid fa-video"></i>
        </button>
        <button 
            onClick={onClose}
            className="w-14 h-14 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center text-white shadow-lg shadow-red-500/30 transition-all hover:scale-105"
        >
          <i className="fa-solid fa-phone-slash text-xl"></i>
        </button>
        <button className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all">
           <i className="fa-solid fa-bolt text-yellow-400"></i>
        </button>
      </div>
    </div>
  );
};