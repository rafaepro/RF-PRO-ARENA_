
import React, { useState, useMemo, useEffect } from 'react';
import { User, PlayerProfile, Player, TrophyItem, AppTheme, ContractInvitation, UserRole, ClubPlayer, TeamTactics, ClubData, Tournament, TournamentRegistration, Team } from '../types';
import { Shield, Trophy, Award, Upload, Trash2, Plus, Calendar, Image, Edit, Save, Check, Camera, Lock, Eye, EyeOff, Download, PenTool, Hand, X, Users, Briefcase, UserCog, Zap, Megaphone, Target, ListPlus, Crown, RefreshCw, ChevronRight, ChevronLeft, Menu, LayoutDashboard, User as UserIcon, Star, BarChart, Clock, PenTool as Pen } from '../components/Icons';
import { AWARD_LABELS, POSITIONS } from '../constants';
import { validatePasswordStrength } from '../services/authService';
import UltimateCard from '../components/UltimateCard';
// @ts-ignore
import JSZip from 'jszip';
// @ts-ignore
import html2canvas from 'html2canvas';

interface PlayerDashboardProps {
  user: User;
  profile: PlayerProfile;
  allProfiles?: PlayerProfile[]; 
  playersData: Player[]; 
  onUpdateProfile: (updates: Partial<PlayerProfile>) => void;
  onUpdatePassword?: (oldPass: string, newPass: string) => Promise<{success: boolean, msg: string}>;
  themeColor: string;
  invitations?: ContractInvitation[];
  onRespondInvite?: (inviteId: string, accept: boolean) => void;
  teamData?: ClubData;
  allTournaments?: Tournament[];
  allTeams?: Team[];
  registrations?: TournamentRegistration[];
  onRequestRegistration?: (tournament: Tournament) => void;
  onKickPlayer?: (playerId: string) => void;
}

const FORMATIONS: Record<string, { id: string, name: string, positions: { id: string, label: string, x: number, y: number }[] }> = {
    '4-3-3': {
        id: '4-3-3', name: '4-3-3 Ofensivo',
        positions: [
            { id: 'GK', label: 'GK', x: 50, y: 85 },
            { id: 'LE', label: 'LE', x: 15, y: 72 },
            { id: 'ZGE', label: 'ZGE', x: 38, y: 76 },
            { id: 'ZGD', label: 'ZGD', x: 62, y: 76 },
            { id: 'LD', label: 'LD', x: 85, y: 72 },
            { id: 'VOL', label: 'VOL', x: 50, y: 58 },
            { id: 'MC1', label: 'MC', x: 30, y: 48 },
            { id: 'MC2', label: 'MC', x: 70, y: 48 },
            { id: 'PTE', label: 'PTE', x: 15, y: 20 },
            { id: 'CA', label: 'CA', x: 50, y: 15 },
            { id: 'PTD', label: 'PTD', x: 85, y: 20 },
        ]
    },
    '4-4-2': {
        id: '4-4-2', name: '4-4-2 Clássico',
        positions: [
            { id: 'GK', label: 'GK', x: 50, y: 85 },
            { id: 'LE', label: 'LE', x: 15, y: 72 },
            { id: 'ZGE', label: 'ZGE', x: 38, y: 76 },
            { id: 'ZGD', label: 'ZGD', x: 62, y: 76 },
            { id: 'LD', label: 'LD', x: 85, y: 72 },
            { id: 'ME', label: 'ME', x: 15, y: 45 },
            { id: 'MC1', label: 'MC', x: 40, y: 55 },
            { id: 'MC2', label: 'MC', x: 60, y: 55 },
            { id: 'MD', label: 'MD', x: 85, y: 45 },
            { id: 'CA1', label: 'CA', x: 35, y: 18 },
            { id: 'CA2', label: 'CA', x: 65, y: 18 },
        ]
    }
};

const FIELD_THEMES = [
    { id: 'NEON_3D', name: 'Estilo 3D Neon Claro', customizable: true, previewBg: 'linear-gradient(135deg, #002400, #000)' },
    { id: 'CHAMPIONS', name: 'Champions League', customizable: false, previewBg: 'linear-gradient(135deg, #1e1b4b, #312e81)' },
    { id: 'REAL_GRASS', name: 'Estilo Grama Real 3D', customizable: false, previewBg: 'linear-gradient(135deg, #166534, #14532d)' },
    { id: 'WHITE_MIN', name: 'Branco Minimalista', customizable: false, previewBg: '#e2e8f0' },
    { id: 'AURORA', name: 'Estilo Futurista Aurora', customizable: true, previewBg: 'linear-gradient(135deg, #000, #0c4a6e)' },
];

const getPositionStyle = (position: string) => {
    if (['GK'].includes(position)) return { text: '#facc15', border: '#facc15', bg: 'rgba(250, 204, 21, 0.2)' };
    if (['ZGD', 'ZGE', 'ZGC'].includes(position)) return { text: '#60a5fa', border: '#60a5fa', bg: 'rgba(96, 165, 250, 0.2)' };
    if (['LD', 'LE', 'MD', 'ME', 'PTD', 'PTE', 'ALA'].includes(position)) return { text: '#fb923c', border: '#fb923c', bg: 'rgba(251, 146, 60, 0.2)' };
    if (['VOL', 'MC', 'MEI', 'MLG', 'MAT', 'CAM'].includes(position)) return { text: '#4ade80', border: '#4ade80', bg: 'rgba(74, 222, 128, 0.2)' };
    if (['SA', 'ST', 'CA'].includes(position)) return { text: '#ef4444', border: '#ef4444', bg: 'rgba(239, 68, 68, 0.2)' };
    return { text: '#ffffff', border: '#ffffff', bg: 'rgba(255,255,255,0.1)' };
};

const PlayerDashboard: React.FC<PlayerDashboardProps> = ({ user, profile, allProfiles, playersData, onUpdateProfile, onUpdatePassword, themeColor, invitations = [], onRespondInvite, teamData, allTournaments = [], registrations = [], onRequestRegistration, allTeams = [], onKickPlayer }) => {
  const isTeamOwner = user.role === UserRole.TEAM_OWNER;
  const [activeTab, setActiveTab] = useState<'overview' | 'roster' | 'tactics' | 'competitions' | 'admin' | 'gallery' | 'security' | 'field_config'>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // RESOLUÇÃO DE LOGO SINCRONIZADA
  const resolvedTeamLogo = useMemo(() => {
      if (isTeamOwner) return profile.teamLogoUrl;
      // Se for jogador, tenta buscar a logo atual do perfil do dono do time no sistema (para estar sempre atualizada)
      if (allProfiles && profile.teamName) {
          const ownerProfile = allProfiles.find(p => p.teamName === profile.teamName && p.userId !== profile.userId);
          if (ownerProfile && ownerProfile.teamLogoUrl) return ownerProfile.teamLogoUrl;
      }
      return profile.teamLogoUrl; // Fallback para a logo salva no perfil do jogador
  }, [isTeamOwner, profile, allProfiles]);

  const [fieldTheme, setFieldTheme] = useState('NEON_3D');
  const [fieldCustomColors, setFieldCustomColors] = useState({ primary: '#00ffcc', secondary: '#00ffcc', glow: '#00ffcc' });
  const [itemTitle, setItemTitle] = useState('');
  const [itemType, setItemType] = useState<TrophyItem['type']>('TROPHY');
  const [itemImage, setItemImage] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  const [isEditingTeam, setIsEditingTeam] = useState(false);
  const [editTeamName, setEditTeamName] = useState(profile.teamName || '');
  const [editTeamLogo, setEditTeamLogo] = useState(profile.teamLogoUrl || '');
  const [isEditingPlayer, setIsEditingPlayer] = useState(false);
  const [editNick, setEditNick] = useState(profile.nickname || user.name);
  const [editPhoto, setEditPhoto] = useState(profile.photoUrl || '');
  const [editPlatform, setEditPlatform] = useState<string[]>(profile.platforms || []);
  const [editPos, setEditPos] = useState<string[]>(profile.positions || []);
  const [clubFoundingYear, setClubFoundingYear] = useState(profile.clubData?.foundingYear || new Date().getFullYear().toString());
  const [clubColor1, setClubColor1] = useState(profile.clubData?.primaryColor || '#000000');
  const [clubColor2, setClubColor2] = useState(profile.clubData?.secondaryColor || '#ffffff');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerPos, setNewPlayerPos] = useState('CA');
  const [newPlayerPhoto, setNewPlayerPhoto] = useState('');
  const [showEditRosterModal, setShowEditRosterModal] = useState(false);
  const [editingRosterPlayer, setEditingRosterPlayer] = useState<Partial<ClubPlayer> | null>(null);
  const [editingBadgesText, setEditingBadgesText] = useState('');
  const [tacticFormation, setTacticFormation] = useState(profile.clubData?.tactics?.formation || '4-3-3');
  const [lineup, setLineup] = useState<Record<string, string>>({}); 
  const [tacticCardStyle, setTacticCardStyle] = useState<string>(profile.clubData?.tactics?.style || 'TOTY');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const currentFormation = useMemo(() => FORMATIONS[tacticFormation] || FORMATIONS['4-3-3'], [tacticFormation]);
  const assignedPlayerIds = useMemo(() => Object.values(lineup), [lineup]);
  const [noticeText, setNoticeText] = useState('');
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  useEffect(() => {
      const savedTheme = localStorage.getItem('tactics_field_theme');
      if(savedTheme) setFieldTheme(savedTheme);
      const savedColors = localStorage.getItem('tactics_field_colors');
      if(savedColors) setFieldCustomColors(JSON.parse(savedColors));
  }, []);

  useEffect(() => {
      localStorage.setItem('tactics_field_theme', fieldTheme);
      localStorage.setItem('tactics_field_colors', JSON.stringify(fieldCustomColors));
  }, [fieldTheme, fieldCustomColors]);

  const getLivePlayer = (rosterPlayer: ClubPlayer) => {
      const defaultExtended = { ...rosterPlayer, primaryPos: rosterPlayer.position, secondaryPos: [] as string[], teamLogoUrl: resolvedTeamLogo, since: new Date().getFullYear().toString() };
      if (!allProfiles || !Array.isArray(allProfiles)) return defaultExtended;
      const liveProfile = allProfiles.find(p => p.userId === rosterPlayer.id);
      if (liveProfile) {
          return { ...rosterPlayer, name: liveProfile.nickname || rosterPlayer.name, photoUrl: liveProfile.photoUrl || rosterPlayer.photoUrl, primaryPos: liveProfile.positions?.[0] || rosterPlayer.position, secondaryPos: liveProfile.positions?.slice(1) || [], teamLogoUrl: liveProfile.teamLogoUrl || resolvedTeamLogo, since: liveProfile.clubData?.foundingYear || new Date().getFullYear().toString() };
      }
      return defaultExtended;
  };

  const stats = useMemo(() => {
    const myRecords = playersData.filter(p => p.name.toLowerCase() === user.name.toLowerCase() || p.name.toLowerCase() === profile.nickname.toLowerCase());
    return { goals: myRecords.reduce((sum, r) => sum + r.goals, 0), assists: myRecords.reduce((sum, r) => sum + r.assists, 0), mvps: myRecords.reduce((sum, r) => sum + r.mvps, 0), matches: myRecords.length };
  }, [playersData, user.name, profile.nickname]);

  const roster = useMemo(() => {
      if (isTeamOwner) return profile.clubData?.roster || [];
      return teamData?.roster || [];
  }, [isTeamOwner, profile.clubData?.roster, teamData?.roster]);

  const sortedRoster = useMemo(() => {
      return [...roster].sort((a, b) => {
          const idxA = POSITIONS.indexOf(a.position); const idxB = POSITIONS.indexOf(b.position);
          const safeA = idxA === -1 ? 999 : idxA; const safeB = idxB === -1 ? 999 : idxB;
          return safeA - safeB;
      });
  }, [roster]);

  const myRegistrations = useMemo(() => registrations.filter(r => r.teamOwnerId === user.id), [registrations, user.id]);
  const updateClubData = (updates: any) => {
      const currentClubData = profile.clubData || { foundingYear: new Date().getFullYear().toString(), primaryColor: '#000000', secondaryColor: '#ffffff', roster: [], notices: [], history: [] };
      onUpdateProfile({ clubData: { ...currentClubData, ...updates } });
  };

  const handleNewPlayerPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) { const reader = new FileReader(); reader.onloadend = () => setNewPlayerPhoto(reader.result as string); reader.readAsDataURL(file); }
  };
  
  const handleAddClubPlayer = () => {
      if (!newPlayerName || newPlayerName.trim() === '') { alert('Informe o nome do jogador.'); return; }
      const newP: ClubPlayer = { id: Math.random().toString(36).substr(2, 9), name: newPlayerName, position: newPlayerPos, photoUrl: newPlayerPhoto, status: 'ACTIVE', matches: 0, goals: 0, assists: 0, averageRating: 6.0, kitNumber: undefined, isStar: false, badges: [] };
      const currentRoster = profile.clubData?.roster || [];
      updateClubData({ roster: [...currentRoster, newP] });
      setNewPlayerName(''); setNewPlayerPhoto(''); 
  };
  
  const handleOpenEditModal = (player: ClubPlayer) => { setEditingRosterPlayer({...player}); setEditingBadgesText(player.badges ? player.badges.join(', ') : ''); setShowEditRosterModal(true); };
  const handleUpdateRosterPlayer = () => {
      if (!editingRosterPlayer || !editingRosterPlayer.id) return;
      const currentRoster = profile.clubData?.roster || [];
      const updatedRoster = currentRoster.map(p => { if (p.id === editingRosterPlayer.id) return { ...p, ...editingRosterPlayer, badges: editingBadgesText.split(',').map(s => s.trim()).filter(s => s !== '') }; return p; });
      updateClubData({ roster: updatedRoster }); setShowEditRosterModal(false); setEditingRosterPlayer(null);
  };
  
  const handleRemoveClubPlayer = (id: string) => {
      if(!window.confirm("ATENÇÃO: Deseja remover este jogador do elenco?")) return;
      if (onKickPlayer) onKickPlayer(id);
      else { const currentRoster = profile.clubData?.roster || []; const updatedRoster = currentRoster.filter(p => p.id !== id); updateClubData({ roster: updatedRoster }); }
      const newLineup = { ...lineup }; Object.keys(newLineup).forEach(key => { if (newLineup[key] === id) delete newLineup[key]; }); setLineup(newLineup);
  };
  
  const handleToggleStatus = (id: string, currentStatus: string) => {
      const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : currentStatus === 'SUSPENDED' ? 'INJURED' : 'ACTIVE';
      const currentRoster = profile.clubData?.roster || [];
      updateClubData({ roster: currentRoster.map(p => p.id === id ? { ...p, status: nextStatus as any } : p) });
  };

  const handleSetCaptain = (id: string) => { const currentRoster = profile.clubData?.roster || []; updateClubData({ roster: currentRoster.map(p => ({ ...p, isCaptain: p.id === id })) }); };
  const handlePlayerSelect = (playerId: string) => { setSelectedPlayerId(playerId); };
  const handleFieldClick = (slotId: string) => {
      if (selectedPlayerId) { const newLineup = { ...lineup }; Object.keys(newLineup).forEach(key => { if (newLineup[key] === selectedPlayerId) delete newLineup[key]; }); newLineup[slotId] = selectedPlayerId; setLineup(newLineup); setSelectedPlayerId(null); }
      else { if (lineup[slotId]) { const newLineup = { ...lineup }; delete newLineup[slotId]; setLineup(newLineup); } }
  };
  const handleSaveTactics = () => { updateClubData({ tactics: { ...profile.clubData?.tactics, formation: tacticFormation, style: tacticCardStyle } }); alert('Salvo!'); };
  const handlePostNotice = () => { if(!noticeText) return; const currentNotices = profile.clubData?.notices || []; const newNotice = { id: Math.random().toString(), text: noticeText, date: Date.now() }; updateClubData({ notices: [newNotice, ...currentNotices] }); setNoticeText(''); };
  const handleSaveTeamInfo = () => { if (!editTeamName || editTeamName.trim() === '') { alert('Informe o Nome do Time.'); return; } onUpdateProfile({ teamName: editTeamName, teamLogoUrl: editTeamLogo, clubData: { ...(profile.clubData || { roster: [], notices: [], history: [] } as any), foundingYear: clubFoundingYear, primaryColor: clubColor1, secondaryColor: clubColor2 } }); setIsEditingTeam(false); alert('Atualizado!'); };
  const handleSavePlayerInfo = () => { if (!editNick || editNick.trim() === '') { alert('O Nick é obrigatório.'); return; } onUpdateProfile({ nickname: editNick, photoUrl: editPhoto, platforms: editPlatform, positions: editPos }); setIsEditingPlayer(false); };
  const toggleEditPlatform = (p: string) => { if (editPlatform.includes(p)) setEditPlatform(editPlatform.filter(x => x !== p)); else setEditPlatform([...editPlatform, p]); };
  const toggleEditPos = (p: string) => { if (editPos.includes(p)) setEditPos(editPos.filter(x => x !== p)); else setEditPos([...editPos, p]); };
  const handleAddItem = (e: React.FormEvent) => { e.preventDefault(); if (!itemTitle || !itemImage) return; const newItem: TrophyItem = { id: Math.random().toString(36).substr(2, 9), title: itemTitle, imageUrl: itemImage, type: itemType, date: Date.now() }; onUpdateProfile({ trophies: [...(profile.trophies || []), newItem] }); setItemTitle(''); setItemImage(''); };
  const handleDeleteItem = (id: string) => { if(!window.confirm("Excluir?")) return; onUpdateProfile({ trophies: (profile.trophies || []).filter(t => t.id !== id) }); };
  const handleDownloadGallery = async () => {
      if (!profile.trophies || profile.trophies.length === 0) { alert("Galeria vazia."); return; }
      setIsDownloading(true); const zip = new JSZip(); const folder = zip.folder("cartas_rfpro");
      try {
          for (const item of profile.trophies) { const filename = `${item.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${item.id}.png`; const cardElement = document.getElementById(`card-${item.id}`); if (cardElement) { const canvas = await html2canvas(cardElement, { useCORS: true, scale: 2, backgroundColor: null }); const dataUrl = canvas.toDataURL('image/png'); folder.file(filename, dataUrl.split(',')[1], { base64: true }); } }
          const content = await zip.generateAsync({ type: "blob" }); const url = window.URL.createObjectURL(content); const a = document.createElement("a"); a.href = url; a.download = `galeria_${profile.nickname}.zip`; document.body.appendChild(a); a.click(); window.URL.revokeObjectURL(url); document.body.removeChild(a);
      } catch (error) { console.error(error); alert("Erro."); } finally { setIsDownloading(false); }
  };
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => setItemImage(reader.result as string); reader.readAsDataURL(file); } };
  const handleTeamLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => setEditTeamLogo(reader.result as string); reader.readAsDataURL(file); } };
  const handlePlayerPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => setEditPhoto(reader.result as string); reader.readAsDataURL(file); } };
  const handleChangePassword = async (e: React.FormEvent) => { e.preventDefault(); if (!onUpdatePassword) return; if (newPass !== confirmPass) { alert('Senhas não coincidem.'); return; } const strength = validatePasswordStrength(newPass); if (!strength.valid) { alert(strength.message); return; } const result = await onUpdatePassword(oldPass, newPass); alert(result.msg); if (result.success) { setOldPass(''); setNewPass(''); setConfirmPass(''); } };
  const SIDEBAR_ITEMS = isTeamOwner ? [ { id: 'overview', icon: LayoutDashboard, label: 'Visão Geral' }, { id: 'competitions', icon: Trophy, label: 'Meus Campeonatos' }, { id: 'roster', icon: Users, label: 'Gerir Elenco' }, { id: 'tactics', icon: Target, label: 'Prancheta Tática' }, { id: 'admin', icon: Briefcase, label: 'Admin Clube' }, { id: 'gallery', icon: Crown, label: 'Galeria' }, { id: 'security', icon: Lock, label: 'Segurança' }, { id: 'field_config', icon: PenTool, label: 'Config. Campinho' } ] : [ { id: 'overview', icon: UserIcon, label: 'Visão Geral' }, ...(profile.teamName ? [{ id: 'roster', icon: Users, label: 'Meu Elenco' }] : []), { id: 'gallery', icon: Crown, label: 'Galeria' }, { id: 'security', icon: Lock, label: 'Segurança' } ];
  const platforms = ['PS4', 'PS5', 'XBOX ONE', 'XBOX SERIES', 'PC'];

  return (
    <div className="flex flex-col h-full bg-brand-dark overflow-hidden">
        <style>{getFieldCSS()}</style>
        <div className="bg-brand-surface border-b border-brand-border p-6 flex flex-col md:flex-row items-center gap-6 shadow-xl z-20">
             <div className="relative group shrink-0">
                 <div className={`w-24 h-24 rounded-2xl bg-black border-4 overflow-hidden shadow-2xl relative transition-all ${isEditingTeam ? 'border-brand-primary' : 'border-brand-border'}`}>
                     {isEditingTeam && isTeamOwner ? (
                          <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer absolute inset-0 z-10 bg-black/80 hover:bg-black/90">
                              {editTeamLogo ? <img src={editTeamLogo} className="w-full h-full object-cover opacity-50" alt="Logo Preview" /> : <Camera className="text-white mb-1"/>}
                              <input type="file" hidden accept="image/*" onChange={handleTeamLogoUpload} />
                          </label>
                     ) : (
                         resolvedTeamLogo ? <img src={resolvedTeamLogo} className="w-full h-full object-cover" alt="Club Logo" /> : <Shield size={40} className="text-slate-600 m-auto"/>
                     )}
                 </div>
             </div>
             <div className="flex-1 w-full text-center md:text-left">
                 <div className="flex flex-col md:flex-row justify-between items-start">
                     <div className="w-full">
                         <div className="flex items-center justify-center md:justify-start gap-2">
                            <h1 className="text-3xl font-black text-brand-text italic tracking-wide">{isEditingTeam ? 'Editando Time...' : (profile.teamName || (isTeamOwner ? profile.nickname : 'Sem Clube'))}</h1>
                            {isTeamOwner && <span className="px-2 py-1 bg-yellow-600 text-black text-[10px] font-bold rounded">DONO</span>}
                         </div>
                         {isEditingTeam && isTeamOwner ? (
                             <div className="mt-4 bg-brand-surfaceHighlight p-4 rounded-xl border border-brand-border grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in">
                                 <div><label className="text-[10px] uppercase font-bold text-brand-textMuted">Nome do Time</label><input value={editTeamName} onChange={e=>setEditTeamName(e.target.value)} className="w-full bg-black border border-brand-border p-2 rounded text-white font-bold"/></div>
                                 <div><label className="text-[10px] uppercase font-bold text-brand-textMuted">Ano Fundação</label><input value={clubFoundingYear} onChange={e=>setClubFoundingYear(e.target.value)} className="w-full bg-black border border-brand-border p-2 rounded text-white font-bold"/></div>
                                 <div><label className="text-[10px] uppercase font-bold text-brand-textMuted">Cor Primária</label><input type="color" value={clubColor1} onChange={e=>setClubColor1(e.target.value)} className="w-full h-8 cursor-pointer rounded"/></div>
                                 <div><label className="text-[10px] uppercase font-bold text-brand-textMuted">Cor Secundária</label><input type="color" value={clubColor2} onChange={e=>setClubColor2(e.target.value)} className="w-full h-8 cursor-pointer rounded"/></div>
                                 <div className="md:col-span-2 flex justify-end gap-2 pt-2"><button onClick={() => setIsEditingTeam(false)} className="px-4 py-2 text-xs font-bold text-brand-textMuted">Cancelar</button><button onClick={handleSaveTeamInfo} className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-xs font-bold rounded flex items-center gap-2"><Check size={14}/> Salvar</button></div>
                             </div>
                         ) : (
                             <div className="flex items-center justify-center md:justify-start gap-4 mt-2">
                                 {isTeamOwner ? (
                                     <>
                                        <p className="text-sm text-brand-textMuted font-mono">Fundação: {profile.clubData?.foundingYear || 'N/A'}</p>
                                        <div className="flex gap-1 items-center"><div className="w-4 h-4 rounded-full border border-white/20" style={{backgroundColor: profile.clubData?.primaryColor || '#000'}}></div><div className="w-4 h-4 rounded-full border border-white/20" style={{backgroundColor: profile.clubData?.secondaryColor || '#fff'}}></div></div>
                                        <button onClick={() => { setIsEditingTeam(true); }} className="text-xs font-bold text-brand-primary flex items-center gap-1 hover:opacity-80 transition-colors"><Edit size={12}/> Editar Info</button>
                                     </>
                                 ) : (
                                     <div className="flex items-center gap-4">
                                         <p className="text-brand-text font-bold text-lg">{profile.nickname}</p>
                                         <div className="flex gap-1">{(profile.positions || []).map(p => <span key={p} className="bg-brand-surfaceHighlight px-2 py-0.5 rounded text-[10px] font-bold text-brand-textMuted">{p}</span>)}</div>
                                     </div>
                                 )}
                             </div>
                         )}
                     </div>
                 </div>
             </div>
        </div>
        <div className="flex flex-1 overflow-hidden">
            <div className={`bg-brand-surface border-r border-brand-border transition-all duration-300 flex flex-col ${isSidebarOpen ? 'w-64' : 'w-16'}`}>
                <div className="p-4 border-b border-brand-border flex justify-end"><button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-brand-textMuted hover:text-brand-text">{isSidebarOpen ? <ChevronLeft size={20}/> : <Menu size={20}/>}</button></div>
                <div className="flex-1 overflow-y-auto py-4 space-y-1">
                    {SIDEBAR_ITEMS.map(item => (
                        <button key={item.id} onClick={() => setActiveTab(item.id as any)} className={`w-full flex items-center gap-4 px-4 py-3 transition-colors relative ${activeTab === item.id ? 'text-brand-text bg-brand-primary/10' : 'text-brand-textMuted hover:text-brand-text hover:bg-brand-surfaceHighlight'}`}>
                            {activeTab === item.id && <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-primary"></div>}
                            <item.icon size={20} className={activeTab === item.id ? 'text-brand-primary' : ''} />
                            {isSidebarOpen && <span className="font-bold text-sm">{item.label}</span>}
                        </button>
                    ))}
                </div>
            </div>
            <div className="flex-1 overflow-y-auto bg-brand-dark p-6 custom-scrollbar">
                {activeTab === 'overview' && (
                    <div className="space-y-6 animate-in fade-in">
                        {invitations.length > 0 && onRespondInvite && (
                            <div className="bg-gradient-to-r from-blue-900 to-indigo-900 border border-blue-500/50 rounded-xl p-4 shadow-xl mb-6">
                                <h3 className="text-white font-bold mb-4 flex items-center gap-2"><Megaphone className="text-yellow-400" /> Propostas de Contrato ({invitations.length})</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {invitations.map(inv => (
                                        <div key={inv.id} className="bg-black/40 p-4 rounded-lg flex items-center gap-4 border border-white/10">
                                            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center overflow-hidden border-2 border-white">{inv.senderTeamLogo ? <img src={inv.senderTeamLogo} className="w-full h-full object-cover" alt="Team Logo" /> : <Shield className="text-black"/>}</div>
                                            <div className="flex-1"><p className="text-xs text-blue-200 uppercase font-bold">Proposta de:</p><p className="text-white font-black text-lg leading-none">{inv.senderTeamName}</p></div>
                                            <div className="flex flex-col gap-1"><button onClick={() => onRespondInvite(inv.id, true)} className="bg-green-600 hover:bg-green-500 text-white text-[10px] font-bold px-3 py-1.5 rounded uppercase">Aceitar</button><button onClick={() => onRespondInvite(inv.id, false)} className="bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold px-3 py-1.5 rounded uppercase">Recusar</button></div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-1 space-y-6">
                                <div className="flex justify-center"><UltimateCard item={{ id: 'preview', title: profile.nickname, imageUrl: profile.photoUrl || '', type: 'MVP_AWARD', date: Date.now() }} playerImage={profile.photoUrl} playerPosition={profile.positions?.[0] || 'ST'} /></div>
                                {!isTeamOwner && profile.teamName && (
                                    <div className="bg-brand-surface p-6 rounded-xl border border-brand-border animate-in slide-in-from-bottom-2">
                                        <h3 className="text-sm font-bold text-brand-textMuted uppercase mb-4 flex items-center gap-2"><Briefcase size={16}/> Clube Atual</h3>
                                        <div className="flex items-center gap-4">
                                            <div className="w-16 h-16 bg-black rounded-xl border-2 border-brand-border flex items-center justify-center overflow-hidden shadow-lg">
                                                {resolvedTeamLogo ? <img src={resolvedTeamLogo} className="w-full h-full object-cover" alt="Club Logo" /> : <Shield className="text-slate-600"/>}
                                            </div>
                                            <div><p className="text-xl font-black text-brand-text italic leading-tight uppercase">{profile.teamName}</p><p className="text-green-500 text-xs font-bold flex items-center gap-1"><Check size={12}/> Contrato Ativo</p></div>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="lg:col-span-2 space-y-6">
                                <div className="bg-brand-surface p-6 rounded-xl border border-brand-border"><div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold text-brand-text flex items-center gap-2"><BarChart/> Estatísticas Gerais</h3><div className="text-xs text-brand-textMuted font-mono">ID: {user.id}</div></div><div className="grid grid-cols-4 gap-4 text-center"><div className="bg-brand-surfaceHighlight p-3 rounded-lg border border-brand-border"><div className="text-xs text-brand-textMuted uppercase font-bold">Jogos</div><div className="text-2xl font-black text-brand-text">{stats.matches}</div></div><div className="bg-brand-surfaceHighlight p-3 rounded-lg border border-brand-border"><div className="text-xs text-brand-textMuted uppercase font-bold">Gols</div><div className="text-2xl font-black text-brand-primary">{stats.goals}</div></div><div className="bg-brand-surfaceHighlight p-3 rounded-lg border border-brand-border"><div className="text-xs text-brand-textMuted uppercase font-bold">Assis</div><div className="text-2xl font-black text-blue-400">{stats.assists}</div></div><div className="bg-brand-surfaceHighlight p-3 rounded-lg border border-brand-border"><div className="text-xs text-brand-textMuted uppercase font-bold">MVPs</div><div className="text-2xl font-black text-purple-500">{stats.mvps}</div></div></div></div>
                                <div className="bg-brand-surface p-6 rounded-xl border border-brand-border"><div className="flex justify-between items-start mb-4"><h3 className="text-xl font-bold text-brand-text flex items-center gap-2"><UserIcon/> Dados do Atleta</h3><button onClick={() => setIsEditingPlayer(!isEditingPlayer)} className="text-brand-primary hover:text-white text-xs font-bold flex items-center gap-1">{isEditingPlayer ? 'Cancelar' : <><Edit size={14}/> Editar Perfil</>}</button></div>{isEditingPlayer ? ( <div className="space-y-4 animate-in fade-in"><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div><label className="text-[10px] text-brand-textMuted uppercase font-bold">Nick / Apelido</label><input value={editNick} onChange={e=>setEditNick(e.target.value)} className="w-full bg-black border border-brand-border rounded p-2 text-brand-text"/></div><div><label className="text-[10px] text-brand-textMuted uppercase font-bold">Foto URL (PNG)</label><div className="flex gap-2"><input value={editPhoto} onChange={e=>setEditPhoto(e.target.value)} className="flex-1 bg-black border border-brand-border rounded p-2 text-brand-text text-xs"/><label className="cursor-pointer bg-brand-surfaceHighlight border border-brand-border hover:bg-brand-border p-2 rounded flex items-center justify-center"><Upload size={14}/><input type="file" hidden accept="image/*" onChange={handlePlayerPhotoUpload} /></label></div></div></div><div><label className="text-[10px] text-brand-textMuted uppercase font-bold mb-1 block">Plataformas</label><div className="flex gap-2 flex-wrap">{platforms.map(p => ( <button key={p} onClick={()=>toggleEditPlatform(p)} className={`px-3 py-1 rounded text-xs font-bold border transition-all ${editPlatform.includes(p) ? 'bg-brand-primary border-brand-primary text-white' : 'bg-transparent border-brand-border text-brand-textMuted'}`}>{p}</button> ))}</div></div><div><label className="text-[10px] text-brand-textMuted uppercase font-bold mb-1 block">Posições</label><div className="flex gap-2 flex-wrap">{POSITIONS.map(p => ( <button key={p} onClick={()=>toggleEditPos(p)} className={`px-3 py-1 rounded text-xs font-bold border transition-all ${editPos.includes(p) ? 'bg-green-600 border-green-600 text-white' : 'bg-transparent border-brand-border text-brand-textMuted'}`}>{p}</button> ))}</div></div><button onClick={handleSavePlayerInfo} className="w-full bg-green-600 text-white font-bold py-2 rounded shadow-lg">Salvar Perfil</button></div> ) : ( <div className="space-y-2"><div className="flex gap-2">{(profile.platforms || []).map(p => <span key={p} className="bg-black text-white px-2 py-1 rounded text-[10px] border border-brand-border">{p}</span>)}</div><div className="flex gap-2">{(profile.positions || []).map(p => <span key={p} className="bg-green-900/30 text-green-400 px-2 py-1 rounded text-[10px] border border-green-900 font-bold">{p}</span>)}</div></div> )}</div>
                            </div>
                        </div>
                    </div>
                )}
                {activeTab === 'roster' && (
                    <div className="space-y-6 animate-in fade-in">
                        <div className="bg-brand-surface p-6 rounded-xl border border-brand-border">
                            {isTeamOwner ? (
                                <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4 border-b border-brand-border pb-6">
                                    <div><h2 className="text-2xl font-bold text-brand-text flex items-center gap-2"><Users/> Gestão de Elenco</h2><p className="text-brand-textMuted text-sm">Gerencie contratos, numeração e destaques do time.</p></div>
                                    <div className="w-full md:w-auto bg-brand-surfaceHighlight p-3 rounded-xl border border-brand-border flex flex-col md:flex-row gap-3 items-end"><div className="flex items-center gap-2 w-full md:w-auto"><label className="w-10 h-10 bg-black border border-brand-border rounded-lg flex items-center justify-center cursor-pointer hover:border-brand-primary overflow-hidden relative group shrink-0 transition-colors">{newPlayerPhoto ? (<img src={newPlayerPhoto} className="w-full h-full object-cover" alt="New Player" />) : (<Camera size={18} className="text-brand-textMuted group-hover:text-brand-text"/>)}<input type="file" hidden accept="image/*" onChange={handleNewPlayerPhotoUpload} /></label><div className="flex-1 md:flex-none"><input value={newPlayerName} onChange={e=>setNewPlayerName(e.target.value)} placeholder="Nome do Jogador" className="bg-black border border-brand-border rounded px-3 py-2 text-brand-text text-sm outline-none w-full md:w-40 focus:border-brand-primary transition-colors"/></div></div><div className="flex gap-2 w-full md:w-auto"><select value={newPlayerPos} onChange={e=>setNewPlayerPos(e.target.value)} className="bg-black border border-brand-border rounded px-3 py-2 text-brand-text text-sm outline-none font-bold focus:border-brand-primary transition-colors w-24"> {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)} </select><button onClick={handleAddClubPlayer} className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded font-bold text-sm flex items-center justify-center gap-1 shadow-lg transition-transform hover:scale-105 flex-1 md:flex-none"><Plus size={16}/> Adicionar</button></div></div>
                                </div>
                            ) : (
                                <div className="mb-6"><h2 className="text-xl font-bold text-brand-text flex items-center gap-2"><Users/> Elenco do Time</h2><p className="text-brand-textMuted text-sm">Jogadores registrados oficialmente.</p></div>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {sortedRoster.map(p => {
                                    const livePlayer = getLivePlayer(p);
                                    return (
                                        <div key={p.id} className={`relative bg-gradient-to-br from-brand-surfaceHighlight to-black border rounded-xl overflow-hidden group transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${p.isStar ? 'border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.15)]' : 'border-brand-border hover:border-brand-primary'}`}>
                                            <div className="absolute top-2 left-2 z-10 flex flex-col items-center"><span className="text-2xl font-black text-brand-text leading-none drop-shadow-md">{p.kitNumber || '-'}</span><span className="text-xs font-bold bg-black/50 backdrop-blur px-1.5 rounded text-brand-textMuted border border-white/10 mt-1">{p.position}</span></div>
                                            <div className="absolute top-2 right-2 z-10 flex flex-col items-end gap-1">{p.isCaptain && <Crown size={16} className="text-yellow-500 drop-shadow-md animate-pulse" />}{p.isStar && <Star size={16} className="text-blue-400 drop-shadow-md" />}<div className={`w-3 h-3 rounded-full border border-black shadow-sm ${p.status === 'ACTIVE' ? 'bg-green-500' : p.status === 'SUSPENDED' ? 'bg-red-500' : 'bg-orange-500'}`}></div></div>
                                            <div className="h-40 w-full relative flex items-end justify-center pt-4 overflow-hidden"><div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80 z-0"></div>{livePlayer.photoUrl ? (<img src={livePlayer.photoUrl} className="h-full w-auto object-contain drop-shadow-2xl transform group-hover:scale-110 transition-transform duration-500 z-0" alt="Player" />) : (<UserIcon className="text-brand-textMuted opacity-20 w-24 h-24 mb-4" />)}</div>
                                            <div className="p-3 relative z-10 bg-black/40 backdrop-blur-sm border-t border-white/5"><h3 className="font-bold text-brand-text truncate text-center text-lg">{livePlayer.name}</h3><div className="flex justify-center gap-3 text-[10px] text-brand-textMuted mt-1 mb-2 font-mono"><span><strong className="text-brand-text">{p.matches}</strong> JOG</span><span><strong className="text-brand-primary">{p.goals}</strong> GOL</span><span><strong className="text-yellow-500">{p.averageRating.toFixed(1)}</strong> OVR</span></div>{p.badges && p.badges.length > 0 && (<div className="flex justify-center flex-wrap gap-1 mb-2">{p.badges.map((badge, i) => (<span key={i} className="text-[9px] bg-brand-primary/20 text-brand-primary px-1.5 py-0.5 rounded border border-brand-primary/30 uppercase font-bold">{badge}</span>))}</div>)}{isTeamOwner && (<div className="flex justify-between gap-2 mt-2 pt-2 border-t border-white/10 opacity-60 group-hover:opacity-100 transition-opacity"><button onClick={() => handleToggleStatus(p.id, p.status)} className="p-1.5 rounded hover:bg-white/10 text-brand-textMuted hover:text-white transition-colors" title="Status"><ActivityIcon status={p.status}/></button><div className="flex gap-2"><button onClick={() => handleOpenEditModal(p)} className="p-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white shadow-lg transition-colors" title="Editar"><Edit size={14}/></button><button onClick={() => handleRemoveClubPlayer(p.id)} className="p-1.5 rounded bg-red-600 hover:bg-red-500 text-white shadow-lg transition-colors" title="Remover"><Trash2 size={14}/></button></div></div>)}</div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}
                
                {activeTab === 'tactics' && isTeamOwner && (
                    <div className="flex flex-col xl:flex-row gap-6 animate-in fade-in h-[calc(100vh-150px)]">
                         <div className="w-full xl:w-80 flex flex-col gap-4 shrink-0 h-full overflow-y-auto pr-2 custom-scrollbar">
                             <div className="bg-brand-surface p-4 rounded-xl border border-brand-border shrink-0">
                                 <h3 className="font-bold text-brand-text mb-4 flex items-center gap-2"><Target/> Tática</h3>
                                 <div className="space-y-4">
                                     <div><label className="text-xs text-brand-textMuted uppercase font-bold block mb-1">Formação</label><select value={tacticFormation} onChange={e=>setTacticFormation(e.target.value)} className="w-full bg-brand-surfaceHighlight border border-brand-border p-3 rounded text-brand-text text-sm font-bold focus:border-brand-primary outline-none"> {Object.values(FORMATIONS).map(f => ( <option key={f.id} value={f.id}>{f.name}</option> ))} </select></div>
                                     <div><label className="text-xs text-brand-textMuted uppercase font-bold block mb-1">Estilo da Cartinha</label><select value={tacticCardStyle} onChange={e=>setTacticCardStyle(e.target.value)} className="w-full bg-brand-surfaceHighlight border border-brand-border p-3 rounded text-brand-text text-sm font-bold focus:border-brand-primary outline-none"><option value="TOTY">TOTY Oficial</option><option value="ICON_TOTY">ICON TOTY</option><option value="HONOURABLE">Honourable Mentions</option></select></div>
                                     <button onClick={handleSaveTactics} className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded text-sm shadow-lg flex items-center justify-center gap-2"><Save size={16}/> Salvar Time</button>
                                 </div>
                             </div>
                             <div className="bg-brand-surface p-4 rounded-xl border border-brand-border flex-1 flex flex-col min-h-0"><h3 className="font-bold text-brand-text mb-2 flex items-center gap-2"><Users size={16}/> Elenco ({roster.length})</h3><div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-1">
                                 {/* Comment: Fixing undefined 'rosterForSidebar' variable by using 'sortedRoster' */}
                                 {sortedRoster.map(p => { const livePlayer = getLivePlayer(p); const isAssigned = assignedPlayerIds.includes(p.id); const isSelected = selectedPlayerId === p.id; return ( <button key={p.id} onClick={() => handlePlayerSelect(p.id)} className={`w-full flex items-center justify-between p-2 rounded border transition-all group ${isSelected ? 'bg-brand-primary text-white border-brand-primary shadow-lg scale-[1.02]' : isAssigned ? 'bg-green-900/20 border-green-900/50 text-brand-textMuted opacity-75' : 'bg-brand-surfaceHighlight border-brand-border text-brand-textMuted hover:bg-brand-border'}`}><div className="flex items-center gap-3"><div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs overflow-hidden ${isSelected ? 'bg-white text-brand-primary' : isAssigned ? 'bg-green-800 text-green-200' : 'bg-black text-brand-textMuted'}`}>{livePlayer.photoUrl ? (<img src={livePlayer.photoUrl} className="w-full h-full object-cover" alt="Player" />) : (livePlayer.primaryPos)}</div><div className="text-left"><div className="flex items-center gap-1 mb-0.5">{livePlayer.teamLogoUrl && <img src={livePlayer.teamLogoUrl} className="w-3 h-3 object-contain" alt="Team" />}</div><p className="font-bold text-sm truncate max-w-[120px]">{livePlayer.name}</p>{isAssigned && <span className="text-[9px] text-green-400 uppercase font-bold flex items-center gap-1"><Check size={8}/> Escalado</span>}</div></div></button> ); })}</div></div>
                         </div>
                         <div className="flex-1 relative select-none flex justify-center items-center bg-black/20 rounded-xl border border-brand-border p-4 overflow-hidden"><div className="aspect-video w-full h-full rounded-xl relative overflow-hidden campo-holographic">{resolvedTeamLogo && (<div className="absolute inset-0 flex items-center justify-center z-0 pointer-events-none"><img src={resolvedTeamLogo} className="w-1/3 opacity-20 object-contain drop-shadow-2xl mix-blend-overlay" alt="Watermark" /></div>)}<div className="absolute inset-4 border-2 rounded-lg holo-line"></div><div className="absolute top-[50%] left-4 right-4 h-[1px] bg-transparent border-t border-dashed holo-line"></div><div className="absolute top-[50%] left-[50%] w-24 h-24 border-2 rounded-full -translate-x-1/2 -translate-y-1/2 holo-line"></div>{currentFormation.positions.map(pos => { const playerId = lineup[pos.id]; const p = roster.find(r => r.id === playerId); const player = p ? getLivePlayer(p) : null; const posStyle = player ? getPositionStyle(player.primaryPos) : { text: '#fff', border: '#fff', bg: '' }; return ( <div key={pos.id} onClick={() => handleFieldClick(pos.id)} className={`absolute w-28 h-36 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center cursor-pointer transition-all z-10 ${!!selectedPlayerId && !player ? 'animate-pulse scale-105' : ''}`} style={{ left: `${pos.x}%`, top: `${pos.y}%` }}> {player ? ( <div className={`w-full h-full relative overflow-hidden transition-all duration-300 group-hover:scale-105 border-2 border-[#e5c687] rounded-lg`} style={{ background: 'linear-gradient(135deg, #101c3f 0%, #0f172a 100%)', boxShadow: '0 0 15px rgba(229, 198, 135, 0.4)' }}> <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] animate-[shimmer_3s_infinite] pointer-events-none"></div> {player.photoUrl ? (<img src={player.photoUrl} className="absolute top-1 left-1/2 -translate-x-1/2 w-[90%] h-[80%] object-contain z-10" alt="Player" />) : <UserIcon className="absolute top-4 left-1/2 -translate-x-1/2 text-white/20 w-16 h-16"/>} <div className="absolute top-1 left-1 z-20 flex flex-col items-center gap-0.5"><span className="text-sm font-black leading-none text-[#e5c687]">{player.averageRating?.toFixed(0) || '80'}</span>{resolvedTeamLogo && <img src={resolvedTeamLogo} className="w-8 h-8 object-contain mt-0.5" alt="Club" />}</div> <div className="absolute bottom-0 w-full pt-6 pb-1 flex flex-col items-center justify-end z-20" style={{ background: `linear-gradient(to top, #000 0%, transparent 100%)` }}><span className="text-[10px] font-black uppercase tracking-widest text-[#e5c687] truncate w-full text-center px-1">{player.name}</span><div className="flex items-center gap-1 mt-0.5"><span className="text-[9px] font-bold px-1.5 rounded border" style={{ color: posStyle.text, borderColor: posStyle.border, backgroundColor: 'rgba(0,0,0,0.8)' }}>{player.primaryPos}</span></div></div></div> ) : (<div className={`w-14 h-14 rounded-full border-2 border-dashed flex items-center justify-center backdrop-blur-sm transition-all ${!!selectedPlayerId ? 'border-brand-primary bg-brand-primary/40 text-white' : 'border-white/30 text-white/50 bg-black/20'}`}><span className="text-xs font-bold">{pos.label}</span></div>)} </div> ); })}</div></div>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default PlayerDashboard;

const ActivityIcon = ({status}: {status: string}) => {
    if (status === 'ACTIVE') return <Check size={14} className="text-green-500"/>;
    if (status === 'SUSPENDED') return <X size={14} className="text-red-500"/>;
    return <Clock size={14} className="text-orange-500"/>;
};

const getFieldCSS = () => `
  .campo-holographic { background: radial-gradient(circle at center, #001010 0%, #000 100%); border: 3px solid #00ffcc; box-shadow: 0 0 30px #00ffcc; transform: perspective(1000px) rotateX(10deg); }
  .holo-line { border-color: #00ffcc !important; opacity: 0.4; }
  @keyframes shimmer { 0% { transform: translateX(-150%) skewX(-20deg); } 100% { transform: translateX(150%) skewX(-20deg); } }
`;
