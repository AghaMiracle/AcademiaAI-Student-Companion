/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { 
  Sparkles, 
  BookOpen, 
  MessageSquare, 
  Award, 
  Compass, 
  Settings, 
  GraduationCap,
  Menu
} from "lucide-react";

import { 
  UserProfile, 
  ChatSession, 
  LectureSummary, 
  ProgressItem, 
  SUPPORTED_MAJORS, 
  SUPPORTED_LANGUAGES 
} from "./types";

import { 
  saveProfile, 
  fetchProfile, 
  fetchSummaries, 
  fetchChatSessions, 
  fetchProgressItems 
} from "./lib/localDb";

import { 
  auth, 
  isFirebaseConfigured 
} from "./firebase";

import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut 
} from "firebase/auth";

// Sub views
import Sidebar from "./components/Sidebar";
import TutorView from "./components/TutorView";
import SummarizerView from "./components/SummarizerView";
import QuizView from "./components/QuizView";
import ProgressView from "./components/ProgressView";
import ProfileView from "./components/ProfileView";

export default function App() {
  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<{ uid: string; email: string; displayName: string } | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Custom temporary student name for fallback
  const [tempStudentName, setTempStudentName] = useState("");
  const [tempStudentEmail, setTempStudentEmail] = useState("");

  // Academic preferences setups
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [showSetupWizard, setShowSetupWizard] = useState(false);
  const [wizardMajor, setWizardMajor] = useState(SUPPORTED_MAJORS[0]);
  const [wizardLanguage, setWizardLanguage] = useState("en");

  // Core database lists
  const [summaries, setSummaries] = useState<LectureSummary[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [progressItems, setProgressItems] = useState<ProgressItem[]>([]);

  // Orchestrator active layout controls
  const [activeTab, setActiveTab] = useState("tutor");
  const [preselectedSummary, setPreselectedSummary] = useState<LectureSummary | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Monitor Auth Changes
  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          const studentInfo = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || "student@university.edu",
            displayName: firebaseUser.displayName || "Unsigned Student"
          };
          setUser(studentInfo);
          setIsAuthenticated(true);
          await loadStudentProfile(studentInfo.uid, studentInfo.email, studentInfo.displayName);
        } else {
          setUser(null);
          setIsAuthenticated(false);
          setProfile(null);
        }
        setLoading(false);
      });
      return unsubscribe;
    } else {
      // Local fallback auth load
      const savedStudent = localStorage.getItem("academia_guest_student");
      if (savedStudent) {
        try {
          const student = JSON.parse(savedStudent);
          setUser(student);
          setIsAuthenticated(true);
          loadStudentProfile(student.uid, student.email, student.displayName);
        } catch {
          setIsAuthenticated(false);
        }
      }
      setLoading(false);
    }
  }, []);

  // Sync / Load database files
  const loadStudentProfile = async (uid: string, email: string, displayName: string) => {
    const studentProfile = await fetchProfile(uid);
    if (studentProfile) {
      setProfile(studentProfile);
      setShowSetupWizard(false);
      await loadDatabaseAssets(uid);
    } else {
      // Prompt Setup Wizard if no profile saved
      setProfile({
        uid,
        email,
        displayName,
        major: SUPPORTED_MAJORS[0],
        language: "en",
        createdAt: new Date().toISOString()
      });
      setShowSetupWizard(true);
    }
  };

  const loadDatabaseAssets = async (uid: string) => {
    try {
      const summariesList = await fetchSummaries(uid);
      const sessionsList = await fetchChatSessions(uid);
      const progressList = await fetchProgressItems(uid);
      
      setSummaries(summariesList);
      setSessions(sessionsList);
      setProgressItems(progressList);
    } catch (err) {
      console.error("Error loading student database assets:", err);
    }
  };

  const handleRefreshSessions = async () => {
    if (user) {
      const list = await fetchChatSessions(user.uid);
      setSessions(list);
    }
  };

  const handleRefreshSummaries = async () => {
    if (user) {
      const list = await fetchSummaries(user.uid);
      setSummaries(list);
    }
  };

  const handleRefreshProgress = async () => {
    if (user) {
      const list = await fetchProgressItems(user.uid);
      setProgressItems(list);
    }
  };

  // Setup Wizard Save action
  const handleSaveWizard = async () => {
    if (!user) return;
    const newProfile: UserProfile = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      major: wizardMajor,
      language: wizardLanguage,
      createdAt: new Date().toISOString()
    };
    await saveProfile(newProfile);
    setProfile(newProfile);
    setShowSetupWizard(false);
    await loadDatabaseAssets(user.uid);
  };

  // Google Authentication trigger
  const handleGoogleSignIn = async () => {
    if (isFirebaseConfigured && auth) {
      const provider = new GoogleAuthProvider();
      try {
        await signInWithPopup(auth, provider);
      } catch (err) {
        console.error("Authentication popup failed:", err);
        alert("Unable to authenticate via Google window popup. Initializing standard test guest mode.");
      }
    } else {
      alert("Firebase is currently in offline-first mode. Please type your target name below to study as a guest student.");
    }
  };

  // Safe Email guest Signin fallback
  const handleGuestSignIn = async () => {
    const nameToUse = tempStudentName.trim() || "Guest Student";
    const emailToUse = tempStudentEmail.trim() || "guest@academia.edu";
    const guestInfo = {
      uid: `guest_${Date.now()}`,
      displayName: nameToUse,
      email: emailToUse
    };
    localStorage.setItem("academia_guest_student", JSON.stringify(guestInfo));
    setUser(guestInfo);
    setIsAuthenticated(true);
    await loadStudentProfile(guestInfo.uid, guestInfo.email, guestInfo.displayName);
  };

  // Logout trigger
  const handleSignOut = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    } else {
      localStorage.removeItem("academia_guest_student");
      setUser(null);
      setIsAuthenticated(false);
      setProfile(null);
    }
  };

  const handleUpdateProfile = async (updatedMajor: string, updatedLanguage: string) => {
    if (!profile || !user) return;
    const nextProfile = {
      ...profile,
      major: updatedMajor,
      language: updatedLanguage
    };
    await saveProfile(nextProfile);
    setProfile(nextProfile);
  };

  const handleSelectSummaryForQuiz = (summary: LectureSummary) => {
    setPreselectedSummary(summary);
    setActiveTab("assessment");
  };

  // Loading Screen
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#0A0A0A] font-sans">
        <div className="bg-indigo-600/10 text-indigo-400 p-4 rounded-2xl border border-indigo-500/20 shadow-lg animate-spin mb-4">
          <Sparkles className="w-8 h-8" />
        </div>
        <div className="text-zinc-500 text-xs font-bold tracking-widest uppercase animate-pulse">
          AcademiaAI Initializing...
        </div>
      </div>
    );
  }

  // LOGIN SCREEN
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col justify-center items-center px-4 font-sans relative overflow-hidden">
        {/* Background decorative glowing particles */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-indigo-600/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-violet-600/5 rounded-full blur-3xl" />

        <div className="w-full max-w-md bg-[#111111] border border-zinc-800 p-8 rounded-3xl space-y-8 backdrop-blur-md relative z-10 shadow-[0_4px_30px_rgba(0,0,0,0.4)]">
          {/* Logo Heading */}
          <div className="text-center space-y-2">
            <div className="inline-block bg-indigo-600/10 text-indigo-400 p-3.5 rounded-2xl border border-indigo-500/20 shadow-[0_0_20px_rgba(79,70,229,0.15)] mb-2">
              <Sparkles className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight leading-none">AcademiaAI Suite</h2>
            <p className="text-xs text-zinc-500">
              Personalized University Study Partner & Tutoring Suite
            </p>
          </div>

          <div className="space-y-4">
            {/* Authenticated with details if Firebase is connected */}
            {isFirebaseConfigured ? (
              <button
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center space-x-3 bg-zinc-100 font-bold text-zinc-900 rounded-xl p-3.5 text-xs hover:bg-zinc-200 hover:scale-[1.01] active:scale-[0.99] transition duration-200 focus:outline-none focus:ring-2 focus:ring-zinc-400 shadow-md"
              >
                <div className="w-4 h-4 mr-1 flex items-center justify-center">
                  <svg viewBox="0 0 24 24" className="w-4 h-4">
                    <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.47 14.97 1 12 1s-5.67.47-7.65 2.46L7.62 6.73C8.8 5.61 10.34 5.04 12 5.04z" />
                    <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.46c-.29 1.48-1.14 2.73-2.4 3.58l3.73 3.73c2.18-2.01 3.7-4.96 3.7-8.46z" />
                    <path fill="#FBBC05" d="M4.35 14.27c-.26-.77-.41-1.59-.41-2.43s.15-1.66.41-2.43L1.08 6.13C.39 7.55 0 9.21 0 11s.39 3.45 1.08 4.87l3.27-3.6z" />
                    <path fill="#34A853" d="M12 23.04c3.24 0 5.97-1.07 7.96-2.91l-3.73-3.73c-1.12.75-2.56 1.19-4.23 1.19-3.24 0-5.99-2.18-6.97-5.12L1.76 16.1C3.74 20.03 7.58 23.04 12 23.04z" />
                  </svg>
                </div>
                <span>Google Academic SignIn</span>
              </button>
            ) : (
              <div className="p-4 bg-[#141414] rounded-2xl border border-zinc-800 space-y-4">
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">
                  🛡️ Offline-First Local Suite Mode
                </span>
                
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={tempStudentName}
                    onChange={(e) => setTempStudentName(e.target.value)}
                    placeholder="Enter Student Name (e.g. Marie Curie)"
                    className="w-full bg-zinc-900 border border-zinc-800 p-3 text-xs text-zinc-300 rounded-xl placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                  />
                  <input
                    type="email"
                    value={tempStudentEmail}
                    onChange={(e) => setTempStudentEmail(e.target.value)}
                    placeholder="Enter University Email"
                    className="w-full bg-zinc-900 border border-zinc-800 p-3 text-xs text-zinc-300 rounded-xl placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                  />
                </div>

                <button
                  onClick={handleGuestSignIn}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl p-3.5 text-xs font-bold transition shadow-lg focus:outline-none"
                >
                  Confirm Guest Student Login
                </button>
              </div>
            )}
          </div>

          <div className="text-[10px] text-zinc-500 text-center leading-relaxed">
            AcademiaAI supports standard security rules sandbox and offline persistence storage encryption on your device.
          </div>
        </div>
      </div>
    );
  }

  // SETUP WIZARD DIALOG
  if (showSetupWizard || !profile) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col justify-center items-center px-4 font-sans relative">
        <div className="w-full max-w-md bg-[#111111] border border-zinc-800 p-8 rounded-3xl space-y-6">
          <div className="text-center space-y-2">
            <GraduationCap className="w-8 h-8 text-indigo-400 mx-auto" />
            <h3 className="text-xl font-bold tracking-tight text-white">Welcome, {user.displayName}!</h3>
            <p className="text-xs text-zinc-500">
              Configure your academic preferences to begin. This aligns your AI tutoring algorithms.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            {/* Major Selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">
                Select Your Academic Major:
              </label>
              <select
                value={wizardMajor}
                onChange={(e) => setWizardMajor(e.target.value)}
                className="appearance-none w-full bg-[#141414] border border-zinc-800 p-3 text-xs text-zinc-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500/50 cursor-pointer"
              >
                {SUPPORTED_MAJORS.map((major) => (
                  <option key={major} value={major}>
                    {major}
                  </option>
                ))}
              </select>
            </div>

            {/* Language Selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">
                Preferred Explanation Language:
              </label>
              <select
                value={wizardLanguage}
                onChange={(e) => setWizardLanguage(e.target.value)}
                className="appearance-none w-full bg-[#141414] border border-zinc-800 p-3 text-xs text-zinc-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500/50 cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={handleSaveWizard}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-xl p-3.5 text-xs transition duration-200 mt-2 shadow-lg"
          >
            Launch Academic Dashboard
          </button>
        </div>
      </div>
    );
  }

  // FETCH CURRENT LANGUAGE DISPLAY NAME
  const activeLanguageName = SUPPORTED_LANGUAGES.find(l => l.code === profile.language)?.name || "English";

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-zinc-200 flex overflow-hidden relative">
      {/* DESKTOP SIDEBAR NAVIGATION PANEL */}
      <div className="hidden md:flex md:w-80 h-screen sticky top-0 bg-[#111111] shrink-0 border-r border-zinc-800">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          userEmail={user.email}
          onLogout={handleSignOut}
          major={profile.major}
          languageName={activeLanguageName}
        />
      </div>

      {/* MOBILE DRAWER SIDEBAR */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          {/* Backdrop Overlay */}
          <div 
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setIsMobileSidebarOpen(false)}
          />

          {/* Drawer Content */}
          <div className="relative flex w-80 max-w-[85vw] flex-col bg-[#111111] h-full shadow-2xl transition-transform duration-300 animate-[slide-in_0.2s_ease-out]">
            <Sidebar
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              userEmail={user.email}
              onLogout={handleSignOut}
              major={profile.major}
              languageName={activeLanguageName}
              onClose={() => setIsMobileSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* RENDER ACTIVE SCREEN CONTROLLERS */}
      <main className="flex-1 flex flex-col overflow-hidden h-screen bg-[#0A0A0A]">
        {/* Mobile App Header (only visible on mobile to trigger sidebar) */}
        <header className="md:hidden flex items-center justify-between px-5 h-14 bg-[#111111] border-b border-zinc-800 shrink-0 z-30">
          <button
            onClick={() => setIsMobileSidebarOpen(true)}
            className="p-1.5 text-zinc-400 hover:text-white rounded-xl bg-zinc-800/40 hover:bg-zinc-850 transition"
            title="Open Menu"
          >
            <Menu className="w-5.5 h-5.5" />
          </button>
          
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span className="text-sm font-bold tracking-tight text-white">AcademiaAI</span>
          </div>

          <div className="w-8 h-8 flex items-center justify-center rounded-xl bg-indigo-600/10 text-indigo-400 text-[10px] font-bold uppercase border border-indigo-500/15">
            {profile.displayName?.slice(0, 2) || "ST"}
          </div>
        </header>

        {activeTab === "tutor" && (
          <TutorView
            userId={user.uid}
            major={profile.major}
            language={activeLanguageName}
            sessions={sessions}
            onRefreshSessions={handleRefreshSessions}
          />
        )}

        {activeTab === "summarizer" && (
          <SummarizerView
            userId={user.uid}
            major={profile.major}
            language={activeLanguageName}
            summaries={summaries}
            onRefreshSummaries={handleRefreshSummaries}
            onSelectSummaryForQuiz={handleSelectSummaryForQuiz}
          />
        )}

        {activeTab === "assessment" && (
          <QuizView
            userId={user.uid}
            major={profile.major}
            language={activeLanguageName}
            summaries={summaries}
            progressItems={progressItems}
            preselectedSummary={preselectedSummary}
            onClearPreselected={() => setPreselectedSummary(null)}
            onRefreshProgress={handleRefreshProgress}
          />
        )}

        {activeTab === "progress" && (
          <ProgressView
            major={profile.major}
            progressItems={progressItems}
          />
        )}

        {activeTab === "profile" && (
          <ProfileView
            profile={profile}
            userEmail={user.email}
            onUpdateProfile={handleUpdateProfile}
          />
        )}
      </main>
    </div>
  );
}
