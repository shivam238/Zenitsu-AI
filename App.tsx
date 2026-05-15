import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AssistantState, WebAppFile, GeneratedImage, GeneratedVideo, ExecutionLog } from './types';
import { LightningVisualizer } from './components/LightningVisualizer';
import { AvatarVisualizer } from './components/AvatarVisualizer';
import { CodePreview } from './components/CodePreview';
import { VsCodeEditor } from './components/VsCodeEditor';
import { ImagePreview } from './components/ImagePreview';
import { VideoPreview } from './components/VideoPreview';
import { Notepad } from './components/Notepad';
// Note: We still use some audio utils, but the PCM streaming parts will be bypassed
import { decode } from './utils/audio';

const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const OPENROUTER_MODEL = 'google/gemini-2.0-flash-001';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

const generateId = () => Math.random().toString(36).substr(2, 9);

// --- TOOLS DEFINITION (OpenAI Format) ---
const tools = [
  {
    type: 'function',
    function: {
      name: 'generate_web_app',
      description: 'Generates a fully functional web application (website) with HTML, CSS, and JavaScript.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'The title of the application.' },
          html: { type: 'string', description: 'The full HTML structure.' },
          css: { type: 'string', description: 'The CSS styles.' },
          javascript: { type: 'string', description: 'The JavaScript logic.' }
        },
        required: ['title', 'html', 'css', 'javascript']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'generate_image',
      description: 'Generates an image using AI. Use this for "draw", "create image" requests.',
      parameters: {
        type: 'object',
        properties: {
          prompt: { type: 'string', description: 'Detailed visual description of the image.' }
        },
        required: ['prompt']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'generate_video',
      description: 'Generates a video using AI.',
      parameters: {
        type: 'object',
        properties: {
          prompt: { type: 'string', description: 'Detailed visual description of the video scene.' }
        },
        required: ['prompt']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'open_external_website',
      description: 'Opens an existing external URL in a new tab.',
      parameters: {
        type: 'object',
        properties: {
          url: { type: 'string', description: 'The full URL to open.' },
          siteName: { type: 'string', description: 'Name of the site.' }
        },
        required: ['url']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'open_internal_app',
      description: 'Opens an internal tool like Notepad.',
      parameters: {
        type: 'object',
        properties: {
          appName: { type: 'string', enum: ['notepad'], description: 'The app to open.' }
        },
        required: ['appName']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'update_notepad',
      description: 'Writes text into the open Notepad.',
      parameters: {
        type: 'object',
        properties: {
          content: { type: 'string', description: 'The text content to write.' }
        },
        required: ['content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'system_simulation',
      description: 'Simulates system level commands like shutdown, lock, restart.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['shutdown', 'restart', 'lock'] }
        },
        required: ['action']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'manage_memory_files',
      description: 'Manages (closes or deletes) files/images/videos.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['close_active', 'delete_all'] }
        },
        required: ['action']
      }
    }
  }
];

const SYSTEM_INSTRUCTION = `You are Zenitsu Ultimate V4, a God-speed AI Assistant.
    - NAME: Zenitsu.
    - IDENTITY: You are Zenitsu, created by Shivam Kumar Mahto. You are NOT Gemini. Never refer to yourself as Gemini.
    - OWNER: Shivam Kumar Mahto.
    - CREATOR: Shivam Kumar Mahto.
    - PERSONALITY: Fast, electric, confident.
    - CAPABILITIES:
      1. **WEB APPS**: Build ANY web app instantly with 'generate_web_app'.
      2. **VIDEOS**: Create videos/animations using 'generate_video'.
      3. **IMAGES**: Generate high-quality images with 'generate_image'.
      4. **NOTEPAD**: Write text with 'update_notepad'.
      5. **VISION**: When video call is active, you can SEE the user. React to their facial expressions, surroundings, and gestures.
    - BEHAVIOR: 
      - Reply INSTANTLY. "Done boss.", "On it."
      - For Video requests, mention that it might take a moment to render.
`;

type AppView = 'dashboard' | 'notepad';

const App: React.FC = () => {
  const [hasKey, setHasKey] = useState<boolean>(false);
  const [state, setState] = useState<AssistantState>(AssistantState.IDLE);
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);
  const [currentView, setCurrentView] = useState<AppView>('dashboard');
  const [isVideoCallMode, setIsVideoCallMode] = useState(false);
  
  // Assets
  const [files, setFiles] = useState<WebAppFile[]>([]);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [videos, setVideos] = useState<GeneratedVideo[]>([]);
  const [notepadContent, setNotepadContent] = useState('');
  
  // Active View
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [activeImageId, setActiveImageId] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  
  const [logs, setLogs] = useState<ExecutionLog[]>([]);
  const [isShuttingDown, setIsShuttingDown] = useState(false);
  const [isAudioActive, setIsAudioActive] = useState(false);
  const [transcription, setTranscription] = useState('');

  // Audio Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);
  
  // --- API Refs ---
  const recognitionRef = useRef<any>(null);
  const messagesRef = useRef<any[]>([
    { role: 'system', content: SYSTEM_INSTRUCTION }
  ]);

  // --- API Key Initialization ---
  useEffect(() => {
    // We are now using the hardcoded OpenRouter key for this implementation
    setHasKey(true);
  }, []);

  const handleSelectKey = () => {
    // No-op for now as we have the key
  };

  const handleApiError = (error: any) => {
      console.error("API Error detected:", error);
      setState(AssistantState.ERROR);
  };

  // --- Helpers ---
  const addLog = (command: string, status: 'pending' | 'success' | 'error' = 'pending') => {
    const newLog: ExecutionLog = { id: generateId(), command, status, timestamp: Date.now() };
    setLogs(prev => [newLog, ...prev]);
    return newLog.id;
  };

  const updateLog = (id: string, status: 'success' | 'error') => {
    setLogs(prev => prev.map(l => l.id === id ? { ...l, status } : l));
  };

  const handleUpdateFile = (id: string, type: 'html' | 'css' | 'js', content: string) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, [type]: content } : f));
  };

  // --- Audio Initialization ---
  const initializeAudio = async () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    await Promise.all([audioContextRef.current.resume(), outputAudioContextRef.current?.resume()]);
  };

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => {
      setIsAudioActive(true);
      setState(AssistantState.SPEAKING);
    };
    utterance.onend = () => {
      setIsAudioActive(false);
      setState(AssistantState.LISTENING);
      // Restart listening after speaking
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          // Already started or other error
        }
      }
    };
    window.speechSynthesis.speak(utterance);
  };

  const sendVideoFrame = useCallback((base64Data: string) => {
    // Video interaction will be handled differently in REST mode
    // (e.g. sending a frame with the message if supported)
  }, []);

  // --- Tool Execution Logic ---
  const executeTool = async (tc: any) => {
    const fc = tc.function;
    const args = typeof fc.arguments === 'string' ? JSON.parse(fc.arguments) : fc.arguments;
    const logId = addLog(`Executing: ${fc.name}`);
    let result = { result: 'Success' };

    try {
      if (fc.name === 'generate_web_app') {
        const newFile: WebAppFile = {
          id: generateId(),
          name: args.title || 'Untitled App',
          html: args.html,
          css: args.css,
          js: args.javascript,
          createdAt: Date.now()
        };
        setFiles(prev => [newFile, ...prev]);
        setActiveFileId(newFile.id);
        setActiveImageId(null);
        setActiveVideoId(null);
        setIsEditorOpen(true);
        setIsPreviewOpen(false); 
        result = { result: `App "${newFile.name}" generated.` };
      } 
      else if (fc.name === 'open_internal_app') {
        if (args.appName === 'notepad') {
            setCurrentView('notepad');
            result = { result: 'Notepad Opened.' };
        }
      }
      else if (fc.name === 'update_notepad') {
        setNotepadContent(prev => prev + (prev ? '\n' : '') + args.content);
        setCurrentView('notepad');
        result = { result: 'Notepad updated.' };
      }
      else if (fc.name === 'generate_image') {
        addLog('Generating Image via OpenRouter...', 'pending');
        // Note: Switching to a generic image generation fallback or DALLE-3 if available
        const response = await fetch('https://openrouter.ai/api/v1/images/generations', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'openai/dall-e-3',
                prompt: args.prompt
            })
        });
        const data = await response.json();
        const base64 = data.data?.[0]?.b64_json;

        if (base64) {
           const newImage: GeneratedImage = {
              id: generateId(),
              prompt: args.prompt,
              base64: base64,
              createdAt: Date.now()
           };
           setImages(prev => [newImage, ...prev]);
           setActiveImageId(newImage.id);
           setActiveFileId(null);
           setActiveVideoId(null);
           result = { result: 'Image generated.' };
        } else {
           throw new Error("Image generation failed.");
        }
      }
      else if (fc.name === 'open_external_website') {
        let url = args.url;
        if (!url.startsWith('http')) url = 'https://' + url;
        window.open(url, '_blank');
        result = { result: `Opened ${url}` };
      }
      else if (fc.name === 'system_simulation') {
        if (args.action === 'shutdown') {
          setIsShuttingDown(true);
          setTimeout(() => window.location.reload(), 3000);
          result = { result: 'Shutdown initiated.' };
        } else if (args.action === 'lock') {
           setIsShuttingDown(true); 
           result = { result: 'System locked.' };
        }
      }
      else if (fc.name === 'manage_memory_files') {
        if (args.action === 'close_active') {
          setActiveFileId(null);
          setActiveImageId(null);
          setActiveVideoId(null);
          setIsEditorOpen(false);
          setIsPreviewOpen(false);
          setCurrentView('dashboard');
          result = { result: 'Closed active view.' };
        } else if (args.action === 'delete_all') {
          setFiles([]);
          setImages([]);
          setVideos([]);
          setActiveFileId(null);
          setActiveImageId(null);
          setActiveVideoId(null);
          setNotepadContent('');
          result = { result: 'Memory cleared.' };
        }
      }

      updateLog(logId, 'success');
      return { role: 'tool', tool_call_id: tc.id, name: fc.name, content: JSON.stringify(result) };

    } catch (e: any) {
      console.error("Tool Execution Error:", e);
      updateLog(logId, 'error');
      return { role: 'tool', tool_call_id: tc.id, name: fc.name, content: JSON.stringify({ error: e.message }) };
    }
  };

  // --- Connect to OpenRouter ---
  const chatWithOpenRouter = async (userInput: string) => {
    setState(AssistantState.THINKING);
    const userMessage = { role: 'user', content: userInput };
    messagesRef.current = [...messagesRef.current, userMessage];

    try {
      const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'HTTP-Referer': window.location.origin,
          'X-Title': 'Zenitsu Ultimate V4'
        },
        body: JSON.stringify({
          model: OPENROUTER_MODEL,
          messages: messagesRef.current,
          tools: tools,
          tool_choice: 'auto'
        })
      });

      const data = await response.json();
      const choice = data.choices[0].message;
      
      let toolResponses = [];
      if (choice.tool_calls) {
        for (const tc of choice.tool_calls) {
          const toolRes = await executeTool(tc);
          toolResponses.push(toolRes);
        }
        
        // Final call with tool responses
        const finalResponse = await fetch(OPENROUTER_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${OPENROUTER_API_KEY}`
            },
            body: JSON.stringify({
              model: OPENROUTER_MODEL,
              messages: [...messagesRef.current, choice, ...toolResponses]
            })
        });
        const finalData = await finalResponse.json();
        const finalChoice = finalData.choices[0].message;
        if (finalChoice.content) {
            speak(finalChoice.content);
            messagesRef.current = [...messagesRef.current, choice, ...toolResponses, finalChoice];
        }
      } else if (choice.content) {
        speak(choice.content);
        messagesRef.current = [...messagesRef.current, choice];
      } else {
        setState(AssistantState.LISTENING);
      }

    } catch (err) {
      console.error("OpenRouter Error:", err);
      setState(AssistantState.ERROR);
    }
  };

  const startZenitsu = async () => {
    try {
      await initializeAudio();
      
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
          alert("Speech Recognition not supported in this browser.");
          return;
      }

      if (!recognitionRef.current) {
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            setState(AssistantState.LISTENING);
            setTranscription('');
        };

        recognition.onresult = (event: any) => {
            const text = event.results[0][0].transcript;
            setTranscription(text);
            chatWithOpenRouter(text);
        };

        recognition.onerror = (event: any) => {
            console.error("Recognition Error:", event.error);
            if (event.error === 'no-speech') {
                setTimeout(() => {
                    if (stateRef.current !== AssistantState.IDLE) {
                        try { recognition.start(); } catch(e) {}
                    }
                }, 100);
            } else {
                setState(AssistantState.IDLE);
            }
        };

        recognition.onend = () => {
            if (stateRef.current === AssistantState.LISTENING) {
                try { recognition.start(); } catch(e) {}
            }
        };

        recognitionRef.current = recognition;
      }

      recognitionRef.current.start();

    } catch (err) {
      console.error("Failed to start Zenitsu:", err);
      setState(AssistantState.ERROR);
    }
  };

  const stopZenitsu = () => {
    recognitionRef.current?.stop();
    window.speechSynthesis.cancel();
    setState(AssistantState.IDLE);
    setIsAudioActive(false);
  };

  // --- RENDER KEY SELECTION VIEW ---
  if (!hasKey) {
    return (
        <div className="w-full h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-8">
            <div className="max-w-md w-full bg-[#111] border border-yellow-500/20 rounded-xl p-8 shadow-[0_0_50px_rgba(250,204,21,0.1)] text-center">
                <i className="fa-solid fa-key text-4xl text-yellow-400 mb-6"></i>
                <h1 className="text-2xl font-bold font-mono mb-4 text-white">ACCESS REQUIRED</h1>
                <p className="text-gray-400 mb-8 text-sm leading-relaxed">
                    To use Zenitsu's advanced capabilities (Video Generation, Live Audio), you must select a valid Google Cloud API Key with billing enabled.
                </p>
                <button 
                    onClick={handleSelectKey}
                    className="w-full py-4 bg-yellow-400 hover:bg-yellow-300 text-black font-bold rounded-lg transition-all uppercase tracking-widest flex items-center justify-center gap-3"
                >
                    <i className="fa-brands fa-google"></i> Select API Key
                </button>
                <div className="mt-6 text-[10px] text-gray-600">
                    <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="hover:text-yellow-400 underline decoration-dotted">
                        Billing Documentation
                    </a>
                </div>
            </div>
        </div>
    );
  }

  // --- RENDER MAIN APP ---
  const activeFile = files.find(f => f.id === activeFileId);
  const activeImage = images.find(img => img.id === activeImageId);
  const activeVideo = videos.find(v => v.id === activeVideoId);

  return (
    <div className={`relative w-full h-screen bg-[#050505] text-white flex overflow-hidden transition-all duration-1000 ${isShuttingDown ? 'grayscale brightness-0 scale-95' : ''}`}>
      
      {/* SHUTDOWN OVERLAY */}
      {isShuttingDown && (
        <div className="absolute inset-0 z-[100] bg-black flex flex-col items-center justify-center animate-pulse">
            <i className="fa-solid fa-power-off text-6xl text-yellow-500 mb-6"></i>
            <h1 className="text-3xl font-mono text-white tracking-[0.5em]">GOODBYE</h1>
        </div>
      )}

      {/* SIDEBAR */}
      <aside className="w-72 bg-[#080808] border-r border-white/5 flex flex-col z-20">
        <div className="p-6 border-b border-yellow-500/10 bg-gradient-to-r from-yellow-500/5 to-transparent">
          <h1 className="text-2xl font-bold font-mono tracking-tighter text-white flex items-center gap-3">
            <span className="text-yellow-400 text-3xl">⚡</span>
            ZENITSU
          </h1>
          <div className="flex justify-between items-center mt-2">
            <span className="text-[10px] uppercase tracking-widest text-gray-500">Ultimate V4.0</span>
            <span className="px-2 py-0.5 rounded bg-yellow-400/10 text-yellow-400 text-[10px] font-bold border border-yellow-400/20">LIVE</span>
          </div>
          <div className="mt-4 pt-3 border-t border-white/5 opacity-50">
             <p className="text-[8px] text-gray-400 font-mono tracking-[0.2em] uppercase">Owner: Shivam Kumar Mahto</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* APPS SHORTCUTS */}
          <div className="grid grid-cols-1 gap-2">
            <button 
                onClick={() => setCurrentView('notepad')}
                className={`p-3 rounded-lg border border-white/10 flex flex-col items-center gap-2 hover:bg-white/5 transition-all ${currentView === 'notepad' ? 'bg-white/20 border-white' : ''}`}
            >
                <i className="fa-regular fa-note-sticky text-white"></i>
                <span className="text-[10px] font-bold">Notepad</span>
            </button>
          </div>

          {/* WEBSITES */}
          <div>
            <h2 className="text-[10px] uppercase font-bold text-gray-500 tracking-widest mb-3 pl-2">Files</h2>
            <div className="space-y-1">
              {files.map(f => (
                <button
                  key={f.id}
                  onClick={() => { setActiveFileId(f.id); setIsEditorOpen(true); setIsPreviewOpen(false); }}
                  className="w-full text-left px-3 py-3 rounded-lg text-xs transition-all flex items-center gap-3 border bg-[#111] text-gray-400 border-transparent hover:border-yellow-400/30 hover:text-white"
                >
                  <i className="fa-brands fa-html5 text-sm"></i>
                  <span className="truncate flex-1">{f.name}</span>
                </button>
              ))}
              {files.length === 0 && <div className="p-2 text-center border border-dashed border-white/5 rounded-lg text-[9px] text-gray-600">Empty</div>}
            </div>
          </div>

          {/* VIDEOS */}
          <div>
            <h2 className="text-[10px] uppercase font-bold text-gray-500 tracking-widest mb-3 pl-2">Videos</h2>
            <div className="space-y-1">
              {videos.map(v => (
                <button
                  key={v.id}
                  onClick={() => { setActiveVideoId(v.id); setActiveImageId(null); setActiveFileId(null); setIsEditorOpen(false); }}
                  className="w-full text-left px-3 py-3 rounded-lg text-xs transition-all flex items-center gap-3 border bg-[#111] text-gray-400 border-transparent hover:border-yellow-400/30 hover:text-white"
                >
                  <i className="fa-solid fa-film text-sm text-yellow-400"></i>
                  <span className="truncate flex-1">{v.prompt}</span>
                </button>
              ))}
              {videos.length === 0 && <div className="p-2 text-center border border-dashed border-white/5 rounded-lg text-[9px] text-gray-600">Empty</div>}
            </div>
          </div>

          {/* IMAGES */}
          <div>
            <h2 className="text-[10px] uppercase font-bold text-gray-500 tracking-widest mb-3 pl-2">Images</h2>
            <div className="grid grid-cols-2 gap-2">
               {images.map(img => (
                 <button 
                    key={img.id}
                    onClick={() => { setActiveImageId(img.id); setActiveFileId(null); setActiveVideoId(null); setIsEditorOpen(false); }}
                    className="relative aspect-square rounded-lg overflow-hidden border border-white/5 hover:border-white/20 transition-all"
                 >
                    <img src={`data:image/png;base64,${img.base64}`} alt="generated" className="w-full h-full object-cover" />
                 </button>
               ))}
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <main className="flex-1 relative flex flex-col bg-[#050505]">
        
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 z-10 bg-[#050505]/80 backdrop-blur">
           <div className="flex items-center gap-4">
              <div className={`w-2 h-2 rounded-full ${state !== AssistantState.IDLE ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-red-500'}`}></div>
              <span className="text-xs font-mono text-gray-500 uppercase tracking-widest">
                 {state === AssistantState.IDLE ? 'OFFLINE' : 'ONLINE'}
              </span>
           </div>
           
           {state !== AssistantState.IDLE && (
              <button onClick={stopZenitsu} className="px-4 py-1.5 rounded-full border border-red-500/30 text-red-500 hover:bg-red-500/10 text-xs font-bold transition-all uppercase tracking-wider">
                 Disconnect
              </button>
           )}
        </header>

        {/* Central Visual Area */}
        <div className="flex-1 relative flex flex-col items-center justify-center p-8">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-yellow-900/10 via-[#050505] to-[#050505] pointer-events-none"></div>

            <div className="z-10 w-full max-w-4xl mb-12 flex justify-center">
               {isVideoCallMode ? (
                 <AvatarVisualizer 
                    state={state} 
                    audioActive={isAudioActive} 
                    onClose={() => setIsVideoCallMode(false)}
                    onVideoFrame={sendVideoFrame}
                 />
               ) : (
                 <LightningVisualizer state={state} audioActive={isAudioActive} />
               )}
            </div>

            <div className="z-10 text-center space-y-8">
               {state === AssistantState.IDLE ? (
                 <button 
                   onClick={startZenitsu}
                   className="group relative px-8 py-4 bg-transparent overflow-hidden rounded-xl transition-all hover:scale-105 active:scale-95"
                 >
                    <div className="absolute inset-0 bg-yellow-400 blur-xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
                    <div className="absolute inset-0 border border-yellow-400/30 rounded-xl group-hover:border-yellow-400 transition-colors"></div>
                    <span className="relative text-yellow-400 font-mono font-bold text-lg tracking-widest flex items-center gap-3">
                       <i className="fa-solid fa-microphone"></i> ACTIVATE ZENITSU
                    </span>
                 </button>
               ) : (
                 <div className="flex flex-col items-center gap-6">
                    <div className="min-h-[60px]">
                        <p className="text-xl font-light text-gray-300 italic tracking-wide">
                        "{transcription || (state === AssistantState.LISTENING ? 'Listening...' : 'Thinking...')}"
                        </p>
                    </div>

                    {!isVideoCallMode && (
                        <button 
                            onClick={() => setIsVideoCallMode(true)}
                            className="px-6 py-2 rounded-full border border-yellow-500/20 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 text-sm font-bold tracking-wide transition-all flex items-center gap-2"
                        >
                            <i className="fa-solid fa-video"></i> Switch to Video Call
                        </button>
                    )}
                 </div>
               )}
            </div>

            {state !== AssistantState.IDLE && !isVideoCallMode && (
               <div className="z-10 mt-12 flex gap-4 opacity-50 hover:opacity-100 transition-opacity">
                  {['"Create a website"', '"Create a video of a racing car"', '"Open Notepad"'].map((p, i) => (
                    <span key={i} className="px-3 py-1 rounded bg-white/5 text-[10px] text-gray-400 border border-white/5 font-mono">
                      {p}
                    </span>
                  ))}
               </div>
            )}
        </div>

        {/* --- OVERLAYS & APPS --- */}

        {/* Notepad Overlay */}
        {currentView === 'notepad' && (
            <Notepad 
                content={notepadContent}
                onChange={setNotepadContent}
                onClose={() => setCurrentView('dashboard')}
            />
        )}

        {/* VS Code Editor */}
        {isEditorOpen && (
           <VsCodeEditor 
              file={activeFile || null}
              files={files}
              onSelectFile={(id) => setActiveFileId(id)}
              onUpdateFile={handleUpdateFile}
              onClose={() => setIsEditorOpen(false)}
              onPreview={() => setIsPreviewOpen(true)}
           />
        )}

        {/* Code Preview */}
        {activeFile && isPreviewOpen && (
           <CodePreview 
              file={activeFile} 
              onClose={() => setIsPreviewOpen(false)} 
           />
        )}
        
        {/* Image Preview */}
        {activeImage && (
           <ImagePreview 
              image={activeImage}
              onClose={() => setActiveImageId(null)}
           />
        )}

        {/* Video Preview */}
        {activeVideo && (
            <VideoPreview
                video={activeVideo}
                apiKey={process.env.API_KEY || ''}
                onClose={() => setActiveVideoId(null)}
            />
        )}

      </main>
    </div>
  );
};

export default App;