import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BeamType, ForceState, PlotPoint } from '../types';
import { Settings2, Crosshair, X } from 'lucide-react';

interface SimulationSceneProps {
  mode: BeamType;
  length: number; // Beam length in meters
  weightPosition: number;
  isDropped: boolean;
  forces: ForceState;
  showDiagrams: boolean;
  isPlottingMode?: boolean;
  hideReactionValues?: boolean;
  userSfdPoints?: PlotPoint[];
  userBmdPoints?: PlotPoint[];
  sfdRange?: number; 
  bmdRange?: number; 
  cursorX?: number | null; // For external slider control (in meters)
  onSfdRangeChange?: (value: number) => void;
  onBmdRangeChange?: (value: number) => void;
  onPlotClick?: (diagram: 'sfd' | 'bmd', x: number, y: number) => void;
  displaySection?: 'all' | 'beam' | 'sfd' | 'bmd'; // Controls what is visible
}

const SimulationScene: React.FC<SimulationSceneProps> = ({ 
  mode, 
  length,
  weightPosition, 
  isDropped, 
  forces, 
  showDiagrams,
  isPlottingMode = false,
  hideReactionValues = false,
  userSfdPoints = [],
  userBmdPoints = [],
  sfdRange = 500,
  bmdRange = 1000,
  cursorX = null,
  onSfdRangeChange,
  onBmdRangeChange,
  onPlotClick,
  displaySection = 'all'
}) => {
  // SVG Logic
  const width = 1000;
  const beamWidth = 800;
  const startX = 100;
  const endX = startX + beamWidth;
  const currentWeightX = startX + (beamWidth * weightPosition);
  
  // Y-Coordinate Layout
  const beamY = 120; 
  // We fix the internal Y coordinates, but change viewBox to crop
  const sfdOriginY = 400; 
  const bmdOriginY = 700; 
  const graphHeight = 200; 

  // ViewBox Calculation based on displaySection
  let viewBox = `0 0 ${width} 900`; // Default 'all'
  let height = '100%';

  if (displaySection === 'beam') {
    viewBox = `0 0 ${width} 250`; // Crop to top
    height = '100%'; 
  } else if (displaySection === 'sfd') {
    viewBox = `0 250 ${width} 300`; // Crop to SFD area (approx 400 +/- 150)
    height = '100%';
  } else if (displaySection === 'bmd') {
    viewBox = `0 550 ${width} 300`; // Crop to BMD area (approx 700 +/- 150)
    height = '100%';
  }

  // Ghost point for mouse hovering
  const [ghostPoint, setGhostPoint] = useState<{x: number, y: number, displayX: number, displayY: number, type: 'sfd' | 'bmd'} | null>(null);

  // --- Helpers ---
  const getGraphY = (value: number, range: number, originY: number) => {
    const pixels = (value / range) * (graphHeight / 2);
    return originY - pixels;
  };

  const generateSFDPath = () => {
    const scale = (graphHeight / 2) / (forces.maxShear * 1.1); 
    const pA = forces.ra * scale;
    const pB = (forces.ra - forces.w) * scale;

    if (mode === BeamType.SIMPLY_SUPPORTED) {
      return `M ${startX} ${sfdOriginY} L ${startX} ${sfdOriginY - pA} L ${currentWeightX} ${sfdOriginY - pA} L ${currentWeightX} ${sfdOriginY - pB} L ${endX} ${sfdOriginY - pB} L ${endX} ${sfdOriginY} Z`;
    } else {
      return `M ${startX} ${sfdOriginY} L ${startX} ${sfdOriginY - pA} L ${currentWeightX} ${sfdOriginY - pA} L ${currentWeightX} ${sfdOriginY} Z`;
    }
  };

  const generateBMDPath = () => {
    const scale = (graphHeight / 2) / (forces.maxMoment * 1.1);
    const pM = forces.maxMoment * scale;
    
    if (mode === BeamType.SIMPLY_SUPPORTED) {
      return `M ${startX} ${bmdOriginY} L ${currentWeightX} ${bmdOriginY + pM} L ${endX} ${bmdOriginY} Z`; 
    } else {
      return `M ${startX} ${bmdOriginY} L ${startX} ${bmdOriginY + pM} L ${currentWeightX} ${bmdOriginY} Z`;
    }
  };

  const renderUserPoints = (points: PlotPoint[], originY: number, range: number, color: string) => {
    if (points.length === 0) return null;
    const sortedPoints = [...points].sort((a, b) => a.x - b.x);
    const path = sortedPoints.map((p, i) => {
      const x = startX + (p.x / 100) * beamWidth;
      const y = getGraphY(p.y, range, originY);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');

    return (
      <g>
        <path d={path} fill="none" stroke={color} strokeWidth="3" className="drop-shadow-sm" />
        {sortedPoints.map((p, i) => (
          <g key={i} className="group">
             <circle cx={startX + (p.x / 100) * beamWidth} cy={getGraphY(p.y, range, originY)} r="8" fill="transparent" stroke="transparent" className="cursor-pointer" />
             <circle cx={startX + (p.x / 100) * beamWidth} cy={getGraphY(p.y, range, originY)} r="5" fill="#000" stroke={color} strokeWidth="2" className="pointer-events-none" />
             {/* Delete Indicator */}
             <g className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                 <circle cx={startX + (p.x / 100) * beamWidth} cy={getGraphY(p.y, range, originY)} r="12" stroke="red" strokeWidth="2" strokeDasharray="2 2" fill="rgba(255,0,0,0.2)" />
                 <text x={startX + (p.x / 100) * beamWidth} y={getGraphY(p.y, range, originY) - 18} textAnchor="middle" fill="red" fontSize="10" fontWeight="bold">REMOVE</text>
            </g>
          </g>
        ))}
      </g>
    );
  };

  const renderGraphGrid = (originY: number, title: string, unit: string, range: number) => {
    const ticksY = 4; 
    const stepY = (graphHeight / 2) / ticksY;
    const valStepY = range / ticksY;
    
    // Dynamic X-Axis Ticks
    const tickInterval = length <= 10 ? 1 : 2; 
    const tickValues = [];
    for (let i = 0; i <= length; i += tickInterval) tickValues.push(i);

    return (
      <g>
        <text x={startX - 20} y={originY - (graphHeight/2) - 15} className="fill-cyan-400 font-black text-sm uppercase tracking-widest pointer-events-none shadow-black drop-shadow-md">{title}</text>
        <line x1={startX} y1={originY - (graphHeight/2)} x2={startX} y2={originY + (graphHeight/2)} stroke="#475569" strokeWidth="2" />
        <line x1={startX} y1={originY} x2={endX} y2={originY} stroke="#94a3b8" strokeWidth="2" />
        <text x={endX + 15} y={originY + 4} className="fill-gray-400 font-mono text-[10px] pointer-events-none">x (m)</text>

        {/* Y-Axis */}
        {Array.from({ length: ticksY * 2 + 1 }, (_, i) => i - ticksY).map((t) => {
            const yPos = originY - (t * stepY);
            const val = t * valStepY;
            return (
              <g key={t} opacity={t === 0 ? 1 : 0.2}>
                <line x1={startX} y1={yPos} x2={endX} y2={yPos} stroke={t === 0 ? "transparent" : "#22d3ee"} strokeDasharray="4 4" strokeWidth="1" />
                <line x1={startX - 5} y1={yPos} x2={startX} y2={yPos} stroke="#475569" strokeWidth="2" />
                <text x={startX - 10} y={yPos + 3} textAnchor="end" className="fill-gray-500 font-mono text-[10px] pointer-events-none">{val.toFixed(0)}</text>
              </g>
            )
        })}
        
        {/* X-Axis */}
        {tickValues.map((val) => {
          const xPos = startX + (val / length) * beamWidth;
          return (
            <g key={val}>
              <line x1={xPos} y1={originY - (graphHeight/2)} x2={xPos} y2={originY + (graphHeight/2)} stroke="#22d3ee" strokeDasharray="2 8" opacity="0.1" />
              <line x1={xPos} y1={originY} x2={xPos} y2={originY + 6} stroke="#475569" strokeWidth="2" />
              <text x={xPos} y={originY + (graphHeight/2) + 20} textAnchor="middle" className="fill-gray-500 font-mono text-[10px] pointer-events-none">{val}</text>
            </g>
          );
        })}

        <text x={startX - 60} y={originY} textAnchor="middle" transform={`rotate(-90, ${startX - 60}, ${originY})`} className="fill-gray-600 font-bold text-xs uppercase tracking-wider pointer-events-none">{unit}</text>
      </g>
    );
  };

  const snapToGrid = (val: number, step: number) => Math.round(val / step) * step;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!isPlottingMode) return;
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    
    const svgP = pt.matrixTransform(svg.getScreenCTM()?.inverse());
    const x = svgP.x;
    const y = svgP.y;

    if (x >= startX - 20 && x <= endX + 20) {
      const clampedX = Math.max(startX, Math.min(endX, x));
      const rawRelXPixels = clampedX - startX;
      const rawMeters = (rawRelXPixels / beamWidth) * length;
      const snappedMeters = snapToGrid(rawMeters, 0.25);
      
      const finalX = startX + (snappedMeters / length) * beamWidth;
      const finalRelXPercent = (snappedMeters / length) * 100;

      // Check SFD
      if (displaySection === 'all' || displaySection === 'sfd') {
         if (y >= sfdOriginY - (graphHeight/2) - 30 && y <= sfdOriginY + (graphHeight/2) + 30) {
            const clampedY = Math.max(sfdOriginY - graphHeight/2, Math.min(sfdOriginY + graphHeight/2, y));
            const rawVal = ((sfdOriginY - clampedY) / (graphHeight / 2)) * sfdRange;
            const step = sfdRange / 20; 
            const snappedVal = snapToGrid(rawVal, step);
            setGhostPoint({ x: finalRelXPercent, y: snappedVal, displayX: finalX, displayY: getGraphY(snappedVal, sfdRange, sfdOriginY), type: 'sfd' });
            return;
         }
      }
      
      // Check BMD
      if (displaySection === 'all' || displaySection === 'bmd') {
         if (y >= bmdOriginY - (graphHeight/2) - 30 && y <= bmdOriginY + (graphHeight/2) + 30) {
            const clampedY = Math.max(bmdOriginY - graphHeight/2, Math.min(bmdOriginY + graphHeight/2, y));
            const rawVal = ((bmdOriginY - clampedY) / (graphHeight / 2)) * bmdRange;
            const step = bmdRange / 20;
            const snappedVal = snapToGrid(rawVal, step);
            setGhostPoint({ x: finalRelXPercent, y: snappedVal, displayX: finalX, displayY: getGraphY(snappedVal, bmdRange, bmdOriginY), type: 'bmd' });
            return;
         }
      }
    }
    setGhostPoint(null);
  };

  const handleSvgClick = () => {
    if (!isPlottingMode || !onPlotClick || !ghostPoint) return;
    onPlotClick(ghostPoint.type, ghostPoint.x, ghostPoint.y);
  };

  // Convert external cursorX (meters) to SVG pixels
  const cursorXPixels = cursorX !== null ? startX + (cursorX / length) * beamWidth : null;

  return (
    <div className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-[#020617] rounded-3xl ${isPlottingMode ? 'cursor-none' : ''}`}>
      
      {/* Maximized Controls Overlay (Only when isolated) */}
      {(displaySection === 'sfd' || displaySection === 'bmd') && isPlottingMode && (
        <div className="absolute top-4 left-4 z-30 bg-black/80 backdrop-blur border border-white/10 p-4 rounded-xl flex flex-col gap-4 w-64 shadow-2xl pointer-events-none opacity-50 hover:opacity-100 transition-opacity">
           <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
            <Settings2 size={14} /> View Settings
          </div>
          {/* Axis scale controls passed down */}
        </div>
      )}

      <svg 
        width="100%" 
        height={height}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        className="drop-shadow-2xl touch-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setGhostPoint(null)}
        onClick={handleSvgClick}
      >
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(34, 211, 238, 0.05)" strokeWidth="1"/>
          </pattern>
        </defs>
        <rect x="0" y="0" width={width} height="900" fill="url(#grid)" />

        {/* --- BEAM SECTION --- */}
        {(displaySection === 'all' || displaySection === 'beam') && (
          <g>
              <text x={startX} y={beamY - 60} className="fill-cyan-500 font-mono text-xs uppercase tracking-widest opacity-60 pointer-events-none">Physical System (Length: {length}m)</text>
              <g transform={`translate(${startX}, ${beamY + 6})`}>
              {mode === BeamType.SIMPLY_SUPPORTED ? (
                  <path d="M-20,30 L20,30 L0,0 Z" fill="rgba(34, 211, 238, 0.1)" stroke="#22d3ee" strokeWidth="2" />
              ) : (
                  <rect x="-40" y="-80" width="40" height="160" fill="rgba(34, 211, 238, 0.1)" stroke="#22d3ee" strokeWidth="2" strokeDasharray="4 2" />
              )}
              </g>

              {mode === BeamType.SIMPLY_SUPPORTED && (
              <g transform={`translate(${endX}, ${beamY + 6})`}>
                  <path d="M-20,20 L20,20 L0,0 Z" fill="rgba(34, 211, 238, 0.1)" stroke="#22d3ee" strokeWidth="2" />
                  <circle cx="-8" cy="26" r="4" fill="none" stroke="#22d3ee" strokeWidth="2" />
                  <circle cx="8" cy="26" r="4" fill="none" stroke="#22d3ee" strokeWidth="2" />
              </g>
              )}
              <rect x={startX} y={beamY} width={beamWidth} height="12" fill="rgba(34, 211, 238, 0.2)" stroke="#22d3ee" strokeWidth="2" rx="2" />
              {isDropped && (
              <>
                  <g transform={`translate(${startX}, ${beamY - 10})`}>
                      <text x="-10" y="0" textAnchor="end" className="fill-cyan-400 font-mono font-bold text-sm select-none pointer-events-none">{hideReactionValues ? "Ra = ?" : `Ra: ${forces.ra.toFixed(0)}`}</text>
                      <path d="M0,0 L0,-40" stroke="#22d3ee" strokeWidth="2" markerEnd="url(#arrow)" />
                  </g>
                  {mode === BeamType.SIMPLY_SUPPORTED && (
                      <g transform={`translate(${endX}, ${beamY - 10})`}>
                          <text x="10" y="0" textAnchor="start" className="fill-cyan-400 font-mono font-bold text-sm select-none pointer-events-none">{hideReactionValues ? "Rb = ?" : `Rb: ${forces.rb.toFixed(0)}`}</text>
                          <path d="M0,0 L0,-40" stroke="#22d3ee" strokeWidth="2" />
                      </g>
                  )}
              </>
              )}
              <motion.g animate={{ x: currentWeightX, y: beamY - 60, opacity: 1 }}>
                  <rect x="-20" y="0" width="40" height="40" fill="rgba(249, 115, 22, 0.1)" stroke="#f97316" strokeWidth="2" rx="4" />
                  <text x="0" y="26" textAnchor="middle" className="fill-orange-500 font-black text-lg italic select-none pointer-events-none">W</text>
                  <path d="M0,45 L0,60" stroke="#f97316" strokeWidth="3" />
                  <text x="0" y="-10" textAnchor="middle" className="fill-orange-400 font-mono text-xs font-bold select-none pointer-events-none">{forces.w} kN</text>
              </motion.g>
          </g>
        )}

        {/* --- SFD SECTION --- */}
        {(displaySection === 'all' || displaySection === 'sfd') && (
            <g>
                {renderGraphGrid(sfdOriginY, "Shear Force Diagram (SFD)", "Shear (kN)", sfdRange)}
                {showDiagrams && !isPlottingMode && (
                    <motion.path initial={{ opacity: 0 }} animate={{ opacity: 1 }} d={generateSFDPath()} fill="rgba(168, 85, 247, 0.1)" stroke="#a855f7" strokeWidth="3" />
                )}
                {isPlottingMode && renderUserPoints(userSfdPoints, sfdOriginY, sfdRange, "#a855f7")}
                {/* External Cursor Line for SFD */}
                {cursorXPixels !== null && (
                   <line x1={cursorXPixels} y1={sfdOriginY - 100} x2={cursorXPixels} y2={sfdOriginY + 100} stroke="#ffff00" strokeWidth="2" strokeDasharray="5 5" className="animate-pulse" />
                )}
            </g>
        )}

        {/* --- BMD SECTION --- */}
        {(displaySection === 'all' || displaySection === 'bmd') && (
            <g>
                {renderGraphGrid(bmdOriginY, "Bending Moment Diagram (BMD)", "Moment (kNm)", bmdRange)}
                {showDiagrams && !isPlottingMode && (
                    <motion.path initial={{ opacity: 0 }} animate={{ opacity: 1 }} d={generateBMDPath()} fill="rgba(236, 72, 153, 0.1)" stroke="#ec4899" strokeWidth="3" />
                )}
                {isPlottingMode && renderUserPoints(userBmdPoints, bmdOriginY, bmdRange, "#ec4899")}
                 {/* External Cursor Line for BMD */}
                 {cursorXPixels !== null && (
                   <line x1={cursorXPixels} y1={bmdOriginY - 100} x2={cursorXPixels} y2={bmdOriginY + 100} stroke="#ffff00" strokeWidth="2" strokeDasharray="5 5" className="animate-pulse" />
                )}
            </g>
        )}

        {/* Ghost Point for Plotting (Mouse Hover) */}
        {ghostPoint && (
          <g>
            <line x1={ghostPoint.displayX} y1={0} x2={ghostPoint.displayX} y2={900} stroke="white" strokeWidth="1" strokeDasharray="4 4" opacity="0.3" />
            <line x1={0} y1={ghostPoint.displayY} x2={width} y2={ghostPoint.displayY} stroke="white" strokeWidth="1" strokeDasharray="4 4" opacity="0.3" />
            <circle cx={ghostPoint.displayX} cy={ghostPoint.displayY} r="6" fill={ghostPoint.type === 'sfd' ? '#a855f7' : '#ec4899'} fillOpacity="0.5" stroke="white" strokeWidth="2" />
             <text x={ghostPoint.displayX + 10} y={ghostPoint.displayY - 10} className="fill-white font-mono text-xs font-bold">{ghostPoint.y.toFixed(0)}</text>
             <text x={ghostPoint.displayX} y={ghostPoint.displayY + 25} textAnchor="middle" className="fill-white font-mono text-[10px] font-bold">x: {((ghostPoint.x / 100) * length).toFixed(2)}m</text>
          </g>
        )}
      </svg>
      
      {isPlottingMode && displaySection === 'all' && (
        <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-md border border-cyan-500/30 px-4 py-3 rounded-xl text-xs font-bold text-gray-300 shadow-xl max-w-xs pointer-events-none">
          <div className="text-cyan-400 mb-1 uppercase tracking-widest text-[10px]">Instructions</div>
          <div className="flex items-center gap-2 mb-1"> <Crosshair size={12}/> Snap & Click to Plot </div>
          <div className="flex items-center gap-2"> <X size={12} className="text-red-400"/> Click existing to Remove </div>
        </div>
      )}
    </div>
  );
};

export default SimulationScene;