import { motion } from 'framer-motion';
import { Difficulty } from '../../features/interview-engine/InterviewState';
import { CheckCircle2, TrendingUp, Trophy } from 'lucide-react';

interface ProgressTrackerProps {
    totalQuestions: number;
    correctCount: number;
    averageScore: number;
    currentDifficulty: Difficulty;
}

export default function ProgressTracker({
    totalQuestions,
    correctCount,
    averageScore,
    currentDifficulty
}: ProgressTrackerProps) {

    return (
        <div className="mt-6 space-y-4">
            {/* Score Card */}
            <div className="bg-black/40 backdrop-blur border border-white/5 rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-yellow-500/10 rounded-lg text-yellow-500">
                        <Trophy size={20} />
                    </div>
                    <div>
                        <p className="text-[10px] text-gray-400 uppercase font-bold">Avg Score</p>
                        <p className="text-xl font-black text-white">{averageScore.toFixed(0)}%</p>
                    </div>
                </div>
                {/* Circular Progress (Simplified) */}
                <div className="w-10 h-10 rounded-full border-4 border-gray-800 border-t-yellow-500 flex items-center justify-center text-[8px] font-bold">
                    {averageScore.toFixed(0)}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="bg-black/40 backdrop-blur border border-white/5 rounded-2xl p-4">
                    <div className="flex items-center gap-2 mb-2 text-green-400">
                        <CheckCircle2 size={16} />
                        <span className="text-[10px] uppercase font-bold">Correct</span>
                    </div>
                    <p className="text-2xl font-black">{correctCount} / {totalQuestions}</p>
                </div>

                <div className="bg-black/40 backdrop-blur border border-white/5 rounded-2xl p-4">
                    <div className="flex items-center gap-2 mb-2 text-purple-400">
                        <TrendingUp size={16} />
                        <span className="text-[10px] uppercase font-bold">Level</span>
                    </div>
                    <p className="text-lg font-bold capitalize text-white">{currentDifficulty}</p>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
                <div className="flex justify-between text-xs text-gray-400 mb-2">
                    <span>Interview Progress</span>
                    <span>{totalQuestions} / 10 Qs</span>
                </div>
                <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
                    <motion.div
                        className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${(totalQuestions / 10) * 100}%` }}
                    />
                </div>
            </div>
        </div>
    );
}
