
import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from './Card';
import { ChevronDownIcon, ChevronUpIcon } from './icons';
import { ThemeConfig } from '../utils/theme';

interface AccordionItemProps {
    title: string;
    children: React.ReactNode;
}

const AccordionItem: React.FC<AccordionItemProps> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200 dark:border-slate-700">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center text-left py-4 px-2 hover:bg-slate-50 dark:hover:bg-slate-700/50"
            >
                <h3 className="font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
                {isOpen ? <ChevronUpIcon className="w-5 h-5 text-slate-500" /> : <ChevronDownIcon className="w-5 h-5 text-slate-500" />}
            </button>
            {isOpen && (
                <div className="p-4 bg-slate-50 dark:bg-slate-900/50">
                    <div className="prose prose-sm dark:prose-invert max-w-none text-slate-600 dark:text-slate-300">
                        {children}
                    </div>
                </div>
            )}
        </div>
    );
};


const Help: React.FC<{ themeConfig: ThemeConfig }> = ({ themeConfig }) => {
  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Help & Support</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Find answers to common questions and learn how to use the PAF LogBook.</p>
      </CardHeader>
      <CardContent>
        <div className="space-y-8">
            {/* Getting Started Section */}
            <div>
              <h3 className="text-xl font-bold mb-2 text-slate-800 dark:text-slate-200">Getting Started</h3>
              <p className="text-slate-600 dark:text-slate-400">
                Welcome to the PAF Youth Centre Digital LogBook. This platform is designed to streamline activity logging, attendance tracking, and verification.
                Your user role (Trainee or Verifier) determines the features you can access. Use the navigation bar at the top to switch between pages.
              </p>
            </div>

            {/* For Trainees Section */}
            <div>
              <h3 className="text-xl font-bold mb-2 text-slate-800 dark:text-slate-200">For Trainees</h3>
              <ul className="list-disc list-inside space-y-2 text-slate-600 dark:text-slate-400">
                <li><strong>Profile:</strong> Keep your personal information up to date. You can edit your details and upload a profile picture. The tool now allows you to crop and resize your image for the best fit.</li>
                <li><strong>Activities:</strong> Log your daily tasks. Select the date (limited to the current year), fill in the place, description, duration, and skills acquired. You can upload evidence with a visual progress bar to track the upload status.</li>
                <li><strong>Attendance:</strong> Mark your daily attendance. You can view your attendance history in the calendar and table views.</li>
              </ul>
            </div>

            {/* For Verifiers Section */}
            <div>
              <h3 className="text-xl font-bold mb-2 text-slate-800 dark:text-slate-200">For Verifiers & Admins</h3>
              <ul className="list-disc list-inside space-y-2 text-slate-600 dark:text-slate-400">
                <li><strong>Verifier Dashboard:</strong> This is your main hub. View a list of all trainees, see their activity progress, and select a trainee to view their detailed records.</li>
                <li><strong>Reviewing Activities:</strong> In a trainee's detail view, you can review each activity log. Add comments, and then 'Approve' it or mark it for 'Repeat'.</li>
                <li><strong>Attendance Reports:</strong> Generate printable reports (PDF) for selected trainees and date ranges from the Attendance section.</li>
                <li><strong>Bulk Actions:</strong> You can select multiple pending activities and approve them or mark them for repeat all at once.</li>
                <li><strong>User Management (Admins):</strong> In the Settings page, admins can add new users, edit existing profiles, and perform bulk user imports via CSV. Changing a user's role now requires confirmation to prevent accidental access changes.</li>
              </ul>
            </div>

            {/* FAQ Section */}
            <div>
                <h3 className="text-xl font-bold mb-2 text-slate-800 dark:text-slate-200">Frequently Asked Questions (FAQ)</h3>
                <div className="border-t border-slate-200 dark:border-slate-700">
                    <AccordionItem title="How do I change my password?">
                        <p>Go to the 'Profile' page. At the bottom of the form, you'll find sections to enter a 'New Password' and 'Confirm New Password'. Fill these out and click 'Update Profile' to save the changes.</p>
                    </AccordionItem>
                    <AccordionItem title="What happens when an activity is marked for 'Repeat'?">
                        <p>The trainee is notified that the log entry was insufficient or incorrect. They should review the verifier's comments, correct the log entry, and resubmit it for approval. (Note: The current app version does not support resubmission; the trainee would need to create a new, corrected entry).</p>
                    </AccordionItem>
                    <AccordionItem title="Can I edit an activity log after submitting it?">
                        <p>No, once an activity log is submitted, it cannot be edited by the trainee. This ensures the integrity of the records. If you made a mistake, please contact your verifier.</p>
                    </AccordionItem>
                     <AccordionItem title="How does attendance work?">
                        <p>On the 'Attendance' page, click the 'Sign In For Today' button. Your presence will be recorded for the current date. Verifiers can also sign in to confirm they were on site.</p>
                    </AccordionItem>
                    <AccordionItem title="How do I change the app's theme or switch to dark mode?">
                        <p>Navigate to the 'Settings' page. Here you will find options to toggle dark mode and select from several color themes to personalize your experience.</p>
                    </AccordionItem>
                </div>
            </div>

            {/* Support Section */}
            <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                <h3 className="text-xl font-bold mb-2 text-slate-800 dark:text-slate-200">Contact Support</h3>
                <p className="text-slate-600 dark:text-slate-400">
                    If you encounter any issues, bugs, or need further assistance with the logbook application, please contact the admin support team at:
                    <br />
                    <a href="mailto:pafict@pafcentre.org" className={`inline-block mt-2 font-medium underline ${themeConfig.primaryText} hover:opacity-80`}>
                        pafict@pafcentre.org
                    </a>
                </p>
            </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default Help;
