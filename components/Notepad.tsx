import React from 'react';

interface NotepadProps {
  content: string;
  onChange: (text: string) => void;
  onClose: () => void;
}

export const Notepad: React.FC<NotepadProps> = ({ content, onChange, onClose }) => {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in zoom-in-95 duration-200">
      <div className="w-[800px] h-[500px] bg-white text-black shadow-2xl rounded-lg overflow-hidden flex flex-col border border-gray-300">
        {/* Title Bar */}
        <div className="h-8 bg-white border-b border-gray-200 flex items-center justify-between px-2 select-none">
            <div className="flex items-center gap-2">
                <img src="https://upload.wikimedia.org/wikipedia/commons/2/22/Notepad_icon.svg" className="w-4 h-4" alt="notepad" />
                <span className="text-xs text-gray-700">Untitled - Notepad</span>
            </div>
            <div className="flex">
                <button className="w-10 h-8 hover:bg-gray-200 flex items-center justify-center text-gray-500"><i className="fa-solid fa-minus"></i></button>
                <button className="w-10 h-8 hover:bg-gray-200 flex items-center justify-center text-gray-500"><i className="fa-regular fa-square"></i></button>
                <button onClick={onClose} className="w-10 h-8 hover:bg-red-500 hover:text-white flex items-center justify-center text-gray-500"><i className="fa-solid fa-xmark"></i></button>
            </div>
        </div>

        {/* Menu Bar */}
        <div className="h-6 flex items-center px-1 text-xs text-gray-600 bg-white border-b border-gray-100">
            <span className="px-2 hover:bg-blue-50 cursor-pointer">File</span>
            <span className="px-2 hover:bg-blue-50 cursor-pointer">Edit</span>
            <span className="px-2 hover:bg-blue-50 cursor-pointer">Format</span>
            <span className="px-2 hover:bg-blue-50 cursor-pointer">View</span>
            <span className="px-2 hover:bg-blue-50 cursor-pointer">Help</span>
        </div>

        {/* Editor */}
        <textarea 
            className="flex-1 w-full p-2 font-mono text-sm outline-none resize-none whitespace-pre-wrap"
            value={content}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Start typing..."
            autoFocus
        />
        
        {/* Status Bar */}
        <div className="h-6 bg-[#f0f0f0] border-t border-gray-200 flex items-center justify-end px-4 text-xs text-gray-600 gap-6">
            <span>Ln {content.split('\n').length}, Col {content.length}</span>
            <span>100%</span>
            <span>Windows (CRLF)</span>
            <span>UTF-8</span>
        </div>
      </div>
    </div>
  );
};