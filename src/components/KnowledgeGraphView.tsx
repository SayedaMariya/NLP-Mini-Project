import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import * as d3 from 'd3';
import { Entity, Relation } from '../types';
import { Maximize2, ZoomIn, ZoomOut, RefreshCw } from 'lucide-react';

interface GraphViewProps {
  entities: Entity[];
  relations: Relation[];
  width: number;
  height: number;
}

export interface GraphViewRef {
  resetZoom: () => void;
}

const KnowledgeGraphView = forwardRef<GraphViewRef, GraphViewProps>(({ entities, relations, width, height }, ref) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<SVGGElement>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [selectedNode, setSelectedNode] = useState<Entity | null>(null);

  // Map colors to types
  const typeColorScale = d3.scaleOrdinal(d3.schemeTableau10);

  useImperativeHandle(ref, () => ({
    resetZoom: () => {
      if (svgRef.current && zoomBehaviorRef.current) {
        d3.select(svgRef.current)
          .transition()
          .duration(750)
          .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
      }
    }
  }));

  useEffect(() => {
    if (!svgRef.current || entities.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const container = svg.append('g').attr('class', 'graph-container');
    containerRef.current = container.node();

    // Zoom setup
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 8])
      .on('zoom', (event) => {
        container.attr('transform', event.transform);
      });

    zoomBehaviorRef.current = zoom;
    svg.call(zoom);

    // Simulation setup
    const simulation = d3.forceSimulation<any>(entities as any)
      .force('link', d3.forceLink<any, any>(relations as any).id(d => d.id).distance(180))
      .force('charge', d3.forceManyBody().strength(-600))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(80));

    // Arrow markers
    svg.append('defs').append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '-0 -5 10 10')
      .attr('refX', 28)
      .attr('refY', 0)
      .attr('orient', 'auto')
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .append('svg:path')
      .attr('d', 'M 0,-5 L 10 ,0 L 0,5')
      .attr('fill', '#94a3b8');

    // Links
    const link = container.append('g')
      .selectAll('line')
      .data(relations)
      .enter().append('line')
      .attr('stroke', '#e2e8f0')
      .attr('stroke-width', 2)
      .attr('marker-end', 'url(#arrowhead)');

    // Link labels
    const linkLabels = container.append('g')
      .selectAll('g')
      .data(relations)
      .enter().append('g')
      .attr('class', 'link-label');

    linkLabels.append('rect')
      .attr('fill', 'white')
      .attr('rx', 4)
      .attr('stroke', '#f1f5f9')
      .attr('stroke-width', 1);

    linkLabels.append('text')
      .attr('font-size', '10px')
      .attr('font-weight', '600')
      .attr('fill', '#64748b')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .text(d => d.label);

    // Nodes
    const node = container.append('g')
      .selectAll('g')
      .data(entities)
      .enter().append('g')
      .attr('class', 'node-group')
      .call(d3.drag<any, any>()
        .on('start', (event) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          event.subject.fx = event.subject.x;
          event.subject.fy = event.subject.y;
        })
        .on('drag', (event) => {
          event.subject.fx = event.x;
          event.subject.fy = event.y;
        })
        .on('end', (event) => {
          if (!event.active) simulation.alphaTarget(0);
          event.subject.fx = null;
          event.subject.fy = null;
        }) as any)
      .on('click', (event, d) => {
        setSelectedNode(d);
        event.stopPropagation();
      });

    // Node circles with glow
    node.append('circle')
      .attr('r', 18)
      .attr('fill', d => typeColorScale(d.type))
      .attr('stroke', 'white')
      .attr('stroke-width', 3)
      .attr('class', 'shadow-lg cursor-pointer transition-all duration-300 hover:r-22');

    // Label container
    const labels = node.append('g').attr('transform', 'translate(0, 32)');

    labels.append('text')
      .attr('text-anchor', 'middle')
      .attr('font-size', '13px')
      .attr('font-weight', '700')
      .attr('fill', '#1e293b')
      .attr('class', 'font-display')
      .text(d => d.label);
    
    labels.append('text')
      .attr('dy', '14px')
      .attr('text-anchor', 'middle')
      .attr('font-size', '10px')
      .attr('font-weight', '500')
      .attr('fill', '#94a3b8')
      .attr('class', 'uppercase tracking-widest')
      .text(d => d.type);

    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as any).x)
        .attr('y1', d => (d.source as any).y)
        .attr('x2', d => (d.target as any).x)
        .attr('y2', d => (d.target as any).y);

      linkLabels.attr('transform', d => {
        const x = ((d.source as any).x + (d.target as any).x) / 2;
        const y = ((d.source as any).y + (d.target as any).y) / 2;
        return `translate(${x},${y})`;
      });

      // Update text rect size based on content
      linkLabels.each(function() {
        const g = d3.select(this);
        const text = g.select('text').node() as SVGTextElement;
        const bbox = text.getBBox();
        g.select('rect')
          .attr('x', bbox.x - 4)
          .attr('y', bbox.y - 2)
          .attr('width', bbox.width + 8)
          .attr('height', bbox.height + 4);
      });

      node.attr('transform', d => `translate(${(d as any).x},${(d as any).y})`);
    });

    svg.on('click', () => setSelectedNode(null));

    return () => {
      simulation.stop();
    };

  }, [entities, relations, width, height]);

  const handleZoom = (delta: number) => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .call(zoomBehaviorRef.current.scaleBy, delta);
    }
  };

  return (
    <div className="relative w-full h-full bg-[#f8fafc] overflow-hidden border border-slate-200 rounded-[2rem] shadow-inner">
      <svg 
        ref={svgRef} 
        width="100%" 
        height="100%" 
        viewBox={`0 0 ${width} ${height}`} 
        className="cursor-move"
      />
      
      {/* Controls */}
      <div className="absolute top-6 right-6 flex flex-col gap-2">
        <button 
          onClick={() => handleZoom(1.2)}
          className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm hover:bg-slate-50 transition-all text-slate-600"
        >
          <ZoomIn className="w-5 h-5" />
        </button>
        <button 
          onClick={() => handleZoom(0.8)}
          className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm hover:bg-slate-50 transition-all text-slate-600"
        >
          <ZoomOut className="w-5 h-5" />
        </button>
        <button 
          onClick={() => {
            if (svgRef.current && zoomBehaviorRef.current) {
              d3.select(svgRef.current).transition().call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
            }
          }}
          className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm hover:bg-slate-50 transition-all text-slate-600"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Legend */}
      <div className="absolute bottom-6 left-6 p-5 bg-white/90 backdrop-blur-md border border-slate-200 rounded-2xl shadow-xl max-w-[200px]">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-3">Knowledge Domains</h3>
        <div className="flex flex-col gap-2.5">
          {Array.from(new Set(entities.map(e => e.type))).map(type => (
            <div key={type} className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: typeColorScale(type) }} />
              <span className="text-[11px] text-slate-600 font-semibold truncate leading-none">{type}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Details Card */}
      {selectedNode && (
        <div 
          className="absolute top-6 left-6 w-72 p-6 bg-white border border-slate-200 rounded-2xl shadow-2xl animate-in fade-in slide-in-from-left-4"
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            onClick={() => setSelectedNode(null)}
            className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded-md text-slate-400 transition-colors"
          >
            <Maximize2 className="w-4 h-4 rotate-45" />
          </button>
          <div className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest mb-2 px-2 py-0.5 bg-indigo-50 rounded-full inline-block">
            {selectedNode.type}
          </div>
          <h4 className="text-xl font-bold font-display text-slate-900 leading-tight mb-4">{selectedNode.label}</h4>
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter block mb-1">Entity ID</span>
              <code className="text-xs font-mono text-slate-600 bg-slate-50 px-2 py-1 rounded block truncate">
                {selectedNode.id}
              </code>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter block mb-1">Relations</span>
              <div className="text-xs text-slate-600 flex flex-wrap gap-1">
                {relations.filter(r => r.source === selectedNode.id || r.target === selectedNode.id).map((r, i) => (
                  <span key={i} className="px-2 py-1 bg-slate-50 rounded text-slate-500">
                    {r.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default KnowledgeGraphView;

