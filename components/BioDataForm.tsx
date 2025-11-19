
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { User } from '../types';
import { Card, CardContent, CardHeader } from './Card';
import { CameraIcon, XMarkIcon, EyeIcon, EyeSlashIcon, CheckIcon } from './icons';
import { ThemeConfig } from '../utils/theme';
import ImageCropperModal from './ImageCropper';
import CameraCapture from './CameraCapture';


interface ProfileFormProps {
  allUsers: User[];
  userToEdit: User | null; // The user being edited, or null for self-editing
  loggedInUser: User; // The currently logged-in user
  onSave: (user: User, password?: string) => Promise<void> | void;
  onCancel: () => void; // To go back or close the form
  mode: 'create' | 'edit';
  themeConfig: ThemeConfig;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
}

const ProfileForm: React.FC<ProfileFormProps> = ({ allUsers, userToEdit, loggedInUser, onSave, onCancel, mode, themeConfig, setHasUnsavedChanges }) => {
  const isSelfEdit = !userToEdit || userToEdit.id === loggedInUser.id;
  const targetUser = mode === 'create' ? null : (isSelfEdit ? loggedInUser : userToEdit);

  const getInitialFormState = (): Partial<User> & { newPassword?: string, confirmPassword?: string } => {
    if (mode === 'create') {
        return { name: '', username: '', role: 'trainee', gender: 'Male', email: '' };
    }
    return targetUser ? { ...targetUser } : {};
  };
  
  const [formData, setFormData] = useState(getInitialFormState());
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const initialDataRef = useRef(getInitialFormState());

  useEffect(() => {
    const initial = getInitialFormState();
    setFormData(initial);
    initialDataRef.current = initial;
    setHasUnsavedChanges(false);

    if (mode === 'edit' && targetUser) {
      document.getElementById('profile-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [targetUser?.id, mode]);

  useEffect(() => {
      const handleBeforeUnload = (e: BeforeUnloadEvent) => {
          // Check against initial state
          const isDirty = JSON.stringify(formData) !== JSON.stringify(initialDataRef.current);
          if (isDirty) {
              e.preventDefault();
              e.returnValue = '';
          }
      };
      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [formData]);

  const validate = () => {
    const errors: { [key: string]: string } = {};
    if (!formData.name?.trim()) errors.name = 'Name is required.';
    if (!formData.username?.trim()) errors.username = 'Username is required.';
    else {
        const trimmedUsername = formData.username.trim();
        const isDuplicate = allUsers.some(u => u.username.trim() === trimmedUsername && u.id !== targetUser?.id);
        if (isDuplicate) errors.username = 'Username already exists.';
    }

    if (!formData.email?.trim()) {
        errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
        errors.email = 'Please enter a valid email address.';
    }

    if (mode === 'create') {
        if (!formData.newPassword) errors.newPassword = 'Password is required for new users.';
    }
    
    if (formData.newPassword) {
        if (formData.newPassword.length < 8) {
            errors.newPassword = 'Password must be at least 8 characters.';
        }
        if (formData.newPassword !== formData.confirmPassword) {
            errors.confirmPassword = 'Passwords do not match.';
        }
    }
    
    if (formData.role === 'trainee') {
        if(!formData.admissionNumber) errors.admissionNumber = 'Admission Number is required for trainees.';
        else {
            const trimmedAdmission = formData.admissionNumber.trim();
            const isDuplicate = allUsers.some(u => u.admissionNumber?.trim() === trimmedAdmission && u.id !== targetUser?.id);
            if (isDuplicate) errors.admissionNumber = 'Admission number already exists.';
        }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
        const newData = { ...prev, [name]: value };
        setHasUnsavedChanges(JSON.stringify(newData) !== JSON.stringify(initialDataRef.current));
        return newData;
    });
    if(formErrors[name]) {
        setFormErrors(prev => ({...prev, [name]: ''}));
    }
  };
  
  const handleProfilePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.addEventListener('load', () => {
            setImageToCrop(reader.result as string);
        });
        reader.readAsDataURL(file);
        e.target.value = ''; // Allow re-selecting the same file
    }
  };

  const handleCameraCapture = (imageSrc: string) => {
    setImageToCrop(imageSrc);
    setIsCameraOpen(false);
  };

  const handleCropSave = (croppedImage: string) => {
    setFormData(prev => {
        const newData = { ...prev, profilePictureUrl: croppedImage };
        setHasUnsavedChanges(true);
        return newData;
    });
    setImageToCrop(null);
  };
    
  const handleCropCancel = () => {
      setImageToCrop(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    
    setIsSaving(true);
    // Trim whitespace from critical fields to prevent login issues
    const finalUserData: User = {
        id: targetUser?.id || '',
        ...formData,
        role: formData.role!,
        name: formData.name!.trim(),
        username: formData.username!.trim(),
        email: formData.email!.trim(),
        admissionNumber: formData.admissionNumber?.trim(),
    };
    
    try {
        await onSave(finalUserData, formData.newPassword);
        setHasUnsavedChanges(false);
        setIsSaved(true);
        setTimeout(() => {
            setIsSaved(false);
            if (mode === 'create') {
                const reset = getInitialFormState();
                setFormData(reset);
                initialDataRef.current = reset;
            }
            onCancel();
        }, 1500);
    } catch (error) {
        console.error("Failed to save user:", error);
        alert("Failed to save user. Please ensure your browser allows data storage.");
    } finally {
        setIsSaving(false);
    }
  };

  const departments = ['ICT', 'Catering', 'Fashion Design', 'Electrical', 'Building'];
  const placeholder_icon_svg = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2394a3b8'%3E%3Cpath d='M24 20.993V24H0v-2.993A2 2 0 002 19h20a2 2 0 002 1.993zM16.003 9.993a4 4 0 10-8 0 4 4 0 008 0zM12 0C9.79 0 8 1.79 8 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4z'/%3E%3C/svg%3E`;

  const inputClasses = (name: keyof typeof formData | 'newPassword' | 'confirmPassword' | 'email') =>
    `mt-1 block w-full rounded-md border-slate-300 shadow-sm sm:text-sm dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400 ${themeConfig.primaryBorderFocus} ${themeConfig.primaryRing} disabled:bg-slate-100 dark:disabled:bg-slate-600 disabled:cursor-not-allowed ${formErrors[name] ? 'border-red-500 ring-red-500' : ''}`;
  
  const formTitle = mode === 'create' ? "Create New User" : (isSelfEdit ? "My Profile" : `Editing ${targetUser?.name}`);
  const formSubtitle = mode === 'create' ? "Fill in the details to add a new user." : "Update the details below.";
  const canEditSensitiveFields = loggedInUser.role === 'superadmin';

  const getPasswordStrength = (password: string) => {
      const criteria = [
          { label: "At least 8 characters", feedback: "too short (8+)", met: password.length >= 8 },
          { label: "Contains a number", feedback: "missing numbers", met: /\d/.test(password) },
          { label: "Contains uppercase letter", feedback: "missing uppercase letters", met: /[A-Z]/.test(password) },
          { label: "Contains lowercase letter", feedback: "missing uppercase letters", met: /[a-z]/.test(password) },
          { label: "Contains special character", feedback: "missing special characters", met: /[^A-Za-z0-9]/.test(password) },
      ];
      const metCount = criteria.filter(c => c.met).length;
      return { criteria, metCount, total: criteria.length };
  };
  
  const passwordStrength = formData.newPassword ? getPasswordStrength(formData.newPassword) : null;
  const missingFeedback = passwordStrength ? passwordStrength.criteria.filter(c => !c.met).map(c => c.feedback) : [];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
        {isCameraOpen && <CameraCapture onCancel={() => setIsCameraOpen(false)} onConfirm={handleCameraCapture} themeConfig={themeConfig} />}
        {imageToCrop && (
            <ImageCropperModal
                imageSrc={imageToCrop}
                onSave={handleCropSave}
                onCancel={handleCropCancel}
                themeConfig={themeConfig}
            />
        )}
        <Card id="profile-form">
            <CardHeader>
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">{formTitle}</h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1">{formSubtitle}</p>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start pb-6 border-b border-slate-200 dark:border-slate-700">
                        <div className="md:col-span-1 flex flex-col items-center space-y-2">
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Profile Picture</label>
                            <div className="relative group">
                                <div className="w-40 h-40 rounded-full overflow-hidden border-4 border-slate-200 dark:border-slate-600 bg-slate-100 dark:bg-slate-700 shadow-sm">
                                  <img src={formData.profilePictureUrl || placeholder_icon_svg} alt="Profile Preview" className="w-full h-full object-cover" />
                                </div>
                                <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 flex gap-3 bg-white dark:bg-slate-800 p-1 rounded-full shadow-md border border-slate-100 dark:border-slate-700">
                                     {/* Upload Button */}
                                    <label htmlFor="profilePicture" title="Upload Image" className={`${themeConfig.primaryBg} p-2 rounded-full cursor-pointer ${themeConfig.primaryBgHover} text-white shadow-sm transition-transform hover:scale-110 ring-2 ring-white dark:ring-slate-800`}>
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
                                        </svg>
                                        <input id="profilePicture" name="profilePicture" type="file" accept="image/*" className="sr-only" onChange={handleProfilePictureChange} />
                                    </label>
                                    {/* Camera Button */}
                                    <button type="button" onClick={() => setIsCameraOpen(true)} title="Take Photo" className={`${themeConfig.primaryBg} p-2 rounded-full cursor-pointer ${themeConfig.primaryBgHover} text-white shadow-sm transition-transform hover:scale-110 ring-2 ring-white dark:ring-slate-800`}>
                                        <CameraIcon className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Use camera or upload image</p>
                        </div>
                        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="sm:col-span-2">
                                <label htmlFor="name" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Full Name</label>
                                <input type="text" name="name" id="name" value={formData.name || ''} onChange={handleChange} required className={inputClasses('name')} />
                                {formErrors.name && <p className="mt-1 text-sm text-red-600">{formErrors.name}</p>}
                            </div>
                            <div>
                                <label htmlFor="username" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Username</label>
                                <input type="text" name="username" id="username" value={formData.username || ''} onChange={handleChange} required className={inputClasses('username')} disabled={mode === 'edit'} />
                                {formErrors.username && <p className="mt-1 text-sm text-red-600">{formErrors.username}</p>}
                            </div>
                             <div>
                                <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Email Address</label>
                                <input type="email" name="email" id="email" value={formData.email || ''} onChange={handleChange} required className={inputClasses('email')} />
                                {formErrors.email && <p className="mt-1 text-sm text-red-600">{formErrors.email}</p>}
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="role" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Role</label>
                                <select name="role" id="role" value={formData.role} onChange={handleChange} required className={inputClasses('role')} disabled={!canEditSensitiveFields}>
                                    <option value="trainee">Trainee</option>
                                    <option value="verifier">Verifier</option>
                                    {loggedInUser.role === 'superadmin' && <option value="superadmin">Super Admin</option>}
                                </select>
                            </div>
                        </div>
                    </div>

                    {formData.role === 'trainee' && (
                        <>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label htmlFor="admissionNumber" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Admission Number</label>
                                <input type="text" name="admissionNumber" id="admissionNumber" value={formData.admissionNumber || ''} onChange={handleChange} required className={inputClasses('admissionNumber')} disabled={mode==='edit'}/>
                                {formErrors.admissionNumber && <p className="mt-1 text-sm text-red-600">{formErrors.admissionNumber}</p>}
                            </div>
                            <div>
                                <label htmlFor="department" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Department</label>
                                <select name="department" id="department" value={formData.department} onChange={handleChange} required className={inputClasses('department')}>
                                    {departments.map(dep => <option key={dep} value={dep}>{dep}</option>)}
                                </select>
                            </div>
                         </div>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label htmlFor="session" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Session</label>
                                <input type="text" name="session" id="session" value={formData.session || ''} onChange={handleChange} placeholder="e.g., 2024/2025" required className={inputClasses('session')} />
                            </div>
                             <div>
                                <label htmlFor="dateOfBirth" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Date of Birth</label>
                                <input type="date" name="dateOfBirth" id="dateOfBirth" value={formData.dateOfBirth || ''} onChange={handleChange} required className={inputClasses('dateOfBirth')} />
                            </div>
                         </div>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                             <div>
                                <label htmlFor="gender" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Gender</label>
                                <select name="gender" id="gender" value={formData.gender || 'Male'} onChange={handleChange} required className={inputClasses('gender')}>
                                    <option>Male</option>
                                    <option>Female</option>
                                    <option>Other</option>
                                </select>
                            </div>
                             <div>
                                <label htmlFor="phoneNumber" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Phone Number</label>
                                <input type="tel" name="phoneNumber" id="phoneNumber" value={formData.phoneNumber || ''} onChange={handleChange} required className={inputClasses('phoneNumber')} />
                            </div>
                         </div>
                          <div>
                            <label htmlFor="contactAddress" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Contact Address</label>
                            <input type="text" name="contactAddress" id="contactAddress" value={formData.contactAddress || ''} onChange={handleChange} required className={inputClasses('contactAddress')} />
                         </div>
                         <div>
                            <label htmlFor="priorExperience" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Prior Learning Experience</label>
                            <textarea name="priorExperience" id="priorExperience" value={formData.priorExperience || ''} onChange={handleChange} rows={3} placeholder="Describe any relevant skills or experience..." required className={inputClasses('priorExperience')}></textarea>
                        </div>
                        </>
                    )}

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                        <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">Change Password</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                             <div>
                                <label htmlFor="newPassword" className="block text-sm font-medium text-slate-700 dark:text-slate-300">{mode === 'create' ? 'Password' : 'New Password'}</label>
                                <div className="relative">
                                    <input 
                                        type={showNewPassword ? "text" : "password"} 
                                        name="newPassword" 
                                        id="newPassword" 
                                        value={formData.newPassword || ''} 
                                        onChange={handleChange} 
                                        className={inputClasses('newPassword') + " pr-10"} 
                                        placeholder={mode === 'edit' ? 'Leave blank to keep current password' : ''} 
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3 mt-1 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 focus:outline-none"
                                        tabIndex={-1}
                                    >
                                        {showNewPassword ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                                    </button>
                                </div>
                                {formErrors.newPassword && <p className="mt-1 text-sm text-red-600">{formErrors.newPassword}</p>}
                                {formData.newPassword && (
                                    <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Password Strength</span>
                                            <span className={`text-xs font-bold ${
                                                (passwordStrength?.metCount ?? 0) <= 2 ? 'text-red-500' : 
                                                (passwordStrength?.metCount ?? 0) <= 4 ? 'text-yellow-500' : 'text-green-500'
                                            }`}>
                                                {(passwordStrength?.metCount ?? 0) <= 2 ? 'Weak' : 
                                                 (passwordStrength?.metCount ?? 0) <= 4 ? 'Medium' : 'Strong'}
                                            </span>
                                        </div>
                                        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 mb-2">
                                            <div 
                                                className={`h-1.5 rounded-full transition-all duration-300 ${
                                                    (passwordStrength?.metCount ?? 0) <= 2 ? 'bg-red-500' : 
                                                    (passwordStrength?.metCount ?? 0) <= 4 ? 'bg-yellow-500' : 'bg-green-500'
                                                }`}
                                                style={{ width: `${((passwordStrength?.metCount ?? 0) / (passwordStrength?.total ?? 5)) * 100}%` }}
                                            ></div>
                                        </div>
                                        
                                        {(passwordStrength?.metCount ?? 0) < 5 && (
                                            <div className="text-xs text-red-500 dark:text-red-400 mb-2 font-medium">
                                                <span className="font-semibold">Weakness:</span> {missingFeedback.join(', ')}
                                            </div>
                                        )}

                                        <ul className="space-y-1">
                                            {passwordStrength?.criteria.map((c, i) => (
                                                <li key={i} className={`text-xs flex items-center gap-1.5 ${c.met ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'}`}>
                                                    {c.met ? <CheckIcon className="w-3 h-3" /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 mx-0.5"></div>}
                                                    {c.label}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                            <div>
                                <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700 dark:text-slate-300">{mode === 'create' ? 'Confirm Password' : 'Confirm New Password'}</label>
                                <div className="relative">
                                    <input 
                                        type={showConfirmPassword ? "text" : "password"} 
                                        name="confirmPassword" 
                                        id="confirmPassword" 
                                        value={formData.confirmPassword || ''} 
                                        onChange={handleChange} 
                                        className={inputClasses('confirmPassword') + " pr-10"} 
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3 mt-1 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 focus:outline-none"
                                        tabIndex={-1}
                                    >
                                        {showConfirmPassword ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                                    </button>
                                </div>
                                {formErrors.confirmPassword && <p className="mt-1 text-sm text-red-600">{formErrors.confirmPassword}</p>}
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex justify-end items-center gap-4 pt-4">
                        {(mode === 'edit' || (mode === 'create' && ['superadmin', 'verifier'].includes(loggedInUser.role))) && (
                            <button type="button" onClick={onCancel} disabled={isSaving} className="rounded-md bg-white dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-600 dark:hover:bg-slate-600 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
                                Cancel
                            </button>
                        )}
                        <button type="submit" disabled={isSaving} className={`inline-flex justify-center rounded-md border border-transparent ${themeConfig.primaryBg} py-2 px-4 text-sm font-medium text-white shadow-sm ${themeConfig.primaryBgHover} focus:outline-none focus:ring-2 ${themeConfig.primaryRing} focus:ring-offset-2 disabled:bg-slate-400 disabled:cursor-not-allowed`}>
                            {isSaving ? 'Saving...' : (mode === 'create' 
                                ? (isSaved ? 'User Created!' : 'Create User') 
                                : (isSaved ? 'Profile Updated!' : 'Update Profile'))}
                        </button>
                    </div>
                </form>
            </CardContent>
        </Card>
    </div>
  );
};

export default ProfileForm;
