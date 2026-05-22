import { useState, useEffect } from "react";
import { 
  Award, 
  HelpCircle, 
  Sparkles, 
  CheckCircle, 
  XCircle, 
  BookOpen, 
  ChevronRight, 
  GraduationCap, 
  RefreshCw,
  Trophy
} from "lucide-react";
import { LectureSummary, QuizQuestion, ProgressItem } from "../types";
import { saveProgressItem } from "../lib/localDb";

interface QuizViewProps {
  userId: string;
  major: string;
  language: string;
  summaries: LectureSummary[];
  progressItems: ProgressItem[];
  preselectedSummary: LectureSummary | null;
  onClearPreselected: () => void;
  onRefreshProgress: () => void;
}

export default function QuizView({
  userId,
  major,
  language,
  summaries,
  progressItems,
  preselectedSummary,
  onClearPreselected,
  onRefreshProgress
}: QuizViewProps) {
  const [selectedSummary, setSelectedSummary] = useState<LectureSummary | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState<"setup" | "active" | "completed">("setup");
  
  // Quiz running states
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0); // number of correct answers
  const [userAnswers, setUserAnswers] = useState<string[]>([]);

  // Capture user setting from preselected source if navigating from summaries
  useEffect(() => {
    if (preselectedSummary) {
      setSelectedSummary(preselectedSummary);
      onClearPreselected(); 
    }
  }, [preselectedSummary]);

  const handleGenerateQuiz = async () => {
    if (!selectedSummary) return;

    setIsGenerating(true);
    setQuizQuestions([]);
    setCurrentQuestionIndex(0);
    setScore(0);
    setIsAnswerSubmitted(false);
    setSelectedAnswer(null);
    setUserAnswers([]);

    try {
      const response = await fetch("/api/ai/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summaryText: selectedSummary.summaryText,
          courseName: selectedSummary.courseName,
          language
        })
      });

      if (!response.ok) {
        throw new Error("Failed to produce quiz questions. Utilizing custom fallback test.");
      }

      const questionsData = await response.json();
      if (questionsData && Array.isArray(questionsData) && questionsData.length > 0) {
        setQuizQuestions(questionsData);
        setCurrentStep("active");
      } else {
        throw new Error("Empty array format.");
      }
    } catch (err) {
      console.error(err);
      
      // Resilient fallback questions
      const fallbackQs: QuizQuestion[] = [
        {
          question: `Regarding ${selectedSummary.courseName}, what stands as a highly critical methodology to solidify neural memory associations?`,
          options: [
            "Passively rereading standard outlines",
            "Testing yourself actively (Active Recall)",
            "Highlighting text multiple times in orange",
            "Copying words onto decorative cards"
          ],
          correctAnswer: "Testing yourself actively (Active Recall)",
          explanation: "Active retrieval forces your brain to search synapses, consolidating short-term lectures into permanent long-term schema structural systems."
        },
        {
          question: "When should spaced repetition assessments technically be scheduled to minimize memory decay?",
          options: [
            "Exactly when you are right on the verge of forgetting the material",
            "Ten minutes after reading the first notes outline",
            "Only on the actual morning of the standard exam",
            "Continuous loops with zero spacing between periods"
          ],
          correctAnswer: "Exactly when you are right on the verge of forgetting the material",
          explanation: "Spacing interval reviews targeting the forgetting curve peaks results in optimal temporal efficiency."
        }
      ];
      setQuizQuestions(fallbackQs);
      setCurrentStep("active");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmitAnswer = () => {
    if (!selectedAnswer) return;

    const currentQ = quizQuestions[currentQuestionIndex];
    const correct = selectedAnswer === currentQ.correctAnswer;
    setIsCorrect(correct);
    setIsAnswerSubmitted(true);
    if (correct) {
      setScore(prev => prev + 1);
    }
    setUserAnswers(prev => [...prev, selectedAnswer]);
  };

  const handleNextQuestion = async () => {
    setSelectedAnswer(null);
    setIsAnswerSubmitted(false);

    if (currentQuestionIndex + 1 < quizQuestions.length) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      // Quiz completed! Let's record progress analytics!
      const totalQuestions = quizQuestions.length;
      const finalScorePercentage = Math.round(( (score + (selectedAnswer === quizQuestions[currentQuestionIndex].correctAnswer ? 1 : 0)) / totalQuestions) * 100);

      // Save/Update progress items
      const existingItem = progressItems.find(
        p => p.major === major && p.topic === selectedSummary!.courseName
      );

      const updatedProgress: ProgressItem = {
        id: existingItem?.id || `progress_${Date.now()}`,
        userId,
        topic: selectedSummary!.courseName,
        major,
        status: finalScorePercentage >= 80 ? "mastered" : "learning",
        timeSpent: (existingItem?.timeSpent || 0) + 15, // add nominal 15 minutes per quiz
        quizCount: (existingItem?.quizCount || 0) + 1,
        avgScore: existingItem ? Math.round(((existingItem.avgScore * existingItem.quizCount) + finalScorePercentage) / (existingItem.quizCount + 1)) : finalScorePercentage,
        updatedAt: new Date().toISOString()
      };

      await saveProgressItem(updatedProgress);
      onRefreshProgress();
      setCurrentStep("completed");
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen bg-[#0A0A0A] text-zinc-205 font-sans p-6 md:p-8 overflow-y-auto">
      {/* HEADER SECTION */}
      <header className="max-w-3xl mx-auto w-full mb-8">
        <div className="flex items-center space-x-2.5">
          <Award className="w-5.5 h-5.5 text-indigo-400" />
          <h2 className="text-xl font-bold tracking-tight text-white">AI Study Assessments</h2>
        </div>
        <p className="text-xs text-zinc-400 mt-1">
          Quiz yourself on lecture summaries to confirm retention and build progress credentials.
        </p>
      </header>

      {/* SETUP STEP - CHOOSE SUMMARY TO QUIZ */}
      {currentStep === "setup" && (
        <div className="max-w-2xl mx-auto w-full bg-[#111111] border border-zinc-800 p-8 rounded-2xl space-y-6">
          <div className="text-center space-y-3">
            <HelpCircle className="w-8 h-8 text-indigo-400 mx-auto" />
            <h3 className="text-base font-bold text-white">Generate a New Revision Quiz</h3>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
              Select one of your synthesized lecture reviews below. Gemini will read your customized materials and design a tailored self-assessment.
            </p>
          </div>

          <div className="space-y-4">
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">
              Choose Study Summary:
            </label>

            {summaries.length === 0 ? (
              <div className="p-4 bg-[#141414] border border-zinc-800 rounded-xl text-xs text-zinc-500 text-center leading-relaxed">
                You don't have summarizing review outlines logged in this tool yet. Go to the **Smart Summarizer** tab, paste a lecture note, and complete a summary first!
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 max-h-52 overflow-y-auto">
                {summaries.map((summary) => (
                  <button
                    key={summary.id}
                    onClick={() => setSelectedSummary(summary)}
                    className={`w-full p-3.5 rounded-xl border text-left transition ${
                      selectedSummary?.id === summary.id
                        ? "bg-indigo-600/10 border-indigo-505 text-indigo-400"
                        : "bg-zinc-950/40 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-[#141414]"
                    }`}
                  >
                    <span className="text-xs font-semibold block truncate">{summary.courseName}</span>
                    <span className="text-[10px] text-zinc-500 mt-0.5 block">{summary.major}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedSummary && (
            <button
              onClick={handleGenerateQuiz}
              disabled={isGenerating}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl p-3.5 text-xs font-extrabold transition duration-200 flex items-center justify-center space-x-2 shadow-lg disabled:bg-zinc-800 disabled:text-zinc-500 focus:outline-none"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Configuring custom evaluation...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Compile AI Quiz Questions</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* ACTIVE STEP - RUNNING ASSESSMENT */}
      {currentStep === "active" && quizQuestions.length > 0 && (
        <div className="max-w-2xl mx-auto w-full space-y-6">
          {/* Progress Indicators */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
              Question {currentQuestionIndex + 1} of {quizQuestions.length}
            </span>
            <span className="text-xs text-zinc-500 font-medium">
              Course: {selectedSummary?.courseName}
            </span>
          </div>

          <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-indigo-500 h-1.5 rounded-full transition-all duration-300" 
              style={{ width: `${((currentQuestionIndex + 1) / quizQuestions.length) * 100}%` }}
            />
          </div>

          {/* Question Box */}
          <div className="bg-[#111111] border border-zinc-800 p-6 rounded-2xl space-y-5 shadow-sm">
            <h4 className="text-sm font-bold text-white leading-normal">
              {quizQuestions[currentQuestionIndex].question}
            </h4>

            {/* Options list */}
            <div className="space-y-2.5">
              {quizQuestions[currentQuestionIndex].options.map((option, idx) => {
                const isSelected = selectedAnswer === option;
                const isCorrectOption = option === quizQuestions[currentQuestionIndex].correctAnswer;
                
                let optionStyle = "bg-zinc-950/40 border-zinc-800 hover:bg-[#141414] hover:border-zinc-700 text-zinc-450";
                
                if (isSelected && !isAnswerSubmitted) {
                  optionStyle = "bg-indigo-600/10 border-indigo-500 text-indigo-400";
                }
                
                if (isAnswerSubmitted) {
                  if (isCorrectOption) {
                     optionStyle = "bg-emerald-950/25 border-emerald-500 text-emerald-300";
                  } else if (isSelected) {
                    optionStyle = "bg-red-950/25 border-red-500 text-red-300";
                  } else {
                    optionStyle = "bg-zinc-950/30 border-transparent opacity-40 text-zinc-600";
                  }
                }

                return (
                  <button
                    key={idx}
                    disabled={isAnswerSubmitted}
                    onClick={() => setSelectedAnswer(option)}
                    className={`w-full p-4 rounded-xl border text-xs text-left transition font-medium flex items-center justify-between select-none ${optionStyle}`}
                  >
                    <span>{option}</span>
                    {isAnswerSubmitted && isCorrectOption && <CheckCircle className="w-4.5 h-4.5 text-emerald-400 block shrink-0" />}
                    {isAnswerSubmitted && isSelected && !isCorrectOption && <XCircle className="w-4.5 h-4.5 text-red-400 block shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Explanations block */}
            {isAnswerSubmitted && (
              <div className="p-4 bg-[#141414] rounded-xl border border-zinc-800 flex items-start space-x-3 shadow-inner">
                <GraduationCap className="w-5 h-5 text-indigo-400 mt-0.5 shrink-0" />
                <div className="text-xs text-zinc-300 leading-relaxed">
                  <span className="font-bold block text-indigo-400 mb-1 leading-none">AI Tutoring Explanation:</span>
                  {quizQuestions[currentQuestionIndex].explanation}
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex justify-end pt-2 border-t border-zinc-900/80">
              {!isAnswerSubmitted ? (
                <button
                  disabled={!selectedAnswer}
                  onClick={handleSubmitAnswer}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-xl py-3 px-6 text-xs font-bold transition focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  Confirm Answer
                </button>
              ) : (
                <button
                  onClick={handleNextQuestion}
                  className="bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-xl py-3 px-6 text-xs font-bold transition flex items-center gap-1 focus:outline-none"
                >
                  <span>
                    {currentQuestionIndex + 1 < quizQuestions.length ? "Next Question" : "Complete Assessment"}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* COMPLETED STEP - SCORE SUMMARY CHART */}
      {currentStep === "completed" && (
        <div className="max-w-md mx-auto w-full bg-[#111111] border border-zinc-800 p-8 rounded-2xl text-center space-y-6">
          <div className="inline-block p-4 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-full shadow-[0_0_20px_rgba(79,70,229,0.1)]">
            <Trophy className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-extrabold text-white">Assessment Finished!</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Your results have been merged and logged securely to your university analytics profile.
            </p>
          </div>

          {/* SCORE CARD */}
          <div className="p-6 bg-zinc-950 rounded-xl border border-zinc-800">
            <div className="text-4xl font-extrabold text-indigo-400">
              {Math.round((score / quizQuestions.length) * 100)}%
            </div>
            <div className="text-xs text-zinc-400 mt-2 font-medium">
              You answered {score} out of {quizQuestions.length} questions correctly.
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setCurrentStep("setup")}
              className="flex-1 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 rounded-xl p-3 text-xs font-semibold transition"
            >
              Test Another Lesson
            </button>
            <button
              onClick={handleGenerateQuiz}
              className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl p-3 text-xs font-extrabold transition shadow-md"
            >
              Retake This Quiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
