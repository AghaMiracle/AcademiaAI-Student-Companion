import { useState, useEffect, useRef } from "react";
import { 
  Send, 
  Trash2, 
  GraduationCap, 
  Sparkles, 
  HelpCircle, 
  BookOpen, 
  RotateCcw,
  Network
} from "lucide-react";
import { ChatMessage, ChatSession, MAJOR_COURSES } from "../types";
import { saveChatSession, deleteChatSession } from "../lib/localDb";

interface TutorViewProps {
  userId: string;
  major: string;
  language: string;
  sessions: ChatSession[];
  onRefreshSessions: () => void;
}

export default function TutorView({
  userId,
  major,
  language,
  sessions,
  onRefreshSessions
}: TutorViewProps) {
  const currentMajorCourses = MAJOR_COURSES[major] || MAJOR_COURSES["Computer Science"];
  const [selectedCourse, setSelectedCourse] = useState(currentMajorCourses[0] || "General Topic");
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [inputMessage, setInputMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize or load existing sessions for this course
  useEffect(() => {
    const matchingSession = sessions.find(
      s => s.major === major && s.courseName === selectedCourse
    );
    if (matchingSession) {
      setActiveSession(matchingSession);
    } else {
      setActiveSession(null);
    }
  }, [selectedCourse, major, sessions]);

  // Scroll to bottom when messages list changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages]);

  // Quick start tutor suggestions based on course selection
  const getSuggestionsForCourse = (course: string) => {
    switch (course) {
      case "Introduction to Algorithms & Data Structures":
        return [
          "Explain Big-O time complexity and give a fun analogy",
          "What is the difference between a Hash Map and a Binary Search Tree?",
          "How does Dijkstra's shortest path algorithm work?"
        ];
      case "Operating Systems & Architecture":
        return [
          "What is virtual memory and paging?",
          "Explain the difference between a process and a thread",
          "What is a deadlock and how do operating systems prevent it?"
        ];
      case "Human Anatomy & Physiology":
        return [
          "Explain the blood flow through the cardiac chambers",
          "What is the function of the peripheral nervous system?",
          "Explain renal filtration and hormone regulation in kidneys"
        ];
      case "Medical Biochemistry":
        return [
          "Step-by-step breakdown of the Krebs cycle",
          "How do enzymes lower activation energy?",
          "Explain DNA replication enzymes and proofreading mechanisms"
        ];
      case "Constitutional Law & Civil Rights":
        return [
          "Explain the system of checks and balances with key clauses",
          "What is the separation of powers doctrine?",
          "Summarize the legal standard of strict scrutiny"
        ];
      case "Contracts & Commercial Transactions":
        return [
          "What are the essential elements of a legally binding contract?",
          "Explain the concepts of consideration and promissory estoppel",
          "What remedies are available for a material breach of contract?"
        ];
      default:
        return [
          `Summarize the key foundational principles of ${course}`,
          `Explain the most difficult exam-focused concept in ${course}`,
          `Walk me through an advanced problem demonstration in ${course}`
        ];
    }
  };

  const currentSuggestions = getSuggestionsForCourse(selectedCourse);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isGenerating) return;

    setApiError(null);
    const userMessage: ChatMessage = {
      role: "user",
      content: textToSend,
      timestamp: new Date().toISOString()
    };

    // Construct session if it doesn't exist
    let currentSession = activeSession;
    if (!currentSession) {
      currentSession = {
        id: `${userId}_${major.replace(/\s+/g, "")}_${selectedCourse.replace(/\s+/g, "")}`,
        userId,
        title: `Tutor session - ${selectedCourse}`,
        major,
        courseName: selectedCourse,
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    }

    const updatedMessages = [...currentSession.messages, userMessage];
    const sessionToSave = {
      ...currentSession,
      messages: updatedMessages,
      updatedAt: new Date().toISOString()
    };

    setActiveSession(sessionToSave);
    setInputMessage("");
    setIsGenerating(true);

    try {
      const response = await fetch("/api/ai/tutoring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages,
          major,
          language,
          courseName: selectedCourse
        })
      });

      if (!response.ok) {
        throw new Error("Unable to contact your personal tutor. Try again.");
      }

      const replyData = await response.json();
      const finalSession = {
        ...sessionToSave,
        messages: [...updatedMessages, replyData],
        updatedAt: new Date().toISOString()
      };

      await saveChatSession(finalSession);
      setActiveSession(finalSession);
      onRefreshSessions();
    } catch (err: any) {
      console.error(err);
      setApiError(err?.message || "Something went wrong. Showing fallback response...");
      
      // Resilient recovery
      const fallbackReply: ChatMessage = {
        role: "model",
        content: `**Hello!** I encountered a network bottleneck while transmitting your message to Gemini. Let's make sure things run properly:
- Check that your **Settings > Secrets** matches the key ` + "`GEMINI_API_KEY`" + `.
- If offline, try selecting another course.

Regarding your question regarding **"${textToSend}"**:
This is a standard core concept in **${selectedCourse}**. Let's practice retrieval tracking or active summarization of this topic. What specific element of this concept would you like to drill down into?`,
        timestamp: new Date().toISOString()
      };

      const finalSession = {
        ...sessionToSave,
        messages: [...updatedMessages, fallbackReply],
        updatedAt: new Date().toISOString()
      };

      await saveChatSession(finalSession);
      setActiveSession(finalSession);
      onRefreshSessions();
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClearSession = async () => {
    if (!activeSession) return;
    if (confirm("Are you sure you want to reset this chat session? All tutor history for this course will be cleared.")) {
      try {
        await deleteChatSession(activeSession.id);
        setActiveSession(null);
        onRefreshSessions();
      } catch (err) {
        console.error("Error clearing chat session:", err);
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen bg-[#0A0A0A] text-zinc-200 font-sans">
      {/* Top Controller Panel */}
      <header className="p-6 border-b border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0C0C0C] backdrop-blur-md sticky top-0 z-10">
        <div>
          <div className="flex items-center space-x-2">
            <GraduationCap className="w-5 h-5 text-indigo-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">AI Academic Tutor</h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Personalized mentoring tailored for your major: <span className="text-indigo-400 font-semibold">{major}</span>
          </p>
        </div>

        {/* Course Select and Reset */}
        <div className="flex items-center space-x-3">
          <div className="relative">
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="appearance-none bg-[#141414] border border-zinc-800 text-xs text-zinc-200 rounded-xl py-2 px-4 pr-10 hover:border-[#27272a] transition focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
            >
              {currentMajorCourses.map((course) => (
                <option key={course} value={course}>
                  {course}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-zinc-500">
              <BookOpen className="w-3.5 h-3.5 mr-1" />
            </div>
          </div>

          {activeSession && (
            <button
              onClick={handleClearSession}
              title="Reset Chat Session"
              className="p-2 bg-[#141414] hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-red-400 rounded-xl transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {!activeSession || activeSession.messages.length === 0 ? (
          // Welcome Tutoring Screen
          <div className="max-w-2xl mx-auto text-center py-12 px-4 space-y-8">
            <div className="inline-block p-4 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-full shadow-[0_0_20px_rgba(79,70,229,0.1)] animate-pulse">
              <Sparkles className="w-8 h-8" />
            </div>
            
            <div className="space-y-3">
              <h3 className="text-2xl font-bold tracking-tight text-zinc-100">
                Welcome to your Personalized Study Room
              </h3>
              <p className="text-sm text-zinc-400 max-w-lg mx-auto leading-relaxed">
                Choose a core course topic above or select one of the typical high-yield exam preparation questions below to trigger deep, stepwise multilingual explanations from your AI tutor!
              </p>
            </div>

            {/* Suggestions */}
            <div>
              <span className="text-xs text-indigo-400 font-bold uppercase tracking-widest block mb-4">
                Recommended Study Starters
              </span>
              <div className="grid grid-cols-1 gap-3 text-left">
                {currentSuggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => handleSendMessage(suggestion)}
                    className="w-full text-xs text-zinc-300 bg-[#141414] hover:bg-[#1a1a1a] border border-zinc-800 hover:border-indigo-500/30 p-4 rounded-xl transition duration-200 flex items-start space-x-3 group"
                  >
                    <Network className="w-4 h-4 text-indigo-500 mt-0.5 group-hover:scale-110 transition shrink-0" />
                    <span className="leading-normal">{suggestion}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          // Chat Streams
          <div className="max-w-3xl mx-auto space-y-6">
            {activeSession.messages.map((msg, index) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={index}
                  className={`flex items-start gap-4 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {/* Model Profile Photo Placeholder */}
                  {!isUser && (
                    <div className="w-9 h-9 bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center rounded-xl shrink-0 shadow-md">
                      <GraduationCap className="w-4.5 h-4.5" />
                    </div>
                  )}

                  {/* Bubble content */}
                  <div
                    className={`p-4 rounded-2xl max-w-[80%] border text-sm leading-relaxed ${
                      isUser
                        ? "bg-indigo-600 text-white border-indigo-505 shadow-[0_2px_10px_rgba(79,70,229,0.3)]"
                        : "bg-[#141414] text-zinc-200 border-zinc-800/80 whitespace-pre-line prose prose-invert"
                    }`}
                  >
                    {msg.content}
                    <div className={`text-[9px] mt-2 block ${isUser ? "text-indigo-200/80" : "text-zinc-500"} text-right`}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  {/* User Badge avatar */}
                  {isUser && (
                    <div className="w-9 h-9 bg-zinc-800 border border-zinc-700 text-zinc-300 flex items-center justify-center rounded-xl shrink-0 font-bold text-xs object-cover shadow-md">
                      Me
                    </div>
                  )}
                </div>
              );
            })}

            {/* Generation Spinnner */}
            {isGenerating && (
              <div className="flex items-start gap-4 justify-start">
                <div className="w-9 h-9 bg-indigo-600/25 border border-indigo-500/30 text-indigo-400 flex items-center justify-center rounded-xl shrink-0 animate-spin">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="bg-zinc-900 border border-zinc-800/80 p-4 rounded-2xl">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
                    <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
                    <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
                  </div>
                  <span className="text-xs text-zinc-500 font-medium tracking-wide mt-1 block">Tutor explaining concept...</span>
                </div>
              </div>
            )}

            {apiError && (
              <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-300 text-xs rounded-xl max-w-md mx-auto text-center font-medium">
                {apiError}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Message Area */}
      <footer className="p-6 border-t border-zinc-800 bg-[#0A0A0A]">
        <div className="max-w-3xl mx-auto relative flex items-center">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage(inputMessage)}
            placeholder={`Ask a question regarding ${selectedCourse} (${language})...`}
            disabled={isGenerating}
            className="w-full bg-[#141414] hover:bg-[#1a1a1a] border border-zinc-800 hover:border-zinc-700/80 focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 rounded-2xl py-4.5 pl-5 pr-14 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none transition-all duration-200"
          />
          <button
            onClick={() => handleSendMessage(inputMessage)}
            disabled={!inputMessage.trim() || isGenerating}
            className="absolute right-3.5 p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 text-zinc-100 disabled:text-zinc-500 rounded-xl transition duration-200 shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <Send className="w-4.5 h-4.5" />
          </button>
        </div>
      </footer>
    </div>
  );
}
