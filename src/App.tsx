import React, { useState, useCallback, useMemo } from 'react';
import { 
  FileText, 
  Upload, 
  Database, 
  Cpu, 
  Search, 
  Download, 
  Share2, 
  Trash2, 
  Settings2,
  ChevronRight,
  BrainCircuit,
  Maximize2,
  FileJson,
  Loader2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import KnowledgeGraphView from './components/KnowledgeGraphView';
import { extractTriples } from './services/geminiService';
import { extractTextFromPDF } from './services/pdfService';
import { Entity, Relation, KnowledgeGraph, Triple } from './types';

const SAMPLE_DATASETS = [
  {
    name: "Solar System",
    text: "The Sun is at the center of the Solar System. It is the primarily composed of hydrogen and helium. Earth orbits the Sun once every 365 days. Jupiter is the largest planet in our solar system and has many moons, including Europa and Ganymede. Mars is known as the Red Planet and is home to Olympus Mons, the largest volcano in the solar system."
  },
  {
    name: "History of Computing",
    text: "Charles Babbage is often called the father of computing. He designed the Analytical Engine in the 19th century. Ada Lovelace wrote the first algorithm intended for his machine, making her the first programmer. Alan Turing developed the Turing Machine, which is a mathematical model for computation. Grace Hopper invented the first compiler for a computer programming language."
  }
];

export default function App() {
  // Application State
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [graphData, setGraphData] = useState<KnowledgeGraph>({ entities: [], relations: [] });
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Stats
  const stats = useMemo(() => {
    return {
      nodes: graphData.entities.length,
      edges: graphData.relations.length,
      types: new Set(graphData.entities.map(e => e.type)).size
    };
  }, [graphData]);

  // Filtering
  const filteredGraph = useMemo(() => {
    if (!searchQuery) return graphData;
    const q = searchQuery.toLowerCase();
    const matchedEntities = graphData.entities.filter(
      e => e.label.toLowerCase().includes(q) || e.type.toLowerCase().includes(q)
    );
    const matchedIds = new Set(matchedEntities.map(e => e.id));
    const matchedRelations = graphData.relations.filter(
      r => matchedIds.has(r.source) && matchedIds.has(r.target)
    );
    return { entities: matchedEntities, relations: matchedRelations };
  }, [graphData, searchQuery]);

  // Process Text to Knowledge Graph
  const handleExtract = async () => {
    if (!inputText.trim()) {
      setError("Please provide some text or a PDF first.");
      return;
    }

    setIsProcessing(true);
    setError(null);
    setCurrentStep(3);

    try {
      const triples = await extractTriples(inputText);
      
      const entities: Entity[] = [];
      const relations: Relation[] = [];
      const entityMap = new Map<string, string>();

      triples.forEach((t) => {
        // Create unique IDs for entities
        const subId = t.subject.toLowerCase().replace(/\s+/g, '_');
        const objId = t.object.toLowerCase().replace(/\s+/g, '_');

        if (!entityMap.has(subId)) {
          entityMap.set(subId, t.subject);
          entities.push({ id: subId, label: t.subject, type: t.subjectType });
        }
        if (!entityMap.has(objId)) {
          entityMap.set(objId, t.object);
          entities.push({ id: objId, label: t.object, type: t.objectType });
        }

        relations.push({
          source: subId,
          target: objId,
          label: t.relation
        });
      });

      setGraphData({ entities, relations });
      setCurrentStep(4);
    } catch (err) {
      setError("Failed to extract knowledge graph. Please check your connection or try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setIsProcessing(true);
      try {
        const text = await extractTextFromPDF(file);
        setInputText(text);
        setCurrentStep(2);
      } catch (err) {
        setError("Failed to parse PDF.");
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const exportAsJSON = () => {
    const blob = new Blob([JSON.stringify(graphData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `knowledge_graph_${Date.now()}.json`;
    a.click();
  };

  const [activeTab, setActiveTab] = useState<'graph' | 'triples'>('graph');

  return (
    <div className="flex h-screen bg-white text-slate-900 font-sans overflow-hidden">
      {/* Sidebar - Control Panel */}
      <AnimatePresence initial={false}>
        {isSidebarOpen && (
          <motion.aside 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 400, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="border-r border-slate-200 bg-slate-50/50 flex flex-col backdrop-blur-xl shrink-0 z-20"
          >
            {/* ... header ... */}
            <div className="p-6 border-b border-slate-200">
              <div className="flex items-center gap-3 mb-1">
                <div className="p-2 bg-indigo-600 rounded-lg shadow-indigo-100 shadow-lg">
                  <BrainCircuit className="w-5 h-5 text-white" />
                </div>
                <h1 className="text-xl font-bold tracking-tight text-slate-800 font-display">GraphMind AI</h1>
              </div>
              <p className="text-xs text-slate-500 font-medium ml-11">NLP Knowledge Graph Construction</p>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
              
              {/* Tab Switcher */}
              <div className="flex p-1 bg-slate-100 rounded-xl">
                 <button 
                   onClick={() => setActiveTab('graph')}
                   className={cn("flex-1 px-4 py-2 text-xs font-bold rounded-lg transition-all", activeTab === 'graph' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700")}
                 >
                   GRAPH EXPLORER
                 </button>
                 <button 
                   onClick={() => setActiveTab('triples')}
                   className={cn("flex-1 px-4 py-2 text-xs font-bold rounded-lg transition-all", activeTab === 'triples' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700")}
                 >
                   TRIPLE VIEW
                 </button>
              </div>

              {activeTab === 'graph' ? (
                <>
                  {/* Step 1: Input */}
                  <section className="space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">01</span>
                      <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Input Module</h2>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="relative group">
                        <textarea 
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                          placeholder="Paste your text here or upload a document..."
                          className="w-full h-40 p-4 text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none shadow-sm group-hover:border-slate-300"
                        />
                        <div className="absolute bottom-3 right-3 flex gap-2">
                          <label className="cursor-pointer p-2 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-200 shadow-sm" title="Upload PDF">
                            <Upload className="w-4 h-4 text-slate-600" />
                            <input type="file" accept=".pdf" className="hidden" onChange={handleFileUpload} />
                          </label>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2">
                        {SAMPLE_DATASETS.map((set, i) => (
                          <button 
                            key={i}
                            onClick={() => { setInputText(set.text); setCurrentStep(2); }}
                            className="flex items-center gap-2 px-3 py-2 text-[11px] font-bold bg-white border border-slate-200 rounded-lg hover:border-indigo-300 hover:bg-indigo-50 transition-all text-slate-600 shadow-sm"
                          >
                            <Database className="w-3 h-3 text-indigo-500" />
                            {set.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Step 2: Extraction */}
                  <section className="space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">02</span>
                      <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">NLP Extraction</h2>
                    </div>

                    <div className="space-y-3">
                      <button 
                        onClick={handleExtract}
                        disabled={isProcessing || !inputText}
                        className={cn(
                          "w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold text-sm tracking-widest transition-all shadow-xl font-display",
                          isProcessing 
                            ? "bg-slate-100 text-slate-400 cursor-not-allowed shadow-none" 
                            : "bg-indigo-600 text-white hover:bg-indigo-700 hover:-translate-y-0.5 active:translate-y-0 shadow-indigo-200/50"
                        )}
                      >
                        {isProcessing ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Cpu className="w-4 h-4" />
                        )}
                        {isProcessing ? "PROCESSING..." : "CONSTRUCT GRAPH"}
                      </button>

                      {error && (
                        <div className="flex items-start gap-2 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-[11px] animate-in fade-in zoom-in-95">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          {error}
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Step 3: Search & Filter */}
                  {graphData.entities.length > 0 && (
                    <section className="space-y-4 pt-4 border-t border-slate-200">
                       <div className="flex items-center gap-2">
                        <Search className="w-4 h-4 text-slate-400" />
                        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Search & Filter</h2>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Filter entities or types..."
                          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all shadow-sm"
                        />
                      </div>
                    </section>
                  )}
                </>
              ) : (
                <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">Extracted Triples</h3>
                  {graphData.relations.length === 0 ? (
                    <div className="p-8 text-center bg-white border border-slate-100 rounded-xl">
                       <FileText className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                       <p className="text-xs text-slate-400 font-medium">No triples extracted yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                       {graphData.relations.map((rel, idx) => {
                         const source = graphData.entities.find(e => e.id === rel.source);
                         const target = graphData.entities.find(e => e.id === rel.target);
                         return (
                           <div key={idx} className="p-3 bg-white border border-slate-200 rounded-xl hover:border-indigo-200 transition-colors shadow-sm group">
                              <div className="flex items-center gap-2 text-xs mb-1">
                                <span className="font-bold text-indigo-600 truncate max-w-[100px]">{source?.label}</span>
                                <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-indigo-300 transition-colors" />
                                <span className="font-bold text-slate-800 truncate max-w-[100px]">{target?.label}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 font-medium uppercase tracking-tighter">
                                Relation: <span className="text-slate-600 italic font-semibold">{rel.label}</span>
                              </div>
                           </div>
                         );
                       })}
                    </div>
                  )}
                </div>
              )}
            </div>


            {/* Footer Actions */}
            <div className="p-6 border-t border-slate-200 bg-white grid grid-cols-2 gap-3">
              <button 
                onClick={exportAsJSON}
                disabled={graphData.entities.length === 0}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-bold text-slate-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileJson className="w-4 h-4" />
                EXPORT JSON
              </button>
              <button 
                onClick={() => setGraphData({ entities: [], relations: [] })}
                className="flex items-center justify-center gap-2 px-4 py-2.5 hover:bg-red-50 hover:text-red-600 rounded-lg text-xs font-bold text-slate-400 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                CLEAR ALL
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Viewport */}
      <main className="flex-1 flex flex-col bg-white relative">
        {/* Toggle Sidebar Button */}
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="absolute top-4 left-4 z-30 p-2 bg-white/80 backdrop-blur-md border border-slate-200 rounded-lg hover:bg-white transition-all shadow-sm group"
        >
          <ChevronRight className={cn("w-4 h-4 text-slate-400 transition-transform duration-300", isSidebarOpen ? "rotate-180" : "rotate-0")} />
        </button>

        {/* Toolbar */}
        <div className="h-16 border-b border-slate-100 flex items-center justify-between px-8 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-6">
            <div className="hidden md:flex gap-4">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Entities</span>
                <span className="text-lg font-bold text-slate-800 leading-none">{stats.nodes}</span>
              </div>
              <div className="w-px h-6 bg-slate-200 self-center" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Relations</span>
                <span className="text-lg font-bold text-slate-800 leading-none">{stats.edges}</span>
              </div>
              <div className="w-px h-6 bg-slate-200 self-center" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Entity Types</span>
                <span className="text-lg font-bold text-slate-800 leading-none">{stats.types}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full flex items-center gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
               <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-tighter">Gemini Extraction Active</span>
            </div>
          </div>
        </div>

        {/* Graph Content */}
        <div className="flex-1 p-8 bg-slate-50/30">
          {graphData.entities.length > 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full h-full"
            >
              <KnowledgeGraphView 
                entities={filteredGraph.entities}
                relations={filteredGraph.relations}
                width={800}
                height={600}
              />
            </motion.div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-12 border-2 border-dashed border-slate-200 rounded-3xl">
              <div className="p-6 bg-slate-100 rounded-full mb-6">
                <BrainCircuit className="w-12 h-12 text-slate-300" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Ready to Construct</h3>
              <p className="text-slate-500 text-center max-w-sm mb-8 leading-relaxed">
                Provide text input or upload a PDF document. Gemini AI will analyze the content, discover entities, and map their relationships.
              </p>
              <div className="flex gap-4">
                 <button 
                   onClick={() => setInputText(SAMPLE_DATASETS[0].text)}
                   className="px-6 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
                 >
                   Load Sample Data
                 </button>
                 <button 
                   onClick={() => document.querySelector('input')?.click()}
                   className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                 >
                   Upload Document
                 </button>
              </div>
            </div>
          )}
        </div>

        {/* Progress Overlay */}
        <AnimatePresence>
          {isProcessing && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-white/60 backdrop-blur-md z-50 flex flex-col items-center justify-center p-12 text-center"
            >
              <div className="w-16 h-16 relative mb-8">
                <div className="absolute inset-0 border-4 border-indigo-100 rounded-full" />
                <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2 tracking-tight">Constructing Knowledge Graph</h2>
              <p className="text-slate-500 max-w-xs animate-pulse">
                Gemini AI is analyzing entities, extracting relationships, and synthesizing the graph structure...
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
      `}</style>
    </div>
  );
}

