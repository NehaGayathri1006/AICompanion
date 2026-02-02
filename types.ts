
export type GradeLevel = 'basic' | 'intermediate' | 'advanced';
export type SyllabusType = 'CBSE' | 'IIT-JEE/NEET' | 'State Syllabus';

export interface ActivityItem {
  id: string;
  type: 'lesson' | 'room' | 'friend' | 'chat' | 'analysis' | 'quiz' | 'match';
  description: string;
  timestamp: Date;
  pointsEarned: number;
  data?: any; 
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
}

export interface Quiz {
  topic: string;
  questions: QuizQuestion[];
}

export interface User {
  id: string;
  username: string;
  email: string;
  phoneNumber?: string;
  password?: string;
  points: number;
  pointsGained: number;
  pointsLost: number;
  hoursSpent: number;
  completedCourses: number;
  grade: number;
  level: GradeLevel;
  syllabus: SyllabusType;
  avatar: string;
  friends: string[];
  pendingRequests: string[];
  sentRequests: string[];
  history: ActivityItem[];
  streak: number;
  lastActiveDate: string; // ISO String
  isCompetitiveEnabled: boolean;
}

export interface ChatGroup {
  id: string;
  name: string;
  members: string[]; // user ids
  messages: ChatMessage[];
  inviteLink: string;
}

export interface Participant {
  id: string;
  username: string;
  avatar: string;
  isMuted: boolean;
  camOff: boolean;
  isApproved: boolean;
  hasAudioPermission: boolean;
  hasVideoPermission: boolean;
}

export interface Friend {
  id: string;
  username: string;
  email?: string;
  score: number;
  hoursSpent: number;
  completedCourses: number;
  isFriend: boolean;
  isPending?: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: Date;
  isInvite?: boolean;
}

export interface VideoRoom {
  id: string;
  name: string;
  hostId: string;
  hostName: string;
  participants: number;
  maxParticipants: number;
  isPrivate: boolean;
  code: string;
}

export interface LessonReference {
  title: string;
  url: string;
  type: 'Paper' | 'Video' | 'Article';
}

export interface LessonContent {
  title: string;
  summary: string;
  roadmap: string;
  formulas: string;
  theories: string;
  detailedCurriculum: string;
  keyPoints: string[];
  mindMap: string;
  videoUrl: string;
  referencePapers: LessonReference[];
}
