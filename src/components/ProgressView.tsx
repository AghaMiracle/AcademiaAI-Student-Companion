import { 
  BarChart as RechartBarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid 
} from "recharts";
import { 
  Compass, 
  Clock, 
  GraduationCap, 
  Award, 
  CheckCircle, 
  Flame, 
  BookMarked 
} from "lucide-react";
import { ProgressItem, MAJOR_COURSES } from "../types";

interface ProgressViewProps {
  major: string;
  progressItems: ProgressItem[];
}

export default function ProgressView({ major, progressItems }: ProgressViewProps) {
  const currentMajorCourses = MAJOR_COURSES[major] || [];

  // Calculate totals
  const totalHours = progressItems.reduce((acc, curr) => acc + (curr.timeSpent || 0), 0) / 60;
  const totalQuizzes = progressItems.reduce((acc, curr) => acc + (curr.quizCount || 0), 0);
  const masteredCount = progressItems.filter(p => p.status === "mastered").length;

  const quizScores = progressItems.filter(p => p.quizCount > 0);
  const avgPerformance = quizScores.length > 0 
    ? Math.round(quizScores.reduce((acc, curr) => acc + curr.avgScore, 0) / quizScores.length)
    : 0;

  // Format dataset for Recharts rendering
  const chartData = currentMajorCourses.map(course => {
    const matchedItem = progressItems.find(p => p.topic === course);
    return {
      name: course.length > 22 ? course.substring(0, 22) + "..." : course,
      score: matchedItem ? matchedItem.avgScore : 0,
      time: matchedItem ? matchedItem.timeSpent : 0
    };
  });

  return (
    <div className="flex-1 flex flex-col h-screen bg-[#0A0A0A] text-zinc-200 font-sans p-6 md:p-8 overflow-y-auto">
      {/* HEADER */}
      <header className="max-w-4xl mx-auto w-full mb-8">
        <div className="flex items-center space-x-2.5">
          <Compass className="w-5.5 h-5.5 text-indigo-400" />
          <h2 className="text-xl font-bold tracking-tight text-white">Academic Analytics & Progress</h2>
        </div>
        <p className="text-xs text-zinc-400 mt-1">
          Detailed telemetry, tracking metrics, and exam mastery records inside major: <span className="text-indigo-400 font-semibold">{major}</span>
        </p>
      </header>

      {/* OVERVIEW METRICS BENTO GRID */}
      <div className="max-w-4xl mx-auto w-full grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {/* Metric 1 */}
        <div className="p-5 bg-[#141414] border border-zinc-800 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Time</span>
            <Clock className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <span className="text-2xl font-extrabold text-white block">{totalHours.toFixed(1)}</span>
            <span className="text-[10px] text-zinc-550 font-medium tracking-wide">Studied hours</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-5 bg-[#141414] border border-zinc-800 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider">Assessments</span>
            <Award className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <span className="text-2xl font-extrabold text-white block">{totalQuizzes}</span>
            <span className="text-[10px] text-zinc-550 font-medium tracking-wide">Quizzes logged</span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="p-5 bg-[#141414] border border-zinc-800 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider">Average Score</span>
            <GraduationCap className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <span className="text-2xl font-extrabold text-white block">{avgPerformance}%</span>
            <span className="text-[10px] text-zinc-550 font-medium tracking-wide">Test accuracy</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="p-5 bg-[#141414] border border-zinc-800 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-500 mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider">Mastery Count</span>
            <CheckCircle className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <span className="text-2xl font-extrabold text-white block">{masteredCount}/{currentMajorCourses.length}</span>
            <span className="text-[10px] text-zinc-550 font-medium tracking-wide">Verified topics</span>
          </div>
        </div>
      </div>

      {/* CHARTS CONTAINER */}
      <div className="max-w-4xl mx-auto w-full grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Course Mastery Chart */}
        <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-6 md:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Course Performance Profiles</h3>
              <p className="text-[10px] text-zinc-500 mt-0.5">Average self-assessment scores across major topics (%)</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RechartBarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis 
                  dataKey="name" 
                  stroke="#71717a" 
                  fontSize={8} 
                  tickLine={false}
                  axisLine={false}
                  tick={{ angle: -25, textAnchor: 'end' }}
                  height={55}
                />
                <YAxis 
                  stroke="#71717a" 
                  fontSize={9} 
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 100]}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#141414", borderColor: "#27272a" }}
                  labelStyle={{ color: "#a1a1aa", fontSize: 10, fontWeight: "bold" }}
                  itemStyle={{ color: "#818cf8", fontSize: 10 }}
                />
                <Bar dataKey="score" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={35} />
              </RechartBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Streak Metrics and Explanatory Checklist */}
        <div className="bg-[#111111] border border-zinc-800 rounded-2xl p-6 space-y-5">
          <div>
            <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Current Study Engagement</h3>
            <p className="text-[10px] text-zinc-500 mt-0.5">Motivate and tracking learning loops</p>
          </div>

          {/* Streak details card */}
          <div className="p-4 bg-[#141414] border border-zinc-800 rounded-xl flex items-center space-x-3.5">
            <Flame className="w-8 h-8 text-orange-400 shrink-0" />
            <div>
              <span className="text-sm font-extrabold text-zinc-200">3 Day Active Study Streak</span>
              <span className="block text-[10px] text-zinc-500 mt-0.5 leading-tight">Excellent progress! Study again tomorrow to keep details fresh.</span>
            </div>
          </div>

          {/* Topics listed status */}
          <div className="space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
              <BookMarked className="w-3.5 h-3.5" />
              Progress Logs
            </span>
            <div className="space-y-2 overflow-y-auto max-h-40 pr-1">
              {currentMajorCourses.map(course => {
                const item = progressItems.find(p => p.topic === course);
                return (
                  <div key={course} className="p-2.5 bg-[#141414]/30 border border-zinc-800 rounded-lg flex items-center justify-between gap-3">
                    <span className="text-[10px] font-medium text-zinc-300 truncate flex-1">{course}</span>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase shrink-0 ${
                      item?.status === "mastered"
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        : item?.status === "learning"
                        ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                        : "bg-zinc-900 text-zinc-650 border border-transparent"
                    }`}>
                      {item ? item.status.replace("_", " ") : "not started"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
