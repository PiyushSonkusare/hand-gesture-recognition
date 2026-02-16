import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X, Bot, User, Sparkles, ChevronDown, Hand, RefreshCw } from 'lucide-react';
import { groqService } from '../services/groqService';
import { ChatMessage } from '../types';

interface ChatbotProps {
    currentFormedWord: string;
    gestureHistory: any[];
}

const Chatbot: React.FC<ChatbotProps> = ({ currentFormedWord, gestureHistory }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            role: 'model',
            text: "Hello! I'm your SignSense AI assistant. How can I help you with ASL today?",
            timestamp: Date.now()
        }
    ]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [activeRole, setActiveRole] = useState<'teacher' | 'translator' | 'assistant'>('assistant');

    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    const handleSend = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!input.trim() || isTyping) return;

        const userMessage: ChatMessage = {
            role: 'user',
            text: input,
            timestamp: Date.now()
        };

        setMessages(prev => [...prev, userMessage]);
        setInput("");
        setIsTyping(true);

        try {
            // Convert UI messages to Groq history format (OpenAI compatible)
            // Skip the welcome message
            const history = messages
                .filter((m, idx) => !(idx === 0 && m.role === 'model'))
                .map(m => ({
                    role: m.role === 'model' ? 'assistant' : 'user',
                    content: m.text
                }));

            const response = await groqService.sendMessage(input, history, activeRole);

            const botMessage: ChatMessage = {
                role: 'model',
                text: response,
                timestamp: Date.now()
            };

            setMessages(prev => [...prev, botMessage]);
        } catch (error) {
            console.error("Chat Error:", error);
        } finally {
            setIsTyping(false);
        }
    };

    const insertCurrentSigns = () => {
        if (!currentFormedWord) return;
        setInput(prev => {
            const prefix = prev ? prev + " " : "";
            return `${prefix}I just signed: "${currentFormedWord}". Can you help me with this?`;
        });
    };

    return (
        <div className="fixed bottom-6 right-6 z-[100] flex flex-col items-end">
            {/* Chat Window */}
            {isOpen && (
                <div className="glass w-[350px] md:w-[400px] h-[550px] rounded-[2.5rem] mb-4 flex flex-col overflow-hidden shadow-2xl border-slate-700/50 animate-in slide-in-from-bottom-6 duration-300">
                    {/* Header */}
                    <div className="p-6 bg-slate-900/50 border-b border-slate-800/50 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-600/20 flex items-center justify-center text-blue-400">
                                <Bot size={22} />
                            </div>
                            <div>
                                <h4 className="font-black text-sm uppercase tracking-widest text-white">SignSense AI</h4>
                                <div className="flex gap-1.5 mt-1">
                                    {(['assistant', 'teacher', 'translator'] as const).map(role => (
                                        <button
                                            key={role}
                                            onClick={() => setActiveRole(role)}
                                            className={`text-[8px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded-md transition-all ${activeRole === role ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                                                }`}
                                        >
                                            {role}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="p-2 hover:bg-slate-800 rounded-xl text-slate-500 transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] p-4 rounded-2xl text-sm ${m.role === 'user'
                                    ? 'bg-blue-600 text-white rounded-tr-none shadow-lg'
                                    : 'bg-slate-800/50 text-slate-200 border border-slate-700/30 rounded-tl-none'
                                    }`}>
                                    {m.text}
                                </div>
                            </div>
                        ))}
                        {isTyping && (
                            <div className="flex justify-start">
                                <div className="bg-slate-800/50 text-slate-400 p-4 rounded-2xl rounded-tl-none border border-slate-700/30 animate-pulse flex gap-1">
                                    <div className="w-1 h-1 bg-slate-500 rounded-full animate-bounce" />
                                    <div className="w-1 h-1 bg-slate-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                                    <div className="w-1 h-1 bg-slate-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="p-6 bg-slate-900/50 border-t border-slate-800/50 space-y-3">
                        {currentFormedWord && (
                            <button
                                onClick={insertCurrentSigns}
                                className="w-full py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 rounded-xl text-[10px] font-black uppercase tracking-widest border border-blue-500/20 flex items-center justify-center gap-2 transition-all"
                            >
                                <Hand size={12} /> Use Current Signs: "{currentFormedWord}"
                            </button>
                        )}
                        <form onSubmit={handleSend} className="flex gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Ask me anything..."
                                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-600 transition-colors text-white"
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || isTyping}
                                className="p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-500 disabled:opacity-50 transition-all shadow-lg shadow-blue-900/20"
                            >
                                <Send size={20} />
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center shadow-2xl transition-all duration-500 group ${isOpen ? 'bg-slate-800 text-slate-400 rotate-90' : 'bg-blue-600 text-white hover:scale-110 active:scale-95'
                    }`}
            >
                {isOpen ? <X size={28} /> : <MessageCircle size={28} className="group-hover:animate-pulse" />}
                {!isOpen && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 border-4 border-[#020617] rounded-full" />
                )}
            </button>
        </div>
    );
};

export default Chatbot;
