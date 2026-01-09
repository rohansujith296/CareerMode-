import { motion } from 'framer-motion';

interface InterviewerAvatarProps {
    isSpeaking: boolean;
}

export default function InterviewerAvatar({ isSpeaking }: InterviewerAvatarProps) {
    return (
        <div className="bg-black/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 flex flex-col items-center justify-center gap-4 shadow-2xl relative overflow-hidden">

            {/* Glow Effect */}
            <div className={`absolute inset-0 bg-purple-500/10 blur-3xl transition-opacity duration-500 ${isSpeaking ? 'opacity-100' : 'opacity-20'}`} />

            <div className="w-32 h-32 relative z-10">
                <div className={`w-full h-full rounded-full bg-gradient-to-tr from-purple-600 to-blue-600 p-1 ${isSpeaking ? 'animate-pulse' : ''}`}>
                    <div className="w-full h-full rounded-full bg-gray-900 flex items-center justify-center overflow-hidden border-4 border-gray-900">
                        <span className="text-6xl filter drop-shadow-lg">👩‍💼</span>
                    </div>
                </div>

                {/* Speaking Indicator Ring */}
                {isSpeaking && (
                    <>
                        <motion.div
                            className="absolute inset-0 rounded-full border-2 border-purple-500"
                            animate={{ scale: [1, 1.2], opacity: [1, 0] }}
                            transition={{ repeat: Infinity, duration: 1.5 }}
                        />
                        <motion.div
                            className="absolute inset-0 rounded-full border-2 border-blue-500"
                            animate={{ scale: [1, 1.2], opacity: [1, 0] }}
                            transition={{ repeat: Infinity, duration: 1.5, delay: 0.5 }}
                        />
                    </>
                )}
            </div>

            <div className="text-center z-10">
                <h3 className="font-bold text-lg text-white">Sarah (AI)</h3>
                <span className={`text-xs uppercase tracking-widest font-mono ${isSpeaking ? 'text-purple-400' : 'text-gray-500'}`}>
                    {isSpeaking ? 'Speaking...' : 'Interview Coach'}
                </span>
            </div>
        </div>
    );
}
