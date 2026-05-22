import { 
  BookOpen, 
  MessageSquare, 
  Settings, 
  Award, 
  Sparkles, 
  Compass, 
  LogOut, 
  Globe,
  X
} from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userEmail?: string | null;
  onLogout: () => void;
  major: string;
  languageName: string;
  onClose?: () => void;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  userEmail,
  onLogout,
  major,
  languageName,
  onClose
}: SidebarProps) {
  const menuItems = [
    { id: "tutor", label: "AI Personal Tutor", icon: MessageSquare, desc: "Interactive major-specific guide" },
    { id: "summarizer", label: "Smart Summarizer", icon: BookOpen, desc: "Lecture notes with web citations" },
    { id: "assessment", label: "Self-Assessments", icon: Award, desc: "Personalized revision quizzes" },
    { id: "progress", label: "Study Progress", icon: Compass, desc: "Track hours, scores and mastery" },
    { id: "profile", label: "Student Profile", icon: Settings, desc: "Academic major & preferences" }
  ];

  return (
    <aside className="w-full bg-[#111111] flex flex-col justify-between h-full font-sans">
      {/* Brand Header */}
      <div className="p-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600/30 text-indigo-400 p-2.5 rounded-xl border border-indigo-500/20 shadow-[0_0_15px_rgba(79,70,229,0.15)]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-zinc-100 tracking-tight leading-none">AcademiaAI</h1>
              <span className="text-xs text-indigo-400 font-medium">Smart University Suite</span>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-805 rounded-xl transition"
              title="Close Menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
          AI-driven academic tutoring personalized for you.
        </p>
      </div>

      {/* Tabs Navigation */}
      <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                if (onClose) onClose();
              }}
              className={`w-full flex items-start space-x-3 p-3.5 rounded-xl transition-all duration-200 text-left group border border-transparent ${
                isActive
                  ? "bg-indigo-600/10 border-indigo-500/20 text-indigo-400"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
              }`}
            >
              <Icon className={`w-5 h-5 mt-0.5 shrink-0 transition-transform ${
                isActive ? "text-indigo-400" : "text-zinc-500 group-hover:text-zinc-400"
              }`} />
              <div className="flex-1 min-w-0">
                <span className="block text-sm font-medium leading-none mb-1">{item.label}</span>
                <span className="block text-[11px] text-zinc-500 line-clamp-1 group-hover:text-zinc-400">{item.desc}</span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Footer Profile Details */}
      <div className="p-4 border-t border-zinc-800 bg-[#111111]">
        <div className="p-3 bg-[#141414] border border-zinc-800 rounded-xl mb-3">
          <div className="flex items-center space-x-2 text-[11px] font-semibold text-zinc-400">
            <Globe className="w-3.5 h-3.5 text-indigo-400" />
            <span className="truncate">{languageName} Explanations</span>
          </div>
          <div className="mt-1.5 text-xs font-medium text-zinc-300 truncate">
            {major}
          </div>
        </div>

        {userEmail && (
          <div className="flex items-center justify-between col-span-2">
            <div className="min-w-0">
              <p className="text-[10px] text-zinc-500">Authenticated Student</p>
              <p className="text-xs font-medium text-zinc-300 truncate">{userEmail}</p>
            </div>
            <button
              onClick={onLogout}
              title="Sign Out"
              className="p-2 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded-lg transition-colors ml-2"
            >
              <LogOut className="w-4.5 h-4.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
