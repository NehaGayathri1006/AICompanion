
import React, { useState, useEffect } from 'react';
import { AuthView } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { Home } from './components/Home';
import { Profile } from './components/Profile';
import { VideoRooms } from './components/VideoRooms';
import { User, GradeLevel } from './types';
import { Layout } from './components/Layout';

type View = 'auth' | 'home' | 'dashboard' | 'profile' | 'video-rooms';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<View>('auth');

  useEffect(() => {
    const savedUser = localStorage.getItem('lumina_user');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
      setCurrentView('home');
    }
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setCurrentView('home');
    localStorage.setItem('lumina_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('auth');
    localStorage.removeItem('lumina_user');
  };

  if (!currentUser && currentView !== 'auth') {
      return <AuthView onLogin={handleLogin} />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'auth':
        return <AuthView onLogin={handleLogin} />;
      case 'home':
        return <Home user={currentUser!} setUser={setCurrentUser} />;
      case 'dashboard':
        return <Dashboard user={currentUser!} setUser={setCurrentUser} setView={setCurrentView} />;
      case 'profile':
        return <Profile user={currentUser!} setUser={setCurrentUser} onLogout={handleLogout} />;
      case 'video-rooms':
        return <VideoRooms user={currentUser!} setUser={setCurrentUser} />;
      default:
        return <Home user={currentUser!} setUser={setCurrentUser} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 transition-colors duration-300">
      {currentUser && currentView !== 'auth' ? (
        <Layout currentView={currentView} setView={setCurrentView} user={currentUser!}>
          {renderView()}
        </Layout>
      ) : (
        renderView()
      )}
    </div>
  );
};

export default App;
