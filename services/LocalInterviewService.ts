
export interface BackendResponse {
    user_text: string;
    ai_text: string;
    audio_base64: string;
}

class LocalInterviewService {
    private backendUrl = "http://localhost:8001/process-turn";

    // Callbacks provided by App.tsx
    private onProgress: (status: string, progress?: number) => void = () => { };

    setStatusCallback(cb: (status: string, progress?: number) => void) {
        this.onProgress = cb;
    }

    async loadModels() {
        this.onProgress("Connecting to Python Brain...");
        const maxRetries = 60; // Wait up to 2 minutes for slow CPU model loading
        for (let i = 0; i < maxRetries; i++) {
            try {
                const res = await fetch("http://localhost:8001/health");
                if (res.ok) {
                    this.onProgress("Brain Connected 🧠");
                    return true;
                }
            } catch (e) {
                this.onProgress(`Connecting to AI Brain... (${i + 1}/${maxRetries})`);
                await new Promise(r => setTimeout(r, 2000));
            }
        }
        this.onProgress("Error: Start Python Server!");
        return false;
    }

    async resetConversation() {
        try {
            await fetch("http://localhost:8001/reset-conversation", { method: "POST" });
            console.log("🔄 Conversation reset");
        } catch (e) {
            console.error("Failed to reset conversation:", e);
        }
    }

    // Unused in server mode, but kept for interface compatibility
    async addDocument(_file: File) {
        console.warn("Document uploads handled by Python backend (Not implemented in this demo step)");
        return 0;
    }

    // Unused
    async processAndAddText(_name: string, _text: string) { return 0; }
    async processPdfBuffer(_name: string, _buffer: ArrayBuffer) { return 0; }

    // Unused - App.tsx handles the flow differently now
    async transcribeAudio(_blob: Blob) { return ""; }
    async generateResponse(_history: any[]) { return ""; }
    async speakResponse(_text: string) { return { audio: new Float32Array(), sampling_rate: 0 }; }

    // Main Function: Send Audio -> Get Response
    async processAudioTurn(audioBlob: Blob): Promise<BackendResponse> {
        this.onProgress("Sending Audio...", 10);

        const formData = new FormData();
        // Ensure filename ends in .webm or .wav for server detection
        formData.append("file", audioBlob, "input.webm");

        try {
            this.onProgress("Transcribing...", 30);
            const res = await fetch(this.backendUrl, {
                method: "POST",
                body: formData
            });

            if (!res.ok) {
                const err = await res.text();
                throw new Error(`Server Error: ${err}`);
            }

            this.onProgress("Thinking...", 60);
            const data: BackendResponse = await res.json();
            this.onProgress("Speaking...", 90);
            return data;

        } catch (error) {
            console.error("Backend Call Failed:", error);
            this.onProgress("Error", 0);
            throw error;
        }
    }
}

export const localInterviewService = new LocalInterviewService();
