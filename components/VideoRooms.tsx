
import React, { useState, useEffect, useRef } from 'react';
import { VideoRoom, User, Participant, ChatMessage } from '../types';

interface VideoRoomsProps {
  user: User;
  setUser?: (user: User) => void;
}

const MOCK_PARTICIPANTS: Participant[] = [
    { id: 'p1', username: 'Scholar_Alex', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=p1', isMuted: false, camOff: false, isApproved: true, hasAudioPermission: true, hasVideoPermission: true },
    { id: 'p2', username: 'BioMaster_99', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=p2', isMuted: true, camOff: true, isApproved: true, hasAudioPermission: true, hasVideoPermission: true },
];

const MOCK_ROOMS: VideoRoom[] = [
    { id: '1', name: 'IIT-JEE Quantum Session', hostId: '001', hostName: 'Dr. Sterling', participants: 5, maxParticipants: 50, isPrivate: false, code: 'JEE-101' },
    { id: '2', name: 'CBSE X Math Clinic', hostId: '002', hostName: 'MathNinja', participants: 2, maxParticipants: 10, isPrivate: true, code: 'MATH-99' },
    { id: '3', name: 'NEET Bio Prep', hostId: '003', hostName: 'Sarah_Bio', participants: 1, maxParticipants: 20, isPrivate: false, code: 'NEET-BIO' },
];

export const VideoRooms: React.FC<VideoRoomsProps> = ({ user, setUser }) => {
  const [rooms, setRooms] = useState<VideoRoom[]>(MOCK_ROOMS);
  const [selectedRoom, setSelectedRoom] = useState<VideoRoom | null>(null);
  const [isJoined, setIsJoined] = useState(false);
  const [isEntering, setIsEntering] = useState(false);
  const [waitingForHost, setWaitingForHost] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  
  const [joinRequests, setJoinRequests] = useState<Participant[]>([]);
  const [activeParticipants, setActiveParticipants] = useState<Participant[]>(MOCK_PARTICIPANTS);
  
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomMax, setNewRoomMax] = useState(10);
  
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [hasAudioPermission, setHasAudioPermission] = useState(false);
  const [hasVideoPermission, setHasVideoPermission] = useState(false);

  const [activeTool, setActiveTool] = useState<'video' | 'whiteboard' | 'chat'>('video');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTool === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTool]);

  useEffect(() => {
    if (isJoined && selectedRoom?.hostId === user.id) {
        const timer = setTimeout(() => {
            setJoinRequests([{ 
                id: 'req1', 
                username: 'Awaiting_Student', 
                avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=req1', 
                isMuted: false, 
                camOff: false, 
                isApproved: false,
                hasAudioPermission: true,
                hasVideoPermission: true
            }]);
        }, 5000);
        return () => clearTimeout(timer);
    }
  }, [isJoined, selectedRoom, user.id]);

  const requestPermissions = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      setHasAudioPermission(true);
      setHasVideoPermission(true);
      // Immediately stop them so we don't hold the hardware open in the lobby
      stream.getTracks().forEach(t => t.stop());
    } catch (err) {
      console.warn("Permissions denied or hardware missing. You can still join.");
      setHasAudioPermission(false);
      setHasVideoPermission(false);
    }
  };

  const generateCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleCreateRoom = () => {
    if (!newRoomName) return;
    const newRoom: VideoRoom = {
      id: Math.random().toString(),
      name: newRoomName,
      hostId: user.id,
      hostName: user.username,
      participants: 1,
      maxParticipants: newRoomMax,
      isPrivate: true,
      code: generateCode()
    };
    setRooms([newRoom, ...rooms]);
    setIsCreating(false);
    handleJoinFlow(newRoom);
  };

  const handleJoinFlow = (room: VideoRoom) => {
    if (room.participants >= room.maxParticipants) {
      alert("Room is at full capacity!");
      return;
    }
    setSelectedRoom(room);
    setIsEntering(true);
    requestPermissions();
  };

  const requestJoinPermission = async () => {
    setIsEntering(false);
    setWaitingForHost(true);
    setTimeout(() => {
        setWaitingForHost(false);
        setIsJoined(true);
        setMessages([{
          id: 'sys-1',
          senderId: 'system',
          senderName: 'Lumina Security',
          text: `Welcome to ${selectedRoom?.name}. This hub is fully encrypted.`,
          timestamp: new Date()
        }]);
    }, 2000);
  };

  const handleHostApprove = (req: Participant) => {
    setActiveParticipants([...activeParticipants, { ...req, isApproved: true }]);
    setJoinRequests(joinRequests.filter(r => r.id !== req.id));
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    const msg: ChatMessage = {
      id: Math.random().toString(),
      senderId: user.id,
      senderName: user.username,
      text: newMessage,
      timestamp: new Date()
    };
    setMessages([...messages, msg]);
    setNewMessage('');
  };

  const startDrawing = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    const rect = canvas.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: any) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 3;
    ctx.stroke();
  };

  const isUserHost = selectedRoom?.hostId === user.id;

  if (isJoined && selectedRoom) {
      return (
          <div className="h-[88vh] flex flex-col bg-slate-950 rounded-[48px] overflow-hidden shadow-2xl relative border-8 border-slate-900 animate-in fade-in">
              <div className="bg-slate-900/50 backdrop-blur-md px-10 py-5 flex items-center justify-between border-b border-white/5">
                  <div className="flex items-center gap-6">
                    <div className="flex gap-3">
                        <button onClick={() => setActiveTool('video')} className={`px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest ${activeTool === 'video' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>📡 Video</button>
                        <button onClick={() => setActiveTool('whiteboard')} className={`px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest ${activeTool === 'whiteboard' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>🎨 Board</button>
                        <button onClick={() => setActiveTool('chat')} className={`px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest ${activeTool === 'chat' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>💬 Chat</button>
                    </div>
                    {isUserHost && (
                        <span className="bg-amber-600 text-white px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-2">
                           👑 Host Controls Active
                        </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Secure Room ID: {selectedRoom.id}</span>
                    <button onClick={() => { setIsJoined(false); setSelectedRoom(null); }} className="px-8 py-2 bg-red-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition">Secure Disconnect</button>
                  </div>
              </div>
              
              <div className="flex-1 flex overflow-hidden">
                  <div className="flex-1 relative overflow-hidden flex flex-col">
                    {activeTool === 'video' && (
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-10 overflow-y-auto custom-scrollbar">
                        {/* Host Card */}
                        <div className="aspect-video bg-slate-900 rounded-[32px] relative overflow-hidden border border-amber-500/30">
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedRoom.hostId}`} alt="Host" className="w-full h-full object-cover" />
                          <div className="absolute top-4 left-4 bg-amber-600 text-white px-4 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest">👑 Host: {selectedRoom.hostName}</div>
                          <div className="absolute bottom-4 right-4 flex gap-2">
                             <span className="bg-black/50 p-2 rounded-lg text-xs">🔊</span>
                             <span className="bg-black/50 p-2 rounded-lg text-xs">📹</span>
                          </div>
                        </div>

                        {/* Self Card */}
                        <div className="aspect-video bg-slate-900 rounded-[32px] relative overflow-hidden border border-white/5">
                            <img src={user.avatar} alt="Me" className={`w-full h-full object-cover ${(!camOn || !hasVideoPermission) ? 'opacity-20 grayscale' : ''}`} />
                            <div className="absolute top-4 left-4 bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest">You (Sync: OK)</div>
                            <div className="absolute bottom-4 right-4 flex gap-2">
                                {!hasAudioPermission && <span className="bg-red-500/30 p-2 rounded-lg text-xs" title="Mic Access Blocked">🚫🎙️</span>}
                                {!hasVideoPermission && <span className="bg-red-500/30 p-2 rounded-lg text-xs" title="Cam Access Blocked">🚫📹</span>}
                                {(micOn && hasAudioPermission) ? <span className="bg-emerald-500/50 p-2 rounded-lg text-xs">🎙️</span> : <span className="bg-red-500/50 p-2 rounded-lg text-xs">🔇</span>}
                                {(camOn && hasVideoPermission) ? <span className="bg-emerald-500/50 p-2 rounded-lg text-xs">📹</span> : <span className="bg-red-500/50 p-2 rounded-lg text-xs">📵</span>}
                            </div>
                        </div>

                        {/* Peer Cards */}
                        {activeParticipants.map(p => (
                          <div key={p.id} className="aspect-video bg-slate-900 rounded-[32px] relative overflow-hidden border border-white/5 group">
                            <img src={p.avatar} alt={p.username} className="w-full h-full object-cover opacity-80" />
                            <div className="absolute top-4 left-4 bg-slate-800 text-white px-4 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest">{p.username}</div>
                            <div className="absolute bottom-4 right-4 flex gap-2">
                                {p.isMuted ? <span className="bg-red-500/30 p-2 rounded-lg text-xs">🔇</span> : <span className="bg-black/30 p-2 rounded-lg text-xs">🎙️</span>}
                                {p.camOff ? <span className="bg-red-500/30 p-2 rounded-lg text-xs">📵</span> : <span className="bg-black/30 p-2 rounded-lg text-xs">📹</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {activeTool === 'whiteboard' && (
                        <div className="flex-1 p-8 bg-white m-10 rounded-[40px] shadow-2xl relative cursor-crosshair overflow-hidden">
                            <canvas ref={canvasRef} width={1600} height={1000} className="w-full h-full" onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={() => setIsDrawing(false)} />
                        </div>
                    )}
                    {activeTool === 'chat' && (
                        <div className="flex-1 flex flex-col p-10 bg-slate-900 m-10 rounded-[40px] shadow-2xl">
                             <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 mb-6 pr-4">
                                {messages.map((m) => (
                                  <div key={m.id} className={`flex flex-col ${m.senderId === user.id ? 'items-end' : m.senderId === 'system' ? 'items-center' : 'items-start'}`}>
                                    {m.senderId !== 'system' && <span className="text-[9px] font-black uppercase text-slate-500 mb-1 ml-2">{m.senderName}</span>}
                                    <div className={`px-6 py-3 rounded-2xl text-sm font-medium ${m.senderId === user.id ? 'bg-indigo-600 text-white' : m.senderId === 'system' ? 'bg-slate-800 text-slate-400 italic text-[10px]' : 'bg-slate-800 text-slate-200'}`}>
                                      {m.text}
                                    </div>
                                  </div>
                                ))}
                                <div ref={chatEndRef} />
                             </div>
                             <form onSubmit={handleSendMessage} className="flex gap-4">
                                <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Type a message..." className="flex-1 bg-slate-800 border border-white/5 rounded-2xl px-6 py-4 text-white outline-none focus:border-indigo-600 transition" />
                                <button type="submit" className="bg-indigo-600 text-white px-8 rounded-2xl font-black text-xs uppercase tracking-widest">Send</button>
                             </form>
                        </div>
                    )}
                  </div>

                  {/* Host Requests Sidebar */}
                  {isUserHost && joinRequests.length > 0 && (
                    <div className="w-80 bg-slate-900 border-l border-white/5 p-8 flex flex-col gap-6 animate-in slide-in-from-right-8">
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Join Handshakes ({joinRequests.length})</h4>
                       {joinRequests.map(req => (
                         <div key={req.id} className="bg-slate-800 p-6 rounded-[28px] space-y-4">
                            <div className="flex items-center gap-4">
                               <img src={req.avatar} alt="" className="w-10 h-10 rounded-xl" />
                               <span className="font-black text-white text-xs">{req.username}</span>
                            </div>
                            <div className="flex gap-2">
                               <button onClick={() => handleHostApprove(req)} className="flex-1 bg-emerald-600 text-white py-2 rounded-xl text-[9px] font-black">GRANT</button>
                               <button onClick={() => setJoinRequests(joinRequests.filter(r => r.id !== req.id))} className="flex-1 bg-slate-700 text-slate-300 py-2 rounded-xl text-[9px] font-black">BLOCK</button>
                            </div>
                         </div>
                       ))}
                    </div>
                  )}
              </div>

              <div className="h-24 bg-slate-950 flex items-center justify-center gap-10 border-t border-white/5">
                  <div className="flex items-center gap-3">
                    <button onClick={() => setMicOn(!micOn)} className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all shadow-xl ${micOn && hasAudioPermission ? 'bg-slate-800' : 'bg-red-600'}`}>
                      {micOn && hasAudioPermission ? '🎙️' : '🔇'}
                    </button>
                    {!hasAudioPermission && <span className="text-[9px] font-black text-red-500 uppercase">Mic Permission Blocked</span>}
                  </div>

                  <div className="flex items-center gap-3">
                    <button onClick={() => setCamOn(!camOn)} className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all shadow-xl ${camOn && hasVideoPermission ? 'bg-slate-800' : 'bg-red-600'}`}>
                      {camOn && hasVideoPermission ? '📹' : '📵'}
                    </button>
                    {!hasVideoPermission && <span className="text-[9px] font-black text-red-500 uppercase">Cam Permission Blocked</span>}
                  </div>
              </div>
          </div>
      );
  }

  return (
    <div className="space-y-12 animate-in fade-in duration-700 pb-20 max-w-7xl mx-auto">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 bg-white p-12 rounded-[56px] border border-slate-100 shadow-xl relative overflow-hidden group">
        <div className="space-y-3 relative z-10">
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Secure Learning Perimeter</h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] max-w-md">Lumina Video Hubs are strictly monitored. Manual host approval and capacity limits ensure a high-fidelity environment.</p>
        </div>
        <div className="flex flex-wrap items-center gap-6 relative z-10">
          <input 
            type="text" 
            placeholder="Room Access Code..." 
            value={joinCodeInput} 
            onChange={e => setJoinCodeInput(e.target.value.toUpperCase())} 
            className="px-8 py-5 bg-slate-50 border-2 border-slate-100 rounded-3xl text-sm font-black w-56 focus:border-indigo-400 outline-none transition-all" 
          />
          <button onClick={() => { const r = rooms.find(r => r.code === joinCodeInput); if(r) handleJoinFlow(r); else alert("Invalid Access Code"); }} className="bg-indigo-600 text-white px-10 py-5 rounded-3xl font-black shadow-2xl hover:bg-indigo-700 transition transform active:scale-95 uppercase tracking-widest text-[11px]">Handshake Join</button>
          <button onClick={() => setIsCreating(true)} className="bg-slate-950 text-white px-10 py-5 rounded-3xl font-black hover:bg-slate-800 transition shadow-2xl uppercase tracking-widest text-[11px]">Initialize New Hub</button>
        </div>
      </header>

      {isEntering && selectedRoom && (
        <div className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-2xl flex items-center justify-center p-6 animate-in fade-in">
           <div className="bg-white p-14 rounded-[64px] shadow-2xl text-center max-w-lg space-y-10">
              <div className="text-6xl animate-bounce">🛡️</div>
              <h3 className="text-3xl font-black text-slate-900 tracking-tighter">Perimeter Handshake</h3>
              <p className="text-slate-400 font-black uppercase text-[10px] tracking-widest">Hub: {selectedRoom.name} ({selectedRoom.participants}/{selectedRoom.maxParticipants})</p>
              
              <div className="flex flex-col gap-4 p-8 bg-slate-50 rounded-[40px] border border-slate-100">
                <p className="text-slate-700 font-bold italic leading-relaxed text-sm">Secure protocol active. Entry requires a manual authorization from Administrator <span className="text-indigo-600">@{selectedRoom.hostName}</span>.</p>
                <div className="flex items-center justify-center gap-4 py-4">
                   <div className={`p-4 rounded-xl ${hasAudioPermission ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`} title={hasAudioPermission ? 'Mic Ready' : 'Mic Blocked'}>🎙️</div>
                   <div className={`p-4 rounded-xl ${hasVideoPermission ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`} title={hasVideoPermission ? 'Cam Ready' : 'Cam Blocked'}>📹</div>
                </div>
                {(!hasAudioPermission || !hasVideoPermission) && <p className="text-[10px] text-red-500 font-black uppercase">Permissions Blocked. You can still join in Listen-Only mode.</p>}
              </div>
              
              <button onClick={requestJoinPermission} className="w-full bg-indigo-600 text-white py-6 rounded-3xl font-black shadow-2xl hover:bg-indigo-700 uppercase tracking-widest text-[11px] transition active:scale-95">Request Authorization</button>
              <button onClick={() => { setIsEntering(false); setSelectedRoom(null); }} className="w-full py-4 text-slate-400 font-bold uppercase text-[10px] tracking-widest">Abort Handshake</button>
           </div>
        </div>
      )}

      {waitingForHost && (
          <div className="fixed inset-0 z-[130] bg-indigo-600/10 backdrop-blur-3xl flex items-center justify-center">
             <div className="bg-white p-16 rounded-[72px] shadow-2xl text-center max-w-md border border-indigo-100 animate-in slide-in-from-bottom-12">
                <div className="w-24 h-24 border-[8px] border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-10"></div>
                <h3 className="text-3xl font-black text-slate-900 mb-3 tracking-tighter italic">Pinging Administrator...</h3>
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Awaiting manual identity verification.</p>
             </div>
          </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {rooms.map(room => (
          <div key={room.id} className="bg-white p-10 rounded-[56px] border border-slate-100 shadow-sm flex flex-col group hover:shadow-2xl transition-all relative overflow-hidden">
            <div className="flex items-center justify-between mb-10">
              <span className={`px-5 py-2 rounded-2xl text-[9px] font-black border-2 ${room.isPrivate ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'}`}>
                {room.isPrivate ? 'PRIVATE HUB' : 'OPEN PERIMETER'}
              </span>
              <span className={`text-[9px] font-black uppercase tracking-widest flex items-center gap-2 ${room.participants >= room.maxParticipants ? 'text-red-500' : 'text-slate-400'}`}>
                <span className={`w-2 h-2 rounded-full ${room.participants >= room.maxParticipants ? 'bg-red-500' : 'bg-emerald-500 animate-pulse'}`}></span>
                {room.participants} / {room.maxParticipants} Synchronized
              </span>
            </div>
            <h3 className="text-3xl font-black text-slate-900 mb-2 tracking-tighter leading-tight">{room.name}</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-10">Administrator: <span className="text-indigo-600">{room.hostName}</span></p>
            <button onClick={() => handleJoinFlow(room)} className="w-full bg-slate-950 text-white py-5 rounded-3xl font-black shadow-xl transition-all transform active:scale-95 group-hover:bg-indigo-600 uppercase tracking-widest text-[10px] disabled:opacity-50" disabled={room.participants >= room.maxParticipants}>
              {room.participants >= room.maxParticipants ? 'CAPACITY REACHED' : 'AUTHORIZE LINK'}
            </button>
          </div>
        ))}
      </div>

      {isCreating && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-3xl flex items-center justify-center p-6 animate-in zoom-in-95 duration-500">
          <div className="bg-white p-14 rounded-[64px] shadow-2xl w-full max-w-lg border-8 border-indigo-50">
            <h3 className="text-3xl font-black text-slate-900 mb-10 tracking-tighter italic">Configure Secure Hub</h3>
            <div className="space-y-10">
              <div className="space-y-4">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-5">Hub Designation</label>
                <input 
                  type="text" 
                  value={newRoomName} 
                  onChange={e => setNewRoomName(e.target.value)} 
                  className="w-full p-7 bg-slate-50 border-2 border-slate-100 rounded-[36px] focus:border-indigo-400 outline-none font-black text-2xl shadow-inner transition-all" 
                  placeholder="E.g. NEET BIOLOGY V6" 
                />
              </div>
              <div className="space-y-4">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-5">Capacity Limit</label>
                <div className="flex items-center gap-6 bg-slate-50 p-7 rounded-[36px] border-2 border-slate-100">
                  <input 
                    type="range" 
                    min="2" 
                    max="100" 
                    value={newRoomMax} 
                    onChange={e => setNewRoomMax(parseInt(e.target.value))} 
                    className="flex-1 accent-indigo-600"
                  />
                  <span className="font-black text-2xl text-indigo-600 w-16 text-center">{newRoomMax}</span>
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <button onClick={handleCreateRoom} className="flex-1 bg-indigo-600 text-white py-6 rounded-[32px] font-black shadow-2xl uppercase tracking-widest text-[11px] hover:bg-indigo-700 transition active:scale-95">Initialize Hub</button>
                <button onClick={() => setIsCreating(false)} className="px-12 bg-slate-100 text-slate-500 rounded-[32px] font-black uppercase tracking-widest text-[11px] hover:bg-slate-200 transition">Discard</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
