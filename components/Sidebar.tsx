
import React, { useState } from 'react';
import { LayoutDashboard, Trophy, BarChart, Users, Settings, LogOut, Menu, ChevronLeft, Shield, ShoppingBag, Briefcase } from './Icons';
import { UserRole } from '../types';

interface SidebarProps {
  role: UserRole;
  onNavigate: (page: string) => void;
  currentPage: string;
  onLogout: () => void;
  isRetracted: boolean;
  toggleRetract: () => void;
  themeColor: string; // New prop for dynamic theme color
}

const Sidebar: React.FC<SidebarProps> = ({ role, onNavigate, currentPage, onLogout, isRetracted, toggleRetract, themeColor }) => {
  
  // Dynamic style for active items
  const activeStyle = {
      backgroundColor: 'var(--theme-surface-highlight)', // Dynamic Highlight
      borderColor: themeColor,
      color: 'var(--theme-text-main)' // Dynamic Text
  };

  const inactiveStyle = {
      borderColor: 'transparent',
  };

  return (
    <div className={`h-screen bg-brand-surface border-r border-brand-border flex flex-col transition-all duration-300 ${isRetracted ? 'w-20' : 'w-64'}`}>
      
      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b border-brand-border">
        {!isRetracted && (
          <div className="flex items-center gap-2">
            <div className="p-1 rounded shadow-lg" style={{ backgroundColor: themeColor }}>
               <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="font-black text-2xl text-brand-text tracking-widest italic" style={{ textShadow: `2px 2px 0 ${themeColor}` }}>
              RF-PRO
            </span>
          </div>
        )}
        {isRetracted && <Shield className="w-8 h-8 mx-auto" style={{ color: themeColor }} />}
        <button onClick={toggleRetract} className="text-brand-textMuted hover:text-brand-text">
          {isRetracted ? <Menu /> : <ChevronLeft />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-2">
        
        {(role === UserRole.ADMIN || role === UserRole.MODERATOR) && (
          <div 
            onClick={() => onNavigate('admin-dashboard')} 
            className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors border-l-4 text-brand-textMuted hover:bg-brand-surfaceHighlight hover:text-brand-text"
            style={currentPage === 'admin-dashboard' ? activeStyle : inactiveStyle}
          >
            <LayoutDashboard size={20} />
            {!isRetracted && <span>Painel Admin</span>}
          </div>
        )}

        {(role === UserRole.ORGANIZER || role === UserRole.GUEST || role === UserRole.TEAM_OWNER) && (
          <div 
              onClick={() => onNavigate('dashboard')} 
              className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors border-l-4 text-brand-textMuted hover:bg-brand-surfaceHighlight hover:text-brand-text"
              style={currentPage === 'dashboard' ? activeStyle : inactiveStyle}
          >
            <LayoutDashboard size={20} />
            {!isRetracted && <span>Campeonatos</span>}
          </div>
        )}

        {role === UserRole.PLAYER && (
           <div 
              onClick={() => onNavigate('player-profile')} 
              className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors border-l-4 text-brand-textMuted hover:bg-brand-surfaceHighlight hover:text-brand-text"
              style={currentPage === 'player-profile' ? activeStyle : inactiveStyle}
           >
             <Users size={20} />
             {!isRetracted && <span>Meu Perfil</span>}
           </div>
        )}

        {/* TEAM OWNER MANAGEMENT */}
        {role === UserRole.TEAM_OWNER && (
           <div 
              onClick={() => onNavigate('team-dashboard')} 
              className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors border-l-4 text-brand-textMuted hover:bg-brand-surfaceHighlight hover:text-brand-text"
              style={currentPage === 'team-dashboard' ? activeStyle : inactiveStyle}
           >
             <Briefcase size={20} />
             {!isRetracted && <span>Gerenciar Time</span>}
           </div>
        )}
        
        {/* MARKET - Available to most users */}
        {(role === UserRole.ORGANIZER || role === UserRole.PLAYER || role === UserRole.TEAM_OWNER || role === UserRole.GUEST) && (
           <div 
              onClick={() => onNavigate('market')} 
              className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors border-l-4 text-brand-textMuted hover:bg-brand-surfaceHighlight hover:text-brand-text"
              style={currentPage === 'market' ? activeStyle : inactiveStyle}
           >
             <ShoppingBag size={20} />
             {!isRetracted && <span>Mercado da Bola</span>}
           </div>
        )}

        {(role === UserRole.ORGANIZER || role === UserRole.GUEST) && (
           <div 
               onClick={() => onNavigate('stats')} 
               className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors border-l-4 text-brand-textMuted hover:bg-brand-surfaceHighlight hover:text-brand-text"
               style={currentPage === 'stats' ? activeStyle : inactiveStyle}
           >
             <BarChart size={20} />
             {!isRetracted && <span>Central de Estatísticas</span>}
           </div>
        )}

        {role === UserRole.ADMIN && (
          <div 
            onClick={() => onNavigate('organizers')} 
            className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors border-l-4 text-brand-textMuted hover:bg-brand-surfaceHighlight hover:text-brand-text"
            style={currentPage === 'organizers' ? activeStyle : inactiveStyle}
          >
            <Users size={20} />
            {!isRetracted && <span>Organizadores</span>}
          </div>
        )}
        
        {role === UserRole.ORGANIZER && (
           <div 
            onClick={() => onNavigate('settings')} 
            className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors border-l-4 text-brand-textMuted hover:bg-brand-surfaceHighlight hover:text-brand-text"
            style={currentPage === 'settings' ? activeStyle : inactiveStyle}
           >
            <Settings size={20} />
            {!isRetracted && <span>Configurações</span>}
           </div>
        )}

      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-brand-border">
        <button 
            onClick={onLogout} 
            className="flex items-center gap-3 w-full p-3 text-brand-text rounded-lg transition-colors hover:opacity-90"
            style={{ backgroundColor: themeColor }}
        >
          <LogOut size={20} className="text-brand-text" />
          {!isRetracted && <span className="text-brand-text font-bold">Sair</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
