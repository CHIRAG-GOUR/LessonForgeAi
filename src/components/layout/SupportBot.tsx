"use client";

import { useState } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';

export default function SupportBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user'|'bot', text: string}[]>([
    { role: 'bot', text: 'Hi! I am the LessonForge Support Bot. How can I help you today?' }
  ]);
  const [input, setInput] = useState('');

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim()) return;

    const userMessage = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setInput('');

    // Non-AI simulated responses based on simple keywords
    setTimeout(() => {
      let botResponse = "Thanks for reaching out! Our team will get back to you soon. For immediate help, email support@skillizee.in.";
      const lowerInput = userMessage.toLowerCase();
      
      if (lowerInput.includes('export') || lowerInput.includes('download')) {
        botResponse = "To export a generated document, look for the 'Word', 'PDF', or 'PPTX' buttons at the top right of the generated output!";
      } else if (lowerInput.includes('video') || lowerInput.includes('tutorial')) {
        botResponse = "Each tool now has a 1-Minute Explainer Video at the top of the left sidebar. Just click to expand it!";
      } else if (lowerInput.includes('error') || lowerInput.includes('not working')) {
        botResponse = "I'm sorry you're experiencing an issue. Try refreshing the page, or checking your internet connection. If the issue persists, please contact support.";
      }

      setMessages(prev => [...prev, { role: 'bot', text: botResponse }]);
    }, 600);
  };

  return (
    <>
      {/* Floating Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-2xl flex items-center justify-center transition-transform hover:scale-110 z-50"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="bg-indigo-600 text-white p-4">
            <h3 className="font-bold text-sm">Help & Support</h3>
            <p className="text-xs text-indigo-200">Usually replies instantly</p>
          </div>

          {/* Messages */}
          <div className="h-80 p-4 overflow-y-auto flex flex-col gap-3 bg-slate-50 dark:bg-slate-950/50">
            {messages.map((msg, idx) => (
              <div key={idx} className={\`max-w-[80%] p-3 rounded-2xl text-sm \${msg.role === 'user' ? 'bg-indigo-600 text-white self-end rounded-br-none' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 self-start rounded-bl-none'}\`}>
                {msg.text}
              </div>
            ))}
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..." 
              className="flex-1 bg-slate-100 dark:bg-slate-800 border-transparent focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-0 rounded-full px-4 py-2 text-sm text-slate-800 dark:text-slate-200 outline-none"
            />
            <button type="submit" disabled={!input.trim()} className="w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center hover:bg-indigo-700 disabled:opacity-50">
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
