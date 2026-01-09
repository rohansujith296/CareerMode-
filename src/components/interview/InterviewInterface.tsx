import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, MicOff, Volume2, VolumeX, Play, Pause, RotateCcw } from 'lucide-react';
import { useInterviewState } from '../../features/interview-engine/InterviewState'; // Corrected Path
import { SpeechEngine } from '../../features/interview-engine/SpeechEngine'; // Corrected Path
import { AnswerEvaluator } from '../../features/interview-engine/AnswerEvaluator'; // Corrected Path
import { QuestionSelector } from '../../features/interview-engine/QuestionSelector'; // Corrected Path
import VoiceVisualizer from './VoiceVisualizer';
import TranscriptDisplay from './TranscriptDisplay';
import InterviewerAvatar from './InterviewerAvatar';
import ProgressTracker from './ProgressTracker';

export default function InterviewInterface() {
    const {
        phase,
        conversation,
        isListening,
        isSpeaking,
        // transcript, // Removed unused variable
        interimTranscript,
        currentQuestion,
        questionHistory,
        currentDifficulty,
        scores,
        totalQuestions,
        correctCount,
        averageScore,

        startInterview,
        askQuestion,
        submitAnswer,
        addToConversation,
        setListening,
        setSpeaking,
        updateTranscript,
        nextQuestion,
        pauseInterview,
        resumeInterview,
        endInterview,
        resetInterview,
    } = useInterviewState();

    const speechEngineRef = useRef<SpeechEngine | null>(null);
    const questionSelectorRef = useRef<QuestionSelector | null>(null);
    const [micEnabled, setMicEnabled] = useState(true);
    const [speakerEnabled, setSpeakerEnabled] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);

    // Initialize engines
    useEffect(() => {
        speechEngineRef.current = new SpeechEngine();
        questionSelectorRef.current = new QuestionSelector();
    }, []);

    // Handle conversation flow
    useEffect(() => {
        if (phase === 'active' && conversation.length > 0) {
            const lastMessage = conversation[conversation.length - 1];

            // If interviewer spoke and speaker is enabled, play audio
            if (
                lastMessage.role === 'interviewer' &&
                !lastMessage.audioPlayed &&
                speakerEnabled
            ) {
                playInterviewerMessage(lastMessage.text);
            }
        }
    }, [conversation, phase, speakerEnabled]);

    // Auto-ask first question after welcome
    useEffect(() => {
        if (
            phase === 'active' &&
            conversation.length === 1 &&
            !currentQuestion &&
            questionSelectorRef.current
        ) {
            setTimeout(() => {
                const firstQuestion = questionSelectorRef.current!.selectNextQuestion(
                    'basic',
                    [],
                    []
                );
                askQuestion(firstQuestion);
            }, 3000); // Wait 3s after welcome message
        }
    }, [phase, conversation, currentQuestion]);

    /**
     * Play interviewer message via TTS
     */
    const playInterviewerMessage = (text: string) => {
        setSpeaking(true);

        speechEngineRef.current?.speak(
            text,
            () => {
                console.log('Started speaking');
            },
            () => {
                setSpeaking(false);
                console.log('Finished speaking');
            },
            (error) => {
                console.error('TTS error:', error);
                setSpeaking(false);
            }
        );
    };

    /**
     * Start listening to student
     */
    const startListeningToStudent = () => {
        if (!micEnabled) return;

        setListening(true);

        speechEngineRef.current?.startListening(
            (transcriptText, isFinal) => {
                // IMPORTANT: Check simple types if needed, but string and boolean are fine
                if (isFinal) {
                    updateTranscript(transcriptText, false);
                    addToConversation('student', transcriptText);
                    setListening(false);

                    // Process answer
                    processStudentAnswer(transcriptText);
                } else {
                    updateTranscript(transcriptText, true);
                }
            },
            (error) => {
                console.error('Speech recognition error:', error);
                setListening(false);
            }
        );
    };

    /**
     * Stop listening
     */
    const stopListeningToStudent = () => {
        speechEngineRef.current?.stopListening();
        setListening(false);
    };

    /**
     * Process student's answer
     */
    const processStudentAnswer = async (answer: string) => {
        if (!currentQuestion) return;

        setIsProcessing(true);

        // Simulate thinking delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Evaluate answer locally
        const evaluation = AnswerEvaluator.evaluate(currentQuestion, answer);

        // Submit answer
        submitAnswer(answer, evaluation);

        // Generate response
        let response = evaluation.feedback;

        // Check if confused
        if (AnswerEvaluator.checkConfusion(answer)) {
            const hint = questionSelectorRef.current?.getHint(currentQuestion);
            if (hint) {
                response = `I can see you're unsure. Let me help. ${hint}`;
            }
        }

        // Add feedback to conversation
        addToConversation('interviewer', response);

        // Decide next action
        if (evaluation.score >= 70) {
            // Good answer - move to next question
            setTimeout(() => {
                proceedToNextQuestion(evaluation);
            }, 4000);
        } else if (evaluation.score >= 50) {
            // Mediocre - ask follow-up
            setTimeout(() => {
                const followUp = questionSelectorRef.current?.getFollowUpQuestion(currentQuestion);
                if (followUp) {
                    addToConversation('interviewer', followUp);
                } else {
                    proceedToNextQuestion(evaluation);
                }
            }, 4000);
        } else {
            // Poor answer - give hint and try again
            setTimeout(() => {
                const hint = questionSelectorRef.current?.getHint(currentQuestion);
                if (hint) {
                    addToConversation('interviewer', `Let me give you a hint: ${hint}. Would you like to try again?`);
                } else {
                    proceedToNextQuestion(evaluation);
                }
            }, 4000);
        }

        setIsProcessing(false);
    };

    /**
     * Move to next question
     */
    const proceedToNextQuestion = (_lastEvaluation: any) => {
        if (totalQuestions >= 10) {
            // End interview after 10 questions
            addToConversation(
                'interviewer',
                `Great job! We've completed the interview. Your overall performance was excellent with an average score of ${averageScore.toFixed(1)}%. Let's review your results.`
            );

            setTimeout(() => {
                endInterview();
            }, 5000);
        } else {
            // Get next question
            const nextQ = questionSelectorRef.current!.selectNextQuestion(
                currentDifficulty,
                scores,
                questionHistory
            );

            nextQuestion();

            setTimeout(() => {
                askQuestion(nextQ);
            }, 2000);
        }
    };

    return (
        <div className="w-full h-full bg-navy-950/40 border border-white/5 rounded-[2rem] overflow-hidden flex flex-col relative">

            {/* Header */}
            <div className="bg-black/20 backdrop-blur-lg border-b border-white/5 px-6 py-4 flex-shrink-0">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">Live Mock Interview</h1>
                        <p className="text-[10px] text-gray-400 uppercase tracking-widest font-mono">AI-Powered Assessment // Logic: Local</p>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Controls */}
                        <button
                            onClick={() => setMicEnabled(!micEnabled)}
                            className={`p-2 rounded-xl transition-all border border-white/10 ${micEnabled ? 'bg-blue-600/20 text-blue-400 border-blue-500/30' : 'bg-gray-800/50 text-gray-500'
                                }`}
                        >
                            {micEnabled ? <Mic size={18} /> : <MicOff size={18} />}
                        </button>

                        <button
                            onClick={() => setSpeakerEnabled(!speakerEnabled)}
                            className={`p-2 rounded-xl transition-all border border-white/10 ${speakerEnabled ? 'bg-purple-600/20 text-purple-400 border-purple-500/30' : 'bg-gray-800/50 text-gray-500'
                                }`}
                        >
                            {speakerEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                        </button>

                        {phase === 'active' && (
                            <button
                                onClick={pauseInterview}
                                className="p-2 rounded-xl bg-yellow-600/20 text-yellow-400 border border-yellow-500/30 hover:bg-yellow-600/30"
                            >
                                <Pause size={18} />
                            </button>
                        )}

                        {phase === 'paused' && (
                            <button
                                onClick={resumeInterview}
                                className="p-2 rounded-xl bg-green-600/20 text-green-400 border border-green-500/30 hover:bg-green-600/30"
                            >
                                <Play size={18} />
                            </button>
                        )}

                        <button
                            onClick={resetInterview}
                            className="p-2 rounded-xl bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30"
                        >
                            <RotateCcw size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content Scrollable */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">

                    {/* Left: Avatar & Stats */}
                    <div className="lg:col-span-4 flex flex-col gap-6">
                        <InterviewerAvatar isSpeaking={isSpeaking} />

                        {/* Progress Tracker */}
                        <ProgressTracker
                            totalQuestions={totalQuestions}
                            correctCount={correctCount}
                            averageScore={averageScore}
                            currentDifficulty={currentDifficulty}
                        />
                    </div>

                    {/* Right: Conversation Area */}
                    <div className="lg:col-span-8 flex flex-col gap-6">

                        {/* Voice Visualizer */}
                        <div className="shrink-0">
                            {isListening ? (
                                <VoiceVisualizer isActive={isListening} />
                            ) : (
                                <div className="h-32 bg-black/20 rounded-xl border border-white/5 flex items-center justify-center text-gray-600 font-mono text-xs uppercase tracking-widest">
                                    Voice Inactive
                                </div>
                            )}
                        </div>

                        {/* Transcript Display */}
                        <div className="flex-1 min-h-[300px]">
                            <TranscriptDisplay
                                conversation={conversation}
                                interimTranscript={interimTranscript}
                            />
                        </div>

                        {/* Action Buttons */}
                        <div className="shrink-0 flex justify-center pt-2">
                            {phase === 'welcome' ? (
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={startInterview}
                                    className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-2xl shadow-lg shadow-purple-900/20 border border-white/10 uppercase tracking-widest flex items-center gap-2"
                                >
                                    <Play size={18} fill="currentColor" /> Start Interview Session
                                </motion.button>
                            ) : phase === 'active' && !isSpeaking && !isProcessing ? (
                                <motion.button
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    whileHover={{ scale: 1.02 }}
                                    onClick={isListening ? stopListeningToStudent : startListeningToStudent}
                                    className={`w-full py-6 rounded-2xl text-lg font-bold transition-all shadow-xl flex items-center justify-center gap-3 border ${isListening
                                        ? 'bg-red-500/10 text-red-500 border-red-500/50 animate-pulse'
                                        : 'bg-green-500/10 text-green-400 border-green-500/30 hover:bg-green-500/20'
                                        }`}
                                >
                                    {isListening ? (
                                        <><span className="w-3 h-3 bg-red-500 rounded-full animate-ping" /> Listening...</>
                                    ) : (
                                        <><Mic size={24} /> Tap to Answer</>
                                    )}
                                </motion.button>
                            ) : null}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
