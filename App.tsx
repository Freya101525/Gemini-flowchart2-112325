import React, { useState, useCallback } from 'react';
import { ChatPanel } from './components/ChatPanel';
import { GraphvizViewer } from './components/GraphvizViewer';
import { ChatMessage, MessageRole } from './types';
import { generateFlowchart } from './services/geminiService';

// Initial template code similar to user request to start with a clean slate
const INITIAL_DOT = `digraph G {
  rankdir="TB";
  node [fontname="Microsoft JhengHei" fontsize="12" style="filled" fillcolor="white"];
  edge [fontname="Microsoft JhengHei" fontsize="11"];

  Start [shape="doubleoctagon" fillcolor="#FFD966" label="Start System"];
  Instruction [shape="box" fillcolor="#D9E8FF" label="Enter a description in the chat"];
  
  Start -> Instruction;
}`;

const App: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentDot, setCurrentDot] = useState<string>(INITIAL_DOT);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleSendMessage = useCallback(async (text: string) => {
    // 1. Add user message
    const userMsg: ChatMessage = {
      role: MessageRole.USER,
      text: text,
      timestamp: Date.now(),
    };
    
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setIsGenerating(true);

    try {
      // 2. Call Gemini Agent
      // We pass the current DOT code so the agent can modify it incrementally
      const response = await generateFlowchart(newHistory, text, currentDot);

      // 3. Update DOT state
      setCurrentDot(response.dotCode);

      // 4. Add Model Response
      const modelMsg: ChatMessage = {
        role: MessageRole.MODEL,
        text: response.explanation,
        dotCode: response.dotCode,
        timestamp: Date.now()
      };
      setMessages((prev) => [...prev, modelMsg]);

    } catch (error) {
      const errorMsg: ChatMessage = {
        role: MessageRole.MODEL,
        text: "Sorry, I encountered an error generating the flowchart. Please try again.",
        timestamp: Date.now()
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsGenerating(false);
    }
  }, [messages, currentDot]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100">
      {/* Left Panel: Chat Agent */}
      <div className="w-full md:w-[400px] lg:w-[450px] flex-shrink-0 h-full z-20">
        <ChatPanel 
            messages={messages} 
            onSendMessage={handleSendMessage}
            isGenerating={isGenerating}
        />
      </div>

      {/* Right Panel: Visualization */}
      <div className="flex-1 h-full p-4 flex flex-col gap-4 overflow-hidden relative">
        {/* Header overlay */}
        <div className="absolute top-0 left-0 w-full h-16 bg-gradient-to-b from-slate-100 to-transparent pointer-events-none z-10"></div>
        
        <div className="flex-1 bg-white rounded-2xl shadow-md border border-slate-200 p-1 overflow-hidden">
             <GraphvizViewer dot={currentDot} />
        </div>
        
        <div className="h-6 shrink-0 flex justify-between items-center px-2 text-xs text-slate-400">
            <span>Generated using Graphviz & React</span>
            <span>AI-Generated Diagram</span>
        </div>
      </div>
    </div>
  );
};

export default App;