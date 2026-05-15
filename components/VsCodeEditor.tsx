import React, { useState, useRef } from 'react';
import { WebAppFile } from '../types';

interface VsCodeEditorProps {
  file: WebAppFile | null;
  files: WebAppFile[];
  onSelectFile: (id: string) => void;
  onUpdateFile: (id: string, type: 'html' | 'css' | 'js', content: string) => void;
  onClose: () => void;
  onPreview: () => void;
}

export const VsCodeEditor: React.FC<VsCodeEditorProps> = ({ file, files, onSelectFile, onUpdateFile, onClose, onPreview }) => {
  const [activeTab, setActiveTab] = useState<'html' | 'css' | 'js'>('html');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  const getCode = () => {
    if (!file) return '// No file selected. Ask Zenitsu to create one.';
    if (activeTab === 'html') return file.html;
    if (activeTab === 'css') return file.css;
    return file.js;
  };

  const code = getCode();
  const lines = code.split('\n');
  const lineCount = Math.max(lines.length, 30);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (file) {
      onUpdateFile(file.id, activeTab, e.target.value);
    }
  };

  const handleScroll = () => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-[#1e1e1e] text-[#cccccc] font-mono text-sm animate-in zoom-in-95 duration-200">
      {/* Title Bar */}
      <div className="h-8 bg-[#3c3c3c] flex items-center justify-between px-3 select-none">
        <div className="flex items-center gap-2">
           <img src="https://upload.wikimedia.org/wikipedia/commons/9/9a/Visual_Studio_Code_1.35_icon.svg" className="w-4 h-4" alt="vscode" />
           <span className="text-xs text-white/80">Zenitsu Code - {file ? file.name : 'Untitled'}</span>
        </div>
        <div className="flex gap-3 items-center">
            {file && (
                <button 
                  onClick={onPreview}
                  className="text-green-500 hover:text-green-400 text-xs flex items-center gap-1 transition-colors mr-2"
                  title="Run Code"
                >
                    <i className="fa-solid fa-play"></i> Run
                </button>
            )}
            <div className="w-3 h-3 rounded-full bg-yellow-500 hover:bg-yellow-400 cursor-pointer"></div>
            <div className="w-3 h-3 rounded-full bg-green-500 hover:bg-green-400 cursor-pointer"></div>
            <button onClick={onClose} className="w-3 h-3 rounded-full bg-red-500 hover:bg-red-400 cursor-pointer flex items-center justify-center"></button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Activity Bar */}
        <div className="w-12 bg-[#333333] flex flex-col items-center py-4 gap-6 border-r border-black/20">
            <i className="fa-regular fa-file text-white/90 text-xl cursor-pointer"></i>
            <i className="fa-solid fa-magnifying-glass text-white/40 text-xl cursor-pointer hover:text-white"></i>
            <i className="fa-solid fa-code-branch text-white/40 text-xl cursor-pointer hover:text-white"></i>
            <i className="fa-solid fa-bug text-white/40 text-xl cursor-pointer hover:text-white"></i>
            <div className="mt-auto mb-2">
                <i className="fa-solid fa-gear text-white/40 text-xl cursor-pointer hover:text-white"></i>
            </div>
        </div>

        {/* Sidebar */}
        <div className="w-48 bg-[#252526] flex flex-col border-r border-black/20">
            <div className="h-8 flex items-center px-4 text-xs font-bold text-white/60 uppercase tracking-wider">Explorer</div>
            <div className="mt-2">
                <div className="px-2 py-1 text-xs font-bold flex items-center gap-1 text-blue-400 cursor-pointer">
                    <i className="fa-solid fa-angle-down"></i> WORKSPACE
                </div>
                {files.map(f => (
                    <div 
                        key={f.id} 
                        onClick={() => onSelectFile(f.id)}
                        className={`px-4 py-1 text-xs flex items-center gap-2 cursor-pointer hover:bg-[#2a2d2e] ${file?.id === f.id ? 'bg-[#37373d] text-white' : 'text-white/70'}`}
                    >
                        <i className="fa-brands fa-html5 text-orange-500"></i> {f.name}
                    </div>
                ))}
                 {files.length === 0 && <div className="px-4 text-xs text-gray-500 italic">Empty</div>}
            </div>
        </div>

        {/* Editor Area */}
        <div className="flex-1 flex flex-col bg-[#1e1e1e]">
            {/* Tabs */}
            <div className="h-9 bg-[#252526] flex overflow-x-auto">
                <button 
                    onClick={() => setActiveTab('html')}
                    className={`px-4 flex items-center gap-2 text-xs border-r border-black/20 ${activeTab === 'html' ? 'bg-[#1e1e1e] text-white border-t-2 border-t-blue-500' : 'text-white/50 hover:bg-[#2d2d2d]'}`}
                >
                    <i className="fa-brands fa-html5 text-orange-500"></i> index.html
                </button>
                <button 
                    onClick={() => setActiveTab('css')}
                    className={`px-4 flex items-center gap-2 text-xs border-r border-black/20 ${activeTab === 'css' ? 'bg-[#1e1e1e] text-white border-t-2 border-t-blue-500' : 'text-white/50 hover:bg-[#2d2d2d]'}`}
                >
                    <i className="fa-brands fa-css3-alt text-blue-500"></i> style.css
                </button>
                <button 
                    onClick={() => setActiveTab('js')}
                    className={`px-4 flex items-center gap-2 text-xs border-r border-black/20 ${activeTab === 'js' ? 'bg-[#1e1e1e] text-white border-t-2 border-t-blue-500' : 'text-white/50 hover:bg-[#2d2d2d]'}`}
                >
                    <i className="fa-brands fa-js text-yellow-400"></i> script.js
                </button>
            </div>

            {/* Code View */}
            <div className="flex-1 relative overflow-hidden flex">
                <div 
                    ref={lineNumbersRef}
                    className="w-12 bg-[#1e1e1e] text-[#858585] text-right pr-3 pt-4 text-sm leading-6 select-none border-r border-white/5 overflow-hidden font-mono"
                >
                    {Array.from({length: lineCount}).map((_, i) => <div key={i}>{i+1}</div>)}
                </div>
                <textarea 
                    ref={textareaRef}
                    className="flex-1 h-full bg-[#1e1e1e] text-[#d4d4d4] p-4 font-mono text-sm resize-none outline-none leading-6 whitespace-pre"
                    value={code}
                    onChange={handleChange}
                    onScroll={handleScroll}
                    spellCheck={false}
                    autoFocus
                />
            </div>
            
            {/* Bottom Panel (Terminal) */}
            <div className="h-32 bg-[#1e1e1e] border-t border-white/10 flex flex-col">
                 <div className="flex px-4 py-1 gap-6 text-xs text-white/60 border-b border-white/5 uppercase">
                    <span className="hover:text-white cursor-pointer border-b border-white/60 text-white">Terminal</span>
                    <span className="hover:text-white cursor-pointer">Output</span>
                    <span className="hover:text-white cursor-pointer">Debug Console</span>
                 </div>
                 <div className="p-2 font-mono text-xs text-white/80 overflow-y-auto">
                    <div className="text-green-500">➜  zenitsu-workspace git:(main) <span className="text-white">node server.js</span></div>
                    <div className="text-white/60 mt-1">[System] Watching for file changes...</div>
                    <div className="text-blue-400 mt-1">[Zenitsu] {file ? `Loaded ${file.name}` : 'Waiting...'}</div>
                    <div className="text-gray-500 mt-1">Ready for input. Click 'Run' to deploy.</div>
                 </div>
            </div>
        </div>
      </div>
      
      {/* Status Bar */}
      <div className="h-6 bg-[#007acc] flex items-center justify-between px-3 text-xs text-white select-none">
         <div className="flex gap-4">
            <span className="flex items-center gap-1"><i className="fa-solid fa-code-branch text-[10px]"></i> main</span>
            <span className="flex items-center gap-1"><i className="fa-regular fa-circle-xmark text-[10px]"></i> 0</span>
            <span className="flex items-center gap-1"><i className="fa-solid fa-triangle-exclamation text-[10px]"></i> 0</span>
         </div>
         <div className="flex gap-4">
            <span>Ln {lines.length}, Col {code.length}</span>
            <span>UTF-8</span>
            <span>JavaScript</span>
            <span className="flex items-center gap-2 ml-2 hover:bg-white/20 px-1 rounded cursor-pointer">
                <i className="fa-regular fa-bell"></i>
            </span>
         </div>
      </div>
    </div>
  );
};