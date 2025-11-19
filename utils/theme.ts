
import { Theme } from '../types';

export interface ThemeConfig {
  name: Theme;
  primaryBg: string; // -600
  primaryBgHover: string; // hover:-700
  mediumBg: string; // -500 for calendar
  primaryText: string;
  primaryRing: string; // focus:ring-*-500
  primaryBorderFocus: string; // focus:border-*-500
  primaryBorder: string; // border-*-500
  lightBg: string; // -50
  lightBgSelected: string; // -100
  lightBorder: string; // -200
  lightText: string;
  darkText: string; // -800
  ring: string; // ring-*-300
  headerBg: string; // -700
}

const themes: Record<Theme, Omit<ThemeConfig, 'name'>> = {
    blue: {
        primaryBg: 'bg-blue-600',
        primaryBgHover: 'hover:bg-blue-700',
        mediumBg: 'bg-blue-500',
        primaryText: 'text-blue-600',
        primaryRing: 'focus:ring-blue-500',
        primaryBorderFocus: 'focus:border-blue-500',
        primaryBorder: 'border-blue-500',
        lightBg: 'bg-blue-50',
        lightBgSelected: 'bg-blue-100',
        lightBorder: 'border-blue-200',
        lightText: 'text-blue-600',
        darkText: 'text-blue-800',
        ring: 'ring-blue-300',
        headerBg: 'bg-blue-700',
    },
    purple: {
        primaryBg: 'bg-purple-600',
        primaryBgHover: 'hover:bg-purple-700',
        mediumBg: 'bg-purple-500',
        primaryText: 'text-purple-600',
        primaryRing: 'focus:ring-purple-500',
        primaryBorderFocus: 'focus:border-purple-500',
        primaryBorder: 'border-purple-500',
        lightBg: 'bg-purple-50',
        lightBgSelected: 'bg-purple-100',
        lightBorder: 'border-purple-200',
        lightText: 'text-purple-600',
        darkText: 'text-purple-800',
        ring: 'ring-purple-300',
        headerBg: 'bg-purple-700',
    },
    green: {
        primaryBg: 'bg-green-600',
        primaryBgHover: 'hover:bg-green-700',
        mediumBg: 'bg-green-500',
        primaryText: 'text-green-600',
        primaryRing: 'focus:ring-green-500',
        primaryBorderFocus: 'focus:border-green-500',
        primaryBorder: 'border-green-500',
        lightBg: 'bg-green-50',
        lightBgSelected: 'bg-green-100',
        lightBorder: 'border-green-200',
        lightText: 'text-green-600',
        darkText: 'text-green-800',
        ring: 'ring-green-300',
        headerBg: 'bg-green-700',
    },
    slate: {
        primaryBg: 'bg-slate-600',
        primaryBgHover: 'hover:bg-slate-700',
        mediumBg: 'bg-slate-500',
        primaryText: 'text-slate-600',
        primaryRing: 'focus:ring-slate-500',
        primaryBorderFocus: 'focus:border-slate-500',
        primaryBorder: 'border-slate-500',
        lightBg: 'bg-slate-100',
        lightBgSelected: 'bg-slate-200',
        lightBorder: 'border-slate-300',
        lightText: 'text-slate-600',
        darkText: 'text-slate-800',
        ring: 'ring-slate-300',
        headerBg: 'bg-slate-700',
    },
};

export const getThemeConfig = (theme: Theme): ThemeConfig => {
    return {
        name: theme,
        ...themes[theme]
    };
};

export const availableThemes: Theme[] = ['blue', 'purple', 'green', 'slate'];
