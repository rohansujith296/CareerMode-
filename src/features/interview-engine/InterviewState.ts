import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type InterviewPhase = 'welcome' | 'active' | 'paused' | 'completed';
export type Difficulty = 'basic' | 'intermediate' | 'advanced';

export interface Question {
    id: string;
    difficulty: Difficulty;
    topic: 'reactions' | 'sfd' | 'bmd' | 'general';
    question: string;
    expectedKeywords: string[];
    followUpQuestions?: string[];
    hints?: string[];
    relatedConcepts?: string[];
}

export interface ConversationTurn {
    id: string;
    timestamp: Date;
    role: 'interviewer' | 'student';
    text: string;
    audioPlayed?: boolean;
}

export interface AnswerEvaluation {
    score: number; // 0-100
    matchedKeywords: string[];
    missedKeywords: string[];
    feedback: string;
    shouldAskFollowUp: boolean;
}

interface InterviewState {
    // Phase control
    phase: InterviewPhase;

    // Questions
    currentQuestion: Question | null;
    questionHistory: Question[];
    currentDifficulty: Difficulty;

    // Conversation
    conversation: ConversationTurn[];
    isListening: boolean;
    isSpeaking: boolean;

    // Performance
    totalQuestions: number;
    correctCount: number;
    scores: number[];
    averageScore: number;

    // Speech
    transcript: string;
    interimTranscript: string;

    // Actions
    startInterview: () => void;
    askQuestion: (question: Question) => void;
    submitAnswer: (answer: string, evaluation: AnswerEvaluation) => void;
    addToConversation: (role: 'interviewer' | 'student', text: string) => void;
    setListening: (listening: boolean) => void;
    setSpeaking: (speaking: boolean) => void;
    updateTranscript: (text: string, interim?: boolean) => void;
    nextQuestion: () => void;
    pauseInterview: () => void;
    resumeInterview: () => void;
    endInterview: () => void;
    resetInterview: () => void;
}

export const useInterviewState = create<InterviewState>()(
    persist(
        (set, get) => ({
            // Initial state
            phase: 'welcome',
            currentQuestion: null,
            questionHistory: [],
            currentDifficulty: 'basic',
            conversation: [],
            isListening: false,
            isSpeaking: false,
            totalQuestions: 0,
            correctCount: 0,
            scores: [],
            averageScore: 0,
            transcript: '',
            interimTranscript: '',

            // Actions
            startInterview: () => {
                set({
                    phase: 'active',
                    conversation: [{
                        id: Date.now().toString(),
                        timestamp: new Date(),
                        role: 'interviewer',
                        text: "Hello! I'm your SFBM interview coach. I'll be asking you questions about Shear Force and Bending Moment diagrams. We'll start with basic concepts and progressively dive deeper. Are you ready to begin?",
                        audioPlayed: false,
                    }],
                });
            },

            askQuestion: (question: Question) => {
                set((state) => ({
                    currentQuestion: question,
                    questionHistory: [...state.questionHistory, question],
                    conversation: [
                        ...state.conversation,
                        {
                            id: Date.now().toString(),
                            timestamp: new Date(),
                            role: 'interviewer',
                            text: question.question,
                            audioPlayed: false,
                        },
                    ],
                }));
            },

            submitAnswer: (_answer: string, evaluation: AnswerEvaluation) => {
                const state = get();
                const newScores = [...state.scores, evaluation.score];
                const newAverage = newScores.reduce((a, b) => a + b, 0) / newScores.length;
                const isCorrect = evaluation.score >= 70;

                set({
                    totalQuestions: state.totalQuestions + 1,
                    correctCount: isCorrect ? state.correctCount + 1 : state.correctCount,
                    scores: newScores,
                    averageScore: newAverage,
                });
            },

            addToConversation: (role, text) => {
                set((state) => ({
                    conversation: [
                        ...state.conversation,
                        {
                            id: Date.now().toString(),
                            timestamp: new Date(),
                            role,
                            text,
                            audioPlayed: role === 'student',
                        },
                    ],
                }));
            },

            setListening: (listening) => set({ isListening: listening }),
            setSpeaking: (speaking) => set({ isSpeaking: speaking }),

            updateTranscript: (text, interim = false) => {
                if (interim) {
                    set({ interimTranscript: text });
                } else {
                    set({ transcript: text, interimTranscript: '' });
                }
            },

            nextQuestion: () => {
                // Question selector will determine next question
                set({ currentQuestion: null, transcript: '', interimTranscript: '' });
            },

            pauseInterview: () => set({ phase: 'paused' }),
            resumeInterview: () => set({ phase: 'active' }),

            endInterview: () => {
                set({ phase: 'completed' });
            },

            resetInterview: () => {
                set({
                    phase: 'welcome',
                    currentQuestion: null,
                    questionHistory: [],
                    currentDifficulty: 'basic',
                    conversation: [],
                    isListening: false,
                    isSpeaking: false,
                    totalQuestions: 0,
                    correctCount: 0,
                    scores: [],
                    averageScore: 0,
                    transcript: '',
                    interimTranscript: '',
                });
            },
        }),
        {
            name: 'mock-interview-storage',
        }
    )
);
