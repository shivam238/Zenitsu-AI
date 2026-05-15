import React, { useState, useEffect } from 'react';
import { WebAppFile } from '../types';

interface CodePreviewProps {
  file: WebAppFile;
  onClose: () => void;
}

export const CodePreview: React.FC<CodePreviewProps> = ({ file, onClose }) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');

  const srcDoc = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          ${file.css}
        </style>
      </head>
      <body>
        ${file.html}
        <script>
          try {
            ${file.js}
          } catch (e) {
            console.error(e);
          }
        </script>
      </body>
    </html>
  `;

  return (
    <div className="absolute inset-0 z-40 bg-[#0a0a0a] flex flex-col animate-in slide-in-from-bottom-5 duration-300">
      <div className="h-12 border-b border-yellow-500/20 flex items-center justify-between px-4 bg-[#050505]">
        <div className="flex items-center gap-4">
          <h2 className="text-yellow-400 font-bold tracking-wider uppercase text-sm flex items-center gap-2">
            <i className="fa-solid fa-code"></i> {file.name}
          </h2>
          <div className="flex bg-[#111] rounded p-1 border border-white/10">
            <button 
              onClick={() => setActiveTab('preview')}
              className={`px-3 py-1 text-xs rounded transition-colors ${activeTab === 'preview' ? 'bg-yellow-400 text-black font-bold' : 'text-gray-400 hover:text-white'}`}
            >
              Live Preview
            </button>
            <button 
              onClick={() => setActiveTab('code')}
              className={`px-3 py-1 text-xs rounded transition-colors ${activeTab === 'code' ? 'bg-yellow-400 text-black font-bold' : 'text-gray-400 hover:text-white'}`}
            >
              Source Code
            </button>
          </div>
        </div>
        <button onClick={onClose} className="text-gray-500 hover:text-red-500 transition-colors">
          <i className="fa-solid fa-xmark text-lg"></i>
        </button>
      </div>

      <div className="flex-1 overflow-hidden relative">
        {activeTab === 'preview' ? (
          <iframe 
            srcDoc={srcDoc} 
            title="preview"
            className="w-full h-full bg-white"
            sandbox="allow-scripts"
          />
        ) : (
          <div className="w-full h-full overflow-auto p-4 bg-[#0c0c0c] font-mono text-xs">
            <div className="mb-4">
              <h3 className="text-blue-400 mb-1">// HTML</h3>
              <pre className="text-gray-300 whitespace-pre-wrap border-l-2 border-blue-400/20 pl-2">{file.html}</pre>
            </div>
            <div className="mb-4">
              <h3 className="text-pink-400 mb-1">// CSS</h3>
              <pre className="text-gray-300 whitespace-pre-wrap border-l-2 border-pink-400/20 pl-2">{file.css}</pre>
            </div>
            <div>
              <h3 className="text-yellow-400 mb-1">// JavaScript</h3>
              <pre className="text-gray-300 whitespace-pre-wrap border-l-2 border-yellow-400/20 pl-2">{file.js}</pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};