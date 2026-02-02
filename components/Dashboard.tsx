
import React, { useState, useEffect, useRef } from 'react';
import { User, Friend, ActivityItem, ChatMessage, ChatGroup } from '../types';
import { askAI, generateQuiz } from '../services/geminiService';

interface DashboardProps {
  user: User;
  setUser: (user: User) => void;
  setView?: (view: any) => void;
}

const MOCK_GLOBAL_USERS: Friend[] = [
  { id: '101', username: 'LuminaKing', email: 'king@lumina.io', score: 3200, hoursSpent: 145, completedCourses: 28, isFriend: false },
  { id: '102', username: 'ScholarPrime', email: 'prime@lumina.io', score: 2800, hoursSpent: 122, completedCourses: 21, isFriend: false },
  { id: '103', username: 'KnowledgeSeeker', email: 'seeker@lumina.io', score: 2500, hoursSpent: 98, completedCourses: 15, isFriend: false },
  { id: '1', username: 'Alex_Smith', email: 'alex@lumina.io', score: 100, hoursSpent: 18, completedCourses: 4, isFriend: true },
  { id: '2', username: 'SmartPanda', email: 'panda@lumina.io', score: 1100, hoursSpent: 15, completedCourses: 3, isFriend: false },
  { id: '3', username: 'CodingQueen', email: 'queen@lumina.io', score: 950, hoursSpent: 12, completedCourses: 2, isFriend: false },
];

export const Dashboard: React.FC<DashboardProps> = ({ user, setUser, setView }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [leaderboardTab, setLeaderboardTab] = useState<'local' | 'national' | 'international'>('local');
  const [sortMetric, setSortMetric] = useState<'score' | 'hoursSpent' | 'completedCourses'>('score');
  const [alarmTime, setAlarmTime] = useState<string | null>(localStorage.getItem('lumina_alarm'));
  const [isAlarmActive, setIsAlarmActive] = useState(false);
  const [friendSearch, setFriendSearch] = useState('');
  const [searchResult, setSearchResult] = useState<Friend | null>(null);
  
  const [isMatching, setIsMatching] = useState(false);
  const [matchedPeer, setMatchedPeer] = useState<Friend | null>(null);
  const [matchingStatus, setMatchingStatus] = useState('');

  // Chat States
  const [chatMode, setChatMode] = useState<'none' | 'private' | 'group'>('none');
  const [activeChatPeer, setActiveChatPeer] = useState<Friend | null>(null);
  const [activeChatGroup, setActiveChatGroup] = useState<ChatGroup | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessageText, setNewMessageText] = useState('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Streak Logic
    const today = new Date().toISOString().split('T')[0];
    if (user.lastActiveDate !== today) {
        const last = new Date(user.lastActiveDate);
        const curr = new Date(today);
        const diffDays = Math.floor((curr.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
        
        let newStreak = user.streak;
        if (diffDays === 1) {
            newStreak += 1;
        } else if (diffDays > 1) {
            newStreak = 1;
        }
        
        const updatedUser = { ...user, streak: newStreak, lastActiveDate: today };
        setUser(updatedUser);
        localStorage.setItem('lumina_user', JSON.stringify(updatedUser));
    }

    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      if (alarmTime) {
        const [h, m] = alarmTime.split(':');
        if (now.getHours() === parseInt(h) && now.getMinutes() === parseInt(m) && now.getSeconds() === 0) {
          triggerAlarm();
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [alarmTime, user, setUser]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const triggerAlarm = () => {
    setIsAlarmActive(true);
    if (!audioRef.current) {
        audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audioRef.current.loop = true;
    }
    audioRef.current.play();
  };

  const stopAlarm = () => {
    setIsAlarmActive(false);
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.currentTime = 0;
    setAlarmTime(null);
    localStorage.removeItem('lumina_alarm');
  };

  const handleSetAlarm = (time: string) => {
    setAlarmTime(time);
    localStorage.setItem('lumina_alarm', time);
  };

  const handleSearchFriend = () => {
    let query = friendSearch.trim().toLowerCase();
    if (!query) return;
    const found = MOCK_GLOBAL_USERS.find(u => u.username.toLowerCase() === query || u.email?.toLowerCase() === query || u.id === query);
    setSearchResult(found || null);
  };

  const handleSendFriendRequest = (target: Friend) => {
    if (user.friends.includes(target.id) || user.sentRequests.includes(target.id)) return;
    const updated = { ...user, sentRequests: [...user.sentRequests, target.id] };
    setUser(updated);
    localStorage.setItem('lumina_user', JSON.stringify(updated));
    alert(`Link request pending for ${target.username}.`);
    setSearchResult(null);
  };

  const handleStartMatch = () => {
    if (!user.isCompetitiveEnabled) {
      alert("Please enable Competitive Mode in Profile to join matches.");
      return;
    }
    setIsMatching(true);
    setMatchingStatus('Scanning Global Peer Network...');
    setTimeout(() => {
        setMatchingStatus('Filtering by Rank Similarity...');
        setTimeout(() => {
            const peers = MOCK_GLOBAL_USERS.filter(u => u.id !== user.id);
            const randomPeer = peers[Math.floor(Math.random() * peers.length)];
            setMatchedPeer(randomPeer);
            setIsMatching(false);
        }, 1500);
    }, 1500);
  };

  const handleEnterDuel = async () => {
    if (!matchedPeer) return;
    setMatchedPeer(null);
    alert(`Initiating Duel with ${matchedPeer.username}. Winner takes 50 PTS!`);
    
    // Simulate Duel (Randomized for demo)
    const win = Math.random() > 0.4;
    const points = win ? 50 : -30;
    
    const updated = {
        ...user,
        points: Math.max(0, user.points + points),
        pointsGained: win ? user.pointsGained + points : user.pointsGained,
        pointsLost: !win ? user.pointsLost + Math.abs(points) : user.pointsLost,
        history: [{
            id: Math.random().toString(),
            type: 'match' as const,
            description: `Duel Outcome vs @${matchedPeer.username}: ${win ? 'VICTORY' : 'DEFEAT'}`,
            timestamp: new Date(),
            pointsEarned: points
        }, ...user.history]
    };
    setUser(updated);
    localStorage.setItem('lumina_user', JSON.stringify(updated));
    alert(win ? "GLORIOUS VICTORY! +50 PTS" : "DEFEAT! -30 PTS. Study harder!");
  };

  const startPrivateChat = (friend: Friend) => {
    setActiveChatPeer(friend);
    setChatMode('private');
    setChatMessages([
        { id: '1', senderId: 'system', senderName: 'Lumina Security', text: `This is a secure peer link with ${friend.username}.`, timestamp: new Date() }
    ]);
  };

  const handleSendMessage = () => {
    if (!newMessageText.trim()) return;
    const msg: ChatMessage = {
        id: Math.random().toString(),
        senderId: user.id,
        senderName: user.username,
        text: newMessageText,
        timestamp: new Date()
    };
    setChatMessages([...chatMessages, msg]);
    setNewMessageText('');
  };

  const formatTime = (date: Date) => date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  const getSortedUsers = () => [...MOCK_GLOBAL_USERS].sort((a, b) => (b[sortMetric] as number) - (a[sortMetric] as number));
  const getMetricDisplay = (f: Friend) => {
    if (sortMetric === 'score') return `${f.score.toLocaleString()} PTS`;
    if (sortMetric === 'hoursSpent') return `${f.hoursSpent}h`;
    if (sortMetric === 'completedCourses') return `${f.completedCourses} Mod.`;
    return f.score;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 pb-24 animate-in fade-in duration-700">
      {isAlarmActive && (
        <div className="fixed inset-0 z-[200] bg-indigo-700 flex flex-col items-center justify-center text-white backdrop-blur-3xl animate-in fade-in">
            <div className="text-[180px] mb-12 animate-bounce">🔔</div>
            <h2 className="text-7xl font-black mb-6 tracking-tighter">STUDY SIGNAL!</h2>
            <button onClick={stopAlarm} className="bg-white text-indigo-700 px-24 py-8 rounded-[40px] font-black text-3xl shadow-2xl transition hover:scale-105 active:scale-95">DISMISS</button>
        </div>
      )}

      {isMatching && (
        <div className="fixed inset-0 z-[150] bg-indigo-600/20 backdrop-blur-3xl flex items-center justify-center">
            <div className="bg-white p-16 rounded-[72px] shadow-2xl text-center max-w-md border-8 border-indigo-50">
                <div className="w-24 h-24 border-[8px] border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-10"></div>
                <h3 className="text-3xl font-black text-slate-900 mb-3 tracking-tighter italic">{matchingStatus}</h3>
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Random Peer Synchronization Active</p>
            </div>
        </div>
      )}

      {matchedPeer && (
        <div className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-xl flex items-center justify-center p-6 animate-in zoom-in-95">
           <div className="bg-white w-full max-w-lg rounded-[64px] p-12 text-center space-y-10 border border-indigo-100 shadow-2xl relative">
              <div className="text-6xl animate-bounce">⚔️</div>
              <h3 className="text-4xl font-black tracking-tighter">Duel Portal Found!</h3>
              <p className="text-slate-500 font-bold leading-relaxed text-sm">You've been matched with <span className="text-indigo-600 font-black">@{matchedPeer.username}</span> ({matchedPeer.score} PTS). Accept the knowledge challenge?</p>
              <div className="flex gap-4">
                 <button onClick={handleEnterDuel} className="flex-1 bg-indigo-600 text-white py-6 rounded-3xl font-black shadow-xl hover:bg-indigo-700 transition uppercase text-xs tracking-widest">Accept Duel</button>
                 <button onClick={() => setMatchedPeer(null)} className="flex-1 bg-slate-100 text-slate-500 py-6 rounded-3xl font-black hover:bg-slate-200 transition uppercase text-xs tracking-widest">Reject</button>
              </div>
           </div>
        </div>
      )}

      <div className="lg:col-span-2 space-y-10">
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm text-center group hover:border-indigo-200 transition-all">
             <div className="text-5xl font-black text-indigo-600 mb-2 group-hover:scale-110 transition-transform">{user.points}</div>
             <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest leading-none">Net Score</div>
          </div>
          <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm text-center">
             <div className="text-4xl font-black text-orange-500 mb-2">🔥 {user.streak}</div>
             <div className="text-[11px] font-black text-slate-400 uppercase tracking-widest leading-none">Day Streak</div>
          </div>
          <button onClick={handleStartMatch} className="bg-slate-950 p-8 rounded-[40px] text-white shadow-xl hover:bg-indigo-600 transition group flex flex-col items-center justify-center border-4 border-transparent hover:border-white/20">
             <div className="text-4xl font-black mb-2">⚔️</div>
             <div className="text-[11px] font-black uppercase tracking-widest leading-none">Join Match</div>
          </button>
          <button onClick={() => setView?.('video-rooms')} className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm hover:shadow-xl transition group flex flex-col items-center justify-center">
             <div className="text-4xl font-black mb-2">🏠</div>
             <div className="text-[11px] font-black uppercase tracking-widest leading-none text-slate-400">Host Hub</div>
          </button>
        </section>

        <section className="bg-indigo-600 p-12 rounded-[56px] text-white shadow-2xl relative overflow-hidden group">
          <div className="relative z-10">
            <h2 className="text-[11px] font-black uppercase tracking-widest opacity-60 mb-3">Academic Time</h2>
            <div className="text-8xl font-black tracking-tighter mb-8 tabular-nums">{formatTime(currentTime)}</div>
            <div className="flex flex-wrap gap-6 items-center bg-white/10 p-6 rounded-[32px] border border-white/10 backdrop-blur-md">
                <input type="time" className="bg-white text-indigo-600 px-6 py-4 rounded-2xl font-black text-xl outline-none" value={alarmTime || ''} onChange={(e) => handleSetAlarm(e.target.value)} />
                <div className="flex-1"><span className="text-xs font-black block uppercase tracking-widest">{alarmTime ? `Active Alarm: ${alarmTime}` : 'Study Signal set for 12:00?'}</span></div>
                {alarmTime && <button onClick={stopAlarm} className="bg-red-500 w-12 h-12 rounded-2xl text-white font-black hover:bg-red-600 transition">✕</button>}
            </div>
          </div>
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-[100px] -mr-48 -mt-48"></div>
        </section>

        {chatMode !== 'none' ? (
            <section className="bg-white h-[600px] rounded-[56px] border border-slate-100 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-8">
                <header className="p-8 border-b flex items-center justify-between bg-slate-50/50">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setChatMode('none')} className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-600 border border-slate-100">←</button>
                        <div>
                            <h3 className="text-xl font-black text-slate-900 tracking-tight leading-none">{activeChatPeer?.username || activeChatGroup?.name}</h3>
                            <span className="text-[9px] font-black uppercase text-emerald-500 tracking-widest">Secure Link Active</span>
                        </div>
                    </div>
                    <button onClick={() => { const link = `https://lumina.io/invite/${Math.random().toString(36).substr(2, 5)}`; alert(`Invite Link Copied: ${link}`); }} className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest">Share Invite</button>
                </header>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-10 space-y-6 bg-slate-50/20">
                    {chatMessages.map(m => (
                        <div key={m.id} className={`flex flex-col ${m.senderId === user.id ? 'items-end' : m.senderId === 'system' ? 'items-center' : 'items-start'}`}>
                            {m.senderId !== 'system' && <span className="text-[8px] font-black text-slate-400 uppercase mb-1 ml-2">{m.senderName}</span>}
                            <div className={`px-6 py-3 rounded-2xl text-sm font-bold shadow-sm ${m.senderId === user.id ? 'bg-indigo-600 text-white' : m.senderId === 'system' ? 'bg-slate-200 text-slate-500 italic text-[10px]' : 'bg-white text-slate-800 border border-slate-100'}`}>
                                {m.text}
                            </div>
                        </div>
                    ))}
                    <div ref={chatEndRef} />
                </div>
                <div className="p-8 border-t bg-white">
                    <div className="flex gap-4">
                        <input type="text" value={newMessageText} onChange={(e) => setNewMessageText(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} placeholder="Type message or paste doubts..." className="flex-1 bg-slate-50 p-6 rounded-[28px] text-base font-bold outline-none focus:bg-white focus:ring-4 focus:ring-indigo-50 border border-transparent transition-all" />
                        <button onClick={handleSendMessage} className="bg-slate-950 text-white px-8 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition">Transmit</button>
                    </div>
                </div>
            </section>
        ) : (
            <section className="bg-white p-12 rounded-[56px] border border-slate-100 shadow-sm">
                <h2 className="text-2xl font-black mb-10 flex items-center gap-4">🏆 Scholarly Rankings</h2>
                <div className="flex bg-slate-100 p-2 rounded-[28px] mb-10">
                    {(['local', 'national', 'international'] as const).map(tab => (
                        <button key={tab} onClick={() => setLeaderboardTab(tab)} className={`flex-1 py-4 text-[11px] font-black rounded-[20px] transition ${leaderboardTab === tab ? 'bg-white shadow-xl text-indigo-600' : 'text-slate-400'}`}>{tab.toUpperCase()}</button>
                    ))}
                </div>
                <div className="space-y-4">
                    {getSortedUsers().map((f, i) => (
                        <div key={f.id} className={`flex items-center justify-between p-6 rounded-[36px] transition border-2 ${f.id === user.id ? 'bg-indigo-50 border-indigo-200 shadow-lg' : 'bg-white border-transparent hover:bg-slate-50'}`}>
                            <div className="flex items-center gap-6">
                                <span className={`w-8 font-black text-xl text-center ${i < 3 ? 'text-amber-500' : 'text-slate-300'}`}>{i + 1}</span>
                                <div className="w-14 h-14 bg-slate-200 rounded-[20px] overflow-hidden border-2 border-white shadow-sm"><img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${f.id}`} alt="" /></div>
                                <div className="flex flex-col"><span className="font-black text-slate-900 text-lg leading-tight">{f.username}</span><span className="text-[10px] text-slate-400 uppercase font-black tracking-wider">{f.email}</span></div>
                            </div>
                            <div className="flex items-center gap-8">
                                <span className="font-black text-slate-900 text-lg tabular-nums">{getMetricDisplay(f)}</span>
                                {!user.friends.includes(f.id) && f.id !== user.id && !user.sentRequests.includes(f.id) && (
                                    <button onClick={() => handleSendFriendRequest(f)} className="text-[10px] font-black text-white bg-indigo-600 px-6 py-3 rounded-2xl hover:bg-indigo-700 transition">REQUEST</button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        )}
      </div>

      <aside className="space-y-10">
        <section className="bg-white p-10 rounded-[56px] border border-slate-100 shadow-sm space-y-8">
          <h2 className="text-2xl font-black">Link Network</h2>
          <div className="space-y-6">
              <div className="relative group">
                <input type="text" placeholder="Scholar ID..." value={friendSearch} onChange={(e) => setFriendSearch(e.target.value)} className="w-full bg-slate-50 p-6 rounded-[32px] text-base font-black border-4 border-transparent focus:border-indigo-100 outline-none transition shadow-inner" onKeyDown={e => e.key === 'Enter' && handleSearchFriend()} />
                <button onClick={handleSearchFriend} className="absolute right-3 top-1/2 -translate-y-1/2 bg-slate-950 text-white px-6 py-3 rounded-[20px] text-[10px] font-black hover:bg-indigo-600 transition">SEARCH</button>
              </div>

              {searchResult && (
                <div className="p-8 bg-indigo-50 border-4 border-indigo-200 rounded-[40px] animate-in slide-in-from-top-4 shadow-2xl">
                   <div className="flex items-center gap-4 mb-6">
                      <div className="w-14 h-14 bg-white rounded-[20px] overflow-hidden"><img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${searchResult.id}`} alt="" /></div>
                      <div><span className="font-black text-slate-900 block tracking-tight">{searchResult.username}</span><span className="text-[9px] text-slate-400 font-black uppercase">Candidate</span></div>
                   </div>
                   <button onClick={() => handleSendFriendRequest(searchResult)} className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-xs hover:bg-indigo-700 transition">SEND INVITE</button>
                </div>
              )}
          </div>
        </section>

        <section className="bg-white p-10 rounded-[56px] border border-slate-100 shadow-sm space-y-8">
            <h2 className="text-2xl font-black">Authorized Peers</h2>
            <div className="space-y-5">
                {user.friends.length === 0 ? (
                  <p className="text-center text-slate-300 py-10 font-bold italic">No active scholarly links.</p>
                ) : (
                  MOCK_GLOBAL_USERS.filter(f => user.friends.includes(f.id)).map(f => (
                    <div key={f.id} onClick={() => startPrivateChat(f)} className="flex items-center gap-5 p-4 rounded-[32px] hover:bg-slate-50 transition border border-transparent hover:border-slate-100 cursor-pointer group">
                        <div className="w-14 h-14 bg-slate-200 rounded-2xl overflow-hidden border-2 border-white shadow-sm"><img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${f.id}`} alt="" /></div>
                        <div className="flex-1">
                            <div className="text-lg font-black text-slate-900 leading-none group-hover:text-indigo-600 transition">{f.username}</div>
                            <div className="text-[10px] text-emerald-500 font-black uppercase mt-1 tracking-widest">Chat Active</div>
                        </div>
                        <span className="text-xl opacity-0 group-hover:opacity-100 transition">💬</span>
                    </div>
                  ))
                )}
            </div>
            {user.friends.length > 1 && (
                <button onClick={() => { setActiveChatGroup({ id: 'g1', name: 'Elite Study Group', members: [...user.friends, user.id], messages: [], inviteLink: '' }); setChatMode('group'); setChatMessages([{ id: 'g-sys', senderId: 'system', senderName: 'Group Hub', text: 'Group Chat Interface Initialized.', timestamp: new Date() }]); }} className="w-full py-4 bg-slate-100 text-slate-500 rounded-3xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition shadow-sm">Initialize Group Chat</button>
            )}
        </section>
      </aside>
    </div>
  );
};
