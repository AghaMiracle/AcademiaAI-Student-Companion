import { useState } from "react";
import { 
  Settings, 
  GraduationCap, 
  Globe, 
  Database, 
  CheckCircle, 
  AlertCircle, 
  HelpCircle 
} from "lucide-react";
import { SUPPORTED_MAJORS, SUPPORTED_LANGUAGES, UserProfile } from "../types";
import { isFirebaseConfigured } from "../firebase";

interface ProfileViewProps {
  profile: UserProfile | null;
  userEmail?: string | null;
  onUpdateProfile: (major: string, language: string) => void;
}

export default function ProfileView({
  profile,
  userEmail,
  onUpdateProfile
}: ProfileViewProps) {
  const [selectedMajor, setSelectedMajor] = useState(profile?.major || SUPPORTED_MAJORS[0]);
  const [selectedLanguage, setSelectedLanguage] = useState(profile?.language || "en");
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSave = () => {
    onUpdateProfile(selectedMajor, selectedLanguage);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="flex-1 flex flex-col h-screen bg-[#0A0A0A] text-zinc-200 font-sans p-6 md:p-8 overflow-y-auto">
      {/* HEADER */}
      <header className="max-w-2xl mx-auto w-full mb-8">
        <div className="flex items-center space-x-2.5">
          <Settings className="w-5.5 h-5.5 text-indigo-400" />
          <h2 className="text-xl font-bold tracking-tight text-white">Student Preferences & Settings</h2>
        </div>
        <p className="text-xs text-zinc-400 mt-1">
          Customize your academic major and Preferred explanation language for customized AI interactions.
        </p>
      </header>

      {/* SETTINGS CARD */}
      <div className="max-w-2xl mx-auto w-full bg-[#111111] border border-zinc-800 p-8 rounded-2xl space-y-8">
        {/* Core inputs */}
        <div className="space-y-6">
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-indigo-400" />
              Your Academic Major / Field of Study:
            </label>
            <p className="text-[10px] text-zinc-500">
              The AI tutor adapts and suggests course materials matching this chosen standard syllabus curriculum.
            </p>
            <select
              value={selectedMajor}
              onChange={(e) => setSelectedMajor(e.target.value)}
              className="appearance-none w-full bg-[#141414] border border-zinc-805 p-4 text-xs text-zinc-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition cursor-pointer"
            >
              {SUPPORTED_MAJORS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-indigo-400" />
              Preferred Explanations Language Choice:
            </label>
            <p className="text-[10px] text-zinc-500">
              Personalized summaries, quiz statements, and chat coaching replies will transmit in this dialect.
            </p>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="appearance-none w-full bg-[#141414] border border-zinc-805 p-4 text-xs text-zinc-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition cursor-pointer"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sync Status Badge Box */}
        <div className="p-4 bg-zinc-950 border border-zinc-805 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-300 flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-400" />
              Credentials Sync Status:
            </span>
            {isFirebaseConfigured ? (
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                Cloud Synced
              </span>
            ) : (
              <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                Local Only
              </span>
            )}
          </div>

          <p className="text-[10px] text-zinc-500 leading-relaxed">
            {isFirebaseConfigured 
              ? `Your academic credentials, chat session transcripts, and lesson summary outlines are synchronizing securely to your cloud database in real-time under user ID: ${userEmail || 'registered_student'}.`
              : "Your data is current stored securely inside your local browser storage registry. Click 'Firebase Setup' in the control panel to establish cross-device cloud persistence."
            }
          </p>
        </div>

        {/* Submit */}
        <div className="flex justify-end pt-4 border-t border-zinc-900">
          <button
            onClick={handleSave}
            className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl px-6 py-3 text-xs font-bold transition focus:outline-none shadow-md flex items-center space-x-2"
          >
            <span>Save Preferences</span>
          </button>
        </div>

        {saveSuccess && (
          <div className="p-3 bg-emerald-950/20 border border-emerald-500/20 text-emerald-300 text-xs rounded-xl text-center font-medium shadow-sm animate-pulse">
            Preferences saved successfully. AI configurations are adjusted!
          </div>
        )}
      </div>
    </div>
  );
}
