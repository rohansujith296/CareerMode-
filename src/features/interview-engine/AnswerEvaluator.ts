import { Question, AnswerEvaluation } from './InterviewState';

export class AnswerEvaluator {
    /**
     * Evaluate answer using local keyword matching and pattern recognition
     * NO API CALLS - Pure JavaScript logic
     */
    static evaluate(question: Question, answer: string): AnswerEvaluation {
        const normalizedAnswer = this.normalizeText(answer);
        const keywords = question.expectedKeywords.map(k => this.normalizeText(k));

        // Count matched keywords
        const matchedKeywords: string[] = [];
        const missedKeywords: string[] = [];

        keywords.forEach((keyword) => {
            if (normalizedAnswer.includes(keyword)) {
                matchedKeywords.push(keyword);
            } else {
                missedKeywords.push(keyword);
            }
        });

        // Calculate base score
        const keywordScore = (matchedKeywords.length / keywords.length) * 100;

        // Bonus for answer length (shows explanation)
        const lengthBonus = this.calculateLengthBonus(answer);

        // Penalty for very short answers
        const lengthPenalty = answer.split(' ').length < 10 ? -20 : 0;

        // Check for technical terms
        const technicalBonus = this.checkTechnicalTerms(normalizedAnswer);

        // Final score
        let finalScore = keywordScore + lengthBonus + lengthPenalty + technicalBonus;
        finalScore = Math.max(0, Math.min(100, finalScore)); // Clamp 0-100

        // Generate feedback
        const feedback = this.generateFeedback(finalScore, matchedKeywords, missedKeywords, question);

        // Determine if follow-up needed
        const shouldAskFollowUp = finalScore >= 60 && finalScore < 90;

        return {
            score: Math.round(finalScore),
            matchedKeywords,
            missedKeywords,
            feedback,
            shouldAskFollowUp,
        };
    }

    /**
     * Normalize text for comparison
     */
    private static normalizeText(text: string): string {
        return text
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ') // Remove punctuation
            .replace(/\s+/g, ' ')      // Normalize whitespace
            .trim();
    }

    /**
     * Calculate bonus for answer length (detail)
     */
    private static calculateLengthBonus(answer: string): number {
        const words = answer.split(' ').length;

        if (words >= 30 && words <= 80) {
            return 10; // Good length, detailed explanation
        } else if (words > 80 && words <= 120) {
            return 5;  // Very detailed, might be too verbose
        } else if (words > 120) {
            return 0;  // Too long, might be rambling
        }

        return 0; // Too short
    }

    /**
     * Check for important technical terms
     */
    private static checkTechnicalTerms(answer: string): number {
        const technicalTerms = [
            'equilibrium', 'moment', 'reaction', 'distributed', 'concentrated',
            'shear', 'bending', 'support', 'load', 'diagram', 'force',
            'vertical', 'horizontal', 'stress', 'strain', 'deflection',
            'integration', 'derivative', 'calculus', 'equation'
        ];

        let count = 0;
        technicalTerms.forEach((term) => {
            if (answer.includes(term)) count++;
        });

        // Bonus up to 10 points for using technical terms
        return Math.min(10, count * 2);
    }

    /**
     * Generate natural language feedback
     */
    private static generateFeedback(
        score: number,
        matched: string[],
        missed: string[],
        question: Question
    ): string {
        let feedback = '';

        if (score >= 90) {
            feedback = `Excellent answer! You've covered all the key concepts. `;
            feedback += `I particularly liked how you mentioned ${matched.slice(0, 2).join(' and ')}.`;
        } else if (score >= 75) {
            feedback = `Good answer! You've got the main points. `;
            if (missed.length > 0) {
                feedback += `You could strengthen your answer by mentioning ${missed.slice(0, 2).join(' or ')}.`;
            }
        } else if (score >= 60) {
            feedback = `You're on the right track, but there's room for improvement. `;
            feedback += `You covered ${matched.length} out of ${matched.length + missed.length} key concepts. `;
            if (missed.length > 0) {
                feedback += `Try to include: ${missed.slice(0, 3).join(', ')}.`;
            }
        } else if (score >= 40) {
            feedback = `Your answer needs more detail. `;
            feedback += `You mentioned ${matched.join(' and ')}, which is good. `;
            feedback += `But you should also explain: ${missed.slice(0, 3).join(', ')}.`;
        } else {
            feedback = `Let's work on this together. `;
            if (question.hints && question.hints.length > 0) {
                feedback += `Here's a hint: ${question.hints[0]}`;
            } else {
                feedback += `Think about the fundamental concepts we discussed earlier.`;
            }
        }

        return feedback;
    }

    /**
     * Check if answer indicates confusion
     */
    static checkConfusion(answer: string): boolean {
        const confusionPhrases = [
            "i don't know",
            "not sure",
            "confused",
            "don't understand",
            "can you explain",
            "what do you mean",
            "i forgot",
            "no idea"
        ];

        const normalized = this.normalizeText(answer);
        return confusionPhrases.some(phrase => normalized.includes(phrase));
    }
}
