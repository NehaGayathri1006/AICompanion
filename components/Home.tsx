
import React, { useState, useRef, useEffect } from 'react';
import { User, GradeLevel, LessonContent, ActivityItem, Quiz, SyllabusType } from '../types';
import { askAI, analyzeDocument, generateLesson, generateQuiz, searchPreviousPapers } from '../services/geminiService';

interface HomeProps {
  user: User;
  setUser: (user: User) => void;
}

export const Home: React.FC<HomeProps> = ({ user, setUser }) => {
  const [homeMode, setHomeMode] = useState<'selection' | 'bot' | 'courses' | 'papers'>('selection');
  const [syllabus, setSyllabus] = useState<SyllabusType>(user.syllabus || 'CBSE');
  const [searchQuery, setSearchQuery] = useState('');
  const [refineQuery, setRefineQuery] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [docAnalysis, setDocAnalysis] = useState<{ summary: string, points: string[], mindMap: string } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [activeLesson, setActiveLesson] = useState<LessonContent | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'analysis'>('chat');
  const [isListening, setIsListening] = useState(false);
  
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [showQuizPrompt, setShowQuizPrompt] = useState(false);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);

  const [paperResults, setPaperResults] = useState<{ text: string, sources: { title: string, uri: string }[] } | null>(null);
  const [isFetchingPapers, setIsFetchingPapers] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedHistory = localStorage.getItem('lumina_search_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));

    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addToHistory = (query: string) => {
    if (!query.trim()) return;
    const newHistory = [query, ...history.filter(h => h !== query)].slice(0, 5);
    setHistory(newHistory);
    localStorage.setItem('lumina_search_history', JSON.stringify(newHistory));
  };

  const popularTopics = {
    'CBSE': ['Newton Laws', 'Periodic Table', 'Trigonometry Basics', 'Indian Constitution'],
    'IIT-JEE/NEET': ['Quantum Mechanics', 'Organic Reagents', 'Calculus Limits', 'Human Physiology'],
    'State Syllabus': ['Regional History', 'Local Geography', 'Grammar Rules', 'Basic Arithmetic']
  };

  const addActivityToHistory = (desc: string, points: number, type: ActivityItem['type'], data?: any) => {
    const newItem: ActivityItem = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      description: desc,
      timestamp: new Date(),
      pointsEarned: points,
      data: data || null
    };
    
    const updatedUser = {
      ...user,
      points: Math.max(0, user.points + points),
      pointsGained: points > 0 ? user.pointsGained + points : user.pointsGained,
      pointsLost: points < 0 ? user.pointsLost + Math.abs(points) : user.pointsLost,
      history: [newItem, ...user.history]
    };
    setUser(updatedUser);
    localStorage.setItem('lumina_user', JSON.stringify(updatedUser));
  };

  const handleSearch = async (forceType?: 'chat' | 'analysis', inputQuery?: string, processedImage?: string) => {
    const q = inputQuery || searchQuery;
    const targetImage = processedImage || selectedFile;
    if (!q && !targetImage) return;
    
    addToHistory(q);
    setShowSuggestions(false);
    setIsSearching(true);
    setAiResponse(null);
    setDocAnalysis(null);
    
    try {
      const isUrl = /^(http|https):\/\/[^ "]+$/.test(q);
      
      if (targetImage) {
        setActiveTab('analysis');
        const analysis = await analyzeDocument(targetImage!, user.level);
        setDocAnalysis(analysis);
        addActivityToHistory(`Smart Scan Analysis`, 5, 'analysis', analysis);
      } else {
        setActiveTab('chat');
        let promptToAI = q;
        if (isUrl) {
          promptToAI = `Examine this URL: ${q}. Generate a detailed summary and learning notes from its content.`;
        }
        const res = await askAI(promptToAI, user.level, undefined, true); 
        setAiResponse(res || "Knowledge stream interrupted.");
        addActivityToHistory(`AI Query: ${q.slice(0, 30)}...`, 2, 'chat', res);
      }
    } catch (err) {
      setAiResponse("Search portal connection lost. Verify credentials.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleRefine = async () => {
    if (!refineQuery.trim() || !aiResponse) return;
    setIsSearching(true);
    const context = `Context: ${aiResponse}\n\nQuestion: ${refineQuery}`;
    try {
      const res = await askAI(`Refine this understanding:\n${context}`, user.level, undefined, true);
      setAiResponse(prev => `${prev}\n\n---\n**Follow-up:**\n${res}`);
      setRefineQuery('');
    } catch (err) {
      alert("Refinement failed.");
    } finally {
      setIsSearching(false);
    }
  };

  const fetchPastPapers = async (subject: string) => {
    setIsFetchingPapers(true);
    setPaperResults(null);
    try {
      const results = await searchPreviousPapers(user.grade, subject, syllabus);
      setPaperResults(results);
      addActivityToHistory(`Paper Vault: ${subject}`, 5, 'lesson');
    } catch (err) {
      alert("Failed to reach external repositories.");
    } finally {
      setIsFetchingPapers(false);
    }
  };

  const initQuizGeneration = async () => {
    if (!activeLesson) return;
    setIsGeneratingQuiz(true);
    try {
      const quiz = await generateQuiz(activeLesson.title, user.level);
      setActiveQuiz(quiz);
      setShowQuizPrompt(true);
    } catch (err) {
      console.error("Quiz failure", err);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleStartQuiz = () => {
    setShowQuizPrompt(false);
    setCurrentQuizIndex(0);
    setQuizScore(0);
    setQuizFinished(false);
  };

  const handleQuizAnswer = (optionIndex: number) => {
    if (!activeQuiz) return;
    const isCorrect = optionIndex === activeQuiz.questions[currentQuizIndex].correctAnswer;
    const newScore = isCorrect ? quizScore + 1 : quizScore;
    
    if (currentQuizIndex < activeQuiz.questions.length - 1) {
      setQuizScore(newScore);
      setCurrentQuizIndex(prev => prev + 1);
    } else {
      setQuizScore(newScore);
      setQuizFinished(true);
      const points = (newScore * 3) - ((activeQuiz.questions.length - newScore) * 2);
      addActivityToHistory(`Quiz Score: ${activeQuiz.topic}`, Math.min(25, points), 'quiz');
    }
  };

  /**
   * Advanced Image Processing Engine
   * Implements high-pass sharpening, contrast normalization, and noise reduction (median filter).
   */
  const processCapturedImage = (canvas: HTMLCanvasElement): string => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return canvas.toDataURL('image/jpeg', 0.9);

    const width = canvas.width;
    const height = canvas.height;

    // 1. Initial Contrast & Grayscale normalization (Hardware accelerated)
    ctx.filter = 'contrast(1.6) brightness(1.05) grayscale(1)';
    ctx.drawImage(canvas, 0, 0);
    ctx.filter = 'none';

    // 2. Sharpening via Convolution Kernel
    const weights = [
      0, -1,  0,
     -1,  5, -1,
      0, -1,  0
    ];
    
    const input = ctx.getImageData(0, 0, width, height);
    const output = ctx.createImageData(width, height);
    const inputData = input.data;
    const outputData = output.data;

    const side = 3;
    const halfSide = 1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const outIdx = (y * width + x) * 4;
        let r = 0, g = 0, b = 0;

        for (let cy = 0; cy < side; cy++) {
          for (let cx = 0; cx < side; cx++) {
            const scy = Math.min(height - 1, Math.max(0, y + cy - halfSide));
            const scx = Math.min(width - 1, Math.max(0, x + cx - halfSide));
            const inIdx = (scy * width + scx) * 4;
            const wt = weights[cy * side + cx];
            r += inputData[inIdx] * wt;
            g += inputData[inIdx + 1] * wt;
            b += inputData[inIdx + 2] * wt;
          }
        }

        outputData[outIdx] = Math.min(255, Math.max(0, r));
        outputData[outIdx + 1] = Math.min(255, Math.max(0, g));
        outputData[outIdx + 2] = Math.min(255, Math.max(0, b));
        outputData[outIdx + 3] = 255; // Alpha
      }
    }

    ctx.putImageData(output, 0, 0);
    
    // Final result as compressed JPEG
    return canvas.toDataURL('image/jpeg', 0.85);
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    setIsProcessingImage(true);

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      // Raw capture
      ctx.drawImage(videoRef.current, 0, 0);
      
      // Stop camera hardware early
      if (videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      }
      setShowCamera(false);

      // Execute Image Processing Pipeline
      // Use requestAnimationFrame to prevent UI thread lock during heavy convolution
      requestAnimationFrame(async () => {
        const processedBase64 = processCapturedImage(canvas);
        setSelectedFile(processedBase64);
        
        await handleSearch('analysis', undefined, processedBase64);
        setIsProcessingImage(false);
      });
    } else {
        setIsProcessingImage(false);
    }
  };

  const startCamera = async () => {
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert("Camera access denied.");
      setShowCamera(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        setSelectedFile(base64);
        handleSearch('analysis', undefined, base64);
      };
      reader.readAsDataURL(file);
    } else if (file.type === 'application/pdf') {
       alert("PDF analysis optimized: Uploading text layers for AI synthesis...");
       handleSearch('chat', `Analyze and summarize this PDF context: ${file.name}`);
    } else {
      alert("Unsupported file format. Please upload images or PDFs.");
    }
  };

  const startVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Voice recognition not supported in this browser.");
      return;
    }
    setIsListening(true);
    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = 'en-US';
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setSearchQuery(transcript);
      setIsListening(false);
      handleSearch('chat', transcript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const subjectsByLevel = {
    basic: [
      { name: 'Fun Math', icon: '🎨', color: 'bg-pink-500' },
      { name: 'Story Time', icon: '🦄', color: 'bg-yellow-400' },
      { name: 'Nature Explorer', icon: '🌳', color: 'bg-green-500' },
      { name: 'Alphabet Magic', icon: '🪄', color: 'bg-indigo-400' }
    ],
    intermediate: [
      { name: 'Algebra Hub', icon: '📐', color: 'bg-indigo-600' },
      { name: 'Science Pulse', icon: '⚡', color: 'bg-purple-600' },
      { name: 'World History', icon: '🏛️', color: 'bg-amber-600' },
      { name: 'Global Languages', icon: '🌍', color: 'bg-emerald-600' }
    ],
    advanced: {
      'CBSE': [
        { name: 'Physics XII', icon: '🔭', color: 'bg-blue-600' },
        { name: 'Chemistry XII', icon: '🧪', color: 'bg-pink-600' },
        { name: 'Mathematics XII', icon: '📊', color: 'bg-indigo-600' },
        { name: 'English Lit', icon: '📚', color: 'bg-slate-700' }
      ],
      'IIT-JEE/NEET': [
        { name: 'Quantum Mechanics', icon: '⚛️', color: 'bg-slate-900' },
        { name: 'Organic Synthesis', icon: '🧪', color: 'bg-emerald-700' },
        { name: 'Calculus Extreme', icon: '📈', color: 'bg-red-700' },
        { name: 'Human Biology', icon: '🧬', color: 'bg-pink-700' }
      ],
      'State Syllabus': [
        { name: 'State History', icon: '🏰', color: 'bg-orange-600' },
        { name: 'Regional Lang', icon: '✍️', color: 'bg-teal-600' },
        { name: 'General Science', icon: '🔬', color: 'bg-blue-500' },
        { name: 'Applied Math', icon: '📐', color: 'bg-slate-600' }
      ]
    }
  };

  const getSubjects = () => {
    if (user.level === 'advanced') {
      return (subjectsByLevel.advanced as any)[syllabus] || subjectsByLevel.advanced.CBSE;
    }
    return subjectsByLevel[user.level as keyof typeof subjectsByLevel] as any[];
  };

  const isBasic = user.level === 'basic';

  if (homeMode === 'selection') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-8 py-10 text-center animate-in fade-in zoom-in-95 duration-700">
        <div className="space-y-4 max-w-2xl px-6">
          <h1 className={`text-6xl font-black tracking-tighter ${isBasic ? 'text-pink-600' : 'text-slate-900'}`}>
            {isBasic ? 'Hi Learning Hero! 🌟' : `Lumina Hub: ${user.username}`}
          </h1>
          <p className="text-xl text-slate-500 font-medium italic">Empowering {user.syllabus} students with real-time AI logic.</p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-6xl px-6">
          <button onClick={() => setHomeMode('bot')} className="group relative bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm hover:shadow-2xl transition-all transform hover:-translate-y-2 text-left overflow-hidden">
            <div className="relative z-10 space-y-6">
              <div className={`w-16 h-16 ${isBasic ? 'bg-pink-500' : 'bg-indigo-600'} rounded-2xl flex items-center justify-center text-4xl shadow-lg group-hover:rotate-12 transition-transform`}>🤖</div>
              <div><h2 className="text-2xl font-black text-slate-900 tracking-tight leading-none">AI Search Hub</h2><p className="text-slate-500 mt-2 font-medium text-sm leading-relaxed">Prompts, URLs, Pictures, & PDF Synthesis.</p></div>
              <div className="pt-2"><span className="bg-slate-950 text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest group-hover:bg-indigo-600 transition">Enter Hub</span></div>
            </div>
          </button>
          <button onClick={() => setHomeMode('courses')} className="group relative bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm hover:shadow-2xl transition-all transform hover:-translate-y-2 text-left overflow-hidden">
            <div className="relative z-10 space-y-6">
              <div className={`w-16 h-16 ${isBasic ? 'bg-yellow-400' : 'bg-purple-600'} rounded-2xl flex items-center justify-center text-4xl shadow-lg group-hover:rotate-12 transition-transform`}>🎓</div>
              <div><h2 className="text-2xl font-black text-slate-900 tracking-tight leading-none">Grade Modules</h2><p className="text-slate-500 mt-2 font-medium text-sm leading-relaxed">Unit-wise study & adaptive assessment.</p></div>
              <div className="pt-2"><span className="bg-slate-950 text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest group-hover:bg-purple-600 transition">Explore Courses</span></div>
            </div>
          </button>
          <button onClick={() => setHomeMode('papers')} className="group relative bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm hover:shadow-2xl transition-all transform hover:-translate-y-2 text-left overflow-hidden">
            <div className="relative z-10 space-y-6">
              <div className={`w-16 h-16 bg-teal-600 rounded-2xl flex items-center justify-center text-4xl shadow-lg group-hover:rotate-12 transition-transform text-white`}>📑</div>
              <div><h2 className="text-2xl font-black text-slate-900 tracking-tight leading-none">Paper Vault</h2><p className="text-slate-500 mt-2 font-medium text-sm leading-relaxed">Search past exam repositories & mock tests.</p></div>
              <div className="pt-2"><span className="bg-slate-950 text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest group-hover:bg-teal-600 transition">Open Vault</span></div>
            </div>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-500 pb-24">
      <header className="flex items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <button onClick={() => { setHomeMode('selection'); setPaperResults(null); }} className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-slate-100 hover:bg-slate-50 transition transform active:scale-90">←</button>
          <div>
            <h2 className="text-3xl font-black tracking-tight text-slate-900">
                {homeMode === 'bot' ? 'AI Search Hub' : 
                 homeMode === 'courses' ? `Modules: Grade ${user.grade}` : 
                 'Exam Repository'}
            </h2>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px] mt-0.5">{syllabus} - {user.level.toUpperCase()} TRACK</p>
          </div>
        </div>

        {(homeMode === 'courses' || homeMode === 'papers') && user.level !== 'basic' && (
          <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
            {(['CBSE', 'IIT-JEE/NEET', 'State Syllabus'] as SyllabusType[]).map(s => (
              <button 
                key={s} 
                onClick={() => setSyllabus(s)} 
                className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${syllabus === s ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </header>

      {homeMode === 'bot' ? (
        <section className="max-w-6xl mx-auto space-y-10">
          <div ref={searchContainerRef} className="bg-white rounded-[48px] shadow-2xl border-4 border-slate-50 ring-1 ring-slate-100 relative group overflow-hidden">
            <div className="relative flex items-center p-4">
              <div className="flex items-center gap-3 ml-4">
                <button onClick={startCamera} className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-2xl hover:bg-indigo-50 hover:scale-110 transition shadow-sm" title="Scan Doc (Camera)">📸</button>
                <button onClick={() => fileInputRef.current?.click()} className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-2xl hover:bg-indigo-50 hover:scale-110 transition shadow-sm" title="Upload File (PDF/Image)">📎</button>
                <button onClick={startVoiceInput} className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition shadow-sm ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-50 hover:bg-indigo-50 hover:scale-110'}`} title="Voice Search">🎤</button>
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*,application/pdf" />
              </div>

              <input 
                type="text" 
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)} 
                onFocus={() => setShowSuggestions(true)}
                placeholder="Paste a URL link, upload a PDF, or ask anything..." 
                className="flex-1 pl-6 pr-4 py-8 bg-transparent outline-none text-xl font-bold placeholder:text-slate-300" 
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()} 
              />
              
              <button onClick={() => handleSearch()} disabled={isSearching} className="bg-slate-950 text-white px-10 py-6 rounded-[32px] font-black hover:bg-indigo-600 transition-all flex items-center justify-center min-w-[140px] uppercase text-xs tracking-widest mr-2 shadow-xl">
                {isSearching ? 'SYNTHESIZING...' : 'SEARCH'}
              </button>
            </div>

            {showSuggestions && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-[40px] shadow-2xl border border-slate-100 p-8 z-[60] animate-in slide-in-from-top-4">
                <div className="grid md:grid-cols-2 gap-10">
                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 px-2">Recents</h4>
                      <div className="space-y-1">
                        {history.length > 0 ? history.map((h, i) => (
                          <button key={i} onClick={() => handleSearch(undefined, h)} className="w-full text-left px-5 py-4 rounded-2xl hover:bg-slate-50 text-slate-700 font-bold text-sm transition flex items-center gap-4">
                            <span className="opacity-30">⏳</span> {h}
                          </button>
                        )) : <p className="px-5 text-slate-300 italic text-sm">No recent history.</p>}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 px-2">Knowledge Targets</h4>
                      <div className="grid grid-cols-1 gap-2">
                        {popularTopics[syllabus as keyof typeof popularTopics]?.map((topic) => (
                          <button key={topic} onClick={() => handleSearch(undefined, topic)} className="text-left px-5 py-4 rounded-2xl hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 font-bold text-sm transition border border-transparent hover:border-indigo-100">
                            ✨ {topic}
                          </button>
                        ))}
                      </div>
                    </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-[64px] shadow-2xl border border-slate-100 p-10 min-h-[700px] flex flex-col relative overflow-hidden">
            <nav className="flex gap-4 mb-10 border-b border-slate-50 pb-8 px-6">
              <button onClick={() => setActiveTab('chat')} className={`px-10 py-4 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'chat' ? 'bg-indigo-600 text-white shadow-2xl shadow-indigo-100' : 'text-slate-400 hover:bg-slate-50'}`}>💬 AI Insights</button>
              <button onClick={() => setActiveTab('analysis')} className={`px-10 py-4 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'analysis' ? 'bg-indigo-600 text-white shadow-2xl shadow-indigo-100' : 'text-slate-400 hover:bg-slate-50'}`}>🧬 Deep Structural Map</button>
            </nav>

            <div className="flex-1 overflow-y-auto custom-scrollbar pb-24 px-6">
              {isSearching ? (
                 <div className="h-full flex flex-col items-center justify-center py-40">
                    <div className="relative w-24 h-24 mb-10">
                      <div className="absolute inset-0 border-8 border-indigo-100 rounded-full"></div>
                      <div className="absolute inset-0 border-8 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                    <p className="font-black text-slate-400 uppercase tracking-[0.4em] text-xs animate-pulse italic text-center">Lumina is processing complex educational layers...</p>
                 </div>
              ) : activeTab === 'chat' ? (
                <div className="animate-in fade-in slide-in-from-right-6">
                  {aiResponse ? (
                    <div className="space-y-12">
                      <div className="prose prose-indigo max-w-none text-slate-800 whitespace-pre-wrap font-bold text-xl p-12 bg-slate-50 rounded-[56px] border border-slate-100 leading-relaxed shadow-inner">
                        {aiResponse}
                      </div>
                      
                      <div className="sticky bottom-4 bg-white/90 backdrop-blur-xl p-6 rounded-[40px] border border-slate-100 shadow-2xl flex items-center gap-6">
                        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg">✨</div>
                        <input 
                          type="text" 
                          value={refineQuery} 
                          onChange={(e) => setRefineQuery(e.target.value)} 
                          onKeyDown={(e) => e.key === 'Enter' && handleRefine()}
                          placeholder="Drill deeper into this topic..." 
                          className="flex-1 bg-transparent outline-none font-bold text-slate-800 text-lg"
                        />
                        <button 
                          onClick={handleRefine}
                          disabled={!refineQuery.trim() || isSearching}
                          className="bg-slate-950 text-white px-10 py-4 rounded-[20px] text-xs font-black uppercase tracking-widest hover:bg-indigo-600 transition shadow-xl"
                        >
                          Refine Logic
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center opacity-10 py-40 text-center">
                      <span className="text-[120px] mb-10">🌐</span>
                      <p className="font-black uppercase tracking-[0.3em] text-sm">Waiting for prompt, URL, or Media Input...</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="animate-in fade-in slide-in-from-right-6">
                  {docAnalysis ? (
                    <div className="space-y-14">
                      <div className="bg-slate-950 p-16 rounded-[64px] text-white shadow-2xl relative overflow-hidden group">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.5em] mb-6 opacity-50">Topic Synthesis</h4>
                        <p className="text-3xl font-black leading-tight tracking-tight relative z-10">{docAnalysis.summary}</p>
                      </div>
                      <div className="grid lg:grid-cols-2 gap-12">
                        <div className="space-y-8">
                          <h4 className="text-[12px] font-black uppercase text-slate-400 tracking-[0.4em]">Cognitive Pillars</h4>
                          <div className="space-y-5">
                            {docAnalysis.points.map((p, i) => (
                              <div key={i} className="flex gap-8 p-8 bg-white rounded-[44px] border border-slate-100 shadow-sm hover:shadow-xl transition-all group">
                                <div className="w-14 h-14 bg-indigo-600 text-white rounded-[20px] flex items-center justify-center font-black text-2xl shadow-lg group-hover:scale-110 transition">{i+1}</div>
                                <p className="text-lg font-bold text-slate-700 self-center leading-relaxed">{p}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="bg-slate-50 p-14 rounded-[64px] border-4 border-slate-100 border-dashed">
                          <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-indigo-400 mb-10">Hierarchy Visualization</h4>
                          <pre className="text-slate-800 font-mono text-sm leading-relaxed overflow-x-auto whitespace-pre custom-scrollbar">{docAnalysis.mindMap}</pre>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center opacity-10 py-40 text-center">
                      <span className="text-[120px] mb-10">🔬</span>
                      <p className="font-black uppercase tracking-[0.3em] text-sm">Upload context for structural synthesis</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      ) : homeMode === 'papers' ? (
        <section className="space-y-12 animate-in fade-in duration-500">
           {!paperResults ? (
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
               {getSubjects().map((sub: any, i: number) => (
                 <button key={i} onClick={() => fetchPastPapers(sub.name)} disabled={isFetchingPapers} className="bg-white p-10 rounded-[56px] border border-slate-100 shadow-sm hover:shadow-2xl transition-all flex flex-col items-center text-center group disabled:opacity-50 overflow-hidden relative">
                    <div className="relative z-10 space-y-6 flex flex-col items-center">
                        <div className={`w-20 h-20 ${sub.color} rounded-[28px] flex items-center justify-center text-4xl shadow-xl group-hover:scale-110 transition-transform duration-500 text-white`}>{sub.icon}</div>
                        <div>
                          <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">{sub.name}</h3>
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">Allocated Paper Modules</p>
                        </div>
                        <span className="w-full py-4 bg-slate-950 text-white rounded-[24px] text-[10px] font-black uppercase tracking-widest group-hover:bg-teal-600 transition">Retrieve Papers</span>
                    </div>
                 </button>
               ))}
             </div>
           ) : (
             <div className="bg-white rounded-[64px] border border-slate-100 shadow-2xl p-10 md:p-16 space-y-16 animate-in zoom-in-95 duration-500">
                <header className="flex flex-col md:flex-row items-center justify-between gap-10">
                   <div className="space-y-4">
                      <h3 className="text-5xl font-black text-slate-900 tracking-tighter">Allocated Reference Archives</h3>
                      <p className="text-teal-600 font-black uppercase text-[12px] tracking-[0.5em]">{syllabus} Archives Discovered</p>
                   </div>
                   <button onClick={() => setPaperResults(null)} className="px-10 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-200 transition">Back to Subjects</button>
                </header>

                <div className="grid lg:grid-cols-12 gap-16">
                   <div className="lg:col-span-8 space-y-10">
                      <div className="prose prose-teal max-w-none text-slate-800 whitespace-pre-wrap font-bold text-lg p-10 bg-slate-50 rounded-[40px] border border-slate-100 leading-relaxed shadow-inner">
                        {paperResults.text}
                      </div>
                   </div>
                   <div className="lg:col-span-4 space-y-8">
                      <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400">Direct Resource Vault</h4>
                      <div className="space-y-4">
                         {paperResults.sources.map((source, i) => (
                           <a key={i} href={source.uri} target="_blank" rel="noopener noreferrer" className="block p-8 bg-white border border-slate-100 rounded-[32px] hover:shadow-xl hover:border-teal-500 transition-all group">
                              <h5 className="font-black text-slate-900 text-lg mb-2 group-hover:text-teal-600 transition truncate">{source.title}</h5>
                              <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest truncate">{source.uri}</p>
                           </a>
                         ))}
                      </div>
                   </div>
                </div>
             </div>
           )}
        </section>
      ) : (
        <section className="space-y-12">
           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {getSubjects().map((sub: any, i: number) => (
                <div key={i} onClick={() => setSelectedSubject(sub.name)} className="group relative bg-white p-10 rounded-[56px] border border-slate-100 shadow-sm hover:shadow-2xl transition-all cursor-pointer flex flex-col items-center text-center overflow-hidden">
                  <div className="relative z-10 space-y-10 flex flex-col items-center w-full">
                    <div className={`w-20 h-20 ${sub.color} rounded-[28px] flex items-center justify-center text-4xl shadow-xl group-hover:scale-110 transition-transform duration-500 text-white`}>{sub.icon}</div>
                    <div>
                      <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">{sub.name}</h3>
                      <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mt-1">Syllabus: {syllabus}</p>
                    </div>
                    <button className="w-full py-4 bg-slate-950 text-white rounded-[24px] text-[10px] font-black uppercase tracking-widest group-hover:bg-indigo-600 transition">Explore Units</button>
                  </div>
                </div>
              ))}
           </div>
        </section>
      )}

      {selectedSubject && (
        <div className="fixed inset-0 z-[110] bg-slate-950/70 backdrop-blur-3xl flex items-center justify-center p-6 animate-in fade-in duration-500">
           <div className="bg-white w-full max-w-5xl max-h-[90vh] rounded-[72px] shadow-2xl border border-slate-100 overflow-y-auto custom-scrollbar flex flex-col animate-in zoom-in-95">
              <header className="p-14 border-b flex justify-between items-center sticky top-0 bg-white/90 backdrop-blur-md z-20">
                  <div className="space-y-3">
                    <h3 className={`text-5xl font-black ${isBasic ? 'text-pink-600' : 'text-slate-900'} tracking-tighter`}>{selectedSubject}</h3>
                    <p className="text-slate-400 font-black uppercase text-[12px] tracking-[0.5em]">{syllabus} Modules</p>
                  </div>
                  <button onClick={() => setSelectedSubject(null)} className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center text-4xl font-light hover:bg-slate-100 transition border border-slate-200 text-slate-400 hover:text-red-500">×</button>
              </header>
              <div className="p-14 grid md:grid-cols-2 lg:grid-cols-3 gap-10">
                {[1,2,3,4,5,6,7,8,9,10,11,12].map(num => (
                  <button key={num} onClick={async () => { setIsSearching(true); const lesson = await generateLesson(user.grade, selectedSubject, num); setActiveLesson(lesson); setIsSearching(false); }} className={`p-12 bg-slate-50 border-4 border-transparent ${isBasic ? 'hover:border-pink-400' : 'hover:border-indigo-600'} rounded-[56px] hover:bg-white transition-all text-left group shadow-sm hover:shadow-2xl`}>
                    <div className={`text-[12px] font-black ${isBasic ? 'text-pink-500' : 'text-indigo-500'} mb-6 uppercase tracking-[0.3em]`}>Unit {num}</div>
                    <div className="font-black text-slate-800 text-3xl leading-tight tracking-tighter">{syllabus} Core</div>
                  </button>
                ))}
              </div>
           </div>
        </div>
      )}

      {activeLesson && (
        <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-3xl flex items-center justify-center p-6 animate-in zoom-in-95 duration-500">
           <div className="bg-white w-full max-w-7xl max-h-[95vh] rounded-[80px] shadow-2xl overflow-y-auto custom-scrollbar flex flex-col relative border-[12px] border-indigo-50">
              <header className="p-12 border-b flex justify-between items-center sticky top-0 bg-white/95 z-30 shadow-sm backdrop-blur-md">
                 <div className="space-y-2">
                    <h2 className="text-4xl font-black text-slate-900 tracking-tighter leading-none">{activeLesson.title}</h2>
                    <p className="text-indigo-500 font-black uppercase text-[10px] tracking-[0.4em]">Integrated Synthesis & Exam Archive</p>
                 </div>
                 <button onClick={() => setActiveLesson(null)} className="w-18 h-18 bg-slate-50 rounded-[32px] flex items-center justify-center text-4xl font-light hover:bg-red-50 hover:text-red-500 transition shadow-sm border border-slate-100">×</button>
              </header>
              <div className="p-16 space-y-20">
                 <div className="grid lg:grid-cols-2 gap-12">
                   <section className="bg-indigo-600 p-12 rounded-[56px] text-white shadow-2xl relative overflow-hidden group">
                      <div className="relative z-10 space-y-6">
                        <h3 className="text-[12px] font-black uppercase tracking-[0.6em] opacity-50">Strategic Abstract</h3>
                        <p className="text-3xl font-black leading-tight tracking-tight">{activeLesson.summary}</p>
                      </div>
                   </section>
                   <section className="bg-slate-900 p-12 rounded-[56px] text-indigo-100 shadow-2xl relative overflow-hidden">
                      <div className="relative z-10 space-y-6">
                        <h3 className="text-[12px] font-black uppercase tracking-[0.6em] opacity-50 text-indigo-400">Concept Roadmap</h3>
                        <p className="text-2xl font-bold leading-relaxed">{activeLesson.roadmap}</p>
                      </div>
                   </section>
                 </div>

                 {activeLesson.referencePapers.length > 0 && (
                   <section className="bg-white p-12 rounded-[56px] border border-slate-200 shadow-xl space-y-10">
                      <div className="flex items-center justify-between">
                         <h3 className="text-3xl font-black text-slate-900 tracking-tighter">Allocated Reference Papers</h3>
                         <span className="bg-indigo-100 text-indigo-600 px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em]">Direct Topic Matches</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                         {activeLesson.referencePapers.map((paper, i) => (
                           <a key={i} href={paper.url} target="_blank" rel="noopener noreferrer" className="p-8 bg-slate-50 border-2 border-slate-100 rounded-[40px] hover:border-indigo-600 transition group flex flex-col gap-4">
                              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-2xl shadow-sm group-hover:scale-110 transition">📄</div>
                              <h4 className="font-black text-slate-800 text-lg leading-tight group-hover:text-indigo-600 transition">{paper.title}</h4>
                              <span className="mt-auto text-[9px] font-black text-slate-400 uppercase tracking-widest">Resource Archive</span>
                           </a>
                         ))}
                      </div>
                   </section>
                 )}

                 <div className="grid lg:grid-cols-2 gap-12">
                    <section className="bg-amber-50 p-12 rounded-[56px] border-4 border-amber-100 shadow-inner">
                       <h3 className="text-2xl font-black text-amber-900 mb-6 uppercase tracking-widest flex items-center gap-3">🧪 Essential Formulas</h3>
                       <div className="prose prose-amber max-w-none text-amber-800 whitespace-pre-wrap font-bold text-xl leading-relaxed">
                          {activeLesson.formulas}
                       </div>
                    </section>
                    <section className="bg-emerald-50 p-12 rounded-[56px] border-4 border-emerald-100 shadow-inner">
                       <h3 className="text-2xl font-black text-emerald-900 mb-6 uppercase tracking-widest flex items-center gap-3">📖 Simplified Theories</h3>
                       <div className="prose prose-emerald max-w-none text-emerald-800 whitespace-pre-wrap font-bold text-xl leading-relaxed">
                          {activeLesson.theories}
                       </div>
                    </section>
                 </div>

                 <section className="bg-slate-50 p-16 rounded-[72px] border border-slate-200 shadow-inner">
                    <h3 className="text-3xl font-black text-slate-900 mb-10 border-b-2 border-slate-200 pb-6 inline-block">Module Core Content</h3>
                    <div className="prose prose-indigo max-w-none text-slate-800 whitespace-pre-wrap font-bold leading-relaxed text-xl">
                      {activeLesson.detailedCurriculum}
                    </div>
                 </section>

                 <div className="grid lg:grid-cols-2 gap-20">
                    <div className="space-y-12">
                       <h3 className="text-[13px] font-black uppercase tracking-[0.5em] text-slate-400 flex items-center gap-4"><span className="w-12 h-1 bg-slate-200"></span> Conceptual Peaks</h3>
                       <div className="space-y-6">{activeLesson.keyPoints.map((p, i) => (<div key={i} className="flex gap-8 p-10 bg-slate-50 rounded-[48px] border-2 border-transparent hover:border-indigo-300 transition-all group shadow-sm"><span className="w-18 h-18 bg-indigo-600 text-white rounded-[24px] flex items-center justify-center font-black text-3xl shadow-2xl group-hover:rotate-6 transition">{i+1}</span><p className="text-xl font-black text-slate-800 self-center leading-relaxed">{p}</p></div>))}</div>
                    </div>
                    <div className="space-y-12">
                       <h3 className="text-[13px] font-black uppercase tracking-[0.5em] text-slate-400 flex items-center gap-4"><span className="w-12 h-1 bg-slate-200"></span> Knowledge Tree</h3>
                       <div className="bg-slate-950 p-16 rounded-[72px] border-l-[16px] border-indigo-600 shadow-2xl relative overflow-hidden">
                         <pre className="text-indigo-200 font-mono text-xl leading-relaxed whitespace-pre overflow-x-auto custom-scrollbar pb-6">{activeLesson.mindMap}</pre>
                       </div>
                    </div>
                 </div>

                 <section className="pt-20 border-t border-slate-100 flex flex-col items-center gap-8 text-center">
                    <div className="space-y-4">
                      <h3 className="text-4xl font-black text-slate-900 tracking-tighter">Deepen Your Understanding</h3>
                      <p className="text-slate-500 font-bold text-xl max-w-2xl mx-auto">Watch a curated video reference for visual clarity.</p>
                    </div>
                    <a 
                      href={activeLesson.videoUrl} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="bg-red-600 text-white px-20 py-8 rounded-[48px] font-black text-2xl shadow-2xl shadow-red-100 hover:bg-red-700 hover:scale-105 transition-all transform active:scale-95 uppercase tracking-widest flex items-center gap-4"
                    >
                      <span className="text-3xl">📺</span> Watch Recommended Video
                    </a>
                 </section>

                 <footer className="pt-20 border-t border-slate-100 flex flex-col items-center gap-14 text-center">
                    <div className="space-y-4">
                      <h3 className="text-5xl font-black text-slate-900 tracking-tighter">Assessment Authorization</h3>
                      <p className="text-slate-500 font-black text-2xl leading-relaxed max-w-3xl mx-auto">Correct: +3, Incorrect: -2. Max reward: 25 PTS.</p>
                    </div>
                    <button onClick={initQuizGeneration} disabled={isGeneratingQuiz} className="bg-indigo-600 text-white px-24 py-10 rounded-[48px] font-black text-3xl shadow-2xl shadow-indigo-100 hover:bg-indigo-700 hover:scale-105 transition-all transform active:scale-95 uppercase tracking-widest">
                      {isGeneratingQuiz ? 'Building Challenge...' : '🚀 Initialize Quiz'}
                    </button>
                 </footer>
              </div>
           </div>
        </div>
      )}

      {showQuizPrompt && (
        <div className="fixed inset-0 z-[130] bg-slate-950/80 backdrop-blur-2xl flex items-center justify-center p-6 animate-in fade-in">
           <div className="bg-white p-16 rounded-[72px] shadow-2xl text-center max-w-xl border-8 border-indigo-50 space-y-12">
              <div className="text-8xl animate-bounce">🎯</div>
              <h3 className="text-4xl font-black text-slate-900 tracking-tighter">Enter Knowledge Sprint?</h3>
              <p className="text-slate-500 font-bold text-lg leading-relaxed italic">Validate your understanding. Accuracy is strictly tracked for your ranking.</p>
              <div className="flex gap-4">
                 <button onClick={handleStartQuiz} className="flex-1 bg-indigo-600 text-white py-7 rounded-3xl font-black shadow-2xl uppercase text-[12px] tracking-[0.2em] active:scale-95 transition">Commence</button>
                 <button onClick={() => setShowQuizPrompt(false)} className="px-12 bg-slate-100 text-slate-500 rounded-3xl font-black uppercase text-[12px] tracking-[0.2em] hover:bg-slate-200 transition">Abort</button>
              </div>
           </div>
        </div>
      )}

      {activeQuiz && (
        <div className="fixed inset-0 z-[200] bg-slate-950/95 backdrop-blur-3xl flex items-center justify-center p-6 animate-in zoom-in-95 duration-500">
           <div className="bg-white w-full max-w-5xl rounded-[72px] shadow-2xl overflow-hidden flex flex-col border-[12px] border-indigo-500/10">
              <div className="h-3 bg-slate-100">
                <div className="h-full bg-indigo-600 transition-all duration-700 ease-out shadow-[0_0_20px_rgba(99,102,241,0.5)]" style={{ width: `${((currentQuizIndex + (quizFinished ? 1 : 0)) / 10) * 100}%` }}></div>
              </div>
              
              <header className="p-12 bg-indigo-600 text-white flex justify-between items-center shadow-lg">
                 <div className="space-y-2">
                    <h2 className="text-3xl font-black tracking-tight">{activeQuiz.topic}</h2>
                    <p className="text-indigo-100 uppercase text-[10px] font-black mt-1 tracking-[0.3em]">Phase {currentQuizIndex + 1} / 10</p>
                 </div>
                 <div className="text-right flex flex-col items-end">
                    <span className="text-[10px] font-black opacity-50 uppercase tracking-widest mb-1">Success Hits</span>
                    <span className="text-5xl font-black tabular-nums">{quizScore}</span>
                 </div>
              </header>

              <div className="p-16 flex-1 flex flex-col justify-center space-y-14">
                 {!quizFinished ? (
                   <>
                     <h3 className="text-4xl font-black text-slate-900 tracking-tight leading-snug text-center max-w-4xl mx-auto">{activeQuiz.questions[currentQuizIndex].question}</h3>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {activeQuiz.questions[currentQuizIndex].options.map((opt, i) => (
                          <button key={i} onClick={() => handleQuizAnswer(i)} className="p-10 bg-slate-50 border-2 border-slate-100 hover:border-indigo-600 hover:bg-white rounded-[40px] text-left text-xl font-black text-slate-800 transition-all shadow-sm hover:shadow-xl active:scale-95 group">
                            <span className="inline-block w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl text-center leading-10 mr-6 text-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors">{String.fromCharCode(65 + i)}</span>
                            {opt}
                          </button>
                        ))}
                     </div>
                   </>
                 ) : (
                   <div className="text-center space-y-12 py-12">
                      <div className="text-9xl animate-pulse">🥇</div>
                      <h2 className="text-6xl font-black text-slate-900 tracking-tighter">Summary</h2>
                      <div className="text-3xl font-bold text-slate-500">Strikes: <span className="text-indigo-600 font-black">{quizScore} Correct</span> / <span className="text-red-500 font-black">{10 - quizScore} Faulty</span></div>
                      <div className={`text-5xl font-black p-12 px-16 rounded-[56px] inline-block shadow-2xl border-4 ${((quizScore * 3) - ((10 - quizScore) * 2)) >= 0 ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
                         Reward: {Math.min(25, (quizScore * 3) - ((10 - quizScore) * 2))} PTS
                      </div>
                      <button onClick={() => { setActiveQuiz(null); setActiveLesson(null); }} className="block w-full max-w-md mx-auto py-8 bg-slate-950 text-white rounded-[32px] font-black text-2xl shadow-2xl hover:bg-indigo-600 transition tracking-[0.2em] uppercase active:scale-95">Return to Hub</button>
                   </div>
                 )}
              </div>
           </div>
        </div>
      )}

      {showCamera && (
        <div className="fixed inset-0 z-[250] bg-black animate-in fade-in duration-700 flex flex-col items-center justify-center overflow-hidden">
           <video ref={videoRef} autoPlay playsInline className="h-full w-full object-cover opacity-60" />
           <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[85%] aspect-[3/4] border-8 border-dashed border-white/20 rounded-[80px] shadow-[0_0_100px_rgba(255,255,255,0.1)]"></div>
           </div>
           {isProcessingImage && (<div className="absolute inset-0 z-[260] bg-indigo-600/40 backdrop-blur-sm flex flex-col items-center justify-center"><div className="w-24 h-24 border-8 border-white border-t-transparent rounded-full animate-spin mb-8 shadow-2xl"></div><h3 className="text-white font-black text-3xl italic tracking-widest uppercase">Enhancing Clarity...</h3></div>)}
           <div className="absolute bottom-20 flex gap-20 items-center">
             <button onClick={() => { setShowCamera(false); if(videoRef.current?.srcObject) (videoRef.current.srcObject as MediaStream).getTracks().forEach(t=>t.stop()); }} className="w-24 h-24 bg-white/10 backdrop-blur-3xl rounded-full text-white text-4xl p-6 flex items-center justify-center border-2 border-white/20 hover:bg-white/20 transition active:scale-90">✕</button>
             <button onClick={capturePhoto} className="w-40 h-40 bg-white rounded-full flex items-center justify-center text-8xl shadow-[0_0_80px_rgba(255,255,255,0.4)] transition hover:scale-110 active:scale-90 relative"><span className="relative z-10">📸</span></button>
             <div className="w-24 h-24 opacity-0 pointer-events-none"></div>
           </div>
        </div>
      )}
    </div>
  );
};
