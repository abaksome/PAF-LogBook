import React, {useState} from 'react';
import { Theme, User } from '../types';
import { Card, CardContent, CardHeader } from './Card';
import { availableThemes, getThemeConfig, ThemeConfig } from '../utils/theme';
import { CheckIcon, PencilIcon } from './icons';

const ConfirmationDialog: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmButtonText?: string;
    confirmButtonColor?: string;
}> = ({ isOpen, onClose, onConfirm, title, message, confirmButtonText = 'Confirm', confirmButtonColor = 'bg-red-600 hover:bg-red-700' }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4" aria-modal="true" role="dialog">
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-md">
                <div className="p-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{message}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 px-6 py-3 flex justify-end items-center gap-3 rounded-b-lg">
                    <button 
                        type="button" 
                        onClick={onClose} 
                        className="rounded-md bg-white dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-600 dark:hover:bg-slate-600 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
                        Cancel
                    </button>
                    <button 
                        type="button" 
                        onClick={onConfirm}
                        className={`inline-flex justify-center rounded-md border border-transparent px-4 py-2 text-sm font-medium text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-slate-800 ${confirmButtonColor} focus:ring-red-500`}>
                        {confirmButtonText}
                    </button>
                </div>
            </div>
        </div>
    );
};

interface SettingsProps {
  currentTheme: Theme;
  setTheme: (theme: Theme) => void;
  isDarkMode: boolean;
  setIsDarkMode: (isDark: boolean) => void;
  themeConfig: ThemeConfig;
  users: User[];
  loggedInUser: User;
  onAddNewUser: () => void;
  onEditUser: (userId: string) => void;
  onDeleteUser: (userId: string) => Promise<void> | void;
  onBulkAddUsers: (users: Omit<User, 'id'>[]) => Promise<void> | void;
}

const UserManagement: React.FC<Omit<SettingsProps, 'currentTheme' | 'setTheme' | 'isDarkMode' | 'setIsDarkMode' | 'themeConfig'>> = ({ users, loggedInUser, onAddNewUser, onEditUser, onDeleteUser, onBulkAddUsers }) => {
    const [bulkData, setBulkData] = useState('');
    const [isBulkImportVisible, setIsBulkImportVisible] = useState(false);
    const [userToDelete, setUserToDelete] = useState<User | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const handleDownloadTemplate = () => {
        const header = "name,username,password,email,role,admissionNumber,department,session\n";
        const exampleVerifier = '"John Doe (Verifier Example)","johndoe","password123","johndoe@example.com","verifier",,,\n';
        const exampleTrainee = '"Jane Smith (Trainee Example)","janesmith","password456","jane.smith@example.com","trainee","B001","ICT","2024/2025"';
        const csvContent = header + exampleVerifier + exampleTrainee;

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', 'user_upload_template.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleBulkImport = async () => {
        if (!bulkData.trim()) {
            alert("Bulk data cannot be empty.");
            return;
        }

        const lines = bulkData.trim().split('\n');
        // Skip header if present
        const dataLines = lines[0].toLowerCase().includes('name,username,password,email,role') ? lines.slice(1) : lines;

        const newUsers: Omit<User, 'id'>[] = [];
        const errors: string[] = [];
        
        const existingUsernames = new Set(users.map(u => u.username));

        dataLines.forEach((line, index) => {
            if (!line.trim()) return; // Skip empty lines
            
            // Simple CSV parsing (doesn't handle commas in quotes perfect but good enough for this example)
            const [name, username, password, email, role, admissionNumber, department, session] = line.split(',').map(item => item.trim().replace(/^"|"$/g, ''));
            
            if (!name || !username || !password || !email || !role) {
                errors.push(`Line ${index + 1}: Missing required fields (name, username, password, email, role).`);
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                errors.push(`Line ${index + 1}: Invalid email format for "${email}".`);
                return;
            }
            if (role !== 'trainee' && role !== 'verifier') {
                errors.push(`Line ${index + 1}: Invalid role "${role}". Must be 'trainee' or 'verifier'.`);
                return;
            }
            if (existingUsernames.has(username)) {
                errors.push(`Line ${index + 1}: Username "${username}" already exists.`);
                return;
            }
            if (role === 'trainee' && !admissionNumber) {
                errors.push(`Line ${index + 1}: Admission number is required for trainees.`);
                return;
            }

            const newUser: Omit<User, 'id'> = {
                name,
                username,
                password,
                email,
                role: role as 'trainee' | 'verifier',
                admissionNumber: role === 'trainee' ? admissionNumber : undefined,
                department: role === 'trainee' ? department : undefined,
                session: role === 'trainee' ? session : undefined,
            };
            newUsers.push(newUser);
        });

        if (errors.length > 0) {
            alert(`Errors found:\n${errors.join('\n')}`);
        } else {
            setIsProcessing(true);
            try {
                await onBulkAddUsers(newUsers);
                setBulkData('');
                setIsBulkImportVisible(false);
                alert(`${newUsers.length} users imported successfully!`);
            } catch (error) {
                console.error(error);
                alert("Failed to import users.");
            } finally {
                setIsProcessing(false);
            }
        }
    };
    
    const handleConfirmDelete = async () => {
        if (userToDelete) {
            setIsProcessing(true);
            try {
                await onDeleteUser(userToDelete.id);
                setUserToDelete(null);
            } catch(error) {
                console.error(error);
                alert("Failed to delete user.");
            } finally {
                setIsProcessing(false);
            }
        }
    };

    return (
        <div className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-700">
            {userToDelete && (
                <ConfirmationDialog
                    isOpen={!!userToDelete}
                    onClose={() => setUserToDelete(null)}
                    onConfirm={handleConfirmDelete}
                    title="Delete User"
                    message={`Are you sure you want to delete this user (${userToDelete.name})? This action cannot be undone.`}
                    confirmButtonText={isProcessing ? "Deleting..." : "Delete"}
                />
            )}
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">User Management</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Add, edit, or remove users from the system.</p>
                </div>
                <div className="flex gap-2">
                     <button onClick={onAddNewUser} className="rounded-md bg-slate-800 dark:bg-slate-200 px-3 py-1.5 text-sm font-medium text-white dark:text-slate-800 shadow-sm hover:bg-slate-700 dark:hover:bg-slate-300">
                        Add New User
                    </button>
                    {loggedInUser.role === 'superadmin' && (
                        <button onClick={() => setIsBulkImportVisible(v => !v)} className="rounded-md bg-white dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-600 dark:hover:bg-slate-600 px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
                            {isBulkImportVisible ? 'Close Import' : 'Bulk Import'}
                        </button>
                    )}
                </div>
            </div>
            {isBulkImportVisible && loggedInUser.role === 'superadmin' && (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex justify-between items-center">
                        <h4 className="font-semibold text-slate-700 dark:text-slate-300">Bulk Import Users</h4>
                        <button onClick={handleDownloadTemplate} className="rounded-md bg-white dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-600 dark:hover:bg-slate-600 px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
                            Download Template
                        </button>
                    </div>
                    <textarea 
                        value={bulkData}
                        onChange={(e) => setBulkData(e.target.value)}
                        rows={6}
                        className="mt-1 block w-full rounded-md border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white shadow-sm sm:text-sm focus:border-purple-500 focus:ring-purple-500"
                        placeholder="Paste user data from CSV file here, one user per line."
                    />
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        <strong>Instructions:</strong> Download the template, fill it with user data, then copy and paste the entire content (including the header) into the text area above.
                        <br/>
                        <strong>Format:</strong> `name,username,password,email,role,admissionNumber,department,session`
                        <br/>
                        Role must be 'trainee' or 'verifier'. Fields after role are required for trainees only.
                    </p>
                    <button onClick={handleBulkImport} disabled={isProcessing} className="rounded-md bg-purple-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-purple-700 disabled:bg-slate-400">
                        {isProcessing ? 'Importing...' : 'Import Users'}
                    </button>
                </div>
            )}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                    <thead className="bg-slate-50 dark:bg-slate-900/50">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Name</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Username</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Role</th>
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-transparent divide-y divide-slate-200 dark:divide-slate-700">
                        {users.map(user => {
                           return (
                                <tr key={user.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900 dark:text-slate-100">{user.name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">{user.username}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400 capitalize">{user.role}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                        <>
                                        <button onClick={() => onEditUser(user.id)} className="text-purple-600 hover:text-purple-900 dark:text-purple-400 dark:hover:text-purple-300">Edit</button>
                                        <button onClick={() => setUserToDelete(user)} disabled={user.id === loggedInUser.id} className="text-red-600 hover:text-red-900 dark:text-red-500 dark:hover:text-red-400 disabled:text-slate-400 disabled:cursor-not-allowed">Delete</button>
                                        </>
                                    </td>
                                </tr>
                           )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

const Settings: React.FC<SettingsProps> = (props) => {
  const { currentTheme, setTheme, isDarkMode, setIsDarkMode, themeConfig, loggedInUser } = props;
  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Settings</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Customize your application experience.</p>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 pb-6">
            <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">Appearance</h3>
            <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700">
                <div>
                <p className="font-medium text-slate-800 dark:text-slate-200">Dark Mode</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Reduce glare and improve readability in low light.</p>
                </div>
                <button
                    onClick={() => setIsDarkMode(!isDarkMode)}
                    role="switch"
                    aria-checked={isDarkMode}
                    className={`${
                        isDarkMode ? themeConfig.primaryBg : 'bg-slate-300 dark:bg-slate-600'
                    } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 ${themeConfig.primaryRing} focus:ring-offset-2 dark:focus:ring-offset-slate-800`}
                >
                <span
                    aria-hidden="true"
                    className={`${
                    isDarkMode ? 'translate-x-5' : 'translate-x-0'
                    } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                />
                </button>
            </div>
        </div>
        <div className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">Theme</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">Choose a color theme for the application.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                {availableThemes.map(theme => {
                    const themeConfig = getThemeConfig(theme);
                    const isSelected = currentTheme === theme;
                    return (
                        <button 
                            key={theme}
                            onClick={() => setTheme(theme)}
                            className={`flex flex-col items-center justify-center space-y-2 p-4 rounded-lg border-2 transition-all duration-200 ${isSelected ? `${themeConfig.primaryBorder} ring-2 ${themeConfig.ring}` : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'}`}
                            aria-pressed={isSelected}
                        >
                           <div className={`w-10 h-10 rounded-full ${themeConfig.primaryBg} flex items-center justify-center`}>
                               {isSelected && <CheckIcon className="w-6 h-6 text-white" />}
                           </div>
                           <span className="text-sm font-medium text-slate-700 dark:text-slate-300 capitalize">{theme}</span>
                        </button>
                    )
                })}
            </div>
        </div>
        {loggedInUser.role === 'superadmin' && <UserManagement {...props} />}
      </CardContent>
    </Card>
  );
};

export default Settings;