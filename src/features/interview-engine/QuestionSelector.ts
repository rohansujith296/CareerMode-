import { Question, Difficulty } from './InterviewState';
// Adjusted imports for Vite alias @/ -> src/
import basicQuestions from '../../data/interview/questions-basic.json';
import intermediateQuestions from '../../data/interview/questions-intermediate.json';
import advancedQuestions from '../../data/interview/questions-advanced.json';

export class QuestionSelector {
    private questionBank: Map<Difficulty, Question[]>;
    private askedQuestions: Set<string> = new Set();

    constructor() {
        this.questionBank = new Map([
            ['basic', basicQuestions.basic as unknown as Question[]],
            ['intermediate', intermediateQuestions.intermediate as unknown as Question[]],
            ['advanced', advancedQuestions.advanced as unknown as Question[]],
        ]);
    }

    /**
     * Select next question based on performance
     */
    selectNextQuestion(
        currentDifficulty: Difficulty,
        recentScores: number[],
        questionHistory: Question[]
    ): Question {
        // Track asked questions
        questionHistory.forEach(q => this.askedQuestions.add(q.id));

        // Determine difficulty for next question
        const nextDifficulty = this.calculateNextDifficulty(currentDifficulty, recentScores);

        // Get available questions
        const available = this.getAvailableQuestions(nextDifficulty);

        if (available.length === 0) {
            // No more questions at this level, try different difficulty
            return this.getRandomQuestion(currentDifficulty);
        }

        // Select question intelligently
        return this.intelligentSelection(available, questionHistory);
    }

    /**
     * Calculate next difficulty based on performance
     */
    private calculateNextDifficulty(
        current: Difficulty,
        recentScores: number[]
    ): Difficulty {
        if (recentScores.length === 0) return current;

        // Look at last 3 scores
        const last3 = recentScores.slice(-3);
        const average = last3.reduce((a, b) => a + b, 0) / last3.length;

        // Adaptive difficulty logic
        if (current === 'basic') {
            if (average >= 80 && last3.length >= 2) {
                return 'intermediate'; // Promote to intermediate
            }
            return 'basic';
        } else if (current === 'intermediate') {
            if (average >= 85 && last3.length >= 3) {
                return 'advanced'; // Promote to advanced
            } else if (average < 60) {
                return 'basic'; // Demote to basic
            }
            return 'intermediate';
        } else {
            // Advanced
            if (average < 65) {
                return 'intermediate'; // Demote if struggling
            }
            return 'advanced';
        }
    }

    /**
     * Get questions not yet asked
     */
    private getAvailableQuestions(difficulty: Difficulty): Question[] {
        const allQuestions = this.questionBank.get(difficulty) || [];
        return allQuestions.filter(q => !this.askedQuestions.has(q.id));
    }

    /**
     * Intelligent selection considering topic variety
     */
    private intelligentSelection(
        available: Question[],
        history: Question[]
    ): Question {
        // Get last topics asked
        const recentTopics = history.slice(-3).map(q => q.topic);

        // Prefer questions on different topics
        const differentTopic = available.find(
            q => !recentTopics.includes(q.topic)
        );

        if (differentTopic) {
            return differentTopic;
        }

        // Otherwise pick randomly
        return available[Math.floor(Math.random() * available.length)];
    }

    /**
     * Get random question (fallback)
     */
    private getRandomQuestion(difficulty: Difficulty): Question {
        const questions = this.questionBank.get(difficulty) || [];
        return questions[Math.floor(Math.random() * questions.length)];
    }

    /**
     * Get follow-up question
     */
    getFollowUpQuestion(previousQuestion: Question): string | null {
        if (!previousQuestion.followUpQuestions || previousQuestion.followUpQuestions.length === 0) {
            return null;
        }

        const randomIndex = Math.floor(Math.random() * previousQuestion.followUpQuestions.length);
        return previousQuestion.followUpQuestions[randomIndex];
    }

    /**
     * Get hint for current question
     */
    getHint(question: Question, hintIndex: number = 0): string | null {
        if (!question.hints || question.hints.length === 0) {
            return null;
        }

        if (hintIndex >= question.hints.length) {
            return question.hints[question.hints.length - 1];
        }

        return question.hints[hintIndex];
    }
}
