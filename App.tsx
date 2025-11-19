
import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import ProfileForm from './components/BioDataForm';
import ActivitiesLog from './components/ActivitiesLog';
import Attendance from './components/Attendance';
import VerifierDashboard from './components/VerifierDashboard';
import Settings from './components/Settings';
import Help from './components/Help';
import { Page, User, ActivityLog, Attendance as AttendanceType, ActivityStatus, Theme } from './types';
import useLocalStorage from './hooks/useLocalStorage';
import { getThemeConfig, ThemeConfig } from './utils/theme';
import { Card, CardContent, CardHeader } from './components/Card';
import { initDB, getAll, addItem, updateItem, deleteItem, bulkAdd, STORES } from './utils/db';
import { EyeIcon, EyeSlashIcon, CheckIcon } from './components/icons';

const SUPER_ADMIN_USER: User = {
    id: 'superadmin-001',
    name: 'Super Admin',
    username: 'admin',
    password: '1234567',
    role: 'superadmin',
    email: 'admin@paf.com',
};

// Utility to generate IDs safely in all environments
const generateId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    // Fallback for environments where crypto.randomUUID is not available
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

const ResetPasswordForm: React.FC<{
    users: User[];
    onReset: (userId: string, newPass: string) => Promise<void>;
    onCancel: () => void;
    themeConfig: ThemeConfig;
}> = ({ users, onReset, onCancel, themeConfig }) => {
    const [step, setStep] = useState(1);
    const [identifier, setIdentifier] = useState('');
    const [userToReset, setUserToReset] = useState<User | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleFindUser = (e: React.FormEvent) => {
        e.preventDefault();
        const term = identifier.trim();
        const user = users.find(u => u.username === term || u.email === term || u.admissionNumber === term);
        if (user) {
            setUserToReset(user);
            setStep(2);
            setError('');
        } else {
            setError('User not found. Please check username, email, or admission number.');
        }
    };

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        if (newPassword.length < 8) {
            setError('Password is too short.');
            return;
        }
        setIsSubmitting(true);
        if (userToReset) {
             await onReset(userToReset.id, newPassword);
        }
        setIsSubmitting(false);
    };

    const getStrength = (pass: string) => {
         const criteria = [
            { label: "At least 8 characters", met: pass.length >= 8, feedback: "too short" },
            { label: "Contains a number", met: /\d/.test(pass), feedback: "missing numbers" },
            { label: "Contains uppercase letter", met: /[A-Z]/.test(pass), feedback: "missing uppercase letters" },
            { label: "Contains lowercase letter", met: /[a-z]/.test(pass), feedback: "missing lowercase letters" },
            { label: "Contains special character", met: /[^A-Za-z0-9]/.test(pass), feedback: "missing special characters" },
        ];
        const metCount = criteria.filter(c => c.met).length;
        return { criteria, metCount, total: criteria.length };
    };

    const strength = getStrength(newPassword);
    const missingFeedback = strength.criteria.filter(c => !c.met).map(c => c.feedback);
    const inputClasses = `mt-1 block w-full rounded-md border-slate-300 dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400 shadow-sm sm:text-sm ${themeConfig.primaryBorderFocus} ${themeConfig.primaryRing}`;

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex items-center justify-center p-4">
            <Card className="max-w-md w-full">
                <CardHeader>
                     <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Reset Password</h2>
                     <p className="text-slate-500 dark:text-slate-400 mt-1">{step === 1 ? "Find your account" : `Resetting password for ${userToReset?.name}`}</p>
                </CardHeader>
                <CardContent>
                    {step === 1 ? (
                        <form onSubmit={handleFindUser} className="space-y-4">
                            {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 p-2 rounded">{error}</p>}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Username, Email or Admission No.</label>
                                <input type="text" value={identifier} onChange={e => setIdentifier(e.target.value)} required className={inputClasses} placeholder="Enter your details" />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={onCancel} className="flex-1 py-2 px-4 border border-slate-300 dark:border-slate-600 rounded-md text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700">Cancel</button>
                                <button type="submit" className={`flex-1 py-2 px-4 border border-transparent rounded-md text-sm font-medium text-white ${themeConfig.primaryBg} ${themeConfig.primaryBgHover}`}>Find Account</button>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={handleReset} className="space-y-4">
                             {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 p-2 rounded">{error}</p>}
                             
                             <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">New Password</label>
                                <div className="relative">
                                    <input 
                                        type={showNew ? "text" : "password"} 
                                        value={newPassword} 
                                        onChange={e => setNewPassword(e.target.value)} 
                                        required 
                                        className={inputClasses + " pr-10"} 
                                    />
                                    <button type="button" onClick={() => setShowNew(!showNew)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                                        {showNew ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                                    </button>
                                </div>
                                {newPassword && (
                                    <div className="mt-2 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-md border border-slate-200 dark:border-slate-700 text-xs">
                                        <div className="flex justify-between mb-1">
                                            <span className="font-medium text-slate-700 dark:text-slate-300">Strength</span>
                                            <span className={`font-bold ${strength.metCount <= 2 ? 'text-red-500' : strength.metCount <= 4 ? 'text-yellow-500' : 'text-green-500'}`}>
                                                {strength.metCount <= 2 ? 'Weak' : strength.metCount <= 4 ? 'Medium' : 'Strong'}
                                            </span>
                                        </div>
                                        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 mb-2">
                                            <div className={`h-1.5 rounded-full transition-all duration-300 ${strength.metCount <= 2 ? 'bg-red-500' : strength.metCount <= 4 ? 'bg-yellow-500' : 'bg-green-500'}`} style={{ width: `${(strength.metCount / strength.total) * 100}%` }}></div>
                                        </div>
                                        {missingFeedback.length > 0 && (
                                            <div className="text-red-500 dark:text-red-400 mb-1">
                                                <span className="font-semibold">Weakness:</span> {missingFeedback.join(', ')}.
                                            </div>
                                        )}
                                        <ul className="space-y-1 mt-2">
                                            {strength.criteria.map((c, i) => (
                                                <li key={i} className={`flex items-center gap-1.5 ${c.met ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'}`}>
                                                    {c.met ? <CheckIcon className="w-3 h-3" /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 mx-0.5"></div>}
                                                    {c.label}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                             </div>

                             <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Confirm Password</label>
                                <div className="relative">
                                    <input 
                                        type={showConfirm ? "text" : "password"} 
                                        value={confirmPassword} 
                                        onChange={e => setConfirmPassword(e.target.value)} 
                                        required 
                                        className={inputClasses + " pr-10"} 
                                    />
                                    <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                                        {showConfirm ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={onCancel} disabled={isSubmitting} className="flex-1 py-2 px-4 border border-slate-300 dark:border-slate-600 rounded-md text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700">Cancel</button>
                                <button type="submit" disabled={isSubmitting} className={`flex-1 py-2 px-4 border border-transparent rounded-md text-sm font-medium text-white ${themeConfig.primaryBg} ${themeConfig.primaryBgHover}`}>
                                    {isSubmitting ? 'Saving...' : 'Reset Password'}
                                </button>
                            </div>
                        </form>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

const Login: React.FC<{
    users: User[];
    onLogin: (userId: string) => void;
    onResetPassword: (userId: string, newPass: string) => Promise<void>;
    themeConfig: ThemeConfig;
}> = ({ users, onLogin, onResetPassword, themeConfig }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isResetting, setIsResetting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedUsername = username.trim();
        const user = users.find(u => u.username === trimmedUsername || u.admissionNumber === trimmedUsername);
        if (user && user.password === password) {
            onLogin(user.id);
        } else {
            setError('Invalid username or password.');
        }
    };
    
    const inputClasses = `mt-1 block w-full rounded-md border-slate-300 dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400 shadow-sm sm:text-sm ${themeConfig.primaryBorderFocus} ${themeConfig.primaryRing}`;

    if (isResetting) {
        return <ResetPasswordForm users={users} onReset={onResetPassword} onCancel={() => setIsResetting(false)} themeConfig={themeConfig} />;
    }

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex items-center justify-center p-4">
          <Card className="max-w-md w-full">
              <CardHeader>
                  <div className="text-center">
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">PAF LogBook Login</h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Please sign in to continue.</p>
                  </div>
              </CardHeader>
              <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                      {error && <p className="text-sm text-red-600 text-center bg-red-50 dark:bg-red-500/10 p-2 rounded-md">{error}</p>}
                      <div>
                          <label htmlFor="username" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Username / Admission No.</label>
                          <input 
                              type="text" 
                              id="username"
                              value={username}
                              onChange={e => setUsername(e.target.value)}
                              required
                              className={inputClasses}
                          />
                      </div>
                       <div>
                          <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
                          <div className="relative">
                            <input 
                                type={showPassword ? "text" : "password"} 
                                id="password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                                className={inputClasses + " pr-10"}
                            />
                             <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 flex items-center pr-3 mt-1 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 focus:outline-none"
                            >
                                {showPassword ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                            </button>
                          </div>
                      </div>
                      <button 
                          type="submit" 
                          className={`w-full inline-flex justify-center rounded-md border border-transparent ${themeConfig.primaryBg} py-2 px-4 text-sm font-medium text-white shadow-sm ${themeConfig.primaryBgHover} focus:outline-none focus:ring-2 ${themeConfig.primaryRing} focus:ring-offset-2 disabled:bg-slate-400 disabled:cursor-not-allowed`}
                      >
                          Login
                      </button>
                      <div className="text-center mt-4">
                          <button 
                            type="button" 
                            onClick={() => setIsResetting(true)}
                            className={`text-sm ${themeConfig.primaryText} hover:underline focus:outline-none`}
                          >
                              Forgot Password?
                          </button>
                      </div>
                  </form>
              </CardContent>
          </Card>
        </div>
    );
};


const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('PROFILE');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  
  // State for data that comes from DB
  const [users, setUsers] = useState<User[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [attendance, setAttendance] = useState<AttendanceType[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Preferences in LocalStorage
  const [theme, setTheme] = useLocalStorage<Theme>('theme', 'purple');
  const [isDarkMode, setIsDarkMode] = useLocalStorage<boolean>('darkMode', false);
  const [loggedInUserId, setLoggedInUserId] = useLocalStorage<string | null>('loggedInUserId', null);
  
  const [editingUserId, setEditingUserId] = useState<string | null>(null); // 'new' for creating
  
  const themeConfig = getThemeConfig(theme);
  const loggedInUser = users.find(u => u.id === loggedInUserId) || null;

  // Helper to trigger sync across tabs
  const notifySync = () => {
      localStorage.setItem('paf_db_sync', Date.now().toString());
  };

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Reusable data loading function
  const loadData = useCallback(async () => {
      try {
          const fetchedUsers = await getAll<User>(STORES.USERS);
          let finalUsers = fetchedUsers;
          
          // Seed Super Admin if empty
          if (fetchedUsers.length === 0) {
              try {
                  await addItem(STORES.USERS, SUPER_ADMIN_USER);
                  finalUsers = [SUPER_ADMIN_USER];
              } catch (e) {
                  // In case of race condition where another tab seeded it
                  finalUsers = await getAll<User>(STORES.USERS);
              }
          }
          
          const fetchedActivities = await getAll<ActivityLog>(STORES.ACTIVITIES);
          const fetchedAttendance = await getAll<AttendanceType>(STORES.ATTENDANCE);

          setUsers(finalUsers);
          setActivities(fetchedActivities);
          setAttendance(fetchedAttendance);
      } catch (error) {
          console.error("Failed to load database:", error);
      }
  }, []);

  // Initialize DB and fetch data on mount
  useEffect(() => {
    const init = async () => {
        try {
            await initDB();
            await loadData();
        } catch (e) {
            console.error("Initialization failed:", e);
            alert("Error loading database. Some features may not work.");
        } finally {
            setIsLoading(false);
        }
    };
    init();
  }, [loadData]);

  // Listen for sync events from other tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === 'paf_db_sync') {
            loadData();
        }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [loadData]);

  const handleNavigate = (page: Page) => {
    if (hasUnsavedChanges) {
        if (!window.confirm('You have unsaved changes. Are you sure you want to leave?')) {
            return;
        }
        setHasUnsavedChanges(false);
    }
    setCurrentPage(page);
  };

  const handleLogin = (userId: string) => {
    setLoggedInUserId(userId);
    const user = users.find(u => u.id === userId);
    setCurrentPage(user?.role === 'trainee' ? 'PROFILE' : 'VERIFIER');
  };
  
  const handleLogout = () => {
    setLoggedInUserId(null);
    setHasUnsavedChanges(false);
  };
  
  const addUser = async (userData: User, password?: string) => {
    const newUser: User = { ...userData, id: generateId(), password: password || '12345' };
    await addItem(STORES.USERS, newUser);
    setUsers(prev => [...prev, newUser]);
    notifySync();
  };

  const updateUser = async (updatedUser: User, password?: string) => {
    const existing = users.find(u => u.id === updatedUser.id);
    const userWithPass = { ...updatedUser };
    
    if (password) {
        userWithPass.password = password;
    } else if (existing) {
        userWithPass.password = existing.password;
    }
    
    await updateItem(STORES.USERS, userWithPass);
    setUsers(prev => prev.map(u => u.id === updatedUser.id ? userWithPass : u));
    notifySync();
  };

  const handleResetPassword = async (userId: string, newPass: string) => {
      const user = users.find(u => u.id === userId);
      if (user) {
          await updateUser(user, newPass);
          alert("Password reset successful! You can now login.");
      }
  };
  
  const deleteUser = async (userId: string) => {
      if (userId === SUPER_ADMIN_USER.id) {
          alert("Cannot delete Super Admin.");
          return;
      }
      await deleteItem(STORES.USERS, userId);
      
      // Clean up related activities
      const userActivities = activities.filter(a => a.userId === userId);
      for (const act of userActivities) {
          await deleteItem(STORES.ACTIVITIES, act.id);
      }

      // Clean up related attendance
      const userAttendance = attendance.filter(a => a.userId === userId);
      for (const att of userAttendance) {
          await deleteItem(STORES.ATTENDANCE, att.id);
      }
      
      setUsers(prev => prev.filter(u => u.id !== userId));
      setActivities(prev => prev.filter(a => a.userId !== userId));
      setAttendance(prev => prev.filter(a => a.userId !== userId));
      
      notifySync();
  };

  const bulkAddUsers = async (newUsers: Omit<User, 'id'>[]) => {
    const usersToAdd = newUsers.map(u => ({...u, id: generateId()}));
    await bulkAdd(STORES.USERS, usersToAdd);
    setUsers(prev => [...prev, ...usersToAdd]);
    notifySync();
  }

  const handleSaveUser = async (user: User, password?: string) => {
    if (editingUserId === 'new') {
        await addUser(user, password);
    } else {
        await updateUser(user, password);
    }
    setEditingUserId(null);
    if (loggedInUser?.role !== 'trainee') {
        setCurrentPage('SETTINGS');
    }
  };

  const handleEditUser = (userId: string) => {
    setEditingUserId(userId);
    setCurrentPage('PROFILE');
  };
  
  const handleCreateNewUser = () => {
    setEditingUserId('new');
    setCurrentPage('PROFILE');
  };

  const handleCancelEdit = () => {
    if (hasUnsavedChanges) {
        if (!window.confirm('You have unsaved changes. Are you sure you want to discard them?')) {
            return;
        }
        setHasUnsavedChanges(false);
    }
    setEditingUserId(null);
    if (loggedInUser?.role !== 'trainee') {
        setCurrentPage('SETTINGS');
    }
  };

  const addActivity = async (activityData: Omit<ActivityLog, 'id' | 'trainerComment' | 'status'>) => {
    const newActivity: ActivityLog = { 
        id: generateId(), 
        ...activityData, 
        trainerComment: '', 
        status: 'pending' 
    };
    await addItem(STORES.ACTIVITIES, newActivity);
    setActivities(prev => [...prev, newActivity]);
    notifySync();
  };
  
  const updateTrainerComment = async (activityId: string, comment: string) => {
    const activity = activities.find(a => a.id === activityId);
    if (activity) {
        const updated = { ...activity, trainerComment: comment };
        await updateItem(STORES.ACTIVITIES, updated);
        setActivities(prev => prev.map(act => act.id === activityId ? updated : act));
        notifySync();
    }
  };

  const updateActivityStatus = async (activityId: string, status: ActivityStatus, comment: string) => {
    const activity = activities.find(a => a.id === activityId);
    if (activity) {
        const updated = { ...activity, status, trainerComment: comment };
        await updateItem(STORES.ACTIVITIES, updated);
        setActivities(prev => prev.map(act => act.id === activityId ? updated : act));
        notifySync();
    }
  };

  const bulkUpdateActivityStatus = async (activityIds: string[], status: ActivityStatus) => {
    const idsToUpdate = new Set(activityIds);
    const updates: Promise<void>[] = [];
    
    const updatedActivities = activities.map(act => {
        if (idsToUpdate.has(act.id)) {
            const updated = { ...act, status };
            updates.push(updateItem(STORES.ACTIVITIES, updated));
            return updated;
        }
        return act;
    });

    await Promise.all(updates);
    setActivities(updatedActivities);
    notifySync();
  };

  const markAttendance = async (userId: string, date: string, type: 'trainee' | 'trainer') => {
      const existingRecord = attendance.find(a => a.userId === userId && a.date === date);
      let updatedRecord: AttendanceType;

      if (existingRecord) {
        updatedRecord = { 
            ...existingRecord, 
            [type === 'trainee' ? 'traineeSigned' : 'trainerSigned']: true, 
            traineeSigned: type === 'trainee' ? true : existingRecord.traineeSigned 
        };
        await updateItem(STORES.ATTENDANCE, updatedRecord);
        setAttendance(prev => prev.map(a => a.id === existingRecord.id ? updatedRecord : a));
      } else {
        updatedRecord = {
          id: generateId(),
          userId,
          date,
          traineeSigned: type === 'trainee',
          trainerSigned: type === 'trainer',
        };
        await addItem(STORES.ATTENDANCE, updatedRecord);
        setAttendance(prev => [...prev, updatedRecord]);
      }
      notifySync();
  };

  const updateAbsenceReason = async (attendanceId: string, reason: string) => {
    const record = attendance.find(a => a.id === attendanceId);
    if (record) {
        const updated = { ...record, reasonForAbsence: reason };
        await updateItem(STORES.ATTENDANCE, updated);
        setAttendance(prev => prev.map(att => att.id === attendanceId ? updated : att));
        notifySync();
    }
  };

  const logAbsence = async (userId: string, date: string, reason: string) => {
      const existingRecord = attendance.find(a => a.userId === userId && a.date === date);
      
      if (existingRecord) {
          if (existingRecord.traineeSigned) {
              alert("Cannot log absence for a day the trainee has already signed in for.");
              return;
          }
          const updated = { ...existingRecord, reasonForAbsence: reason };
          await updateItem(STORES.ATTENDANCE, updated);
          setAttendance(prev => prev.map(a => a.id === existingRecord.id ? updated : a));
      } else {
          const newAbsenceRecord: AttendanceType = {
              id: generateId(),
              userId,
              date,
              traineeSigned: false,
              trainerSigned: false,
              reasonForAbsence: reason,
          };
          await addItem(STORES.ATTENDANCE, newAbsenceRecord);
          setAttendance(prev => [...prev, newAbsenceRecord]);
      }
      notifySync();
  };

  if (isLoading) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-900">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p className="text-slate-600 dark:text-slate-300">Connecting to Database...</p>
              </div>
          </div>
      );
  }
  
  const renderPage = () => {
    if (!loggedInUser) return <Login users={users} onLogin={handleLogin} onResetPassword={handleResetPassword} themeConfig={themeConfig} />;

    const userToEdit = users.find(u => u.id === editingUserId) || null;

    if (loggedInUser.role === 'trainee' && currentPage === 'VERIFIER') {
        setCurrentPage('PROFILE');
        return null;
    }
    
    switch (currentPage) {
      case 'PROFILE':
        return <ProfileForm
                  allUsers={users}
                  userToEdit={editingUserId === 'new' ? null : userToEdit}
                  loggedInUser={loggedInUser}
                  onSave={handleSaveUser}
                  onCancel={handleCancelEdit}
                  mode={editingUserId === 'new' ? 'create' : 'edit'}
                  themeConfig={themeConfig}
                  setHasUnsavedChanges={setHasUnsavedChanges}
                />;
      case 'ACTIVITIES':
        return <ActivitiesLog users={users} loggedInUser={loggedInUser} activities={activities} addActivity={addActivity} updateTrainerComment={updateTrainerComment} themeConfig={themeConfig} setHasUnsavedChanges={setHasUnsavedChanges} />;
      case 'ATTENDANCE':
        return <Attendance users={users} loggedInUser={loggedInUser} attendance={attendance} markAttendance={markAttendance} updateAbsenceReason={updateAbsenceReason} logAbsence={logAbsence} themeConfig={themeConfig} />;
      case 'VERIFIER':
          return <VerifierDashboard 
                      users={users} 
                      activities={activities} 
                      attendance={attendance} 
                      updateActivityStatus={updateActivityStatus} 
                      bulkUpdateActivityStatus={bulkUpdateActivityStatus} 
                      markAttendance={markAttendance}
                      onEditUser={handleEditUser}
                      themeConfig={themeConfig}
                  />;
      case 'HELP':
        return <Help themeConfig={themeConfig} />;
      case 'SETTINGS':
        return <Settings 
                currentTheme={theme} 
                setTheme={setTheme}
                isDarkMode={isDarkMode}
                setIsDarkMode={setIsDarkMode}
                themeConfig={themeConfig}
                users={users}
                loggedInUser={loggedInUser}
                onAddNewUser={handleCreateNewUser}
                onEditUser={handleEditUser}
                onDeleteUser={deleteUser}
                onBulkAddUsers={bulkAddUsers}
              />;
      default:
        setCurrentPage('PROFILE');
        return null;
    }
  };
  
  if (!loggedInUser) {
    return <Login users={users} onLogin={handleLogin} onResetPassword={handleResetPassword} themeConfig={themeConfig} />;
  }

  return (
    <div className="min-h-screen font-sans">
      <Header 
        currentPage={currentPage} 
        onNavigate={handleNavigate} 
        themeConfig={themeConfig}
        loggedInUser={loggedInUser}
        onLogout={handleLogout}
      />
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        {renderPage()}
      </main>
    </div>
  );
};

export default App;
