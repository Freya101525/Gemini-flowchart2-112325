import React, { useEffect, useRef, useState } from 'react';
import { graphviz } from 'd3-graphviz';
import * as d3 from 'd3-selection';
import { ZoomIn, ZoomOut, RefreshCw, Download } from 'lucide-react';

interface GraphvizViewerProps {
  dot: string;
}

export const GraphvizViewer: React.FC<GraphvizViewerProps> = ({ dot }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  useEffect(() => {
    if (!containerRef.current || !dot) return;

    try {
      setError(null);
      // Clear previous SVG
      containerRef.current.innerHTML = '';
      
      const graph = graphviz(containerRef.current)
        .options({
            fit: true,
            height: containerRef.current.clientHeight,
            width: containerRef.current.clientWidth,
            zoom: true,
        })
        .renderDot(dot)
        .on("end", () => {
           // Reset zoom on new render if needed, or keep state
        })
        .onerror((err: any) => {
            console.error("Graphviz error:", err);
            setError("Failed to render graph. The DOT syntax might be invalid.");
        });

    } catch (err) {
      console.error("D3 Graphviz crash:", err);
      setError("An error occurred while initializing the graph renderer.");
    }
  }, [dot]);

  const handleDownload = () => {
    const svg = containerRef.current?.querySelector('svg');
    if (!svg) return;

    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = "flowchart.svg";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="relative w-full h-full bg-slate-50 border border-slate-200 rounded-lg overflow-hidden shadow-inner">
      {/* Toolbar */}
      <div className="absolute top-4 right-4 flex gap-2 z-10 bg-white/80 backdrop-blur-sm p-2 rounded-lg shadow-sm border border-slate-200">
         <button 
            onClick={handleDownload}
            className="p-2 hover:bg-slate-100 rounded-md text-slate-600 transition-colors"
            title="Download SVG"
         >
           <Download size={18} />
         </button>
      </div>

      {/* Graph Container */}
      <div 
        id="graph" 
        ref={containerRef} 
        className="w-full h-full flex items-center justify-center"
        style={{ minHeight: '400px' }}
      >
        {!dot && !error && (
            <div className="text-slate-400 flex flex-col items-center gap-2">
                <RefreshCw className="animate-spin-slow" size={32} />
                <p>Waiting for diagram data...</p>
            </div>
        )}
      </div>

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 bg-red-50/90 flex items-center justify-center p-6 text-center">
            <div className="max-w-md text-red-600">
                <h3 className="font-bold text-lg mb-2">Rendering Error</h3>
                <p className="text-sm font-mono bg-red-100 p-2 rounded border border-red-200">{error}</p>
            </div>
        </div>
      )}
    </div>
  );
};