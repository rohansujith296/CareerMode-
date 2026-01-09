export class SpeechEngine {
    private recognition: any = null;
    private synthesis: SpeechSynthesis | null = null;
    private currentUtterance: SpeechSynthesisUtterance | null = null;

    constructor() {
        if (typeof window !== 'undefined') {
            // Speech Recognition
            const SpeechRecognition = (window as any).SpeechRecognition ||
                (window as any).webkitSpeechRecognition;

            if (SpeechRecognition) {
                this.recognition = new SpeechRecognition();
                this.recognition.continuous = false;
                this.recognition.interimResults = true;
                this.recognition.lang = 'en-US';
                this.recognition.maxAlternatives = 1;
            }

            // Speech Synthesis
            this.synthesis = window.speechSynthesis;
        }
    }

    /**
     * Start listening for speech
     */
    startListening(
        onResult: (transcript: string, isFinal: boolean) => void,
        onError?: (error: any) => void
    ): void {
        if (!this.recognition) {
            console.error('Speech recognition not supported');
            onError?.('Speech recognition not supported in this browser');
            return;
        }

        this.recognition.onresult = (event: any) => {
            const last = event.results.length - 1;
            const transcript = event.results[last][0].transcript;
            const isFinal = event.results[last].isFinal;

            onResult(transcript, isFinal);
        };

        this.recognition.onerror = (event: any) => {
            console.error('Speech recognition error:', event.error);
            onError?.(event.error);
        };

        this.recognition.onend = () => {
            // Auto restart if needed
            console.log('Speech recognition ended');
        };

        try {
            this.recognition.start();
        } catch (error) {
            console.error('Failed to start recognition:', error);
            onError?.(error);
        }
    }

    /**
     * Stop listening
     */
    stopListening(): void {
        if (this.recognition) {
            try {
                this.recognition.stop();
            } catch (error) {
                console.error('Failed to stop recognition:', error);
            }
        }
    }

    /**
     * Speak text using TTS
     */
    speak(
        text: string,
        onStart?: () => void,
        onEnd?: () => void,
        onError?: (error: any) => void
    ): void {
        if (!this.synthesis) {
            console.error('Speech synthesis not supported');
            onError?.('Speech synthesis not supported in this browser');
            return;
        }

        // Cancel any ongoing speech
        this.synthesis.cancel();

        // Create utterance
        this.currentUtterance = new SpeechSynthesisUtterance(text);

        // Configure voice
        const voices = this.synthesis.getVoices();
        const englishVoice = voices.find(voice =>
            voice.lang.startsWith('en') && voice.name.includes('Female')
        ) || voices.find(voice => voice.lang.startsWith('en'));

        if (englishVoice) {
            this.currentUtterance.voice = englishVoice;
        }

        // Configure speech parameters
        this.currentUtterance.rate = 1.0;    // Normal speed
        this.currentUtterance.pitch = 1.0;   // Normal pitch
        this.currentUtterance.volume = 1.0;  // Full volume

        // Event handlers
        this.currentUtterance.onstart = () => {
            onStart?.();
        };

        this.currentUtterance.onend = () => {
            onEnd?.();
        };

        this.currentUtterance.onerror = (event: any) => {
            console.error('Speech synthesis error:', event);
            onError?.(event);
        };

        // Speak
        this.synthesis.speak(this.currentUtterance);
    }

    /**
     * Stop speaking
     */
    stopSpeaking(): void {
        if (this.synthesis) {
            this.synthesis.cancel();
        }
    }

    /**
     * Check if browser supports speech features
     */
    static checkSupport(): {
        recognition: boolean;
        synthesis: boolean;
    } {
        const hasRecognition = typeof window !== 'undefined' &&
            ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

        const hasSynthesis = typeof window !== 'undefined' &&
            'speechSynthesis' in window;

        return {
            recognition: hasRecognition,
            synthesis: hasSynthesis,
        };
    }
}
