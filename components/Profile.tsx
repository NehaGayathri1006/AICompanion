
import React, { useState } from 'react';
import { User, GradeLevel } from '../types';

interface ProfileProps {
  user: User;
  setUser: (user: User) => void;
  onLogout: () => void;
}

export const Profile: React.FC<ProfileProps> = ({ user, setUser, onLogout }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [privacySettings, setPrivacySettings] = useState({
    publicProfile: true,
    showScore: true,
    allowFriendRequests: true,
    activityTracking: true
  });
  const [editData, setEditData] = useState({
    username: user.username,
    password: '',
    grade: user.grade
  });

  const handleSave = () => {
    let newLevel: GradeLevel = 'basic';
    if (editData.grade >= 6 && editData.grade <= 10) newLevel = 'intermediate';
    if (editData.grade >= 11) newLevel = 'advanced';

    const updatedUser = {
      ...user,
      username: editData.username,
      grade: editData.grade,
      level: newLevel,
      points: user.points + 10 
    };
    
    setUser(updatedUser);
    localStorage.setItem('lumina_user', JSON.stringify(updatedUser));
    setIsEditing(false);
  };

  const togglePrivacy = (key: keyof typeof privacySettings) => {
    setPrivacySettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleCompetitive = () => {
      const updated = { ...user, isCompetitiveEnabled: !user.isCompetitiveEnabled };
      setUser(updated);
      localStorage.setItem('lumina_user', JSON.stringify(updated));
  };

  const handleDeleteAccount = () => {
      if (window.confirm("CRITICAL WARNING: This will permanently delete your identity and all scholarly progress. Continue?")) {
          onLogout();
      }
  };

  const quizHistory = user.history.filter(item => item.type === 'quiz');

  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <section className="bg-white p-10 md:p-14 rounded-[64px] border border-slate-100 shadow-xl relative overflow-hidden group">
        <div className="flex flex-col md:flex-row items-center gap-10 relative z-10">
          <div className="w-40 h-40 rounded-[48px] overflow-hidden border-8 border-indigo-50 shadow-2xl transition-transform group-hover:scale-105 duration-500">
             <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 text-center md:text-left space-y-3">
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter">{user.username}</h1>
            <p className="text-slate-500 font-bold flex items-center justify-center md:justify-start gap-2">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              {user.email}
            </p>
            <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-6">
                <span className="bg-indigo-600 text-white px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100">Grade {user.grade}</span>
                <span className="bg-orange-500 text-white px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg">🔥 {user.streak} Day Streak</span>
                <span className="bg-amber-100 text-amber-700 px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-amber-200">✨ {user.points} Net Balance</span>
            </div>
          </div>
          <div className="flex flex-col gap-3 w-full md:w-auto">
             <button 
              onClick={() => setIsEditing(true)}
              className="bg-indigo-600 text-white px-10 py-5 rounded-[24px] font-black text-xs uppercase tracking-widest shadow-2xl shadow-indigo-200 hover:bg-indigo-700 transition transform hover:-translate-y-1 active:scale-95"
             >
                Modify Identity
             </button>
             <button onClick={onLogout} className="bg-slate-100 text-slate-500 px-10 py-5 rounded-[24px] font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition active:scale-95">
               Terminate Session
             </button>
             <button onClick={handleDeleteAccount} className="text-red-500 text-[10px] font-black uppercase tracking-widest hover:underline mt-2">Delete Permanently</button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm text-center space-y-2">
              <div className="text-4xl font-black text-emerald-600">{user.pointsGained}</div>
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lifetime Points Gained</div>
          </div>
          <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm text-center space-y-2">
              <div className="text-4xl font-black text-red-600">{user.pointsLost}</div>
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Points Consumed/Lost</div>
          </div>
          <div className="bg-indigo-600 p-10 rounded-[48px] text-white shadow-xl text-center space-y-2">
              <div className="text-4xl font-black">{user.points}</div>
              <div className="text-[10px] font-black opacity-60 uppercase tracking-widest">Current Net Points</div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <section className="bg-white p-12 rounded-[56px] border border-slate-100 shadow-sm space-y-8 flex flex-col">
            <h2 className="text-2xl font-black tracking-tight flex items-center gap-4">🎯 Quiz Achievements</h2>
            <div className="flex-1 space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                {quizHistory.length > 0 ? (
                  quizHistory.map((quiz, idx) => (
                    <div key={quiz.id || idx} className="p-6 bg-slate-50 border border-slate-100 rounded-[32px] flex items-center justify-between group hover:border-indigo-200 transition">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-xl">🏆</div>
                        <div>
                          <span className="block font-black text-slate-800 text-sm leading-tight">{quiz.description.replace('Quiz Completed: ', '')}</span>
                          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{new Date(quiz.timestamp).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className={`text-sm font-black px-4 py-2 rounded-xl ${quiz.pointsEarned >= 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                        {quiz.pointsEarned >= 0 ? `+${quiz.pointsEarned}` : quiz.pointsEarned} PTS
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center py-10 opacity-20 italic font-bold text-slate-500">
                    <span className="text-6xl mb-4">🧩</span>
                    <p>No achievements yet.</p>
                  </div>
                )}
            </div>
        </section>

        <section className="bg-white p-12 rounded-[56px] border border-slate-100 shadow-sm space-y-10">
          <h2 className="text-2xl font-black tracking-tight flex items-center gap-4">⚔️ Competitive Mode</h2>
          <div className="p-10 bg-indigo-50 rounded-[48px] border-2 border-indigo-100 space-y-6">
              <div className="flex items-center justify-between">
                  <div className="space-y-1">
                      <span className="text-lg font-black text-slate-900 block">Allow Global Matching</span>
                      <p className="text-xs text-slate-500 font-medium">Permit random peers to find and challenge you to knowledge duels.</p>
                  </div>
                  <button onClick={toggleCompetitive} className={`w-16 h-10 rounded-full transition-all relative shadow-inner ${user.isCompetitiveEnabled ? 'bg-indigo-600' : 'bg-slate-300'}`}>
                    <div className={`absolute top-1 w-8 h-8 bg-white rounded-full transition-all shadow-md ${user.isCompetitiveEnabled ? 'left-7' : 'left-1'}`}></div>
                  </button>
              </div>
              <div className="pt-6 border-t border-indigo-200/50">
                  <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest leading-relaxed">Warning: Competitive mode exposes your real-time score to potential opponents for matching purposes.</p>
              </div>
          </div>
        </section>
      </div>

      <section className="bg-white p-12 rounded-[56px] border border-slate-100 shadow-sm space-y-10">
          <h2 className="text-2xl font-black tracking-tight flex items-center gap-4">🔒 Security & Privacy</h2>
          <div className="space-y-6">
              <div className="flex items-center justify-between p-7 bg-slate-50 rounded-[32px] border border-slate-100 transition hover:border-indigo-200">
                  <div>
                    <span className="text-sm font-black text-slate-800 block">Public Scholarship Profile</span>
                    <span className="text-[10px] text-slate-400 font-medium uppercase tracking-widest">Visible to international leaderboard</span>
                  </div>
                  <button onClick={() => togglePrivacy('publicProfile')} className={`w-14 h-8 rounded-full transition-all relative ${privacySettings.publicProfile ? 'bg-indigo-600' : 'bg-slate-300'}`}>
                    <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${privacySettings.publicProfile ? 'left-7' : 'left-1'}`}></div>
                  </button>
              </div>
              <div className="flex items-center justify-between p-7 bg-slate-50 rounded-[32px] border border-slate-100 transition hover:border-indigo-200">
                  <div>
                    <span className="text-sm font-black text-slate-800 block">Display Knowledge Score</span>
                    <span className="text-[10px] text-slate-400 font-medium uppercase tracking-widest">Show points to authorized peers</span>
                  </div>
                  <button onClick={() => togglePrivacy('showScore')} className={`w-14 h-8 rounded-full transition-all relative ${privacySettings.showScore ? 'bg-indigo-600' : 'bg-slate-300'}`}>
                    <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${privacySettings.showScore ? 'left-7' : 'left-1'}`}></div>
                  </button>
              </div>
          </div>
      </section>

      {isEditing && (
        <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in">
          <div className="bg-white w-full max-w-lg p-12 rounded-[56px] shadow-2xl animate-in zoom-in-95 border-8 border-indigo-50">
            <h2 className="text-3xl font-black mb-10 tracking-tighter text-slate-900 border-b pb-6">Student Configuration</h2>
            <div className="space-y-8">
              <section className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-4">Full Identity Name</label>
                <input 
                  type="text" 
                  value={editData.username}
                  onChange={e => setEditData({...editData, username: e.target.value})}
                  className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-3xl focus:border-indigo-400 outline-none font-bold text-lg transition-all"
                  placeholder="Student Name"
                />
              </section>
              <section className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-4">Current Grade Level</label>
                <div className="relative">
                    <select 
                        value={editData.grade}
                        onChange={e => setEditData({...editData, grade: parseInt(e.target.value)})}
                        className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-3xl focus:border-indigo-400 outline-none appearance-none font-black text-lg cursor-pointer"
                    >
                        {[1,2,3,4,5,6,7,8,9,10,11,12].map(g => (
                            <option key={g} value={g}>Grade {g}</option>
                        ))}
                    </select>
                </div>
              </section>
              <div className="pt-8 flex gap-4">
                <button onClick={handleSave} className="flex-1 bg-indigo-600 text-white py-6 rounded-3xl font-black text-xs uppercase tracking-widest shadow-2xl shadow-indigo-100 active:scale-95 transition">Commit Changes</button>
                <button onClick={() => setIsEditing(false)} className="flex-1 bg-slate-100 text-slate-500 py-6 rounded-3xl font-black text-xs uppercase tracking-widest active:scale-95 transition">Discard</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
