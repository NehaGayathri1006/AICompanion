
import React from 'react';
import { User } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  currentView: string;
  setView: (view: any) => void;
  user: User;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentView, setView, user }) => {
  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Navbar */}
      <nav className="h-16 glass sticky top-0 z-50 flex items-center justify-between px-6 border-b">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold shadow-lg shadow-indigo-200">
            L
          </div>
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
            Lumina
          </span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
          <button 
            onClick={() => setView('home')}
            className={`hover:text-indigo-600 transition ${currentView === 'home' ? 'text-indigo-600' : ''}`}
          >
            Explore
          </button>
          <button 
            onClick={() => setView('dashboard')}
            className={`hover:text-indigo-600 transition ${currentView === 'dashboard' ? 'text-indigo-600' : ''}`}
          >
            Dashboard
          </button>
          <button 
            onClick={() => setView('video-rooms')}
            className={`hover:text-indigo-600 transition ${currentView === 'video-rooms' ? 'text-indigo-600' : ''}`}
          >
            Rooms
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end mr-2">
            <span className="text-xs font-bold text-slate-900 leading-none">{user.username}</span>
            <span className="text-[10px] text-slate-500 font-medium">Level: {user.level.toUpperCase()}</span>
          </div>
          <button 
            onClick={() => setView('profile')}
            className="w-10 h-10 rounded-full border-2 border-indigo-100 p-0.5 overflow-hidden ring-2 ring-transparent hover:ring-indigo-400 transition"
          >
            <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover rounded-full" />
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-slate-50">
        <div className="max-w-7xl mx-auto p-4 md:p-8">
          {children}
        </div>
      </main>

      {/* Mobile Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 glass border-t flex items-center justify-around px-2 z-50">
        <button onClick={() => setView('home')} className="flex flex-col items-center gap-1">
          <span className={`text-[10px] font-bold ${currentView === 'home' ? 'text-indigo-600' : 'text-slate-400'}`}>Home</span>
        </button>
        <button onClick={() => setView('dashboard')} className="flex flex-col items-center gap-1">
          <span className={`text-[10px] font-bold ${currentView === 'dashboard' ? 'text-indigo-600' : 'text-slate-400'}`}>Stats</span>
        </button>
        <button onClick={() => setView('video-rooms')} className="flex flex-col items-center gap-1">
          <span className={`text-[10px] font-bold ${currentView === 'video-rooms' ? 'text-indigo-600' : 'text-slate-400'}`}>Study</span>
        </button>
        <button onClick={() => setView('profile')} className="flex flex-col items-center gap-1">
          <span className={`text-[10px] font-bold ${currentView === 'profile' ? 'text-indigo-600' : 'text-slate-400'}`}>You</span>
        </button>
      </div>
    </div>
  );
};
