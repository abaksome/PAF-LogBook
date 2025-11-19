
import React from 'react';
import { Page, User } from '../types';
import { UserCircleIcon, ClipboardListIcon, CheckBadgeIcon, ShieldCheckIcon, Cog6ToothIcon, QuestionMarkCircleIcon } from './icons';
import { ThemeConfig } from '../utils/theme';

interface HeaderProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  themeConfig: ThemeConfig;
  loggedInUser: User | null;
  onLogout: () => void;
}

const NavItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
  themeConfig: ThemeConfig;
}> = ({ icon, label, isActive, onClick, themeConfig }) => (
  <button
    onClick={onClick}
    className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive
        ? `${themeConfig.primaryBg} text-white`
        : `text-slate-100 ${themeConfig.primaryBgHover}`
    }`}
  >
    {icon}
    <span className="hidden sm:inline">{label}</span>
  </button>
);

const Header: React.FC<HeaderProps> = ({ currentPage, onNavigate, themeConfig, loggedInUser, onLogout }) => {
  return (
    <header className={`${themeConfig.headerBg} text-white shadow-lg`}>
      <div className="container mx-auto px-4 py-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <img src="https://picsum.photos/40/40" alt="Foundation Logo" className="rounded-full" />
            <h1 className="text-xl font-bold tracking-tight">PAF LogBook</h1>
          </div>
          {loggedInUser && (
            <div className="flex items-center gap-2 md:gap-4">
              <div className="flex items-center gap-3">
                  <div className="hidden sm:flex items-center gap-2">
                      <span className="text-sm font-medium text-white/90">
                          Welcome, {loggedInUser.name.split(' ')[0]}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-black/20 text-white/90 capitalize border border-white/10">
                          {loggedInUser.role}
                      </span>
                  </div>
                  <button
                      onClick={onLogout}
                      className="px-3 py-1.5 rounded-md text-sm font-medium bg-white/10 hover:bg-white/20 transition-colors"
                  >
                      Logout
                  </button>
              </div>
              <nav className="flex space-x-1 sm:space-x-2">
                <NavItem
                  icon={<UserCircleIcon className="w-5 h-5" />}
                  label="Profile"
                  isActive={currentPage === 'PROFILE'}
                  onClick={() => onNavigate('PROFILE')}
                  themeConfig={themeConfig}
                />
                {loggedInUser.role === 'trainee' && (
                  <>
                    <NavItem
                      icon={<CheckBadgeIcon className="w-5 h-5" />}
                      label="Attendance"
                      isActive={currentPage === 'ATTENDANCE'}
                      onClick={() => onNavigate('ATTENDANCE')}
                      themeConfig={themeConfig}
                    />
                    <NavItem
                      icon={<ClipboardListIcon className="w-5 h-5" />}
                      label="Activities"
                      isActive={currentPage === 'ACTIVITIES'}
                      onClick={() => onNavigate('ACTIVITIES')}
                      themeConfig={themeConfig}
                    />
                  </>
                )}
                {['verifier', 'superadmin'].includes(loggedInUser.role) && (
                  <>
                    <NavItem
                      icon={<CheckBadgeIcon className="w-5 h-5" />}
                      label="Attendance"
                      isActive={currentPage === 'ATTENDANCE'}
                      onClick={() => onNavigate('ATTENDANCE')}
                      themeConfig={themeConfig}
                    />
                    <NavItem
                      icon={<ClipboardListIcon className="w-5 h-5" />}
                      label="Activities"
                      isActive={currentPage === 'ACTIVITIES'}
                      onClick={() => onNavigate('ACTIVITIES')}
                      themeConfig={themeConfig}
                    />
                    <NavItem
                      icon={<ShieldCheckIcon className="w-5 h-5" />}
                      label="Verifier"
                      isActive={currentPage === 'VERIFIER'}
                      onClick={() => onNavigate('VERIFIER')}
                      themeConfig={themeConfig}
                    />
                  </>
                )}
                <NavItem
                  icon={<QuestionMarkCircleIcon className="w-5 h-5" />}
                  label="Help"
                  isActive={currentPage === 'HELP'}
                  onClick={() => onNavigate('HELP')}
                  themeConfig={themeConfig}
                />
                <NavItem
                  icon={<Cog6ToothIcon className="w-5 h-5" />}
                  label="Settings"
                  isActive={currentPage === 'SETTINGS'}
                  onClick={() => onNavigate('SETTINGS')}
                  themeConfig={themeConfig}
                />
              </nav>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
