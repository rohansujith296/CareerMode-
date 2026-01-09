
export enum BeamType {
  SIMPLY_SUPPORTED = 'SIMPLY SUPPORTED',
  CANTILEVER = 'CANTILEVER'
}

export enum ViewMode {
  ANALYSIS = 'ANALYSIS',
  CAREER = 'CAREER',
  ASSESSMENT = 'ASSESSMENT',
  UNIVERSITY = 'UNIVERSITY',
  INTERVIEW = 'INTERVIEW'
}

export enum QuestionType {
  CALCULATION = 'CALCULATION',
  PLOTTING = 'PLOTTING',
  MCQ = 'MCQ'
}

export interface ForceState {
  ra: number;
  rb: number;
  w: number;
  maxMoment: number;
  maxShear: number;
  momentValues: { x: number; m: number }[];
  shearValues: { x: number; v: number }[];
}

export interface SimulationConfig {
  mode: BeamType;
  length: number;      // Beam length in meters (e.g., 5 to 20)
  weightPosition: number; // 0 to 1 (relative position)
  weightValue: number;    // 10 to 500
  isDropped: boolean;
  showDiagrams: boolean;
}

export interface PlotPoint {
  x: number; // 0 to 100 (percentage of beam)
  y: number; // scaled value
}

export interface UserResponse {
  ra?: string;
  rb?: string;
  selectedOption?: number;
  sfdPoints?: PlotPoint[];
  bmdPoints?: PlotPoint[];
  timeSpent: number; // in seconds
}

export interface AssessmentQuestion {
  id: number;
  type: QuestionType;
  text: string;
  beamType: BeamType;
  length: number; // Fixed length for questions
  loadPos: number; // 0 to 1
  loadVal: number;
  // For Calculation type
  correctRa?: number;
  correctRb?: number;
  // For Plotting type
  targetSfd?: PlotPoint[];
  targetBmd?: PlotPoint[];
  // For MCQ type
  options?: string[];
  correctAnswerIndex?: number;
  explanation?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
}