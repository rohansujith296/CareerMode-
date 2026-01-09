import { useEffect, useRef } from 'react';

interface VoiceVisualizerProps {
    isActive: boolean;
}

export default function VoiceVisualizer({ isActive }: VoiceVisualizerProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number | null>(null); // Initialize with null

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Set canvas size
        const resizeCanvas = () => {
            canvas.width = canvas.offsetWidth;
            canvas.height = canvas.offsetHeight;
        };
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        // Animation variables
        let phase = 0;
        const bars = 50;

        const animate = () => {
            if (!isActive) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                // Draw idle line
                ctx.beginPath();
                ctx.moveTo(0, canvas.height / 2);
                ctx.strokeStyle = 'rgba(75, 85, 99, 0.5)'; // gray-600 with opacity
                ctx.lineWidth = 2;
                ctx.lineTo(canvas.width, canvas.height / 2);
                ctx.stroke();
                return;
            }

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const width = canvas.width;
            const height = canvas.height;
            const centerY = height / 2;
            const barWidth = width / bars;

            ctx.fillStyle = 'rgba(147, 51, 234, 0.6)'; // purple-600

            for (let i = 0; i < bars; i++) {
                const x = i * barWidth;
                // Create wave effect
                const noise = Math.sin(i * 0.2 + phase) * Math.cos(i * 0.1 - phase);
                const amplitude = 30 * Math.random() * (1 + noise); // Random height based on "audio"
                const barHeight = Math.max(4, amplitude);

                // Draw mirrored bars from center
                ctx.fillRect(x, centerY - barHeight / 2, barWidth - 2, barHeight);
            }

            phase += 0.1;
            animationRef.current = requestAnimationFrame(animate);
        };

        if (isActive) {
            animate();
        } else {
            // Run once to clear/draw idle state
            requestAnimationFrame(animate);
        }

        return () => {
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
            window.removeEventListener('resize', resizeCanvas);
        };
    }, [isActive]);

    return (
        <div className="w-full h-32 bg-black/20 rounded-xl overflow-hidden border border-white/5 backdrop-blur-sm">
            <canvas ref={canvasRef} className="w-full h-full" />
        </div>
    );
}
