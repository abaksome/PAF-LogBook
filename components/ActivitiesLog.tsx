
import React, { useState, useRef, useEffect } from 'react';
import { User, ActivityLog } from '../types';
import { Card, CardContent, CardHeader } from './Card';
import { CameraIcon, PencilIcon, XMarkIcon, CheckIcon } from './icons';
import { ThemeConfig } from '../utils/theme';
import ImageCropperModal from './ImageCropper';
import CameraCapture from './CameraCapture';

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const DEPARTMENT_SKILLS: Record<string, string[]> = {
    'ICT': ['Soldering', 'Networking', 'Troubleshooting', 'Programming', 'Database Management', 'Web Development', 'Computer Repair', 'System Administration', 'Graphic Design'],
    'Catering': ['Baking', 'Food Presentation', 'Hygiene Standards', 'Menu Planning', 'Customer Service', 'Pastry Making', 'Knife Skills', 'Costing'],
    'Fashion Design': ['Pattern Drafting', 'Sewing', 'Fabric Selection', 'Sketching', 'Garment Construction', 'Measurement Taking', 'Embroidery', 'Fashion Illustration'],
    'Electrical': ['Wiring', 'Circuit Design', 'Fault Finding', 'Installation', 'Safety Procedures', 'Load Calculation', 'Soldering', 'Blueprint Reading'],
    'Building': ['Masonry', 'Plumbing', 'Carpentry', 'Site Management', 'Blueprint Reading', 'Bricklaying', 'Tiling', 'Roofing'],
};

const RichTextEditor: React.FC<{ value: string; onChange: (value: string) => void; placeholder?: string; themeConfig: ThemeConfig }> = ({ value, onChange, placeholder, themeConfig }) => {
    const editorRef = useRef<HTMLDivElement>(null);
    const [isPlaceholderVisible, setIsPlaceholderVisible] = useState(false);

    useEffect(() => {
        if (editorRef.current && value !== editorRef.current.innerHTML) {
            editorRef.current.innerHTML = value;
        }
        if (editorRef.current) {
            setIsPlaceholderVisible(!editorRef.current.textContent?.trim() && !!placeholder);
        }
    }, [value, placeholder]);

    const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
        const newValue = e.currentTarget.innerHTML;
        onChange(newValue);
        setIsPlaceholderVisible(!e.currentTarget.textContent?.trim() && !!placeholder);
    };

    const handleCommand = (command: string) => {
        document.execCommand(command, false, undefined);
        editorRef.current?.focus();
    };

    const toolbarButtonClasses = `px-2 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600 text-sm`;

    return (
        <div className={`relative mt-1 rounded-md border border-slate-300 dark:border-slate-600 shadow-sm focus-within:ring-1 ${themeConfig.primaryRing} ${themeConfig.primaryBorderFocus}`}>
            <div className="flex items-center gap-1 p-1 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 rounded-t-md">
                <button type="button" onClick={() => handleCommand('bold')} className={`${toolbarButtonClasses} font-bold`} aria-label="Bold">B</button>
                <button type="button" onClick={() => handleCommand('italic')} className={`${toolbarButtonClasses} italic`} aria-label="Italic">I</button>
                <button type="button" onClick={() => handleCommand('underline')} className={`${toolbarButtonClasses} underline`} aria-label="Underline">U</button>
                 <button type="button" onClick={() => handleCommand('insertUnorderedList')} className={toolbarButtonClasses} aria-label="Unordered List">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" /></svg>
                 </button>
            </div>
            <div
                ref={editorRef}
                contentEditable
                onInput={handleInput}
                className="prose prose-sm dark:prose-invert max-w-none p-2 min-h-[5rem] focus:outline-none"
            />
            {isPlaceholderVisible && (
                <div className="absolute top-9 left-2 text-slate-400 dark:text-slate-500 pointer-events-none">
                    {placeholder}
                </div>
            )}
        </div>
    );
};


const ActivityItem: React.FC<{ 
    activity: ActivityLog; 
    onCommentSave: (activityId: string, comment: string) => void; 
    themeConfig: ThemeConfig; 
    canComment: boolean;
    traineeName?: string;
    admissionNumber?: string;
}> = ({ activity, onCommentSave, themeConfig, canComment, traineeName, admissionNumber }) => {
    const [isCommenting, setIsCommenting] = useState(false);
    const [comment, setComment] = useState(activity.trainerComment);
    const statusColor = {
        pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
        approved: 'bg-green-100 text-green-800 border-green-200',
        repeat: 'bg-red-100 text-red-800 border-red-200',
    };

    const handleCommentSave = () => {
        onCommentSave(activity.id, comment);
        setIsCommenting(false);
    };
    
    return (
        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg space-y-4 border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="flex justify-between items-start">
                <div>
                    {(traineeName) && (
                        <div className="mb-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                            <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                {traineeName}
                            </span>
                            {admissionNumber && (
                                <span className="ml-2 text-sm font-medium text-slate-500 dark:text-slate-400 bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded-full">
                                    {admissionNumber}
                                </span>
                            )}
                        </div>
                    )}
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{new Date(activity.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Location: <span className="font-medium">{activity.place}</span>
                        {activity.durationHours > 0 && (
                            <>
                                <span className="mx-2">|</span>
                                <span>Duration: <span className="font-medium">{activity.durationHours} hrs</span></span>
                            </>
                        )}
                    </p>
                </div>
                <span className={`px-3 py-1 text-xs font-bold uppercase tracking-wide rounded-full border ${statusColor[activity.status]}`}>{activity.status}</span>
            </div>
            {activity.imageUrl && <img src={activity.imageUrl} alt="Activity evidence" className="rounded-lg max-h-80 w-auto object-cover border border-slate-200 dark:border-slate-700" />}
            <div className="bg-white dark:bg-slate-800 p-3 rounded-md border border-slate-200 dark:border-slate-600">
                <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">{activity.description}</p>
            </div>
            
            {activity.skillsAcquired && activity.skillsAcquired.length > 0 && (
                <div className="pt-2">
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Skills Acquired</h4>
                    <div className="flex flex-wrap gap-2">
                        {activity.skillsAcquired.map((skill, index) => (
                            <span key={index} className="px-2.5 py-1 text-xs font-semibold rounded-md bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 shadow-sm">{skill}</span>
                        ))}
                    </div>
                </div>
            )}

            <div className="border-t border-slate-200 dark:border-slate-700 pt-3">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Trainer's Comment</h4>
                {isCommenting ? (
                    <div className="space-y-2">
                        <RichTextEditor
                            value={comment}
                            onChange={setComment}
                            placeholder="Enter comment..."
                            themeConfig={themeConfig}
                        />
                        <div className="flex justify-end space-x-2">
                            <button onClick={() => setIsCommenting(false)} className="px-3 py-1 text-sm rounded-md bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 transition-colors">Cancel</button>
                            <button onClick={handleCommentSave} className={`px-3 py-1 text-sm rounded-md ${themeConfig.primaryBg} text-white ${themeConfig.primaryBgHover} transition-colors`}>Save Comment</button>
                        </div>
                    </div>
                ) : (
                    <div className="flex justify-between items-start">
                        <div className="text-sm text-slate-600 dark:text-slate-300 flex-grow bg-slate-100 dark:bg-slate-700/50 p-3 rounded-md italic border border-slate-200 dark:border-slate-700/50">
                            {activity.trainerComment ? (
                                <div className="prose prose-sm dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: activity.trainerComment }} />
                            ) : (
                                <span className="text-slate-400 dark:text-slate-500">No comments provided yet.</span>
                            )}
                        </div>
                        {canComment && (
                            <button onClick={() => setIsCommenting(true)} className="p-2 ml-2 flex-shrink-0 rounded-full bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-600 shadow-sm transition-all">
                               <PencilIcon className="w-4 h-4"/>
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

interface ActivitiesLogProps {
  users: User[];
  activities: ActivityLog[];
  addActivity: (activityData: Omit<ActivityLog, 'id' | 'trainerComment' | 'status'>) => Promise<void> | void;
  updateTrainerComment: (activityId: string, comment: string) => void;
  themeConfig: ThemeConfig;
  loggedInUser: User;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
}

const ActivitiesLog: React.FC<ActivitiesLogProps> = ({ users, activities, addActivity, updateTrainerComment, themeConfig, loggedInUser, setHasUnsavedChanges }) => {
  const trainees = users.filter(u => u.role === 'trainee');
  const [selectedTraineeId, setSelectedTraineeId] = useState<string>(loggedInUser.role === 'trainee' ? loggedInUser.id : (trainees[0]?.id || ''));
  const [activityDate, setActivityDate] = useState(new Date().toISOString().split('T')[0]);
  const [place, setPlace] = useState('');
  const [description, setDescription] = useState('');
  const [durationHours, setDurationHours] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [currentSkill, setCurrentSkill] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [showImageToast, setShowImageToast] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);

  // Determine suggestions based on trainee department
  const selectedTrainee = trainees.find(t => t.id === selectedTraineeId);
  const departmentSkills = selectedTrainee?.department ? DEPARTMENT_SKILLS[selectedTrainee.department] || [] : [];
  
  const filteredSuggestions = (currentSkill.trim() && departmentSkills.length > 0)
    ? departmentSkills.filter(skill => 
        skill.toLowerCase().includes(currentSkill.trim().toLowerCase()) && 
        !skills.includes(skill)
      )
    : [];
  
  const suggestedSkills = departmentSkills.filter(skill => !skills.includes(skill));

  useEffect(() => {
    if (loggedInUser.role !== 'trainee' && trainees.length > 0 && !selectedTraineeId) {
      setSelectedTraineeId(trainees[0].id);
    }
  }, [trainees, loggedInUser, selectedTraineeId]);

  useEffect(() => {
      // Check for unsaved changes
      const hasChanges = Boolean(place || description || durationHours || skills.length > 0 || image || currentSkill);
      setHasUnsavedChanges(hasChanges);
      
      const handleBeforeUnload = (e: BeforeUnloadEvent) => {
          if (hasChanges) {
              e.preventDefault();
              e.returnValue = '';
          }
      };
      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [place, description, durationHours, skills, image, currentSkill, setHasUnsavedChanges]);
  
  const inputClasses = `mt-1 block w-full rounded-md border-slate-300 dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400 shadow-sm sm:text-sm ${themeConfig.primaryBorderFocus} ${themeConfig.primaryRing}`;

  const handleCurrentSkillChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentSkill(e.target.value);
    setActiveSuggestionIndex(-1);
  };

  const addSkill = (skillToAdd: string) => {
    const newSkill = skillToAdd.trim();
    if (newSkill && !skills.includes(newSkill)) {
        setSkills(prev => [...prev, newSkill]);
    }
  };

  const handleSkillsKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filteredSuggestions.length > 0) {
            setActiveSuggestionIndex(prev => (prev < filteredSuggestions.length - 1 ? prev + 1 : 0));
        }
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filteredSuggestions.length > 0) {
            setActiveSuggestionIndex(prev => (prev > 0 ? prev - 1 : filteredSuggestions.length - 1));
        }
    } else if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (activeSuggestionIndex >= 0 && filteredSuggestions[activeSuggestionIndex]) {
          addSkill(filteredSuggestions[activeSuggestionIndex]);
          setCurrentSkill('');
          setActiveSuggestionIndex(-1);
      } else if (currentSkill.trim()) {
          addSkill(currentSkill);
          setCurrentSkill('');
      }
    } else if (e.key === 'Escape') {
        setIsInputFocused(false);
        setActiveSuggestionIndex(-1);
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setSkills(skills.filter(skill => skill !== skillToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTraineeId) {
      alert('Please select a trainee.');
      return;
    }
    
    // Date Validation
    const selectedDate = new Date(activityDate);
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentYear = now.getFullYear();

    // Check future dates
    if (activityDate > todayStr) {
        alert('Activity date cannot be in the future.');
        return;
    }
    
    // Check if within current year (reasonable range)
    const selectedYear = parseInt(activityDate.split('-')[0]);
    if (selectedYear !== currentYear) {
         alert(`Activity date must be within the current year (${currentYear}).`);
         return;
    }

    if (description.trim().length < 10) {
      alert('Activity description must be at least 10 characters long.');
      return;
    }
    
    const allSkills = [...skills];
    const newSkill = currentSkill.trim();
    if (newSkill && !allSkills.includes(newSkill)) {
        allSkills.push(newSkill);
    }
    if (allSkills.length === 0) {
        alert('Please add at least one skill.');
        return;
    }

    const duration = parseFloat(durationHours);
    if (isNaN(duration) || duration <= 0) {
        alert('Please enter a valid duration in hours.');
        return;
    }
    
    // Construct date at noon to avoid timezone shifts when displaying just date part
    const dateParts = activityDate.split('-').map(Number);
    const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], 12, 0, 0);

    setIsSubmitting(true);
    try {
        await addActivity({
            userId: selectedTraineeId,
            date: dateObj.toISOString(),
            place,
            description,
            imageUrl: image || undefined,
            skillsAcquired: allSkills,
            durationHours: duration,
        });

        setPlace('');
        setDescription('');
        setImage(null);
        setDurationHours('');
        setSkills([]);
        setCurrentSkill('');
        setActivityDate(new Date().toISOString().split('T')[0]);
        setHasUnsavedChanges(false);
    } catch (error) {
        console.error(error);
        alert("Failed to submit activity.");
    } finally {
        setIsSubmitting(false);
    }
  };

    const simulateUploadProgress = (onProgress: (percent: number) => void): Promise<void> => {
        return new Promise((resolve) => {
            let progress = 0;
            const interval = setInterval(() => {
                progress += 10;
                onProgress(progress);
                if (progress >= 100) {
                    clearInterval(interval);
                    resolve();
                }
            }, 50); // Simulating upload speed
        });
    };
  
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          setIsUploading(true);
          setUploadProgress(0);
          try {
              // Simulate progress for better UX
              await simulateUploadProgress((p) => setUploadProgress(p));
              const base64 = await fileToBase64(e.target.files[0]);
              setImageToCrop(base64);
              e.target.value = '';
          } catch (err) {
              console.error(err);
              alert("Failed to load image.");
          } finally {
              setIsUploading(false);
              setUploadProgress(0);
          }
      }
    };

    const handleCameraConfirm = (base64Image: string) => {
        setIsCameraOpen(false);
        setImageToCrop(base64Image);
    };

    const handleCropSave = (croppedImage: string) => {
        setImage(croppedImage);
        setImageToCrop(null);
        setShowImageToast(true);
        setTimeout(() => setShowImageToast(false), 3000);
    };

    const handleCropCancel = () => {
        setImageToCrop(null);
    };

  const traineeActivities = activities
    .filter(a => a.userId === selectedTraineeId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  const currentTraineeName = trainees.find(t=>t.id === selectedTraineeId)?.name || 'selected trainee';
  const canComment = ['verifier', 'superadmin'].includes(loggedInUser.role);

  const handleSuggestionClick = (skill: string) => {
      addSkill(skill);
      setCurrentSkill('');
      setActiveSuggestionIndex(-1);
      setTimeout(() => {
          document.getElementById('skills')?.focus();
      }, 0);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
        {isCameraOpen && <CameraCapture onCancel={() => setIsCameraOpen(false)} onConfirm={handleCameraConfirm} themeConfig={themeConfig} />}
        {imageToCrop && <ImageCropperModal imageSrc={imageToCrop} onSave={handleCropSave} onCancel={handleCropCancel} themeConfig={themeConfig} />}
        {showImageToast && (
            <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg shadow-lg animate-fade-in-up">
                <CheckIcon className="w-5 h-5 text-green-400" />
                <span>Pictorial evidence added successfully!</span>
            </div>
        )}
      <div className="lg:col-span-1">
        <Card>
            <CardHeader>
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Log New Activity</h2>
            </CardHeader>
            <CardContent>
                 <form onSubmit={handleSubmit} className="space-y-4">
                    {loggedInUser.role !== 'trainee' && (
                      <div>
                          <label htmlFor="trainee" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Select Trainee</label>
                          <select id="trainee" value={selectedTraineeId} onChange={e => setSelectedTraineeId(e.target.value)} className={inputClasses}>
                              <option value="" disabled>-- Select a trainee --</option>
                              {trainees.map(t => <option key={t.id} value={t.id}>{t.name} ({t.admissionNumber})</option>)}
                          </select>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="date" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Date of Activity</label>
                            <input type="date" id="date" value={activityDate} onChange={e => setActivityDate(e.target.value)} required className={inputClasses} />
                        </div>
                        <div>
                            <label htmlFor="place" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Place of Activities</label>
                            <input type="text" id="place" value={place} onChange={e => setPlace(e.target.value)} required className={inputClasses} />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Daily Activities</label>
                        <textarea id="description" value={description} onChange={e => setDescription(e.target.value)} rows={5} required minLength={10} className={inputClasses}></textarea>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="duration" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Duration (Hours)</label>
                            <input type="number" id="duration" value={durationHours} onChange={e => setDurationHours(e.target.value)} required className={inputClasses} step="0.5" min="0.5" placeholder="e.g., 4.5" />
                        </div>
                         <div>
                            <label htmlFor="skills" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Skills Acquired</label>
                            <div className="relative">
                                <div className={`flex flex-wrap items-center gap-2 p-2 mt-1 w-full rounded-md border border-slate-300 dark:border-slate-600 shadow-sm focus-within:ring-1 ${themeConfig.primaryRing} ${themeConfig.primaryBorderFocus} bg-white dark:bg-slate-700`}>
                                    {skills.map((skill, index) => (
                                        <span key={index} className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200">
                                            {skill}
                                            <button type="button" onClick={() => removeSkill(skill)} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200">
                                                <XMarkIcon className="w-3 h-3"/>
                                            </button>
                                        </span>
                                    ))}
                                    <input 
                                        type="text" 
                                        id="skills" 
                                        value={currentSkill} 
                                        onChange={handleCurrentSkillChange}
                                        onKeyDown={handleSkillsKeyDown}
                                        onFocus={() => setIsInputFocused(true)}
                                        onBlur={() => setTimeout(() => setIsInputFocused(false), 200)}
                                        className="flex-grow bg-transparent border-none focus:ring-0 p-0 text-sm text-slate-900 dark:text-white placeholder-slate-400"
                                        placeholder={skills.length === 0 ? "e.g., Soldering, Testing" : "Add more..."}
                                        autoComplete="off"
                                    />
                                </div>
                                {isInputFocused && filteredSuggestions.length > 0 && (
                                    <ul className="absolute z-20 mt-1 w-full bg-white dark:bg-slate-800 shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm">
                                        {filteredSuggestions.map((skill, index) => (
                                            <li
                                                key={skill}
                                                onClick={() => handleSuggestionClick(skill)}
                                                className={`cursor-pointer select-none relative py-2 pl-3 pr-9 text-slate-900 dark:text-slate-100 ${
                                                    index === activeSuggestionIndex 
                                                    ? `bg-slate-100 dark:bg-slate-700 font-medium ${themeConfig.primaryText}` 
                                                    : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                                }`}
                                            >
                                                <span className="block truncate">{skill}</span>
                                                {index === activeSuggestionIndex && (
                                                    <span className={`absolute inset-y-0 right-0 flex items-center pr-4 ${themeConfig.primaryText}`}>
                                                        <CheckIcon className="h-4 w-4" />
                                                    </span>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Press Enter or comma to add a skill. Use arrows to select.</p>
                            {suggestedSkills.length > 0 && (
                                <div className="mt-2">
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Suggestions:</p>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {suggestedSkills.map(skill => (
                                            <button
                                                type="button"
                                                key={skill}
                                                onClick={() => addSkill(skill)}
                                                className="px-2 py-1 text-xs font-medium rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                                            >
                                                {skill}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Pictorial Evidence</label>
                        {image ? (
                            <div className="mt-2 relative">
                                <img src={image} alt="Evidence preview" className="rounded-lg max-h-48 w-auto object-cover border border-slate-200 dark:border-slate-700" />
                                <button
                                    type="button"
                                    onClick={() => setImage(null)}
                                    className="absolute top-1 right-1 bg-black bg-opacity-50 text-white rounded-full p-1 hover:bg-opacity-75"
                                    aria-label="Remove image"
                                >
                                    <XMarkIcon className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <div className="mt-2 grid grid-cols-1 gap-3">
                                {isUploading ? (
                                    <div className="w-1/2 rounded-md bg-slate-200 dark:bg-slate-700 h-10 relative overflow-hidden border border-slate-300 dark:border-slate-600">
                                        <div 
                                            className={`h-full ${themeConfig.primaryBg} transition-all duration-200 ease-out`} 
                                            style={{ width: `${uploadProgress}%` }}
                                        ></div>
                                        <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-slate-700 dark:text-white shadow-sm">
                                            Uploading... {uploadProgress}%
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-3">
                                        <label htmlFor="image-upload" className={`cursor-pointer w-full inline-flex justify-center items-center gap-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700/50 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                                            <span>Upload File</span>
                                            <input id="image-upload" name="image-upload" type="file" accept="image/*" className="sr-only" onChange={handleFileChange} disabled={isUploading} />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => setIsCameraOpen(true)}
                                            disabled={isUploading}
                                            className={`w-full inline-flex justify-center items-center gap-2 rounded-md border border-transparent ${themeConfig.primaryBg} px-3 py-2 text-sm font-medium text-white shadow-sm ${themeConfig.primaryBgHover} disabled:bg-slate-400`}
                                        >
                                            <CameraIcon className="w-5 h-5" />
                                            Use Camera
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                     <button type="submit" disabled={!selectedTraineeId || isUploading || isSubmitting} className={`w-full inline-flex justify-center rounded-md border border-transparent ${themeConfig.primaryBg} py-2 px-4 text-sm font-medium text-white shadow-sm ${themeConfig.primaryBgHover} focus:outline-none focus:ring-2 ${themeConfig.primaryRing} focus:ring-offset-2 disabled:bg-slate-400 disabled:cursor-not-allowed`}>
                         {isSubmitting ? 'Submitting...' : 'Submit Activity'}
                     </button>
                 </form>
            </CardContent>
        </Card>
      </div>
      <div className="lg:col-span-2">
        <Card>
            <CardHeader>
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Activity Records</h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1">Showing records for {currentTraineeName}.</p>
            </CardHeader>
            <CardContent>
                {selectedTraineeId && traineeActivities.length > 0 ? (
                    <div className="space-y-4">
                        {traineeActivities.map(activity => (
                            <ActivityItem 
                                key={activity.id} 
                                activity={activity} 
                                onCommentSave={updateTrainerComment} 
                                themeConfig={themeConfig} 
                                canComment={canComment}
                                traineeName={selectedTrainee?.name}
                                admissionNumber={selectedTrainee?.admissionNumber}
                            />
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-slate-500 dark:text-slate-400 py-8">
                        {selectedTraineeId ? `No activities logged for ${currentTraineeName} yet.` : 'Please select a trainee to view their activities.'}
                    </p>
                )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ActivitiesLog;
