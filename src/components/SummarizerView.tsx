import React, { useState, useRef } from "react";
import { 
  FileText, 
  Sparkles, 
  Globe, 
  Trash2, 
  Upload, 
  CheckCircle, 
  ListRestart, 
  ExternalLink,
  BookOpen,
  MousePointerClick,
  Network,
  ArrowLeft
} from "lucide-react";
import { LectureSummary, MAJOR_COURSES } from "../types";
import { saveSummary, deleteSummary } from "../lib/localDb";

interface SummarizerViewProps {
  userId: string;
  major: string;
  language: string;
  summaries: LectureSummary[];
  onRefreshSummaries: () => void;
  onSelectSummaryForQuiz: (summary: LectureSummary) => void;
}

export default function SummarizerView({
  userId,
  major,
  language,
  summaries,
  onRefreshSummaries,
  onSelectSummaryForQuiz
}: SummarizerViewProps) {
  const currentMajorCourses = MAJOR_COURSES[major] || MAJOR_COURSES["Computer Science"];
  const [selectedCourse, setSelectedCourse] = useState(currentMajorCourses[0] || "General Topic");
  const [customCourse, setCustomCourse] = useState("");
  const [noteText, setNoteText] = useState("");
  const [searchWeb, setSearchWeb] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedSummary, setSelectedSummary] = useState<LectureSummary | null>(null);
  
  // Custom mobile tab tracking state
  const [mobileTab, setMobileTab] = useState<"library" | "create">("library");
  
  // Custom file/drag-and-drop state
  const [isDragging, setIsDragging] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getEffectiveCourseName = () => {
    return customCourse.trim() ? customCourse.trim() : selectedCourse;
  };

  // Summarize core execution
  const handleSummarize = async () => {
    if (!noteText.trim()) return;

    setIsGenerating(true);
    setUploadSuccess(null);

    const targetCourse = getEffectiveCourseName();

    try {
      const response = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalText: noteText,
          major,
          courseName: targetCourse,
          language,
          searchWeb
        })
      });

      if (!response.ok) {
        throw new Error("Summarization server error. Please try again.");
      }

      const data = await response.json();
      
      const newSummary: LectureSummary = {
        id: `summary_${Date.now()}`,
        userId,
        title: `Summary Outlines - ${targetCourse}`,
        major,
        courseName: targetCourse,
        originalText: noteText,
        summaryText: data.summaryText,
        webReferences: data.webReferences || [],
        language,
        createdAt: new Date().toISOString()
      };

      await saveSummary(newSummary);
      setSelectedSummary(newSummary);
      setNoteText("");
      setCustomCourse("");
      onRefreshSummaries();
    } catch (err) {
      console.error(err);
      alert("Error generating summary. Utilizing secure fallback mockup summary outline.");
      
      const fallbackSummary: LectureSummary = {
        id: `summary_fallback_${Date.now()}`,
        userId,
        title: `Summary Outlines - ${targetCourse} (Offline Fallback)`,
        major,
        courseName: targetCourse,
        originalText: noteText,
        summaryText: `### 📌 Primary Overview Insights
- High-yield concise review of core elements.
- Please verify your **Settings > Secrets** matches the key ` + "`GEMINI_API_KEY`" + ` to activate real continuous synthesis.

### 💡 Foundational Core Framework
- Synthesizing structural outlines improves memory retention.
- Re-testing your knowledge actively rather than passive highlighting is twice as effective.

### 📝 Strategic Exam Preparation Directions
- Review this summary outline and execute a Self-Assessment quiz using the button below.`,
        webReferences: [
          { title: `${targetCourse} Standard Reference Resources`, uri: "https://en.wikipedia.org/wiki/" + encodeURIComponent(targetCourse) }
        ],
        language,
        createdAt: new Date().toISOString()
      };

      await saveSummary(fallbackSummary);
      setSelectedSummary(fallbackSummary);
      setNoteText("");
      setCustomCourse("");
      onRefreshSummaries();
    } finally {
      setIsGenerating(false);
    }
  };

  // Delete summaries
  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this class summary review?")) {
      await deleteSummary(id);
      if (selectedSummary?.id === id) {
        setSelectedSummary(null);
      }
      onRefreshSummaries();
    }
  };

  // File drag & drop file upload parser helpers
  const processUploadedFile = (file: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Maximum file upload limit is 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const parsedText = e.target?.result as string;
      if (parsedText) {
        setNoteText(parsedText);
        setUploadSuccess(`Succesfully parsed "${file.name}" (${(file.size / 1024).toFixed(1)} KB)`);
      }
    };
    reader.onerror = () => {
      alert("Error reading file.");
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processUploadedFile(e.target.files[0]);
    }
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden h-screen bg-[#0A0A0A] text-zinc-200 font-sans">
      {/* Mobile Top Header (only visible when no summary is selected on mobile) */}
      {!selectedSummary && (
        <div className="md:hidden p-4 border-b border-zinc-800 bg-[#0C0C0C] flex flex-col gap-3 shrink-0">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            <span className="text-sm font-bold text-white">Academic Summarizer</span>
          </div>
          <div className="flex bg-[#141414] border border-zinc-800 p-1 rounded-xl">
            <button 
              onClick={() => setMobileTab("library")}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                mobileTab === "library" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              Saved Notes ({summaries.length})
            </button>
            <button 
              onClick={() => setMobileTab("create")}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                mobileTab === "create" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              Create Outline
            </button>
          </div>
        </div>
      )}

      {/* LEFT SIDEBAR - PREVIOUS SUMMARIES */}
      <aside className={`w-full md:w-80 border-r border-zinc-800 bg-[#111111] flex flex-col justify-between shrink-0 h-full ${
        selectedSummary ? "hidden md:flex" : (mobileTab === "library" ? "flex" : "hidden md:flex")
      }`}>
        <div className="p-5 border-b border-zinc-800 bg-[#111111]/40">
          <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-400" />
            Class Notes Review
          </h3>
          <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
            Choose a study review outline from your dashboard library below.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.55">
          {summaries.length === 0 ? (
            <div className="text-center py-8 px-4 text-zinc-600 text-xs">
              No lecture reviews logged yet. Synthesized review briefs will be recorded here.
            </div>
          ) : (
            summaries.map((summary) => {
              const isActive = selectedSummary?.id === summary.id;
              return (
                <div
                  key={summary.id}
                  onClick={() => setSelectedSummary(summary)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start justify-between group ${
                    isActive
                      ? "bg-indigo-600/10 border-indigo-500/30 text-indigo-400"
                      : "bg-[#141414] border-zinc-800/60 text-zinc-400 hover:text-zinc-200 hover:bg-[#1a1a1a]"
                  }`}
                >
                  <div className="flex-1 min-w-0 pr-2">
                    <span className="block text-xs font-semibold leading-tight line-clamp-1">{summary.courseName}</span>
                    <span className="block text-[10px] text-zinc-500 mt-1">
                      {new Date(summary.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <button
                    onClick={(e) => handleDelete(summary.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-500 hover:text-red-400 hover:bg-zinc-800/80 rounded-lg transition shrink-0"
                    title="Delete Outlines"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {selectedSummary && (
          <div className="p-4 border-t border-zinc-800 bg-[#111111]">
            <button
              onClick={() => {
                setSelectedSummary(null);
                setMobileTab("create");
              }}
              className="w-full flex items-center justify-center gap-2 text-xs text-zinc-400 hover:text-zinc-200 bg-[#141414] hover:bg-zinc-800 p-3 rounded-xl border border-zinc-800 transition"
            >
              <ListRestart className="w-3.5 h-3.5" />
              Summarize New Note
            </button>
          </div>
        )}
      </aside>

      {/* RIGHT SIDEBAR - READ OUTLINES OR INITIATE SUMMARIZER FORM */}
      <main className={`flex-1 overflow-y-auto bg-[#0A0A0A] flex flex-col h-full ${
        selectedSummary ? "flex" : (mobileTab === "create" ? "flex" : "hidden md:flex")
      }`}>
        {!selectedSummary ? (
          // SUMMARIZATION INPUT FORM
          <div className="max-w-3xl mx-auto w-full p-8 space-y-8 flex-1">
            <div>
              <div className="flex items-center space-x-2.5">
                <Sparkles className="w-5.5 h-5.5 text-indigo-400" />
                <h2 className="text-xl font-bold tracking-tight text-zinc-100">Smart Academic Summarizer</h2>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Synthesize messy university lecture manuscripts into high-yield exam preparation outlines.
              </p>
            </div>

            {/* Selector Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">
                  Select Associated Class Course:
                </label>
                <div className="relative">
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    className="appearance-none w-full bg-[#141414] border border-zinc-800 hover:border-zinc-700 p-3.5 pr-10 text-xs text-zinc-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition cursor-pointer"
                  >
                    {currentMajorCourses.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-zinc-500">
                    <BookOpen className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">
                  Custom Topic / Course Name (Optional):
                </label>
                <input
                  type="text"
                  value={customCourse}
                  onChange={(e) => setCustomCourse(e.target.value)}
                  placeholder="e.g. Advanced Game Theory"
                  className="w-full bg-[#141414] border border-zinc-800 hover:border-zinc-700 p-3.5 text-xs text-zinc-300 rounded-xl placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition"
                />
              </div>
            </div>

            {/* Note Drag Drop / Paste Area */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">
                Lecture Notes or Course Materials:
              </label>
              
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition flex flex-col items-center justify-center min-h-[160px] gap-2 ${
                  isDragging
                    ? "border-indigo-500 bg-indigo-500/5"
                    : "border-zinc-800 bg-[#141414]/40 hover:border-zinc-700/60"
                }`}
              >
                <input
                  type="file"
                  accept=".txt,.md,.json,.csv"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Upload className="w-7 h-7 text-zinc-500 animate-bounce" />
                <div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-medium text-indigo-400 hover:text-indigo-300 hover:underline transition"
                  >
                    Upload a lecture draft file (.txt, .md)
                  </button>
                  <span className="text-zinc-500 text-xs leading-none"> or drag it here</span>
                </div>
                <p className="text-[10px] text-zinc-600">Max file upload size: 5MB</p>
              </div>

              {uploadSuccess && (
                <div className="flex items-center space-x-2 text-xs text-emerald-400 font-medium px-1 bg-emerald-950/20 py-2 border border-emerald-500/10 rounded-lg">
                  <CheckCircle className="w-3.5 h-3.5 block shrink-0" />
                  <span>{uploadSuccess}</span>
                </div>
              )}

              {/* Textarea paste field */}
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Paste your messy lecture transcripts, curriculum drafts, or slides contents here to synthesize them..."
                rows={10}
                className="w-full bg-[#141414] hover:bg-[#1a1a1a] border border-zinc-800 hover:border-zinc-700 p-4.5 rounded-2xl text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition"
              />
            </div>

            {/* Toggle Web groundings & Submit */}
            <div className="flex items-center justify-between border-t border-zinc-900 pt-6">
              <label className="flex items-center space-x-3 cursor-pointer group select-none">
                <input
                  type="checkbox"
                  checked={searchWeb}
                  onChange={(e) => setSearchWeb(e.target.checked)}
                  className="w-4.5 h-4.5 rounded-lg border-zinc-800 text-indigo-600 focus:ring-indigo-500 bg-zinc-900 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-indigo-400" />
                    Enrich with Web Search Grounding
                  </span>
                  <span className="block text-[10px] text-zinc-500 mt-0.5">
                    Consults web research and attaches scientific citations
                  </span>
                </div>
              </label>

              <button
                onClick={handleSummarize}
                disabled={!noteText.trim() || isGenerating}
                className="bg-indigo-600 hover:bg-indigo-500 p-4 rounded-xl text-xs font-bold text-white shadow-lg disabled:bg-zinc-800 disabled:text-zinc-500 transition duration-200 flex items-center space-x-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                {isGenerating ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Analyzing Material...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Synthesize Review Outline</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          // VISUALIZING SUMMARY OUTLINE
          <div className="max-w-3xl mx-auto w-full p-8 space-y-8 flex-1">
            {/* Mobile Back Button */}
            <div className="md:hidden">
              <button 
                onClick={() => {
                  setSelectedSummary(null);
                  setMobileTab("library");
                }}
                className="flex items-center space-x-1.5 text-xs text-indigo-400 font-bold hover:text-indigo-300 transition-colors bg-[#111111] border border-zinc-800 px-3 py-2 rounded-xl"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Saved Notes</span>
              </button>
            </div>

            <div className="flex md:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
              <div>
                <span className="text-[10px] text-indigo-400 font-bold tracking-wider uppercase block">
                  {selectedSummary.major} Lecture Summary
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-zinc-100 mt-1">{selectedSummary.courseName}</h2>
                <div className="text-[10px] text-zinc-500 mt-1">
                  Generated {new Date(selectedSummary.createdAt).toLocaleDateString()}
                </div>
              </div>

              {/* Start quiz action */}
              <button
                onClick={() => onSelectSummaryForQuiz(selectedSummary)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl px-4 py-2.5 text-xs font-bold transition flex items-center space-x-1.5 shrink-0 shadow-lg shadow-emerald-600/15"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Test My Mastery</span>
              </button>
            </div>

            {/* Markdown rendering panel */}
            <article className="prose prose-invert max-w-none text-zinc-350 text-sm leading-relaxed p-6 bg-[#141414] rounded-2xl border border-zinc-800 whitespace-pre-wrap font-sans">
              {selectedSummary.summaryText}
            </article>

            {/* Research citations grounding rendering */}
            {selectedSummary.webReferences && selectedSummary.webReferences.length > 0 && (
              <div className="space-y-3.5">
                <h4 className="text-xs font-bold text-zinc-405 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-indigo-400" />
                  Academic Web Citations & Research Resources:
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {selectedSummary.webReferences.map((ref, idx) => (
                    <a
                      key={idx}
                      href={ref.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 bg-[#141414] hover:bg-[#1a1a1a] border border-zinc-800 hover:shadow-md rounded-xl flex items-center justify-between group transition text-left"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="block text-[11px] font-bold text-zinc-200 truncate leading-snug">
                          {ref.title}
                        </span>
                        <span className="block text-[10px] text-zinc-500 truncate mt-0.5">{ref.uri}</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-zinc-500 group-hover:text-indigo-400 transition" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
