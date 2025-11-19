
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { User, ActivityLog, Attendance, ActivityStatus } from '../types';
import { Card, CardContent, CardHeader } from './Card';
import { CheckIcon, ArrowUturnLeftIcon, ArrowDownTrayIcon, PencilIcon, ChevronUpIcon, ChevronDownIcon, PrinterIcon } from './icons';
import { ThemeConfig } from '../utils/theme';

interface VerifierDashboardProps {
  users: User[];
  activities: ActivityLog[];
  attendance: Attendance[];
  updateActivityStatus: (activityId: string, status: ActivityStatus, comment: string) => Promise<void> | void;
  bulkUpdateActivityStatus: (activityIds: string[], status: ActivityStatus) => Promise<void> | void;
  markAttendance: (userId: string, date: string, type: 'trainee' | 'trainer') => Promise<void> | void;
  onEditUser: (userId: string) => void;
  themeConfig: ThemeConfig;
}

const placeholder_icon_svg = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2394a3b8'%3E%3Cpath d='M24 20.993V24H0v-2.993A2 2 0 002 19h20a2 2 0 002 1.993zM16.003 9.993a4 4 0 10-8 0 4 4 0 008 0zM12 0C9.79 0 8 1.79 8 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4z'/%3E%3C/svg%3E`;

const generateTraineeReport = (trainee: User, activities: ActivityLog[], attendance: Attendance[]) => {
    const approvedCount = activities.filter(act => act.status === 'approved').length;
    const pendingCount = activities.filter(act => act.status === 'pending').length;
    const repeatCount = activities.filter(act => act.status === 'repeat').length;

    const uniqueSkills = new Set(
        activities
            .filter(a => a.status === 'approved')
            .flatMap(a => a.skillsAcquired || [])
    );
    const skillsCount = uniqueSkills.size;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
        alert('Please allow popups to print the report.');
        return;
    }

    const statsHtml = `
        <div class="stats-container">
            <div class="stat-box">
                <div class="stat-value text-green">${approvedCount}</div>
                <div class="stat-label">Approved</div>
            </div>
            <div class="stat-box">
                <div class="stat-value text-yellow">${pendingCount}</div>
                <div class="stat-label">Pending</div>
            </div>
            <div class="stat-box">
                <div class="stat-value text-red">${repeatCount}</div>
                <div class="stat-label">Repeat</div>
            </div>
            <div class="stat-box">
                <div class="stat-value">${skillsCount}</div>
                <div class="stat-label">Skills Acquired</div>
            </div>
        </div>
    `;

    const activitiesHtml = activities.length > 0 ? `
        <table class="table">
            <thead>
                <tr>
                    <th style="width: 15%">Date</th>
                    <th style="width: 15%">Location</th>
                    <th style="width: 30%">Description</th>
                    <th style="width: 15%">Skills</th>
                    <th style="width: 10%">Duration</th>
                    <th style="width: 15%">Status</th>
                </tr>
            </thead>
            <tbody>
                ${activities.map(act => `
                    <tr>
                        <td>${new Date(act.date).toLocaleDateString()}</td>
                        <td>${act.place}</td>
                        <td>${act.description}</td>
                        <td>${(act.skillsAcquired || []).join(', ')}</td>
                        <td>${act.durationHours} hrs</td>
                        <td><span class="badge badge-${act.status}">${act.status}</span></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    ` : '<p>No activities logged.</p>';

    const attendanceHtml = attendance.length > 0 ? `
        <table class="table">
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Trainee Signed</th>
                    <th>Trainer Signed</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                ${attendance.map(att => `
                    <tr>
                        <td>${new Date(att.date).toLocaleDateString()}</td>
                        <td>${att.traineeSigned ? 'Yes' : 'No'}</td>
                        <td>${att.trainerSigned ? 'Yes' : 'No'}</td>
                         <td>${att.traineeSigned ? '<span class="text-green">Present</span>' : '<span class="text-red">Absent</span>'}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    ` : '<p>No attendance records.</p>';

    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Report: ${trainee.name}</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333; padding: 40px; max-width: 1000px; margin: 0 auto; }
                .header { display: flex; justify-content: space-between; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 30px; }
                .logo-text { font-size: 24px; font-weight: bold; color: #4f46e5; }
                .report-title { font-size: 18px; color: #666; text-align: right; }
                .section { margin-bottom: 40px; }
                .section-title { font-size: 18px; font-weight: bold; color: #1e293b; margin-bottom: 15px; border-bottom: 1px solid #eee; padding-bottom: 5px; }
                .profile-container { display: flex; gap: 30px; align-items: flex-start; }
                .profile-img { width: 120px; height: 120px; border-radius: 10px; object-fit: cover; border: 4px solid #f1f5f9; }
                .bio-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; font-size: 14px; width: 100%; }
                .bio-item { display: flex; }
                .label { font-weight: 600; color: #64748b; width: 130px; flex-shrink: 0; }
                .value { color: #1e293b; }
                .full-width { grid-column: span 2; }
                .stats-container { display: flex; gap: 20px; margin-bottom: 20px; }
                .stat-box { border: 1px solid #eee; border-radius: 8px; padding: 15px; flex: 1; text-align: center; background: #f8fafc; }
                .stat-value { font-size: 24px; font-weight: bold; }
                .stat-label { font-size: 12px; color: #666; text-transform: uppercase; letter-spacing: 1px; margin-top: 5px; }
                .text-green { color: #16a34a; }
                .text-yellow { color: #ca8a04; }
                .text-red { color: #dc2626; }
                .table { width: 100%; border-collapse: collapse; font-size: 13px; }
                .table th { text-align: left; background: #f8fafc; padding: 12px; border-bottom: 2px solid #e2e8f0; font-weight: 600; color: #475569; }
                .table td { padding: 12px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
                .badge { padding: 4px 10px; border-radius: 9999px; font-size: 11px; font-weight: 600; text-transform: uppercase; }
                .badge-approved { background: #dcfce7; color: #166534; }
                .badge-pending { background: #fef9c3; color: #854d0e; }
                .badge-repeat { background: #fee2e2; color: #991b1b; }
                @media print {
                    body { padding: 20px; }
                    .no-print { display: none; }
                    button { display: none; }
                    .page-break { page-break-before: always; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                <div class="logo-text">PAF Youth Centre LogBook</div>
                <div class="report-title">
                    <div>Trainee Progress Report</div>
                    <div style="font-size: 14px; margin-top: 5px;">Generated on: ${new Date().toLocaleDateString()}</div>
                </div>
            </div>

            <div class="section">
                <div class="section-title">Trainee Profile</div>
                <div class="profile-container">
                    <img src="${trainee.profilePictureUrl || placeholder_icon_svg}" class="profile-img" alt="Profile Picture" />
                    <div class="bio-grid">
                        <div class="bio-item"><span class="label">Name:</span> <span class="value">${trainee.name}</span></div>
                        <div class="bio-item"><span class="label">Admission No:</span> <span class="value">${trainee.admissionNumber || 'N/A'}</span></div>
                        <div class="bio-item"><span class="label">Department:</span> <span class="value">${trainee.department || 'N/A'}</span></div>
                        <div class="bio-item"><span class="label">Session:</span> <span class="value">${trainee.session || 'N/A'}</span></div>
                        <div class="bio-item"><span class="label">Position:</span> <span class="value">${trainee.position || 'N/A'}</span></div>
                        <div class="bio-item"><span class="label">Gender:</span> <span class="value">${trainee.gender || 'N/A'}</span></div>
                        <div class="bio-item"><span class="label">Date of Birth:</span> <span class="value">${trainee.dateOfBirth ? new Date(trainee.dateOfBirth).toLocaleDateString() : 'N/A'}</span></div>
                        <div class="bio-item"><span class="label">Contact:</span> <span class="value">${trainee.phoneNumber || 'N/A'}</span></div>
                        <div class="bio-item full-width"><span class="label">Email:</span> <span class="value">${trainee.email || 'N/A'}</span></div>
                        <div class="bio-item full-width"><span class="label">Address:</span> <span class="value">${trainee.contactAddress || 'N/A'}</span></div>
                        <div class="bio-item full-width"><span class="label">Prior Experience:</span> <span class="value">${trainee.priorExperience || 'N/A'}</span></div>
                    </div>
                </div>
            </div>

            <div class="section">
                <div class="section-title">Activity Summary</div>
                ${statsHtml}
            </div>

            <div class="section">
                <div class="section-title">Activity Log</div>
                ${activitiesHtml}
            </div>

            <div class="section">
                <div class="section-title">Attendance Record</div>
                ${attendanceHtml}
            </div>

            <script>
                window.onload = function() { window.print(); }
            </script>
        </body>
        </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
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

const TraineeDetails: React.FC<{ 
    trainee: User, 
    activities: ActivityLog[], 
    attendance: Attendance[],
    onUpdateStatus: (activityId: string, status: ActivityStatus, comment: string) => Promise<void> | void;
    onBulkUpdateStatus: (activityIds: string[], status: ActivityStatus) => Promise<void> | void; 
    onMarkAttendance: (userId: string, date: string, type: 'trainer') => Promise<void> | void;
    onEditUser: (userId: string) => void;
    themeConfig: ThemeConfig;
}> = ({ trainee, activities, attendance, onUpdateStatus, onBulkUpdateStatus, onMarkAttendance, onEditUser, themeConfig }) => {
    
    const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
    const [activityComments, setActivityComments] = useState<Record<string, string>>({});
    const [processingIds, setProcessingIds] = useState<string[]>([]);
    const [isBulkProcessing, setIsBulkProcessing] = useState(false);
    const [isMarkingAttendance, setIsMarkingAttendance] = useState(false);
    
    useEffect(() => {
        const initialComments = activities.reduce((acc, act) => {
            acc[act.id] = act.trainerComment || '';
            return acc;
        }, {} as Record<string, string>);
        setActivityComments(initialComments);
    }, [activities]);

    const handleCommentChange = (activityId: string, value: string) => {
        setActivityComments(prev => ({...prev, [activityId]: value}));
    };
    
    const statusColor = {
        pending: 'border-yellow-500',
        approved: 'border-green-500',
        repeat: 'border-red-500',
    };
    const statusBg = {
        pending: 'bg-yellow-50 dark:bg-yellow-500/10',
        approved: 'bg-green-50 dark:bg-green-500/10',
        repeat: 'bg-red-50 dark:bg-red-500/10',
    };
     const statusBadgeBg = {
        pending: 'bg-yellow-100 dark:bg-yellow-500/20',
        approved: 'bg-green-100 dark:bg-green-500/20',
        repeat: 'bg-red-100 dark:bg-red-500/20',
    };
    const statusBadgeText = {
        pending: 'text-yellow-800 dark:text-yellow-300',
        approved: 'text-green-800 dark:text-green-300',
        repeat: 'text-red-800 dark:text-red-300',
    };
    const selectedBg = `${themeConfig.lightBgSelected} dark:bg-slate-700 ${themeConfig.primaryBorder} dark:border-slate-600`;

    const handleSelectionChange = (activityId: string) => {
        setSelectedActivities(prev => 
            prev.includes(activityId) 
            ? prev.filter(id => id !== activityId) 
            : [...prev, activityId]
        );
    };

    const pendingActivityIds = activities.filter(a => a.status === 'pending').map(a => a.id);
    const allPendingSelected = pendingActivityIds.length > 0 && pendingActivityIds.every(id => selectedActivities.includes(id));
    const selectedPendingCount = selectedActivities.filter(id => 
        activities.find(a => a.id === id)?.status === 'pending'
    ).length;

    const handleSelectAll = () => {
        if (allPendingSelected) {
            setSelectedActivities(prev => prev.filter(id => !pendingActivityIds.includes(id)));
        } else {
            setSelectedActivities(prev => [...new Set([...prev, ...pendingActivityIds])]);
        }
    };

    const handleBulkApprove = async () => {
        setIsBulkProcessing(true);
        await onBulkUpdateStatus(selectedActivities, 'approved');
        setIsBulkProcessing(false);
        setSelectedActivities([]);
    };

    const handleApproveAllPending = async () => {
        if (pendingActivityIds.length === 0) return;
        setIsBulkProcessing(true);
        await onBulkUpdateStatus(pendingActivityIds, 'approved');
        setIsBulkProcessing(false);
        setSelectedActivities([]);
    };

    const handleBulkRepeat = async () => {
        setIsBulkProcessing(true);
        await onBulkUpdateStatus(selectedActivities, 'repeat');
        setIsBulkProcessing(false);
        setSelectedActivities([]);
    };

    const handleUpdateStatus = async (activityId: string, status: ActivityStatus, comment: string) => {
        setProcessingIds(prev => [...prev, activityId]);
        await onUpdateStatus(activityId, status, comment);
        setProcessingIds(prev => prev.filter(id => id !== activityId));
    };

    const handleMarkTrainerAttendance = async (userId: string, date: string) => {
        setIsMarkingAttendance(true);
        await onMarkAttendance(userId, date, 'trainer');
        setIsMarkingAttendance(false);
    };

    const handleDownloadSummary = () => {
        let summaryContent = `Activity Summary for ${trainee.name}\n`;
        if(trainee.admissionNumber) summaryContent += `Admission No: ${trainee.admissionNumber}\n`;
        if(trainee.department) summaryContent += `Department: ${trainee.department}\n`;
        if (trainee.position) summaryContent += `Position: ${trainee.position}\n`;
        if (trainee.session) summaryContent += `Session: ${trainee.session}\n`;
        if (trainee.priorExperience) summaryContent += `Prior Experience: ${trainee.priorExperience}\n`;
        summaryContent += `========================================\n\n`;
    
        activities.forEach(act => {
            summaryContent += `Date: ${new Date(act.date).toLocaleDateString()}\n`;
            summaryContent += `Location: ${act.place}\n`;
            if (act.durationHours) summaryContent += `Duration: ${act.durationHours} hours\n`;
            summaryContent += `Status: ${act.status.charAt(0).toUpperCase() + act.status.slice(1)}\n`;
            summaryContent += `Description:\n${act.description}\n\n`;
            if (act.skillsAcquired && act.skillsAcquired.length > 0) {
                summaryContent += `Skills Acquired: ${act.skillsAcquired.join(', ')}\n\n`;
            }
            summaryContent += `Trainer's Comment:\n${act.trainerComment.replace(/<[^>]*>?/gm, '') || 'N/A'}\n`;
            summaryContent += `----------------------------------------\n\n`;
        });
    
        const blob = new Blob([summaryContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${trainee.name.replace(/\s+/g, '_')}_activity_summary.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };
    
    const approvedCount = activities.filter(act => act.status === 'approved').length;
    const pendingCount = activities.filter(act => act.status === 'pending').length;
    const repeatCount = activities.filter(act => act.status === 'repeat').length;

    // Calculate unique skills from approved activities for detailed view
    const uniqueSkills = new Set(
        activities
            .filter(a => a.status === 'approved')
            .flatMap(a => a.skillsAcquired || [])
    );
    const skillsCount = uniqueSkills.size;

    const handlePrintReport = () => {
        generateTraineeReport(trainee, activities, attendance);
    };

    const today = new Date().toISOString().split('T')[0];
    const todayRecord = attendance.find(a => a.date === today);
    
    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                        <div className="flex items-center gap-4">
                            <img src={trainee.profilePictureUrl || placeholder_icon_svg} alt={trainee.name} className="w-20 h-20 rounded-full object-cover bg-slate-200 dark:bg-slate-700 border-4 border-white dark:border-slate-800 shadow-sm" />
                            <div>
                                <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-200">{trainee.name}</h3>
                                <p className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-2">
                                    {[trainee.admissionNumber, trainee.department].filter(Boolean).join(' | ')}
                                </p>
                                <span className="inline-flex items-center mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                                    {skillsCount} Verified Skills Acquired
                                </span>
                            </div>
                        </div>
                         <button 
                            onClick={() => onEditUser(trainee.id)}
                            className={`flex-shrink-0 sm:ml-4 flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md border ${themeConfig.primaryBorder} dark:border-slate-600 ${themeConfig.primaryText} dark:text-slate-300 hover:${themeConfig.lightBgSelected} dark:hover:bg-slate-700 transition-colors`}
                        >
                            <PencilIcon className="w-4 h-4" />
                            Edit Profile
                        </button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm text-slate-700 dark:text-slate-300">
                        <div><strong className="block text-slate-500 dark:text-slate-400">Session:</strong> {trainee.session || 'N/A'}</div>
                        <div><strong className="block text-slate-500 dark:text-slate-400">Phone:</strong> {trainee.phoneNumber || 'N/A'}</div>
                        <div><strong className="block text-slate-500 dark:text-slate-400">Gender:</strong> {trainee.gender || 'N/A'}</div>
                        <div><strong className="block text-slate-500 dark:text-slate-400">Position:</strong> {trainee.position || 'N/A'}</div>
                        <div><strong className="block text-slate-500 dark:text-slate-400">Date of Birth:</strong> {trainee.dateOfBirth ? new Date(trainee.dateOfBirth).toLocaleDateString() : 'N/A'}</div>
                        <div><strong className="block text-slate-500 dark:text-slate-400">Email:</strong> {trainee.email || 'N/A'}</div>
                        <div className="col-span-1 sm:col-span-2 md:col-span-3"><strong className="block text-slate-500 dark:text-slate-400">Address:</strong> {trainee.contactAddress || 'N/A'}</div>
                        <div className="col-span-1 sm:col-span-2 md:col-span-3"><strong className="block text-slate-500 dark:text-slate-400">Prior Experience:</strong> {trainee.priorExperience || 'N/A'}</div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-col sm:flex-row justify-between items-center gap-2">
                    <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Activity Summary</h3>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button 
                            onClick={handlePrintReport} 
                            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md border ${themeConfig.primaryBorder} dark:border-slate-600 ${themeConfig.primaryText} dark:text-slate-300 hover:${themeConfig.lightBgSelected} dark:hover:bg-slate-700 transition-colors`}
                        >
                            <PrinterIcon className="w-4 h-4" />
                            Generate Report (PDF)
                        </button>
                        <button 
                            onClick={handleDownloadSummary} 
                            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md border ${themeConfig.primaryBorder} dark:border-slate-600 ${themeConfig.primaryText} dark:text-slate-300 hover:${themeConfig.lightBgSelected} dark:hover:bg-slate-700 transition-colors`}
                        >
                            <ArrowDownTrayIcon className="w-4 h-4" />
                            Text Summary
                        </button>
                    </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                    <div className={`${themeConfig.lightBg} dark:bg-slate-800/50 p-4 rounded-lg`}>
                        <p className="text-3xl font-bold text-green-600">{approvedCount}</p>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">Approved</p>
                    </div>
                    <div className={`${themeConfig.lightBg} dark:bg-slate-800/50 p-4 rounded-lg`}>
                        <p className="text-3xl font-bold text-yellow-500">{pendingCount}</p>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">Pending</p>
                    </div>
                    <div className={`${themeConfig.lightBg} dark:bg-slate-800/50 p-4 rounded-lg`}>
                        <p className="text-3xl font-bold text-red-600">{repeatCount}</p>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">Repeat</p>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader><h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Activity Logs</h3></CardHeader>
                <CardContent>
                    {activities.length > 0 && (
                        <div className="bg-slate-100 dark:bg-slate-900/50 p-2 rounded-md mb-4 flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                                <input type="checkbox" id="selectAllPending" checked={allPendingSelected} onChange={handleSelectAll} disabled={pendingActivityIds.length === 0} className={`h-4 w-4 rounded border-gray-300 dark:border-slate-600 dark:bg-slate-800 ${themeConfig.primaryText} ${themeConfig.primaryRing}`}/>
                                <label htmlFor="selectAllPending" className="text-sm font-medium text-slate-700 dark:text-slate-300">Select all pending ({pendingActivityIds.length})</label>
                            </div>
                            <div className="flex items-center gap-2">
                                {pendingActivityIds.length > 0 && selectedActivities.length > 0 && (
                                    <button 
                                        onClick={handleApproveAllPending} 
                                        disabled={isBulkProcessing} 
                                        className="flex items-center gap-1 text-xs px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors mr-2 shadow-sm"
                                        title="Approve all pending logs"
                                    >
                                        <CheckIcon className="w-4 h-4" /> Approve All Pending ({pendingActivityIds.length})
                                    </button>
                                )}
                                {selectedPendingCount > 0 && (
                                    <>
                                        <button onClick={handleBulkApprove} disabled={selectedActivities.length === 0 || isBulkProcessing} className="flex items-center gap-1 text-xs px-3 py-1.5 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors">
                                            <CheckIcon className="w-4 h-4" /> Approve Selected ({selectedActivities.length})
                                        </button>
                                        <button onClick={handleBulkRepeat} disabled={selectedActivities.length === 0 || isBulkProcessing} className="flex items-center gap-1 text-xs px-3 py-1.5 bg-red-500 text-white rounded-md hover:bg-red-600 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors">
                                            <ArrowUturnLeftIcon className="w-4 h-4" /> Repeat Selected ({selectedActivities.length})
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                    <div className="space-y-4">
                        {activities.length > 0 ? activities.map(act => {
                            const isProcessing = processingIds.includes(act.id);
                            return (
                                <div key={act.id} className={`p-4 rounded-lg border-l-4 transition-colors ${selectedActivities.includes(act.id) ? selectedBg : `${statusColor[act.status]} ${statusBg[act.status]}`}`}>
                                    <div className="flex items-start gap-3">
                                        <input
                                            type="checkbox"
                                            checked={selectedActivities.includes(act.id)}
                                            onChange={() => handleSelectionChange(act.id)}
                                            className={`h-4 w-4 rounded border-gray-300 dark:border-slate-600 dark:bg-slate-800 ${themeConfig.primaryText} ${themeConfig.primaryRing} mt-1 flex-shrink-0`}
                                            aria-label={`Select activity from ${new Date(act.date).toLocaleDateString()}`}
                                        />
                                        <div className="flex-grow">
                                            <div className="flex justify-between items-start mb-1">
                                                <div>
                                                    <p className="font-semibold text-slate-800 dark:text-slate-200">{new Date(act.date).toLocaleDateString()}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 -mt-1">{trainee.name} ({trainee.admissionNumber})</p>
                                                </div>
                                                <span className={`px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${statusBadgeBg[act.status]} ${statusBadgeText[act.status]}`}>
                                                    {act.status}
                                                </span>
                                            </div>
                                            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                                                Location: {act.place}
                                                {act.durationHours > 0 && ` | Duration: ${act.durationHours} hrs`}
                                            </p>
                                            {act.imageUrl && <img src={act.imageUrl} alt="activity" className="my-2 rounded-md max-h-60" />}
                                            <p className="text-slate-700 dark:text-slate-300 mb-2 whitespace-pre-wrap">{act.description}</p>
                                            
                                            {act.skillsAcquired && act.skillsAcquired.length > 0 && (
                                                <div className="mb-2">
                                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Skills Acquired:</p>
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {act.skillsAcquired.map((skill, i) => (
                                                            <span key={i} className="px-2 py-0.5 text-xs rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200">{skill}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                                                <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">Verifier Review</h4>
                                                
                                                <div className="text-sm text-slate-600 dark:text-slate-400">
                                                    <strong className="not-italic">Existing Comment:</strong>
                                                    {act.trainerComment ? (
                                                        <div className="prose prose-sm dark:prose-invert max-w-none mt-1" dangerouslySetInnerHTML={{ __html: act.trainerComment }} />
                                                    ) : (
                                                        <span className="italic text-slate-500"> N/A</span>
                                                    )}
                                                </div>

                                                <div className="mt-2">
                                                    <label htmlFor={`comment-${act.id}`} className="block text-xs font-medium text-slate-600 dark:text-slate-400">Add/Update Comment</label>
                                                    <RichTextEditor
                                                        value={activityComments[act.id] || ''}
                                                        onChange={(newValue) => handleCommentChange(act.id, newValue)}
                                                        placeholder="Provide feedback..."
                                                        themeConfig={themeConfig}
                                                    />
                                                </div>

                                                <div className="flex items-center gap-2 mt-3">
                                                    <button onClick={() => handleUpdateStatus(act.id, 'approved', activityComments[act.id] || '')} className="flex items-center gap-1 text-xs px-2 py-1 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:bg-slate-400" disabled={act.status === 'approved' || isProcessing}>
                                                        <CheckIcon className="w-4 h-4" /> {isProcessing ? 'Saving...' : 'Approve'}
                                                    </button>
                                                    <button onClick={() => handleUpdateStatus(act.id, 'repeat', activityComments[act.id] || '')} className="flex items-center gap-1 text-xs px-2 py-1 bg-red-500 text-white rounded-md hover:bg-red-600 disabled:bg-slate-400" disabled={act.status === 'repeat' || isProcessing}>
                                                        <ArrowUturnLeftIcon className="w-4 h-4" /> {isProcessing ? 'Saving...' : 'Repeat'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )
                        }) : <p className="text-slate-500 dark:text-slate-400 text-center py-8">No activities logged for this trainee.</p>}
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader><h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Attendance</h3></CardHeader>
                <CardContent>
                    <div className="bg-slate-100 dark:bg-slate-900/50 p-4 rounded-lg mb-4">
                        <h4 className="font-semibold text-slate-800 dark:text-slate-200">Mark Today's Attendance ({new Date(today).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })})</h4>
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-2 gap-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400">Trainee Signed In: <span className={`font-bold ${todayRecord?.traineeSigned ? 'text-green-600' : 'text-red-600'}`}>{todayRecord?.traineeSigned ? 'Yes' : 'No'}</span></p>
                            <button 
                                onClick={() => handleMarkTrainerAttendance(trainee.id, today)} 
                                disabled={todayRecord?.trainerSigned || isMarkingAttendance} 
                                className={`flex items-center justify-center gap-2 rounded-md border border-transparent ${themeConfig.primaryBg} px-4 py-2 text-sm font-medium text-white shadow-sm ${themeConfig.primaryBgHover} disabled:bg-slate-400 disabled:cursor-not-allowed`}
                            >
                                {todayRecord?.trainerSigned ? 'Trainer Signed' : (isMarkingAttendance ? 'Signing...' : 'Trainer Sign In')}
                                {todayRecord?.trainerSigned && <CheckIcon />}
                            </button>
                        </div>
                    </div>
                     <h4 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">Attendance History</h4>
                     <ul className="space-y-1 text-sm">
                        {attendance.length > 0 ? attendance.map(att => (
                            <li key={att.id} className="flex justify-between p-2 rounded-md bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300">
                                <span>{new Date(att.date).toLocaleDateString()}</span>
                                <span className="flex gap-4">
                                    <span>Trainee: {att.traineeSigned ? '✅' : '❌'}</span>
                                    <span>Trainer: {att.trainerSigned ? '✅' : '❌'}</span>
                                </span>
                            </li>
                        )) : <p className="text-slate-500 dark:text-slate-400 text-center">No attendance records.</p>}
                     </ul>
                </CardContent>
            </Card>
        </div>
    );
};

const VerifierDashboard: React.FC<VerifierDashboardProps> = ({ users, activities, attendance, updateActivityStatus, bulkUpdateActivityStatus, markAttendance, onEditUser, themeConfig }) => {
  const [selectedTrainee, setSelectedTrainee] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: 'name' | 'department' | 'pendingCount' | 'skillsCount', direction: 'asc' | 'desc' }>({ key: 'name', direction: 'asc' });

  const trainees = users.filter(u => u.role === 'trainee');

  const filteredAndSortedTrainees = useMemo(() => {
      const filtered = trainees.filter(trainee =>
          trainee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          trainee.admissionNumber?.toLowerCase().includes(searchQuery.toLowerCase())
      );

      const traineesWithStats = filtered.map(trainee => {
          const traineeActivities = activities.filter(a => a.userId === trainee.id);
          const approvedCount = traineeActivities.filter(a => a.status === 'approved').length;
          const pendingCount = traineeActivities.filter(a => a.status === 'pending').length;
          const repeatCount = traineeActivities.filter(a => a.status === 'repeat').length;
          const totalCount = traineeActivities.length;
          
          // Calculate unique skills from approved activities
          const uniqueSkills = new Set(
            traineeActivities
                .filter(a => a.status === 'approved')
                .flatMap(a => a.skillsAcquired || [])
          );
          const skillsCount = uniqueSkills.size;

          return {
            ...trainee,
            approvedCount,
            pendingCount,
            repeatCount,
            totalCount,
            skillsCount
          };
      });

      traineesWithStats.sort((a, b) => {
          let comparison = 0;
          if (sortConfig.key === 'name') {
              comparison = a.name.localeCompare(b.name);
          } else if (sortConfig.key === 'department') {
              comparison = (a.department || '').localeCompare(b.department || '');
          } else if (sortConfig.key === 'pendingCount') {
              comparison = a.pendingCount - b.pendingCount;
          } else if (sortConfig.key === 'skillsCount') {
             comparison = a.skillsCount - b.skillsCount;
          }
          return sortConfig.direction === 'asc' ? comparison : -comparison;
      });

      return traineesWithStats;
  }, [trainees, activities, searchQuery, sortConfig]);

  const handleSortKeyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      setSortConfig(prev => ({ ...prev, key: e.target.value as any, direction: 'asc' }));
  };

  const toggleSortDirection = () => {
      setSortConfig(prev => ({ ...prev, direction: prev.direction === 'asc' ? 'desc' : 'asc' }));
  };

  const inputClasses = `block w-full rounded-md border-slate-300 dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400 shadow-sm sm:text-sm ${themeConfig.primaryBorderFocus} ${themeConfig.primaryRing}`;

  if (selectedTrainee) {
    const traineeActivities = activities
      .filter(a => a.userId === selectedTrainee.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const traineeAttendance = attendance
      .filter(a => a.userId === selectedTrainee.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return (
        <div>
            <button onClick={() => setSelectedTrainee(null)} className={`mb-4 flex items-center gap-1 ${themeConfig.primaryText} dark:text-purple-400 hover:opacity-80 font-medium`}>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
                Back to Trainee List
            </button>
            <TraineeDetails 
                trainee={selectedTrainee} 
                activities={traineeActivities} 
                attendance={traineeAttendance} 
                onUpdateStatus={updateActivityStatus}
                onBulkUpdateStatus={bulkUpdateActivityStatus}
                onMarkAttendance={markAttendance as (userId: string, date: string, type: 'trainer') => Promise<void> | void}
                onEditUser={onEditUser}
                themeConfig={themeConfig}
            />
        </div>
    )
  }

  return (
    <Card className="max-w-4xl mx-auto">
        <CardHeader>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Internal Verifier Dashboard</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Manage all registered trainees and their records.</p>
        </CardHeader>
        <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 mb-4">
              <input
                type="text"
                placeholder="Search by name or admission number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${inputClasses} flex-grow`}
                aria-label="Search trainees"
              />
              <div className="flex items-center gap-2 flex-shrink-0">
                  <select
                      value={sortConfig.key}
                      onChange={handleSortKeyChange}
                      className={inputClasses}
                      aria-label="Sort by"
                  >
                      <option value="name">Sort by Name</option>
                      <option value="department">Sort by Department</option>
                      <option value="pendingCount">Sort by Pending Count</option>
                      <option value="skillsCount">Sort by Skills Acquired</option>
                  </select>
                  <button
                      onClick={toggleSortDirection}
                      className="p-2 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                      aria-label={`Sort direction: ${sortConfig.direction === 'asc' ? 'ascending' : 'descending'}`}
                  >
                      {sortConfig.direction === 'asc' ? <ChevronUpIcon className="w-5 h-5 text-slate-600 dark:text-slate-400" /> : <ChevronDownIcon className="w-5 h-5 text-slate-600 dark:text-slate-400" />}
                  </button>
              </div>
            </div>
            <div className="space-y-2">
                {filteredAndSortedTrainees.map(trainee => {
                    const approvedPct = trainee.totalCount > 0 ? (trainee.approvedCount / trainee.totalCount) * 100 : 0;
                    const pendingPct = trainee.totalCount > 0 ? (trainee.pendingCount / trainee.totalCount) * 100 : 0;
                    const repeatPct = trainee.totalCount > 0 ? (trainee.repeatCount / trainee.totalCount) * 100 : 0;

                    return (
                        <div key={trainee.id} className={`p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-transparent hover:${themeConfig.lightBgSelected} dark:hover:bg-slate-700/50 transition-colors flex flex-col sm:flex-row justify-between items-start sm:items-center`}>
                            <div className="flex items-center gap-4 w-full sm:w-auto">
                                <img src={trainee.profilePictureUrl || placeholder_icon_svg} alt={trainee.name} className="w-12 h-12 rounded-full object-cover bg-slate-200 dark:bg-slate-700" />
                                <div className="flex-grow">
                                    <p className={`font-semibold ${themeConfig.darkText} dark:text-slate-200`}>{trainee.name}</p>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">{[trainee.admissionNumber, trainee.department].filter(Boolean).join(' | ')}</p>
                                </div>
                            </div>
                            <div className="w-full sm:w-auto mt-2 sm:mt-0 flex items-center gap-4 justify-between sm:justify-end">
                                <div className="w-full sm:w-56 mr-2 flex flex-col gap-1">
                                    <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                                      <span>Progress ({trainee.totalCount})</span>
                                      <span className="font-medium text-green-600">{Math.round(approvedPct)}%</span>
                                    </div>
                                    <div className="w-full h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden flex">
                                        <div className="bg-green-500 h-full" style={{ width: `${approvedPct}%` }} title={`Approved: ${trainee.approvedCount}`}></div>
                                        <div className="bg-yellow-500 h-full" style={{ width: `${pendingPct}%` }} title={`Pending: ${trainee.pendingCount}`}></div>
                                        <div className="bg-red-500 h-full" style={{ width: `${repeatPct}%` }} title={`Repeat: ${trainee.repeatCount}`}></div>
                                    </div>
                                    <div className="flex justify-between text-[10px] text-slate-400">
                                        <div className="flex gap-2">
                                            <span className="flex items-center gap-1" title="Approved"><span className="w-2 h-2 rounded-full bg-green-500"></span>{trainee.approvedCount}</span>
                                            <span className="flex items-center gap-1" title="Pending"><span className="w-2 h-2 rounded-full bg-yellow-500"></span>{trainee.pendingCount}</span>
                                             <span className="flex items-center gap-1" title="Repeat"><span className="w-2 h-2 rounded-full bg-red-500"></span>{trainee.repeatCount}</span>
                                        </div>
                                        <span className="font-medium text-slate-600 dark:text-slate-300">{trainee.skillsCount} Skills</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button 
                                        onClick={() => {
                                            const tActivities = activities.filter(a => a.userId === trainee.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                                            const tAttendance = attendance.filter(a => a.userId === trainee.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                                            generateTraineeReport(trainee, tActivities, tAttendance);
                                        }}
                                        className={`flex items-center gap-1.5 text-sm font-medium rounded-md border ${themeConfig.primaryBorder} dark:border-slate-600 ${themeConfig.primaryText} dark:text-slate-300 hover:${themeConfig.lightBgSelected} dark:hover:bg-slate-700 px-3 py-1.5 transition-colors`}
                                        title="Print Report"
                                    >
                                        <PrinterIcon className="w-4 h-4" /> <span className="hidden sm:inline">Print</span>
                                    </button>
                                    <button onClick={() => onEditUser(trainee.id)} className={`flex items-center gap-1.5 text-sm font-medium rounded-md border ${themeConfig.primaryBorder} dark:border-slate-600 ${themeConfig.primaryText} dark:text-slate-300 hover:${themeConfig.lightBgSelected} dark:hover:bg-slate-700 px-3 py-1.5 transition-colors`}>
                                        <PencilIcon className="w-4 h-4" /> <span className="hidden sm:inline">Edit</span>
                                    </button>
                                    <button onClick={() => setSelectedTrainee(trainee)} className={`flex items-center gap-1.5 text-sm text-white ${themeConfig.primaryBg} ${themeConfig.primaryBgHover} px-3 py-1.5 rounded-md transition-colors`}>
                                        View
                                    </button>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>
            {trainees.length === 0 && <p className="text-center text-slate-500 dark:text-slate-400 py-8">No trainees have been registered yet.</p>}
            {trainees.length > 0 && filteredAndSortedTrainees.length === 0 && <p className="text-center text-slate-500 dark:text-slate-400 py-8">No trainees found matching your search.</p>}
        </CardContent>
    </Card>
  );
};

export default VerifierDashboard;
