import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ConversationTurn } from '../../features/interview-engine/InterviewState';

interface TranscriptDisplayProps {
    conversation: ConversationTurn[];
    interimTranscript: string;
}

export default function TranscriptDisplay({ conversation, interimTranscript }: TranscriptDisplayProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }
    }, [conversation, interimTranscript]);

    return (
        <div
            ref={containerRef}
            className="h-[400px] overflow-y-auto pr-2 space-y-4 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent bg-black/20 p-4 rounded-2xl border border-white/5"
        >
            <AnimatePresence mode='popLayout'>
                {conversation.map((turn) => (
                    <motion.div
                        key={turn.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className={`flex ${turn.role === 'student' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[80%] px-5 py-3 rounded-2xl text-sm leading-relaxed ${turn.role === 'student'
                                    ? 'bg-blue-600/80 text-white rounded-tr-none shadow-lg shadow-blue-900/20'
                                    : 'bg-gray-800/80 text-gray-200 rounded-tl-none shadow-lg border border-white/5'
                                }`}
                        >
                            <p>{turn.text}</p>
                            <span className="text-[10px] opacity-50 mt-1 block">
                                {turn.timestamp instanceof Date
                                    ? turn.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                    : new Date(turn.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                }
                            </span>
                        </div>
                    </motion.div>
                ))}

                {interimTranscript && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex justify-end"
                    >
                        <div className="max-w-[80%] px-5 py-3 rounded-2xl bg-blue-600/30 text-white/70 italic border border-blue-500/30 backdrop-blur-sm">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                                {interimTranscript}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
