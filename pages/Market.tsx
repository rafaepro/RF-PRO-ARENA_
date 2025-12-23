
import React, { useState, useMemo } from 'react';
import { PlayerProfile, User, UserRole } from '../types';
import { Search, Filter, Shield, Users, Trophy, Hand } from '../components/Icons';
import { POSITIONS } from '../constants';

interface MarketProps {
  playerProfiles: PlayerProfile[];
  users: User[]; // To link IDs to Names if needed
  themeColor: string;
  currentUser?: User;
  onSendInvite?: (playerId: string) => void;
}

const Market: React.FC<MarketProps> = ({ playerProfiles, users, themeColor, currentUser, onSendInvite }) => {
  // Filter States
  const [searchText, setSearchText] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('');
  const [filterPosition, setFilterPosition] = useState('');
  const [filterMode, setFilterMode] = useState('');
  const [filterTeam, setFilterTeam] = useState('');

  const platforms = ['PS4', 'PS5', 'XBOX ONE', 'XBOX SERIES', 'PC'];

  const filteredPlayers = useMemo(() => {
      return playerProfiles.filter(profile => {
          // Text Search (Nick or User Name)
          const userName = users.find(u => u.id === profile.userId)?.name || '';
          const matchText = (
              profile.nickname.toLowerCase().includes(searchText.toLowerCase()) || 
              userName.toLowerCase().includes(searchText.toLowerCase())
          );
          if (!matchText) return false;

          // Platform Filter
          if (filterPlatform && !profile.platforms.includes(filterPlatform)) return false;

          // Position Filter
          if (filterPosition && !profile.positions.includes(filterPosition)) return false;

          // Mode Filter
          if (filterMode && profile.mode !== 'BOTH' && profile.mode !== filterMode) return false;

          // Team Filter (Has Team vs Free Agent)
          // Default behavior: Remove players with a team from Market unless explicity filtered
          if (profile.teamName) return false;

          if (filterTeam === 'FREE_AGENT' && profile.teamName) return false;
          if (filterTeam === 'HAS_TEAM' && !profile.teamName) return false;
          
          return true;
      });
  }, [playerProfiles, users, searchText, filterPlatform, filterPosition, filterMode, filterTeam]);

  return (
    <div className="p-8">
        <h1 className="text-3xl font-bold text-brand-text mb-2 flex items-center gap-2">
            <Users className="text-brand-primary" /> Mercado da Bola
        </h1>
        <p className="text-brand-textMuted mb-8">Encontre jogadores, monte seu elenco e negocie transferências.</p>

        {/* Filters Bar */}
        <div className="bg-brand-surface p-4 rounded-xl border border-brand-border mb-8 sticky top-0 z-20 shadow-xl backdrop-blur-md bg-opacity-95">
            <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-3 text-brand-textMuted" size={18} />
                    <input 
                        type="text" 
                        placeholder="Buscar por Nick ou Nome..." 
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        className="w-full bg-brand-surfaceHighlight border border-brand-border rounded-lg pl-10 pr-4 py-2.5 text-brand-text focus:border-brand-primary outline-none"
                    />
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 w-full md:w-auto">
                    <select 
                        value={filterPlatform}
                        onChange={(e) => setFilterPlatform(e.target.value)}
                        className="bg-brand-surfaceHighlight border border-brand-border rounded-lg px-3 py-2 text-brand-text text-sm focus:border-brand-primary outline-none"
                    >
                        <option value="">Todas Plataformas</option>
                        {platforms.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>

                    <select 
                        value={filterPosition}
                        onChange={(e) => setFilterPosition(e.target.value)}
                        className="bg-brand-surfaceHighlight border border-brand-border rounded-lg px-3 py-2 text-brand-text text-sm focus:border-brand-primary outline-none"
                    >
                        <option value="">Todas Posições</option>
                        {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>

                    <select 
                        value={filterMode}
                        onChange={(e) => setFilterMode(e.target.value)}
                        className="bg-brand-surfaceHighlight border border-brand-border rounded-lg px-3 py-2 text-brand-text text-sm focus:border-brand-primary outline-none"
                    >
                        <option value="">Todos Modos</option>
                        <option value="VIRTUAL">Virtual</option>
                        <option value="REAL">Presencial</option>
                    </select>

                    <select 
                        value={filterTeam}
                        onChange={(e) => setFilterTeam(e.target.value)}
                        className="bg-brand-surfaceHighlight border border-brand-border rounded-lg px-3 py-2 text-brand-text text-sm focus:border-brand-primary outline-none"
                    >
                        <option value="">Todos Status</option>
                        <option value="FREE_AGENT">Sem Contrato</option>
                        <option value="HAS_TEAM">Com Contrato</option>
                    </select>
                </div>
            </div>
        </div>

        {/* Results Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredPlayers.map(player => {
                const user = users.find(u => u.id === player.userId);
                return (
                    <div key={player.userId} className="bg-brand-surface rounded-xl overflow-hidden border border-brand-border hover:border-brand-primary transition-colors group relative">
                         {/* Card Header (Team or Avatar) */}
                         <div className="h-24 bg-gradient-to-r from-brand-surfaceHighlight to-black relative">
                             {player.teamLogoUrl && (
                                 <div className="absolute inset-0 opacity-30 bg-center bg-cover blur-sm" style={{ backgroundImage: `url(${player.teamLogoUrl})`}}></div>
                             )}
                             <div className="absolute -bottom-8 left-4">
                                 <div className="w-16 h-16 rounded-full bg-brand-surface border-4 border-brand-surface overflow-hidden shadow-lg flex items-center justify-center">
                                     {/* PHOTO PRIORITY: Player Photo > Team Logo > Shield Icon */}
                                     {player.photoUrl ? (
                                         <img src={player.photoUrl} className="w-full h-full object-cover" />
                                     ) : player.teamLogoUrl ? (
                                         <img src={player.teamLogoUrl} className="w-full h-full object-cover" />
                                     ) : (
                                         <div className="w-full h-full flex items-center justify-center bg-brand-surfaceHighlight text-brand-textMuted">
                                             <Shield size={24} />
                                         </div>
                                     )}
                                 </div>
                             </div>
                             
                             {/* Trophies Count */}
                             {player.trophies.length > 0 && (
                                 <div className="absolute top-2 right-2 flex items-center gap-1 bg-yellow-600/20 border border-yellow-600/50 text-yellow-500 px-2 py-1 rounded-full text-[10px] font-bold">
                                     <Trophy size={10} /> {player.trophies.length}
                                 </div>
                             )}
                         </div>

                         <div className="pt-10 px-4 pb-4">
                             <div className="flex justify-between items-start mb-2">
                                 <div>
                                     <h3 className="font-black text-xl text-brand-text italic tracking-wide">{player.nickname}</h3>
                                     <p className="text-xs text-brand-textMuted font-medium">{user?.name}</p>
                                 </div>
                                 <div className="text-right">
                                     {player.teamName ? (
                                         <span className="text-xs font-bold text-brand-primary block">{player.teamName}</span>
                                     ) : (
                                         <span className="text-xs font-bold text-green-500 block">Livre</span>
                                     )}
                                 </div>
                             </div>

                             <div className="flex flex-wrap gap-1 mb-3">
                                 {player.positions.slice(0, 3).map(pos => (
                                     <span key={pos} className="px-2 py-0.5 bg-brand-surfaceHighlight text-brand-text text-[10px] font-bold rounded border border-brand-border">
                                         {pos}
                                     </span>
                                 ))}
                                 {player.positions.length > 3 && (
                                     <span className="px-2 py-0.5 bg-brand-surfaceHighlight text-brand-textMuted text-[10px] rounded">+</span>
                                 )}
                             </div>

                             <div className="flex flex-wrap gap-1 mb-4">
                                 {player.platforms.map(p => (
                                     <span key={p} className="px-1.5 py-0.5 bg-black text-brand-textMuted text-[9px] border border-brand-border rounded">
                                         {p}
                                     </span>
                                 ))}
                             </div>

                             <div className="grid grid-cols-1 gap-2">
                                 {user?.whatsapp && (
                                     <a 
                                        href={`https://wa.me/${user.whatsapp.replace(/\D/g,'')}`} 
                                        target="_blank" 
                                        rel="noreferrer"
                                        className="block w-full text-center bg-brand-primary hover:bg-red-700 text-white font-bold py-2 rounded-lg text-sm transition-colors"
                                     >
                                         Contatar Jogador
                                     </a>
                                 )}
                                 
                                 {/* CONTRACT BUTTON FOR TEAM OWNERS */}
                                 {currentUser?.role === UserRole.TEAM_OWNER && onSendInvite && (
                                     <button 
                                        onClick={() => onSendInvite(player.userId)}
                                        className="block w-full text-center bg-green-600 hover:bg-green-500 text-white font-bold py-2 rounded-lg text-sm transition-colors border border-green-400/20 flex items-center justify-center gap-2"
                                     >
                                        <Hand size={16}/> Enviar Proposta
                                     </button>
                                 )}
                             </div>
                         </div>
                    </div>
                )
            })}
        </div>
        
        {filteredPlayers.length === 0 && (
            <div className="text-center py-20 border-2 border-dashed border-brand-border rounded-xl">
                <Users size={48} className="mx-auto text-brand-textMuted mb-4" />
                <h3 className="text-xl font-bold text-brand-text mb-2">Nenhum jogador encontrado</h3>
                <p className="text-brand-textMuted">Tente ajustar os filtros de busca.</p>
            </div>
        )}
    </div>
  );
};

export default Market;
