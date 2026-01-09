import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
// REMOVED: GoogleGenAI, LiveServerMessage, Modality
import {
  RefreshCw,
  RotateCcw,
  BrainCircuit,
  Activity,
  Settings2,
  Database,
  ClipboardCheck,
  Zap,
  Eraser,
  Maximize,
  Minimize,
  Scaling,
  MousePointer2,
  PlusCircle,
  X,
  Briefcase,
  GraduationCap,
  Users,
  ArrowRight,
  Globe,
  ExternalLink,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Timer,
  CheckSquare,
  XCircle,
  Clock,
  Mic,
  Upload,
  FileText,
  Image as ImageIcon,
  Send
} from 'lucide-react';
import SimulationScene from './components/SimulationScene';
import { BeamType, ForceState, SimulationConfig, ViewMode, AssessmentQuestion, QuestionType, UserResponse } from './types';
import { getPhysicsExplanation, generateCompetitiveQuestions, generateQuestionsFromAsset } from './services/geminiService';
import InterviewInterface from './src/components/interview/InterviewInterface';

// --- AUDIO UTILS FOR LOCAL RECORDING ---

const App: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.CAREER);

  // Analysis State
  const [config, setConfig] = useState<SimulationConfig>({
    mode: BeamType.SIMPLY_SUPPORTED,
    length: 10,
    weightPosition: 0.5,
    weightValue: 250,
    isDropped: true,
    showDiagrams: true,
  });

  // Assessment State
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<number>(0);

  // Exam Management State
  const [responses, setResponses] = useState<Record<number, UserResponse>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [groundingSources, setGroundingSources] = useState<{ title: string, uri: string }[]>([]);

  // University Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isAnalyzingFile, setIsAnalyzingFile] = useState(false);



  // Plotting UI State
  const [sfdRange, setSfdRange] = useState<number>(500);
  const [bmdRange, setBmdRange] = useState<number>(1000);
  const [maximizedPanel, setMaximizedPanel] = useState<'sfd' | 'bmd' | null>(null);
  const [plotCursorX, setPlotCursorX] = useState<number>(0);
  const [plotCursorY, setPlotCursorY] = useState<number>(0);

  const q = questions[currentQuestion];
  const isPlottingTask = q && viewMode === ViewMode.ASSESSMENT && q.type === QuestionType.PLOTTING;

  // Auto-generate questions when entering Assessment Mode
  useEffect(() => {
    if (viewMode === ViewMode.ASSESSMENT && questions.length === 0 && !isGenerating) {
      handleGenerateExam();
    }
  }, [viewMode]);

  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [isAskingAi, setIsAskingAi] = useState(false);

  // Timer Ref
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (viewMode === ViewMode.ASSESSMENT && !isSubmitted && questions.length > 0) {
      timerRef.current = setInterval(() => {
        setResponses(prev => {
          const current = prev[currentQuestion] || { timeSpent: 0 };
          return {
            ...prev,
            [currentQuestion]: {
              ...current,
              timeSpent: (current.timeSpent || 0) + 1
            }
          };
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [viewMode, isSubmitted, currentQuestion, questions.length]);



  // Auto scroll transcript - REMOVED OLD LOGIC




  // Helper to safely get current response
  const currentResponse = responses[currentQuestion] || { timeSpent: 0 };

  // Core Physics Engine
  const forces = useMemo((): ForceState => {
    const targetConfig = (viewMode === ViewMode.ANALYSIS || !q) ? config : {
      mode: q.beamType,
      length: q.length,
      weightPosition: q.loadPos,
      weightValue: q.loadVal
    };

    const { mode, length, weightPosition, weightValue } = targetConfig;
    const L = length;
    const x = weightPosition * L;

    if (mode === BeamType.SIMPLY_SUPPORTED) {
      const rb = (weightValue * x) / L;
      const ra = weightValue - rb;
      const maxMoment = (weightValue * x * (L - x)) / L;
      const maxShear = Math.max(ra, Math.abs(ra - weightValue));
      return { ra, rb, w: weightValue, maxMoment, maxShear, momentValues: [], shearValues: [] };
    } else {
      const ra = weightValue;
      const maxMoment = weightValue * x;
      const maxShear = weightValue;
      return { ra, rb: 0, w: weightValue, maxMoment, maxShear, momentValues: [], shearValues: [] };
    }
  }, [config, viewMode, currentQuestion, q]);

  const handleReset = () => {
    setConfig(prev => ({ ...prev, isDropped: false }));
    setMaximizedPanel(null);
  };

  const handleAiTutor = async () => {
    if (!q && viewMode === ViewMode.ASSESSMENT) return;

    setIsAskingAi(true);
    const explanation = await getPhysicsExplanation(
      viewMode === ViewMode.ANALYSIS ? config.mode : q.beamType,
      Math.round((viewMode === ViewMode.ANALYSIS ? config.weightPosition : q.loadPos) * 100),
      forces.ra,
      forces.rb,
      viewMode === ViewMode.ANALYSIS ? config.weightValue : q.loadVal
    );
    setAiExplanation(explanation);
    setIsAskingAi(false);
  };

  // --- HARDCODED GATE QUESTIONS (NO TOKENS REQUIRED) ---
  // --- HARDCODED GATE QUESTIONS (NO TOKENS REQUIRED) ---
  const MOCK_GATE_QUESTIONS: AssessmentQuestion[] = [
    {
      id: 1,
      type: QuestionType.MCQ,
      text: "A simply supported beam of span 'L' carries a concentrated load 'W' at its mid-span. The maximum bending moment is: [GATE 2024]",
      beamType: BeamType.SIMPLY_SUPPORTED,
      length: 10,
      loadPos: 0.5,
      loadVal: 50, // Dummy for vis
      options: ["WL/2", "WL/4", "WL/8", "WL"],
      correctAnswerIndex: 1,
      explanation: "For a simply supported beam with a point load W at the center, Max Moment = (W * L) / 4.",
      difficulty: 'Easy'
    },
    {
      id: 2,
      type: QuestionType.CALCULATION,
      text: "A cantilever beam of length 4m carries a point load of 20kN at the free end. Calculate the Vertical Reaction (Ra) at the fixed support. [GATE 2011]",
      beamType: BeamType.CANTILEVER,
      length: 4,
      loadPos: 1.0,
      loadVal: 20,
      correctRa: 20,
      correctRb: 0,
      explanation: "For a cantilever, Vertical Reaction Ra equals the total downward load. Ra = 20 kN.",
      difficulty: 'Easy'
    },
    {
      id: 3,
      type: QuestionType.PLOTTING, // CHANGED TO PLOTTING
      text: "Sketch the Shear Force and Bending Moment diagrams for a simply supported beam with a point load at 1/4th span. [GATE 2022]",
      beamType: BeamType.SIMPLY_SUPPORTED,
      length: 8,
      loadPos: 0.25, // 2m / 8m
      loadVal: 40,
      // Target points not strictly validated in this mock, but type enables the plotting UI
      explanation: "The SFD has two rectangular blocks changing at the load. BMD is triangular with peak at the load.",
      difficulty: 'Medium'
    },
    {
      id: 4,
      type: QuestionType.CALCULATION,
      text: "In a simply supported beam of 10m length with a 100kN load at 2m from the left support, calculate the Reaction Rb. [GATE 2018]",
      beamType: BeamType.SIMPLY_SUPPORTED,
      length: 10,
      loadPos: 0.2, // 2m / 10m
      loadVal: 100,
      correctRa: 80,
      correctRb: 20,
      explanation: "Taking moments about A: 100*2 - Rb*10 = 0 => Rb = 20kN. Ra = 100 - 20 = 80kN.",
      difficulty: 'Medium'
    },
    {
      id: 5,
      type: QuestionType.MCQ,
      text: "The point of contraflexure occurs in a beam where: [GATE 2015]",
      beamType: BeamType.SIMPLY_SUPPORTED,
      length: 8,
      loadPos: 0.5,
      loadVal: 0,
      options: ["Shear force is zero", "Bending moment is zero", "Bending moment changes sign", "Shear force changes sign"],
      correctAnswerIndex: 2,
      explanation: "Point of contraflexure is the point where the bending moment curve crosses the axis (changes sign from sagging to hogging or vice-versa).",
      difficulty: 'Hard'
    }
  ];

  const handleGenerateExam = async () => {
    setIsGenerating(true);
    setIsSubmitted(false);
    setResponses({});

    // MOCK LOADING DELAY (Simulate AI Generation)
    setTimeout(() => {
      const newQuestions = MOCK_GATE_QUESTIONS;
      // Mock sources
      const sources = [
        { title: "GATE 2024 Civil Paper", uri: "https://gate.iitk.ac.in/" },
        { title: "NPTEL Structural Analysis", uri: "https://nptel.ac.in/" }
      ];

      setQuestions(newQuestions);
      setGroundingSources(sources);
      setCurrentQuestion(0);
      handleReset();
      setIsGenerating(false);
    }, 3000); // 3 seconds delay
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzingFile(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      if (event.target?.result) {
        const base64String = event.target.result.toString().split(',')[1];
        const mimeType = file.type;

        const newQuestions = await generateQuestionsFromAsset(base64String, mimeType);

        if (newQuestions && newQuestions.length > 0) {
          setQuestions(newQuestions);
          setGroundingSources([{ title: `Uploaded File: ${file.name}`, uri: '#' }]);
          setCurrentQuestion(0);
          setResponses({});
          setIsSubmitted(false);
          setViewMode(ViewMode.ASSESSMENT); // Switch to assessment mode with the new questions
        } else {
          alert("Could not extract questions. Please try a clearer image or a different file.");
        }
        setIsAnalyzingFile(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // --- LOCAL AI LOGIC ---







  const handleRestartExam = () => {
    setQuestions([]);
    setIsSubmitted(false);
    setResponses({});
    setCurrentQuestion(0);
  };

  const updateResponse = (updates: Partial<UserResponse>) => {
    setResponses(prev => ({
      ...prev,
      [currentQuestion]: {
        ...(prev[currentQuestion] || { timeSpent: 0 }),
        ...updates
      }
    }));
  };

  const handlePlotClick = (diagram: 'sfd' | 'bmd', x: number, y: number) => {
    if (isSubmitted) return;
    const key = diagram === 'sfd' ? 'sfdPoints' : 'bmdPoints';
    const currentPoints = currentResponse[key] || [];

    const existingIndex = currentPoints.findIndex(p => Math.abs(p.x - x) < 1.0);
    let newPoints;

    if (existingIndex >= 0) {
      newPoints = currentPoints.filter((_, i) => i !== existingIndex);
    } else {
      newPoints = [...currentPoints, { x, y }].sort((a, b) => a.x - b.x);
    }

    updateResponse({ [key]: newPoints });
  };

  const handleManualPlot = () => {
    if (!maximizedPanel || !q) return;
    const xPercent = (plotCursorX / q.length) * 100;
    handlePlotClick(maximizedPanel, xPercent, plotCursorY);
  };

  const handleSubmit = () => {
    setIsSubmitted(true);
    setConfig(prev => ({ ...prev, showDiagrams: true }));
  };

  // --- SCORING LOGIC ---
  const calculateResult = (question: AssessmentQuestion, response: UserResponse) => {
    let isCorrect = false;

    if (question.type === QuestionType.CALCULATION) {
      const uRa = parseFloat(response.ra || "0");
      const uRb = parseFloat(response.rb || "0");
      // Allow slight tolerance
      isCorrect = Math.abs(uRa - (question.correctRa || 0)) < 1 &&
        (question.beamType === BeamType.CANTILEVER || Math.abs(uRb - (question.correctRb || 0)) < 1);
    } else if (question.type === QuestionType.PLOTTING) {
      const sfdCount = response.sfdPoints?.length || 0;
      const bmdCount = response.bmdPoints?.length || 0;
      isCorrect = sfdCount >= 3 && bmdCount >= 2;
    } else if (question.type === QuestionType.MCQ) {
      isCorrect = response.selectedOption === question.correctAnswerIndex;
    }

    return { isCorrect };
  };

  // --- RENDERERS ---

  const renderSinglePanel = (type: 'sfd' | 'bmd', title: string) => (
    <div className="relative w-full h-full bg-[#020617] rounded-3xl overflow-hidden border border-cyan-500/10 shadow-lg group">
      <div className="absolute top-3 right-3 z-20 flex gap-2">
        <span className="px-3 py-1 bg-black/50 text-cyan-400 text-[10px] font-bold uppercase tracking-widest rounded-full backdrop-blur-sm border border-cyan-500/20">{title}</span>
        <button
          onClick={() => setMaximizedPanel(type)}
          className="p-1.5 bg-black/60 hover:bg-cyan-500 hover:text-black border border-white/10 hover:border-cyan-400 rounded-lg text-white transition-all backdrop-blur-md"
        >
          <Maximize size={16} />
        </button>
      </div>
      {q && (
        <SimulationScene
          mode={q.beamType}
          length={q.length}
          weightPosition={q.loadPos}
          isDropped={true}
          forces={forces}
          showDiagrams={isSubmitted} // Show correct answer after submit
          isPlottingMode={!isSubmitted}
          userSfdPoints={currentResponse.sfdPoints}
          userBmdPoints={currentResponse.bmdPoints}
          sfdRange={sfdRange}
          bmdRange={bmdRange}
          onPlotClick={handlePlotClick}
          displaySection={type}
        />
      )}
    </div>
  );

  const renderMaximizedOverlay = () => {
    if (!maximizedPanel || !q) return null;
    const isSfd = maximizedPanel === 'sfd';
    const rangeMax = isSfd ? sfdRange : bmdRange;

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        className="fixed inset-4 md:inset-8 z-[100] bg-[#020617] rounded-[2.5rem] border-2 border-cyan-500/50 shadow-[0_0_150px_rgba(6,182,212,0.2)] overflow-hidden flex flex-col md:flex-row"
      >
        <div className="flex-1 relative h-full">
          <div className="absolute top-4 right-4 z-20">
            <button onClick={() => setMaximizedPanel(null)} className="p-3 bg-black/60 hover:bg-cyan-500 text-white hover:text-black border border-white/10 rounded-xl transition-all"><Minimize size={24} /></button>
          </div>
          <SimulationScene
            mode={q.beamType} length={q.length} weightPosition={q.loadPos} isDropped={true} forces={forces} showDiagrams={isSubmitted} isPlottingMode={!isSubmitted}
            userSfdPoints={currentResponse.sfdPoints} userBmdPoints={currentResponse.bmdPoints} sfdRange={sfdRange} bmdRange={bmdRange}
            onPlotClick={handlePlotClick} displaySection={maximizedPanel} cursorX={plotCursorX}
          />
        </div>

        {!isSubmitted && (
          <div className="w-full md:w-80 bg-gray-900/90 backdrop-blur-xl border-l border-white/10 p-6 flex flex-col gap-6">
            <div className="flex items-center gap-2 text-cyan-400 font-black uppercase tracking-widest text-sm border-b border-white/10 pb-4">
              <MousePointer2 size={16} /> Precision Plotter
            </div>
            {/* Controls */}
            <div className="space-y-3">
              <div className="flex justify-between text-xs font-bold text-gray-400 uppercase">
                <span>Cursor X Position</span>
                <span className="text-white font-mono">{plotCursorX.toFixed(2)}m</span>
              </div>
              <input type="range" min="0" max={q.length} step="0.25" value={plotCursorX} onChange={(e) => setPlotCursorX(parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg accent-yellow-400 cursor-pointer" />
              <div className="flex justify-between text-[10px] text-gray-600 font-mono"><span>0m</span><span>{q.length}m</span></div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between text-xs font-bold text-gray-400 uppercase">
                <span>Value ({isSfd ? 'kN' : 'kNm'})</span>
                <span className="text-white font-mono">{plotCursorY.toFixed(0)}</span>
              </div>
              <input type="range" min={-rangeMax} max={rangeMax} step={10} value={plotCursorY} onChange={(e) => setPlotCursorY(parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg accent-cyan-400 cursor-pointer" />
              <div className="flex justify-between text-[10px] text-gray-600 font-mono"><span>-{rangeMax}</span><span>+{rangeMax}</span></div>
            </div>

            <button onClick={handleManualPlot} className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-cyan-950 font-black uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95">
              <PlusCircle size={18} /> Plot Point
            </button>

            <div className="h-px bg-white/10 my-2"></div>

            <div className="space-y-3 opacity-60 hover:opacity-100 transition-opacity">
              <div className="flex items-center gap-2 text-[10px] text-gray-400 uppercase font-bold"><Settings2 size={12} /> Axis Scale</div>
              <input type="range" min="100" max={isSfd ? 2000 : 5000} step="100" value={isSfd ? sfdRange : bmdRange} onChange={(e) => isSfd ? setSfdRange(Number(e.target.value)) : setBmdRange(Number(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg accent-gray-500" />
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  const renderExamResults = () => {
    const totalQuestions = questions.length;
    let correctCount = 0;
    const results = questions.map((qn, idx) => {
      const resp = responses[idx] || { timeSpent: 0 };
      const { isCorrect } = calculateResult(qn, resp);
      if (isCorrect) correctCount++;
      return { qn, resp, isCorrect, idx };
    });

    const totalTime = (Object.values(responses) as UserResponse[]).reduce((acc, curr) => acc + (curr.timeSpent || 0), 0);
    const scorePercent = Math.round((correctCount / totalQuestions) * 100);

    return (
      <div className="w-full max-w-6xl mx-auto pb-20 animate-in fade-in zoom-in duration-500">
        {/* Header Score Card */}
        <div className="bg-gradient-to-r from-cyan-950 to-blue-950 rounded-[2.5rem] p-8 md:p-12 mb-12 border border-cyan-500/20 shadow-[0_0_60px_rgba(6,182,212,0.15)] flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl md:text-5xl font-black italic uppercase tracking-tighter text-white">Exam Results</h2>
            <p className="text-cyan-400/60 font-mono text-sm">Session Complete</p>
          </div>
          <div className="flex gap-8">
            <div className="flex flex-col items-center">
              <span className="text-5xl font-black text-white">{scorePercent}%</span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-500">Total Score</span>
            </div>
            <div className="w-px bg-white/10 h-16"></div>
            <div className="flex flex-col items-center">
              <span className="text-5xl font-black text-white">{Math.floor(totalTime / 60)}<small className="text-lg">m</small> {totalTime % 60}<small className="text-lg">s</small></span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-500">Time Taken</span>
            </div>
          </div>
          <button onClick={handleRestartExam} className="px-8 py-4 bg-cyan-500 text-cyan-950 font-black uppercase tracking-widest rounded-2xl hover:bg-white hover:scale-105 transition-all shadow-xl flex items-center gap-2">
            <RotateCcw size={20} /> Retake Test
          </button>
        </div>

        {/* Detailed Question Review */}
        <div className="grid gap-6">
          {results.map(({ qn, resp, isCorrect, idx }) => (
            <div key={idx} className="bg-white/5 border border-white/5 rounded-3xl p-6 md:p-8 hover:border-white/10 transition-colors">
              <div className="flex items-start justify-between gap-4 mb-6 border-b border-white/5 pb-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="px-3 py-1 bg-black/40 rounded-lg text-[10px] font-bold text-gray-400 uppercase tracking-widest">Question {idx + 1}</span>
                    <span className={`flex items-center gap-1 text-xs font-bold uppercase ${isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                      {isCorrect ? <CheckSquare size={14} /> : <XCircle size={14} />} {isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-gray-500 font-mono">
                      <Clock size={12} /> {resp.timeSpent || 0}s
                    </span>
                  </div>
                  <h3 className="text-lg text-white font-medium leading-relaxed">{qn.text}</h3>
                </div>
                <span className={`px-2 py-1 rounded border text-[9px] ${qn.difficulty === 'Easy' ? 'border-green-500/30 text-green-400' : qn.difficulty === 'Medium' ? 'border-yellow-500/30 text-yellow-400' : 'border-red-500/30 text-red-400'}`}>
                  {qn.difficulty}
                </span>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Your Answer</h4>
                  {qn.type === QuestionType.MCQ ? (
                    <div className={`p-4 rounded-xl border ${isCorrect ? 'bg-green-500/10 border-green-500/30 text-green-300' : 'bg-red-500/10 border-red-500/30 text-red-300'}`}>
                      {resp.selectedOption !== undefined ? qn.options?.[resp.selectedOption] : "No Answer Selected"}
                    </div>
                  ) : qn.type === QuestionType.CALCULATION ? (
                    <div className="flex gap-4">
                      <div className={`flex-1 p-3 rounded-xl border ${Math.abs(parseFloat(resp.ra || '0') - (qn.correctRa || 0)) < 1 ? 'border-green-500/30 bg-green-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
                        <div className="text-[9px] uppercase text-gray-500">Ra</div>
                        <div className="text-xl font-mono">{resp.ra || 0} kN</div>
                      </div>
                      <div className={`flex-1 p-3 rounded-xl border ${qn.beamType !== BeamType.CANTILEVER && Math.abs(parseFloat(resp.rb || '0') - (qn.correctRb || 0)) < 1 ? 'border-green-500/30 bg-green-500/5' : qn.beamType !== BeamType.CANTILEVER ? 'border-red-500/30 bg-red-500/5' : 'border-white/10'}`}>
                        <div className="text-[9px] uppercase text-gray-500">Rb</div>
                        <div className="text-xl font-mono">{resp.rb || 0} kN</div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-gray-400 italic">See Diagrams (User Plots shown in dots)</div>
                  )}
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-cyan-500">Correct Answer / Explanation</h4>
                  {qn.type === QuestionType.MCQ ? (
                    <div className="p-4 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-cyan-100">
                      <div className="font-bold mb-1">{qn.options?.[qn.correctAnswerIndex || 0]}</div>
                      <div className="text-xs opacity-70 leading-relaxed border-t border-cyan-500/20 pt-2 mt-2">{qn.explanation}</div>
                    </div>
                  ) : qn.type === QuestionType.CALCULATION ? (
                    <div className="flex gap-4">
                      <div className="flex-1 p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/20">
                        <div className="text-[9px] uppercase text-cyan-500">Correct Ra</div>
                        <div className="text-xl font-mono text-cyan-100">{qn.correctRa} kN</div>
                      </div>
                      {qn.beamType === BeamType.SIMPLY_SUPPORTED && (
                        <div className="flex-1 p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/20">
                          <div className="text-[9px] uppercase text-cyan-500">Correct Rb</div>
                          <div className="text-xl font-mono text-cyan-100">{qn.correctRb} kN</div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-sm text-cyan-400 italic">Correct SFD & BMD are shown as solid lines in the visualization.</div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {groundingSources.length > 0 && (
          <div className="mt-12 p-6 rounded-3xl border border-white/5 bg-black/40">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500 mb-4">
              <Globe size={14} /> Exam Sources & References
            </div>
            <div className="flex flex-wrap gap-3">
              {groundingSources.map((source, idx) => (
                <a key={idx} href={source.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-gray-400 hover:text-cyan-400 bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full transition-colors">
                  <ExternalLink size={12} /> {source.title}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderUniversityUpload = () => (
    <div className="w-full h-full flex flex-col items-center justify-center p-8 animate-in fade-in duration-500">
      <div className="w-full max-w-2xl bg-[#020617]/80 backdrop-blur-xl border border-purple-500/20 rounded-[2.5rem] p-12 flex flex-col items-center text-center shadow-[0_0_100px_rgba(168,85,247,0.1)]">
        <div className="w-20 h-20 bg-purple-500/10 rounded-3xl flex items-center justify-center border border-purple-500/20 mb-6 shadow-[0_0_30px_rgba(168,85,247,0.15)]">
          {isAnalyzingFile ? <Loader2 className="animate-spin text-purple-400" size={40} /> : <GraduationCap size={40} className="text-purple-400" />}
        </div>

        <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter mb-3">
          University <span className="text-purple-400 neon-glow">Paper Analysis</span>
        </h2>
        <p className="text-gray-400 text-sm max-w-md mb-10 font-mono">
          Upload a previous year question paper (PDF or Image). Our AI will scan for structural analysis problems and generate an interactive mock test for you.
        </p>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept="image/*,application/pdf"
          className="hidden"
        />

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isAnalyzingFile}
          className={`group w-full h-48 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center gap-4 transition-all ${isAnalyzingFile ? 'border-purple-500/50 bg-purple-500/5' : 'border-gray-700 hover:border-purple-500 hover:bg-purple-500/5'}`}
        >
          {isAnalyzingFile ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="animate-spin text-purple-500" size={32} />
              <span className="text-xs font-bold uppercase tracking-widest text-purple-400 animate-pulse">Analyzing Document...</span>
            </div>
          ) : (
            <>
              <div className="flex gap-4 opacity-50 group-hover:opacity-100 transition-opacity">
                <ImageIcon size={24} className="text-gray-500 group-hover:text-purple-400" />
                <FileText size={24} className="text-gray-500 group-hover:text-purple-400" />
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-sm font-bold text-gray-300 group-hover:text-white uppercase tracking-wider">Click to Upload</span>
                <span className="text-[10px] text-gray-500 font-mono">Supports JPG, PNG, PDF</span>
              </div>
            </>
          )}
        </button>

        <div className="mt-8 flex items-center gap-2 text-[10px] text-gray-500 font-mono">
          <Upload size={12} /> Secure processing powered by Gemini 2.0
        </div>
      </div>
    </div>
  );

  const renderInterviewMode = () => (
    <div className="w-full h-full flex flex-col items-center justify-center p-8 animate-in fade-in duration-500 relative overflow-hidden">
      <InterviewInterface />
    </div>
  );


  const renderContentArea = () => {
    // Loading State
    if (viewMode === ViewMode.ASSESSMENT && questions.length === 0) {
      return (
        <div className="w-full h-full bg-navy-950/40 rounded-[2rem] border border-cyan-500/10 flex flex-col items-center justify-center gap-6">
          <Loader2 className="animate-spin text-cyan-500" size={64} />
          <div className="text-center">
            <h3 className="text-2xl font-black text-white uppercase italic tracking-wider mb-2">Generating Exam</h3>
            <p className="text-gray-400 font-mono text-sm">Searching competitive archives & structuring problems...</p>
          </div>
        </div>
      );
    }

    if (q) {
      // For any exam question (MCQ, Calc, OR Plotting), show the beam state.
      // IF Plotting task: Show 'Reference Beam' + Plotting Panels
      // IF MCQ/Calc: Show 'Reference Beam' ONLY (Hide answers/diagrams until submitted)

      return (
        <div className="w-full h-full flex flex-col gap-4">
          {/* Reference Beam (Always Visible for Question Context) */}
          <div className={`${isPlottingTask ? 'h-40' : 'flex-1'} relative bg-navy-950/40 rounded-3xl border border-cyan-500/10 overflow-hidden shrink-0 transition-all`}>
            {isPlottingTask && <div className="absolute top-2 left-4 text-[10px] text-cyan-500 font-bold uppercase tracking-widest opacity-50 z-10">Reference Beam</div>}
            <SimulationScene
              mode={q.beamType}
              length={q.length}
              weightPosition={q.loadPos}
              isDropped={true}
              forces={forces}
              showDiagrams={isSubmitted} // CRITICAL: strictly based on submission status
              displaySection={isPlottingTask ? 'beam' : 'all'} // If MCQ/Calc, we 'could' show 'all' but with showDiagrams=false, it just shows the beam.
            />
          </div>

          {/* If Plotting Task, Show Interactive Panels */}
          {isPlottingTask && (
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 min-h-[400px]">
              {renderSinglePanel('sfd', 'Shear Force')}
              {renderSinglePanel('bmd', 'Bending Moment')}
            </div>
          )}
        </div>
      );
    }

    // Default Fallback (Analysis Mode)
    return (
      <div className="w-full h-full bg-navy-950/40 rounded-[2rem] border border-cyan-500/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative overflow-hidden">
        <SimulationScene
          mode={config.mode} length={config.length} weightPosition={config.weightPosition} isDropped={config.isDropped} forces={forces} showDiagrams={config.showDiagrams || isSubmitted} displaySection='all'
        />
      </div>
    );
  };

  // --- MAIN RENDER ---
  const renderCareerHub = () => (
    <div className="w-full h-full flex flex-col items-center justify-center p-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl">
        {/* GATE CARD */}
        <button
          onClick={() => { setQuestions([]); setViewMode(ViewMode.ASSESSMENT); }}
          className="group relative h-96 bg-white/5 border border-cyan-500/20 rounded-[2rem] p-8 flex flex-col items-center justify-center gap-6 hover:bg-cyan-500/10 hover:border-cyan-500 transition-all duration-500 text-left overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/0 via-cyan-500/0 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="w-20 h-20 rounded-2xl bg-cyan-500/20 flex items-center justify-center border border-cyan-500/30 group-hover:scale-110 transition-transform duration-500 shadow-[0_0_30px_rgba(6,182,212,0.2)]">
            <ClipboardCheck size={40} className="text-cyan-400" />
          </div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter group-hover:text-cyan-300 transition-colors">GATE / Competitive</h3>
            <p className="text-center text-sm text-gray-400 font-mono">Master technical concepts with specialized assessments designed for high-performance exams.</p>
          </div>
          <div className="mt-auto flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-cyan-500 group-hover:text-white transition-colors">
            Start Exam <ArrowRight size={14} />
          </div>
        </button>

        {/* UNIVERSITY CARD */}
        <button
          onClick={() => setViewMode(ViewMode.UNIVERSITY)}
          className="group relative h-96 bg-white/5 border border-purple-500/20 rounded-[2rem] p-8 flex flex-col items-center justify-center gap-6 hover:bg-purple-500/10 hover:border-purple-500 transition-all duration-500 text-left overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/0 via-purple-500/0 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="w-20 h-20 rounded-2xl bg-purple-500/20 flex items-center justify-center border border-purple-500/30 group-hover:scale-110 transition-transform duration-500 shadow-[0_0_30px_rgba(168,85,247,0.2)]">
            <GraduationCap size={40} className="text-purple-400" />
          </div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter group-hover:text-purple-300 transition-colors">University Exams</h3>
            <p className="text-center text-sm text-gray-400 font-mono">Upload previous year papers to generate targeted practice sets for your specific semester.</p>
          </div>
          <div className="mt-auto flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-purple-500 group-hover:text-white transition-colors">
            Upload Paper <Upload size={14} />
          </div>
        </button>

        {/* INTERVIEW CARD */}
        <button
          onClick={() => setViewMode(ViewMode.INTERVIEW)}
          className="group relative h-96 bg-white/5 border border-pink-500/20 rounded-[2rem] p-8 flex flex-col items-center justify-center gap-6 hover:bg-pink-500/10 hover:border-pink-500 transition-all duration-500 text-left overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-pink-500/0 via-pink-500/0 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="w-20 h-20 rounded-2xl bg-pink-500/20 flex items-center justify-center border border-pink-500/30 group-hover:scale-110 transition-transform duration-500 shadow-[0_0_30px_rgba(236,72,153,0.2)]">
            <Users size={40} className="text-pink-400" />
          </div>
          <div className="relative z-10 flex flex-col items-center gap-2">
            <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter group-hover:text-pink-300 transition-colors">Mock Interview</h3>
            <p className="text-center text-sm text-gray-400 font-mono">Face an AI senior engineer. Test your intuition and verbal reasoning in a live voice session.</p>
          </div>
          <div className="mt-auto flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-pink-500 group-hover:text-white transition-colors">
            Start Session <Mic size={14} />
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-screen grid-bg text-white flex flex-row p-0 overflow-hidden font-['Exo_2']">

      {/* SIDEBAR NAVIGATION */}
      <nav className="w-20 bg-black/60 border-r border-white/5 flex flex-col items-center py-8 gap-8 backdrop-blur-xl z-50">
        <div className="w-12 h-12 bg-cyan-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.4)] mb-4">
          <Zap size={24} className="text-cyan-950 fill-cyan-950" />
        </div>
        <button onClick={() => { setViewMode(ViewMode.ANALYSIS); handleReset(); }} className={`group relative p-4 rounded-2xl transition-all ${viewMode === ViewMode.ANALYSIS ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-gray-500 hover:text-white'}`}>
          <Activity size={24} />
        </button>
        <button onClick={() => setViewMode(ViewMode.CAREER)} className={`group relative p-4 rounded-2xl transition-all ${viewMode === ViewMode.CAREER || viewMode === ViewMode.ASSESSMENT || viewMode === ViewMode.UNIVERSITY || viewMode === ViewMode.INTERVIEW ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-gray-500 hover:text-white'}`}>
          <Briefcase size={24} />
        </button>
      </nav>

      {/* CONTENT AREA */}
      <div className="flex-1 flex flex-col items-center p-4 sm:p-8 overflow-y-auto overflow-x-hidden">

        {/* HEADER */}
        <header className="w-full max-w-7xl flex flex-col md:flex-row items-center justify-between mb-8 gap-6 shrink-0">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 text-cyan-500 mb-1">
              <Database size={16} />
              <span className="text-[10px] font-mono tracking-widest uppercase opacity-60">
                {viewMode === ViewMode.ANALYSIS ? 'Engineering Module // v2.4' : viewMode === ViewMode.UNIVERSITY ? 'Document Analysis' : viewMode === ViewMode.INTERVIEW ? 'Live Voice Session' : isSubmitted ? 'Assessment Results' : 'Exam In Progress'}
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tighter uppercase italic">
              {viewMode === ViewMode.ANALYSIS ? (
                <>Beam<span className="text-cyan-400 neon-glow">Analysis</span></>
              ) : viewMode === ViewMode.CAREER ? (
                <>Career <span className="text-cyan-400 neon-glow">Mode</span></>
              ) : viewMode === ViewMode.UNIVERSITY ? (
                <>University <span className="text-purple-400 neon-glow">Exams</span></>
              ) : viewMode === ViewMode.INTERVIEW ? (
                <>Mock <span className="text-pink-400 neon-glow">Interview</span></>
              ) : (
                <>GATE / <span className="text-cyan-400 neon-glow">Competitive</span></>
              )}
            </h1>
          </div>

          {viewMode === ViewMode.ASSESSMENT && !isSubmitted && questions.length > 0 && (
            <div className="flex items-center gap-4 p-2 bg-cyan-950/20 rounded-xl border border-cyan-500/10 backdrop-blur-md">
              <div className="flex items-center gap-2 px-2">
                <button
                  onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
                  disabled={currentQuestion === 0}
                  className={`p-1 rounded-lg hover:bg-white/10 text-cyan-500 transition-colors ${currentQuestion === 0 ? 'opacity-30 cursor-not-allowed' : ''}`}
                >
                  <ChevronLeft size={16} />
                </button>

                <div className="flex items-center gap-1">
                  {questions.map((_, idx) => {
                    const hasAnswer = responses[idx] && (responses[idx].ra || responses[idx].selectedOption !== undefined || (responses[idx].sfdPoints?.length || 0) > 0);
                    return (
                      <button
                        key={idx}
                        onClick={() => setCurrentQuestion(idx)}
                        className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold transition-all relative ${currentQuestion === idx
                          ? 'bg-cyan-500 text-black shadow-[0_0_10px_rgba(6,182,212,0.5)]'
                          : hasAnswer
                            ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                            : 'bg-cyan-950/50 text-cyan-500/50 hover:bg-cyan-500/20 hover:text-cyan-400'
                          }`}
                      >
                        {idx + 1}
                        {hasAnswer && currentQuestion !== idx && <div className="absolute -top-1 -right-1 w-2 h-2 bg-cyan-500 rounded-full"></div>}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setCurrentQuestion(Math.min(questions.length - 1, currentQuestion + 1))}
                  disabled={currentQuestion === questions.length - 1}
                  className={`p-1 rounded-lg hover:bg-white/10 text-cyan-500 transition-colors ${currentQuestion === questions.length - 1 ? 'opacity-30 cursor-not-allowed' : ''}`}
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className="pl-4 border-l border-white/10 flex items-center gap-2 text-cyan-400 font-mono text-xs">
                <Timer size={14} className="animate-pulse" />
                <span>{Math.floor((responses[currentQuestion]?.timeSpent || 0) / 60)}:{(responses[currentQuestion]?.timeSpent || 0) % 60 < 10 ? '0' : ''}{(responses[currentQuestion]?.timeSpent || 0) % 60}</span>
              </div>
            </div>
          )}

          {viewMode !== ViewMode.CAREER && !isSubmitted && viewMode !== ViewMode.UNIVERSITY && viewMode !== ViewMode.INTERVIEW && (
            <div className="flex gap-4">
              <button onClick={handleReset} className="p-3 rounded-xl border border-white/10 text-white/60 hover:text-white transition-all"><RotateCcw size={20} /></button>
            </div>
          )}
          {(viewMode === ViewMode.UNIVERSITY || viewMode === ViewMode.INTERVIEW) && (
            <div className="flex gap-4">
              <button onClick={() => { setViewMode(ViewMode.CAREER); }} className="p-3 rounded-xl border border-white/10 text-white/60 hover:text-white transition-all"><X size={20} /></button>
            </div>
          )}
        </header>

        {viewMode === ViewMode.CAREER ? renderCareerHub() :
          viewMode === ViewMode.UNIVERSITY ? renderUniversityUpload() :
            viewMode === ViewMode.INTERVIEW ? renderInterviewMode() :
              isSubmitted ? renderExamResults() : (
                <main className="w-full max-w-7xl flex flex-col lg:grid lg:grid-cols-12 gap-8 items-start pb-20">

                  {/* VISUALIZATION CANVAS */}
                  <div className="lg:col-span-8 w-full h-[600px] relative">
                    {renderContentArea()}
                  </div>

                  {/* Maximized Overlay Portal */}
                  <AnimatePresence>
                    {renderMaximizedOverlay()}
                  </AnimatePresence>

                  {/* SIDEBAR CONTROLS */}
                  <div className="lg:col-span-4 w-full flex flex-col gap-6">
                    <section className="bg-gray-900/50 backdrop-blur-lg rounded-[2rem] p-8 border border-white/5 min-h-[420px] flex flex-col">
                      <div className="flex items-center justify-between mb-8 text-cyan-400 uppercase tracking-widest text-[10px] font-bold">
                        <div className="flex items-center gap-2">
                          {viewMode === ViewMode.ANALYSIS ? <Settings2 size={16} /> : <ClipboardCheck size={16} />}
                          {viewMode === ViewMode.ANALYSIS ? 'Parameters' : 'Task Prompt'}
                        </div>
                        {q?.difficulty && (
                          <span className={`px-2 py-1 rounded border text-[9px] ${q.difficulty === 'Easy' ? 'border-green-500/30 text-green-400' : q.difficulty === 'Medium' ? 'border-yellow-500/30 text-yellow-400' : 'border-red-500/30 text-red-400'}`}>
                            {q.difficulty}
                          </span>
                        )}
                      </div>

                      {viewMode === ViewMode.ANALYSIS ? (
                        // --- ANALYSIS CONTROLS ---
                        <div className="space-y-8">
                          <div className="space-y-4">
                            <div className="flex justify-between items-end"><label className="text-[10px] text-gray-400 uppercase font-mono flex items-center gap-2"><Scaling size={12} /> Span Length (m)</label><span className="text-xl font-mono text-white">{config.length}m</span></div>
                            <input type="range" min="5" max="20" step="1" value={config.length} onChange={(e) => setConfig(prev => ({ ...prev, length: parseInt(e.target.value) }))} className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
                          </div>
                          <div className="space-y-4">
                            <div className="flex justify-between items-end"><label className="text-[10px] text-gray-400 uppercase font-mono">Load Position</label><span className="text-xl font-mono text-white">{(config.weightPosition * config.length).toFixed(1)}m</span></div>
                            <input type="range" min="0" max="1" step="0.001" value={config.weightPosition} onChange={(e) => setConfig(prev => ({ ...prev, weightPosition: parseFloat(e.target.value) }))} className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-cyan-500" />
                          </div>
                          <div className="space-y-4">
                            <div className="flex justify-between items-end"><label className="text-[10px] text-gray-400 uppercase font-mono">Load Value</label><span className="text-xl font-mono text-white">{config.weightValue}kN</span></div>
                            <input type="range" min="10" max="500" step="10" value={config.weightValue} onChange={(e) => setConfig(prev => ({ ...prev, weightValue: parseInt(e.target.value) }))} className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-orange-500" />
                          </div>
                          <button onClick={() => setConfig(prev => ({ ...prev, showDiagrams: !prev.showDiagrams }))} className={`w-full py-4 border rounded-2xl font-black uppercase tracking-widest transition-all ${config.showDiagrams ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400' : 'border-white/10 text-white/40'}`}>
                            Toggle Diagrams
                          </button>
                        </div>
                      ) : (
                        // --- ASSESSMENT CONTROLS ---
                        <div className="space-y-6 flex-1 flex flex-col">
                          {questions.length === 0 ? (
                            <div className="flex flex-col gap-4 animate-pulse">
                              <div className="h-4 bg-white/10 rounded w-3/4"></div>
                              <div className="h-4 bg-white/10 rounded w-full"></div>
                              <div className="h-4 bg-white/10 rounded w-5/6"></div>
                            </div>
                          ) : (
                            <>
                              <p className="text-gray-300 text-sm leading-relaxed border-l-2 border-cyan-500 pl-4 py-2 bg-cyan-500/5">{q?.text}</p>

                              {/* INPUTS BASED ON TYPE */}
                              {q?.type === QuestionType.CALCULATION && (
                                <div className="grid grid-cols-1 gap-4">
                                  <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-bold text-gray-500">Find Ra (kN)</label>
                                    <input
                                      type="number"
                                      value={currentResponse.ra || ''}
                                      onChange={(e) => updateResponse({ ra: e.target.value })}
                                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white font-mono focus:border-cyan-500 outline-none"
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-bold text-gray-500">Find Rb (kN)</label>
                                    <input
                                      type="number"
                                      value={currentResponse.rb || ''}
                                      onChange={(e) => updateResponse({ rb: e.target.value })}
                                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white font-mono focus:border-cyan-500 outline-none"
                                    />
                                  </div>
                                </div>
                              )}

                              {q?.type === QuestionType.PLOTTING && (
                                <div className="flex flex-col gap-6">
                                  <div className="flex justify-between gap-2">
                                    <button onClick={() => updateResponse({ sfdPoints: [] })} className="flex-1 py-2 border border-purple-500/30 text-purple-400 text-[10px] font-bold rounded-lg hover:bg-purple-500/10 transition-all flex items-center justify-center gap-2 uppercase"><Eraser size={14} /> Clear SFD</button>
                                    <button onClick={() => updateResponse({ bmdPoints: [] })} className="flex-1 py-2 border border-pink-500/30 text-pink-400 text-[10px] font-bold rounded-lg hover:bg-pink-500/10 transition-all flex items-center justify-center gap-2 uppercase"><Eraser size={14} /> Clear BMD</button>
                                  </div>
                                  <div className="text-xs text-gray-400 italic bg-white/5 p-3 rounded-lg border border-white/5">
                                    Plot points on the graph by clicking or using the precision tool. Try to approximate the shape.
                                  </div>
                                </div>
                              )}

                              {q?.type === QuestionType.MCQ && q.options && (
                                <div className="flex flex-col gap-3">
                                  {q.options.map((option, idx) => (
                                    <button
                                      key={idx}
                                      onClick={() => updateResponse({ selectedOption: idx })}
                                      className={`
                                relative w-full py-3 px-4 rounded-xl border transition-all text-left text-sm font-medium
                                ${currentResponse.selectedOption === idx ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:border-white/20'}
                                `}
                                    >
                                      <div className="flex items-center gap-3">
                                        <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full bg-black/40 border border-white/10 text-[10px] font-bold text-gray-500">
                                          {String.fromCharCode(65 + idx)}
                                        </span>
                                        {option}
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              )}

                              <div className="mt-auto pt-6 flex flex-col gap-3">
                                {currentQuestion < questions.length - 1 ? (
                                  <button
                                    onClick={() => setCurrentQuestion(currentQuestion + 1)}
                                    className="w-full py-4 bg-white/5 hover:bg-white/10 text-white font-bold uppercase tracking-widest rounded-2xl border border-white/10 transition-all flex items-center justify-center gap-2"
                                  >
                                    Save & Next <ArrowRight size={16} />
                                  </button>
                                ) : (
                                  <button
                                    onClick={handleSubmit}
                                    className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-black uppercase tracking-widest rounded-2xl shadow-xl hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                                  >
                                    Submit Test <Send size={16} />
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </section>

                    {/* Bottom Summary Panel */}
                    <section className="bg-cyan-500 rounded-[2rem] p-8 text-cyan-950 flex flex-col gap-6 shadow-[0_20px_40px_rgba(6,182,212,0.2)]">
                      <div className="flex items-center justify-between"><h3 className="font-black uppercase tracking-widest text-sm italic">Analysis Summary</h3><Database size={20} /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/10 p-4 rounded-xl"><p className="text-[10px] font-bold opacity-60 uppercase">Applied Load</p><p className="text-2xl font-black">{viewMode === ViewMode.ANALYSIS ? config.weightValue : (q?.loadVal || 0)}<small className="text-xs">kN</small></p></div>
                        <div className="bg-white/10 p-4 rounded-xl"><p className="text-[10px] font-bold opacity-60 uppercase">Total Span</p><p className="text-2xl font-black">{viewMode === ViewMode.ANALYSIS ? config.length : (q?.length || 0)}<small className="text-xs">m</small></p></div>
                      </div>
                    </section>
                  </div>
                </main>
              )}

        {/* AI TERMINAL */}
        <div className="fixed bottom-6 right-6 z-30 max-w-sm w-full">
          <AnimatePresence>
            {aiExplanation && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="bg-black/90 border border-cyan-500/30 rounded-2xl p-5 mb-4 backdrop-blur-xl shadow-2xl">
                <div className="flex items-center justify-between mb-3 text-cyan-400 font-mono text-[10px] uppercase font-bold tracking-widest">
                  <div className="flex items-center gap-2"><BrainCircuit size={14} className="animate-pulse" /> Engineering Oracle</div>
                  <button onClick={() => setAiExplanation(null)} className="text-gray-500 hover:text-white transition-colors">×</button>
                </div>
                <p className="text-gray-300 text-sm leading-relaxed font-mono italic">"{aiExplanation}"</p>
              </motion.div>
            )}
          </AnimatePresence>
          <button onClick={handleAiTutor} disabled={isAskingAi || !q} className={`w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold transition-all shadow-2xl ${isAskingAi || !q ? 'bg-gray-800 text-gray-500' : 'bg-gray-900 border border-white/10 text-white hover:bg-black hover:border-cyan-500/50 group'}`}>
            {isAskingAi ? <RefreshCw className="animate-spin" size={20} /> : <><BrainCircuit className="group-hover:text-cyan-400 transition-colors" size={20} /> AI ANALYSIS</>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;