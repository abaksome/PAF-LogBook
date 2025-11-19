
import React, { useState, useEffect } from 'react';
import { User, Attendance as AttendanceType } from '../types';
import { Card, CardContent, CardHeader } from './Card';
import { CheckIcon, PencilIcon } from './icons';
import { ThemeConfig } from '../utils/theme';

interface AttendanceProps {
  users: User[];
  attendance: AttendanceType[];
  markAttendance: (userId: string, date: string, type: 'trainee' | 'trainer') => Promise<void> | void;
  updateAbsenceReason: (attendanceId: string, reason: string) => Promise<void> | void;
  logAbsence: (userId: string, date: string, reason: string) => Promise<void> | void;
  themeConfig: ThemeConfig;
  loggedInUser: User;
}

const CalendarView: React.FC<{ traineeAttendance: AttendanceType[], themeConfig: ThemeConfig, statusFilter: 'all' | 'present' | 'absent' }> = ({ traineeAttendance, themeConfig, statusFilter }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const changeMonth = (offset: number) => {
    setCurrentDate(prev => {
        const newDate = new Date(prev.getFullYear(), prev.getMonth() + offset, 1);
        return newDate;
    });
  };
  
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const traineeAttendanceMap = new Map<string, AttendanceType>(
      traineeAttendance.map(att => [att.date, att])
  );

  const blanks = Array.from({ length: firstDayOfMonth });
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="mt-4">
      <div className="flex justify-between items-center mb-3">
          <button onClick={() => changeMonth(-1)} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 dark:text-slate-300 transition-colors" aria-label="Previous month">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
          </button>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 w-32 text-center">{currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
          <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 dark:text-slate-300 transition-colors" aria-label="Next month">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>
          </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(day => <div key={day} className="font-medium text-slate-500 dark:text-slate-400 p-2">{day}</div>)}
          {blanks.map((_, i) => <div key={`blank-${i}`}></div>)}
          {days.map(day => {
              const dayDate = new Date(year, month, day);
              dayDate.setHours(0,0,0,0);
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              
              let dayClass = "w-9 h-9 flex items-center justify-center rounded-full mx-auto";

              if (dayDate.getTime() === today.getTime()) {
                  dayClass += ` ${themeConfig.mediumBg} text-white font-bold ring-2 ${themeConfig.ring}`;
              } else {
                  const attendanceRecord = traineeAttendanceMap.get(dateStr);
                  const isPresent = attendanceRecord?.traineeSigned;

                  if (isPresent) {
                      if (statusFilter === 'all' || statusFilter === 'present') {
                          dayClass += " bg-green-200 text-green-800";
                      }
                  } else if (attendanceRecord) { // Absent
                      if (statusFilter === 'all' || statusFilter === 'absent') {
                          dayClass += " bg-red-200 text-red-800";
                      }
                  } else if (dayDate < today) {
                    dayClass += " text-slate-400 dark:text-slate-500"
                  } else {
                    dayClass += " text-slate-700 dark:text-slate-300"
                  }
              }
              
              return <div key={day} className={dayClass}>{day}</div>;
          })}
      </div>
       <div className="flex justify-center items-center gap-4 mt-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-green-200"></span> Present</div>
          <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-red-200"></span> Absent</div>
          <div className="flex items-center gap-1.5"><span className={`w-3 h-3 rounded-full ${themeConfig.mediumBg}`}></span> Today</div>
      </div>
    </div>
  );
};

const AttendanceHistoryRow: React.FC<{
    record: AttendanceType;
    updateAbsenceReason: (attendanceId: string, reason: string) => Promise<void> | void;
    themeConfig: ThemeConfig;
    canEdit: boolean;
}> = ({ record, updateAbsenceReason, themeConfig, canEdit }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [reason, setReason] = useState(record.reasonForAbsence || '');
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        setIsSaving(true);
        await updateAbsenceReason(record.id, reason);
        setIsSaving(false);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setReason(record.reasonForAbsence || '');
        setIsEditing(false);
    };
    
    const inputClasses = `block w-full rounded-md border-slate-300 dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400 shadow-sm sm:text-sm ${themeConfig.primaryBorderFocus} ${themeConfig.primaryRing}`;

    return (
        <tr key={record.id}>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900 dark:text-slate-100">{new Date(record.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric'})}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400 text-center">
                {record.traineeSigned 
                  ? <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">Present</span> 
                  : <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">Absent</span>}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400 text-center">
                 {record.trainerSigned
                  ? <span className="text-green-600 dark:text-green-400 flex justify-center"><CheckIcon className="w-5 h-5" /></span>
                  : <span className="text-slate-400 dark:text-slate-600">-</span>}
            </td>
            <td className="px-6 py-4 text-sm text-slate-500 dark:text-slate-400">
                {record.traineeSigned ? (
                    'N/A'
                ) : isEditing ? (
                    <div className="space-y-2">
                        <textarea 
                            value={reason} 
                            onChange={(e) => setReason(e.target.value)}
                            rows={2}
                            className={inputClasses}
                            placeholder="Enter reason for absence"
                        />
                        <div className="flex justify-end items-center space-x-2">
                            <button onClick={handleCancel} disabled={isSaving} className="px-2 py-1 text-xs rounded-md bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500">Cancel</button>
                            <button onClick={handleSave} disabled={isSaving} className={`px-2 py-1 text-xs rounded-md ${themeConfig.primaryBg} text-white ${themeConfig.primaryBgHover}`}>
                                {isSaving ? 'Saving...' : 'Save'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex justify-between items-center group min-h-[2.5rem]">
                        <span className="whitespace-pre-wrap">{record.reasonForAbsence || 'Not specified'}</span>
                        {canEdit && (
                            <button onClick={() => setIsEditing(true)} className="p-1 rounded-full text-slate-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-300 transition-opacity flex-shrink-0 ml-2">
                                <PencilIcon className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                )}
            </td>
        </tr>
    );
};


const Attendance: React.FC<AttendanceProps> = ({ users, attendance, markAttendance, updateAbsenceReason, logAbsence, themeConfig, loggedInUser }) => {
  const trainees = users.filter(u => u.role === 'trainee');
  const [selectedTraineeId, setSelectedTraineeId] = useState<string>(loggedInUser.role === 'trainee' ? loggedInUser.id : (trainees[0]?.id || ''));
  const [statusFilter, setStatusFilter] = useState<'all' | 'present' | 'absent'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const today = new Date().toISOString().split('T')[0];

  const [absenceDate, setAbsenceDate] = useState(today);
  const [absenceReason, setAbsenceReason] = useState('');
  const [isLoggingAbsence, setIsLoggingAbsence] = useState(false);
  const [isMarking, setIsMarking] = useState(false);
  
  useEffect(() => {
    if (loggedInUser.role !== 'trainee' && trainees.length > 0 && !selectedTraineeId) {
      setSelectedTraineeId(trainees[0].id);
    }
  }, [trainees, loggedInUser, selectedTraineeId]);

  const handleMarkTraineeAttendance = async () => {
    if (selectedTraineeId) {
      setIsMarking(true);
      await markAttendance(selectedTraineeId, today, 'trainee');
      setIsMarking(false);
    }
  };
  
  const handleMarkTrainerAttendance = async () => {
    setIsMarking(true);
    await markAttendance(loggedInUser.id, today, 'trainer');
    setIsMarking(false);
  };

   const handleLogAbsence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTraineeId || !absenceDate || !absenceReason.trim()) {
        alert("Please select a trainee, date, and provide a reason for the absence.");
        return;
    }
    setIsLoggingAbsence(true);
    await logAbsence(selectedTraineeId, absenceDate, absenceReason);
    setIsLoggingAbsence(false);
    setAbsenceReason('');
    alert("Absence logged successfully.");
  };

  const handleClearFilters = () => {
    setStatusFilter('all');
    setStartDate('');
    setEndDate('');
  };
  
  const traineeAttendance = attendance
    .filter(a => a.userId === selectedTraineeId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filteredAttendanceHistory = traineeAttendance.filter(record => {
    if (statusFilter === 'present' && !record.traineeSigned) return false;
    if (statusFilter === 'absent' && record.traineeSigned) return false;
    if (startDate && record.date < startDate) return false;
    if (endDate && record.date > endDate) return false;
    return true;
  });

  const traineeTodayRecord = traineeAttendance.find(a => a.date === today);
  const trainerTodayRecord = attendance.find(a => a.userId === loggedInUser.id && a.date === today);
  
  const inputClasses = `mt-1 block w-full rounded-md border-slate-300 dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400 shadow-sm sm:text-sm ${themeConfig.primaryBorderFocus} ${themeConfig.primaryRing}`;
  const canEditAbsenceReason = loggedInUser.role === 'trainee' || loggedInUser.role === 'verifier' || loggedInUser.role === 'superadmin';

  return (
    <Card className="max-w-4xl mx-auto">
        <CardHeader>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Daily Attendance</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Mark your attendance and view your records.</p>
        </CardHeader>
        <CardContent className="space-y-8">
            {['verifier', 'superadmin'].includes(loggedInUser.role) && (
              <div className={`${themeConfig.lightBg} dark:bg-slate-800/50 border ${themeConfig.lightBorder} dark:border-slate-700 rounded-lg p-6 text-center`}>
                <h3 className={`text-lg font-semibold ${themeConfig.darkText} dark:text-slate-200`}>Mark Your Trainer Attendance</h3>
                <p className={`text-sm ${themeConfig.lightText} dark:text-slate-400 mb-4`}>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                <div className="flex justify-center">
                    <button onClick={handleMarkTrainerAttendance} disabled={trainerTodayRecord?.trainerSigned || isMarking} className={`w-full sm:w-auto flex items-center justify-center gap-2 rounded-md border border-transparent ${themeConfig.primaryBg} px-6 py-3 text-base font-medium text-white shadow-sm ${themeConfig.primaryBgHover} disabled:bg-slate-400 disabled:cursor-not-allowed`}>
                        {trainerTodayRecord?.trainerSigned ? 'You Have Signed In (Trainer)' : (isMarking ? 'Signing In...' : 'Trainer Sign In For Today')}
                        {trainerTodayRecord?.trainerSigned && <CheckIcon />}
                    </button>
                </div>
              </div>
            )}
            
            {loggedInUser.role !== 'trainee' && (
              <div>
                  <label htmlFor="trainee-select" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Select Trainee Name</label>
                  <select id="trainee-select" value={selectedTraineeId} onChange={e => setSelectedTraineeId(e.target.value)} className={inputClasses}>
                      <option value="" disabled>-- Select a trainee --</option>
                      {trainees.map(t => <option key={t.id} value={t.id}>{t.name} ({t.admissionNumber})</option>)}
                  </select>
              </div>
            )}

            <div className={`${themeConfig.lightBg} dark:bg-slate-800/50 border ${themeConfig.lightBorder} dark:border-slate-700 rounded-lg p-6 text-center`}>
                <h3 className={`text-lg font-semibold ${themeConfig.darkText} dark:text-slate-200`}>Mark Trainee's Attendance</h3>
                <p className={`text-sm ${themeConfig.lightText} dark:text-slate-400 mb-4`}>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                {selectedTraineeId ? (
                    <div className="flex justify-center">
                        <button onClick={handleMarkTraineeAttendance} disabled={traineeTodayRecord?.traineeSigned || isMarking} className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-md border border-transparent bg-green-600 px-6 py-3 text-base font-medium text-white shadow-sm hover:bg-green-700 disabled:bg-slate-400 disabled:cursor-not-allowed">
                            {traineeTodayRecord?.traineeSigned ? 'Trainee Has Signed In' : (isMarking ? 'Signing In...' : 'Sign In For Today')}
                            {traineeTodayRecord?.traineeSigned && <CheckIcon />}
                        </button>
                    </div>
                ) : <p className="text-slate-500 dark:text-slate-400">Please select a trainee to sign in.</p>}
            </div>

            {['verifier', 'superadmin'].includes(loggedInUser.role) && (
              <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Log an Absence</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Create an absence record for a trainee for a specific date.</p>
                  {selectedTraineeId ? (
                      <form onSubmit={handleLogAbsence} className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                              <div>
                                  <label htmlFor="absence-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Date of Absence</label>
                                  <input type="date" id="absence-date" value={absenceDate} onChange={e => setAbsenceDate(e.target.value)} required className={inputClasses} />
                              </div>
                              <div className="sm:col-span-2">
                                  <label htmlFor="absence-reason" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Reason for Absence</label>
                                  <textarea id="absence-reason" value={absenceReason} onChange={e => setAbsenceReason(e.target.value)} rows={3} required className={inputClasses} placeholder="e.g., Sick leave"></textarea>
                              </div>
                          </div>
                          <div className="flex justify-end">
                            <button type="submit" disabled={isLoggingAbsence} className={`inline-flex justify-center rounded-md border border-transparent ${themeConfig.primaryBg} py-2 px-4 text-sm font-medium text-white shadow-sm ${themeConfig.primaryBgHover} focus:outline-none focus:ring-2 ${themeConfig.primaryRing} focus:ring-offset-2 disabled:bg-slate-400`}>
                                  {isLoggingAbsence ? 'Logging...' : 'Log Absence'}
                              </button>
                          </div>
                      </form>
                  ) : <p className="text-slate-500 dark:text-slate-400">Please select a trainee to log an absence.</p>}
              </div>
            )}

             {selectedTraineeId && (
              <>
                <div className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50/50 dark:bg-slate-800/50">
                    <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-4">View History</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        <div className="md:col-span-1">
                            <label htmlFor="status-filter" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Filter by Status</label>
                            <select id="status-filter" value={statusFilter} onChange={e => setStatusFilter(e.target.value as 'all' | 'present' | 'absent')} className={inputClasses}>
                                <option value="all">All</option>
                                <option value="present">Present</option>
                                <option value="absent">Absent</option>
                            </select>
                        </div>
                        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="start-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Start Date</label>
                                <input type="date" id="start-date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClasses} />
                            </div>
                            <div>
                                <label htmlFor="end-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300">End Date</label>
                                <input type="date" id="end-date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClasses} />
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 flex justify-end">
                        <button onClick={handleClearFilters} className="rounded-md bg-white dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-600 dark:hover:bg-slate-600 px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
                            Clear Filters
                        </button>
                    </div>
                </div>

                <CalendarView traineeAttendance={traineeAttendance} themeConfig={themeConfig} statusFilter={statusFilter} />
              </>
            )}

            <div>
                <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">Detailed Attendance History</h3>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                        <thead className="bg-slate-50 dark:bg-slate-900/50">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Date</th>
                                <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Trainee Status</th>
                                <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Trainer Verified</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Reason for Absence</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-transparent divide-y divide-slate-200 dark:divide-slate-700">
                            {filteredAttendanceHistory.length > 0 ? filteredAttendanceHistory.map(record => (
                                <AttendanceHistoryRow 
                                    key={record.id} 
                                    record={record} 
                                    updateAbsenceReason={updateAbsenceReason} 
                                    themeConfig={themeConfig} 
                                    canEdit={canEditAbsenceReason}
                                />
                            )) : (
                                <tr>
                                    <td colSpan={4} className="px-6 py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                                        {traineeAttendance.length === 0 ? "No attendance records for this trainee." : "No records match the current filters."}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </CardContent>
    </Card>
  );
};

export default Attendance;
