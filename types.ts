
export type UserRole = 'trainee' | 'verifier' | 'superadmin';

export type User = {
  id: string;
  name: string;
  username: string; // Used for login.
  password?: string;
  role: UserRole;
  email?: string;
  
  // Trainee-specific fields (optional)
  admissionNumber?: string;
  department?: string;
  session?: string;
  phoneNumber?: string;
  contactAddress?: string;
  dateOfBirth?: string;
  gender?: 'Male' | 'Female' | 'Other';
  position?: string;
  priorExperience?: string;
  profilePictureUrl?: string;
};


export type ActivityStatus = 'pending' | 'approved' | 'repeat';

export type ActivityLog = {
  id: string;
  userId: string;
  date: string; // ISO string
  place: string;
  description:string;
  imageUrl?: string;
  trainerComment: string;
  status: ActivityStatus;
  skillsAcquired: string[];
  durationHours: number;
};

export type Attendance = {
  id: string;
  userId: string;
  date: string; // 'YYYY-MM-DD'
  traineeSigned: boolean;
  trainerSigned: boolean;
  reasonForAbsence?: string;
};

export type Page = 'PROFILE' | 'ACTIVITIES' | 'ATTENDANCE' | 'VERIFIER' | 'SETTINGS' | 'HELP';

export type Theme = 'blue' | 'purple' | 'green' | 'slate';