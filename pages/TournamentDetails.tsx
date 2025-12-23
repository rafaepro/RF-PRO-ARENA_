
import React, { useState, useMemo, useEffect } from 'react';
import { Tournament, Team, Match, Player, MatchEvent, TournamentFormat, TournamentAwards, PlayerProfile, TournamentRegistration, User, UserRole, SocialLink, AppTheme } from '../types';
import { POSITIONS, THEME_BACKGROUNDS, AWARD_LABELS, THEME_CONFIGS } from '../constants';
import { Calendar, Users, BarChart, Trophy, Shirt, Plus, Save, Edit, UserPlus, Check, X, Trash2, Award, Shield, RefreshCw, Crown, ListPlus, Search, Filter, LayoutList, ChevronRight, Zap, ChevronLeft, Image, Upload, Hand, Lock, Info, Clock, DollarSign, AlertTriangle, ChevronDown, ChevronUp, Globe, Instagram, Facebook, Twitter, Youtube, Gamepad2, MessageSquare, LinkIcon, Palette } from '../components/Icons';

interface TournamentDetailsProps {
  tournament: Tournament;
  teams: Team[];
  matches: Match[];
  players: Player[];
  playerProfiles?: PlayerProfile[];
  registrations?: TournamentRegistration[]; 
  currentUser?: User;
  isOrganizer: boolean;
  onUpdateMatch: (matchId: string, updates: Partial<Match>) => void;
  onAddPlayer: (teamId: string, player: Partial<Player>) => void;
  onBulkAddPlayers: (teamId: string, names: string[]) => void;
  onUpdateTeam: (teamId: string, updates: Partial<Team>) => void;
  onGenerateMatches: () => void;
  onDeleteTournament: (id: string) => void;
  onResetTournament: (id: string) => void;
  onDistributeAwards: (tournamentId: string, awards: TournamentAwards) => void;
  onAdvanceToKnockout?: (tournamentId: string) => void;
  onMD3Action?: (tournamentId: string) => void;
  onRegistrationAction?: (regId: string, action: 'APPROVE' | 'REJECT') => void;
  onRequestRegistration?: (tournament: Tournament) => void;
  onRemovePlayer?: (playerId: string) => void; 
  onBack: () => void;
  themeColor: string;
  bracketStyle?: 'CHAMPIONS' | 'CLASSIC';
  onUpdateTournament?: (id: string, updates: Partial<Tournament>) => void; 
  onUpdatePlayer?: (playerId: string, updates: Partial<Player>) => void; // Added for position editing
}

const TournamentDetails: React.FC<TournamentDetailsProps> = ({ 
  tournament, teams, matches, players, playerProfiles = [], registrations = [], currentUser, isOrganizer, onUpdateMatch, onAddPlayer, onBulkAddPlayers, onUpdateTeam, onGenerateMatches, onDeleteTournament, onResetTournament, onDistributeAwards, onAdvanceToKnockout, onMD3Action, onRegistrationAction, onRequestRegistration, onRemovePlayer, onBack, themeColor, bracketStyle = 'CHAMPIONS', onUpdateTournament, onUpdatePlayer
}) => {
  const isKnockout = tournament.format === TournamentFormat.KNOCKOUT;
  const isSwiss = tournament.format === TournamentFormat.SWISS;
  const isMD3 = tournament.format === TournamentFormat.MD3;
  const isGroups = tournament.format === TournamentFormat.GROUPS;
  const isLeague = tournament.format === TournamentFormat.LEAGUE;
  const isTeamOwner = currentUser?.role === UserRole.TEAM_OWNER;

  // Decide default tab based on format
  const getDefaultTab = () => {
      if (isKnockout) return 'brackets';
      return 'overview';
  };

  const [activeTab, setActiveTab] = useState<'overview' | 'standings' | 'matches' | 'brackets' | 'teams' | 'registrations' | 'my-roster' | 'marketing' | 'appearance'>(getDefaultTab());
  const [activeGroupId, setActiveGroupId] = useState<string>(tournament.groups[0]?.id || '');
  
  // LEAGUE TURN STATE
  const [standingsFilter, setStandingsFilter] = useState<'ALL' | 'TURN1' | 'TURN2'>('ALL'); // Standings View Mode
  const [matchTurnFilter, setMatchTurnFilter] = useState<number>(1); // Match List View Mode (Turn 1 or 2)

  // Roster Management State
  const [activeRosterTeamId, setActiveRosterTeamId] = useState<string>('');
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterPosFilter, setRosterPosFilter] = useState('');
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkList, setBulkList] = useState('');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerPos, setNewPlayerPos] = useState(POSITIONS[0]);

  // Marketing / Social State
  const [socialName, setSocialName] = useState('');
  const [newSocialUrl, setNewSocialUrl] = useState('');
  const [socialIconMode, setSocialIconMode] = useState<'UPLOAD' | 'URL'>('UPLOAD');
  const [socialIconUrl, setSocialIconUrl] = useState('');
  const [socialX, setSocialX] = useState(50);
  const [socialY, setSocialY] = useState(50);

  // Match Modal State
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [matchHomeScore, setMatchHomeScore] = useState<number>(0);
  const [matchAwayScore, setMatchAwayScore] = useState<number>(0);
  const [matchMvpId, setMatchMvpId] = useState<string>('');
  
  // Awards Modal State
  const [showAwardsModal, setShowAwardsModal] = useState(false);
  const [awardSelections, setAwardSelections] = useState<TournamentAwards>(tournament.awards || {});

  // Registration Modal State
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);

  // Detailed Stats State
  const [homeGoalDetails, setHomeGoalDetails] = useState<{scorer: string, assist: string}[]>([]);
  const [awayGoalDetails, setAwayGoalDetails] = useState<{scorer: string, assist: string}[]>([]);

  // Collapsible Rounds State
  const [expandedRounds, setExpandedRounds] = useState<number[]>([]);

  // Toast State
  const [toast, setToast] = useState<{message: string, type: 'info' | 'error'} | null>(null);
  
  const showToast = (message: string, type: 'info' | 'error' = 'info') => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
  };

  const toggleRound = (round: number) => {
      setExpandedRounds(prev => 
          prev.includes(round) ? prev.filter(r => r !== round) : [...prev, round]
      );
  };

  // Initialize active roster team
  useEffect(() => {
      if (!activeRosterTeamId && teams.length > 0) {
          setActiveRosterTeamId(teams[0].id);
      }
  }, [teams, activeRosterTeamId]);

  // Social Media Handlers
  const handleSocialIconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => setSocialIconUrl(reader.result as string);
          reader.readAsDataURL(file);
      }
  };

  const handleAddSocial = () => {
      if (!newSocialUrl || !onUpdateTournament) return;
      if (!socialName) {
          showToast('Nome da rede social é obrigatório!', 'error');
          return;
      }

      const newLink: SocialLink = {
          id: Math.random().toString(36).substr(2, 9),
          platform: 'CUSTOM',
          name: socialName,
          url: newSocialUrl,
          customIconUrl: socialIconUrl,
          position: { x: socialX, y: socialY }
      };
      onUpdateTournament(tournament.id, { 
          socialLinks: [...(tournament.socialLinks || []), newLink] 
      });
      setNewSocialUrl('');
      setSocialName('');
      setSocialIconUrl('');
      showToast('Rede social adicionada!');
  };

  const handleRemoveSocial = (id: string) => {
      if (!onUpdateTournament) return;
      onUpdateTournament(tournament.id, {
          socialLinks: (tournament.socialLinks || []).filter(l => l.id !== id)
      });
  };

  const hasMatches = useMemo(() => matches.some(m => m.tournamentId === tournament.id), [matches, tournament.id]);
  const hasKnockoutStarted = useMemo(() => matches.some(m => m.tournamentId === tournament.id && m.stage && m.stage !== 'GROUP' && m.stage !== 'SWISS' && m.stage !== 'LEAGUE'), [matches, tournament.id]);
  const isGroupStageFinished = useMemo(() => {
      if (isKnockout || isMD3) return false;
      const relevantMatches = matches.filter(m => m.tournamentId === tournament.id && (m.stage === 'GROUP' || m.stage === 'SWISS' || m.stage === 'LEAGUE' || !m.stage));
      if (relevantMatches.length === 0) return false;
      if (isSwiss) {
          const maxRound = Math.max(...relevantMatches.map(m => m.round), 0);
          const allFinished = relevantMatches.every(m => m.isFinished);
          const totalRounds = tournament.swissRounds || 3;
          return maxRound >= totalRounds && allFinished;
      }
      return relevantMatches.every(m => m.isFinished);
  }, [matches, isGroups, isSwiss, isKnockout, isMD3, isLeague, tournament.id, tournament.swissRounds]);

  const leagueRoundsPerTurn = useMemo(() => {
      const n = teams.length;
      return n % 2 === 0 ? n - 1 : n;
  }, [teams]);

  const hasTurn2Matches = useMemo(() => {
      if (!isLeague) return false;
      return matches.some(m => m.tournamentId === tournament.id && m.round > leagueRoundsPerTurn);
  }, [isLeague, matches, tournament.id, leagueRoundsPerTurn]);

  const isTurn1Finished = useMemo(() => {
      if (!isLeague) return false;
      const turn1Matches = matches.filter(m => m.tournamentId === tournament.id && m.round <= leagueRoundsPerTurn);
      return turn1Matches.length > 0 && turn1Matches.every(m => m.isFinished);
  }, [isLeague, matches, tournament.id, leagueRoundsPerTurn]);

  const myRegistration = useMemo(() => {
    if (!currentUser || currentUser.role !== UserRole.TEAM_OWNER) return null;
    const regs = registrations.filter(r => r.teamOwnerId === currentUser.id && r.tournamentId === tournament.id);
    return regs.length > 0 ? regs.sort((a,b) => b.timestamp - a.timestamp)[0] : null;
  }, [registrations, currentUser, tournament.id]);

  const myTeamInTournament = useMemo(() => {
    if (!currentUser || currentUser.role !== UserRole.TEAM_OWNER) return null;
    return teams.find(t => t.ownerId === currentUser.id);
  }, [teams, currentUser]);

  const myTournamentPlayers = useMemo(() => {
      if (!myTeamInTournament) return [];
      return players.filter(p => p.teamId === myTeamInTournament.id);
  }, [players, myTeamInTournament]);

  const backgroundImage = useMemo(() => {
      if (activeTab === 'standings' && tournament.groupStageBackground) return tournament.groupStageBackground;
      if ((activeTab === 'matches' || activeTab === 'brackets') && tournament.knockoutBackground) return tournament.knockoutBackground;
      return tournament.bannerUrl || (tournament.theme ? THEME_BACKGROUNDS[tournament.theme] : '');
  }, [activeTab, tournament]);

  const bgOpacity = useMemo(() => {
      if ((activeTab === 'matches' || activeTab === 'brackets') && tournament.knockoutBackground) {
          return tournament.knockoutOpacity !== undefined ? tournament.knockoutOpacity / 100 : 0.3;
      }
      return 0.2; 
  }, [activeTab, tournament]);

  useEffect(() => {
      if (tournament.theme) {
          const config = THEME_CONFIGS[tournament.theme];
          if (config) {
              const root = document.documentElement;
              root.style.setProperty('--theme-bg', config.bg);
              root.style.setProperty('--theme-surface', config.surface);
              root.style.setProperty('--theme-surface-highlight', config.surfaceHighlight);
              root.style.setProperty('--theme-border', config.border);
              root.style.setProperty('--theme-primary', config.primary);
              root.style.setProperty('--theme-text-main', config.textMain);
              root.style.setProperty('--theme-text-muted', config.textMuted);
          }
      }
  }, [tournament.theme]);

  const displayMatches = useMemo(() => {
      let filtered = [];
      if (isKnockout) filtered = matches.sort((a, b) => a.id.localeCompare(b.id));
      else if (isSwiss) filtered = matches.sort((a, b) => b.round - a.round); 
      else if (isMD3) filtered = matches.sort((a, b) => (b.round === 99 ? 1 : a.round === 99 ? -1 : a.round - b.round));
      else if (isLeague) {
          if (matchTurnFilter === 1) {
              filtered = matches.filter(m => m.round <= leagueRoundsPerTurn).sort((a,b) => a.round - b.round);
          } else {
              filtered = matches.filter(m => m.round > leagueRoundsPerTurn).sort((a,b) => a.round - b.round);
          }
      } else {
          filtered = matches.filter(m => m.groupId === activeGroupId).sort((a,b) => a.round - b.round);
      }
      return filtered;
  }, [matches, activeGroupId, isSwiss, isMD3, isKnockout, isLeague, matchTurnFilter, leagueRoundsPerTurn]);

  const matchesByRound = useMemo(() => {
      const groups: Record<number, Match[]> = {};
      displayMatches.forEach(m => {
          if (!groups[m.round]) groups[m.round] = [];
          groups[m.round].push(m);
      });
      return groups;
  }, [displayMatches]);

  const sortedTeams = useMemo(() => {
    if (!isLeague) {
        const teamsToShow = (isSwiss || isMD3) ? teams : teams.filter(t => t.groupId === activeGroupId);
        return teamsToShow.sort((a, b) => b.points - a.points || (b.goalsFor - a.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor);
    }
    let relevantMatches = matches.filter(m => m.tournamentId === tournament.id && m.isFinished);
    if (standingsFilter === 'TURN1') relevantMatches = relevantMatches.filter(m => m.round <= leagueRoundsPerTurn);
    else if (standingsFilter === 'TURN2') relevantMatches = relevantMatches.filter(m => m.round > leagueRoundsPerTurn);
    
    const statsMap = new Map<string, Team>();
    teams.forEach(t => {
        statsMap.set(t.id, { ...t, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 });
    });
    relevantMatches.forEach(m => {
        const h = statsMap.get(m.homeTeamId);
        const a = statsMap.get(m.awayTeamId);
        if (h && a && m.homeScore !== null && m.awayScore !== null) {
             const sh = Number(m.homeScore);
             const sa = Number(m.awayScore);
             h.played++; a.played++;
             h.goalsFor += sh; h.goalsAgainst += sa;
             a.goalsFor += sa; a.goalsAgainst += sh;
             if (sh > sa) { h.won++; h.points += 3; a.lost++; }
             else if (sa > sh) { a.won++; a.points += 3; h.lost++; }
             else { h.drawn++; h.points += 1; a.drawn++; a.points += 1; }
        }
    });
    return Array.from(statsMap.values()).sort((a, b) => b.points - a.points || (b.goalsFor - a.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor);
  }, [teams, activeGroupId, isSwiss, isMD3, isLeague, standingsFilter, matches, tournament.id, leagueRoundsPerTurn]);

  const rosterPlayers = useMemo(() => {
      if (!activeRosterTeamId) return [];
      return players.filter(p => {
          if (p.teamId !== activeRosterTeamId) return false;
          if (rosterSearch && !p.name.toLowerCase().includes(rosterSearch.toLowerCase())) return false;
          if (rosterPosFilter && p.position !== rosterPosFilter) return false;
          return true;
      });
  }, [players, activeRosterTeamId, rosterSearch, rosterPosFilter]);

  const bracketData = useMemo(() => {
      const allMatches = matches.filter(m => m.stage && m.stage !== 'GROUP' && m.stage !== 'SWISS' && m.stage !== 'LEAGUE').sort((a,b) => a.id.localeCompare(b.id));
      const r16 = allMatches.filter(m => m.stage === 'R16');
      const quarters = allMatches.filter(m => m.stage === 'QF');
      const semis = allMatches.filter(m => m.stage === 'SF');
      const finals = allMatches.filter(m => m.stage === 'FINAL');
      return { r16, quarters, semis, finals, hasR16: r16.length > 0, hasQuarters: quarters.length > 0 };
  }, [matches]);

  const matchPlayers = useMemo(() => {
      if (!selectedMatch) return { home: [], away: [], all: [] };
      const homeP = players.filter(p => p.teamId === selectedMatch.homeTeamId);
      const awayP = players.filter(p => p.teamId === selectedMatch.awayTeamId);
      return { home: homeP, away: awayP, all: [...homeP, ...awayP] };
  }, [selectedMatch, players]);

  const md3Stats = useMemo(() => {
      if (!isMD3 || teams.length !== 2) return null;
      let wins1 = 0, wins2 = 0;
      const finished = matches.filter(m => m.isFinished);
      finished.forEach(m => {
          if((m.homeScore||0) > (m.awayScore||0)) { if(m.homeTeamId===teams[0].id) wins1++; else wins2++; }
          else if((m.awayScore||0) > (m.homeScore||0)) { if(m.awayTeamId===teams[0].id) wins1++; else wins2++; }
      });
      return { wins1, wins2, finishedCount: finished.length, totalCount: matches.length };
  }, [isMD3, teams, matches]);

  const handleAddPlayer = () => { if (newPlayerName && activeRosterTeamId) { onAddPlayer(activeRosterTeamId, { name: newPlayerName, position: newPlayerPos as any }); setNewPlayerName(''); } };
  const handleBulkImport = () => { const n = bulkList.split('\n').filter(s=>s.trim()); if(n.length && activeRosterTeamId){ onBulkAddPlayers(activeRosterTeamId, n); setBulkList(''); setShowBulkImport(false); } };
  const handleTeamLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file && activeRosterTeamId) { const reader = new FileReader(); reader.onloadend = () => { onUpdateTeam(activeRosterTeamId, { logoUrl: reader.result as string }); }; reader.readAsDataURL(file); } };
  const openMatchModal = (m: Match) => { setSelectedMatch(m); setMatchHomeScore(m.homeScore||0); setMatchAwayScore(m.awayScore||0); setMatchMvpId(m.mvpPlayerId||''); const initialHome = Array(m.homeScore || 0).fill({ scorer: '', assist: '' }); const initialAway = Array(m.awayScore || 0).fill({ scorer: '', assist: '' }); setHomeGoalDetails(initialHome); setAwayGoalDetails(initialAway); };
  
  useEffect(() => { setHomeGoalDetails(prev => { const diff = matchHomeScore - prev.length; if (diff > 0) return [...prev, ...Array(diff).fill({ scorer: '', assist: '' })]; if (diff < 0) return prev.slice(0, matchHomeScore); return prev; }); }, [matchHomeScore]);
  useEffect(() => { setAwayGoalDetails(prev => { const diff = matchAwayScore - prev.length; if (diff > 0) return [...prev, ...Array(diff).fill({ scorer: '', assist: '' })]; if (diff < 0) return prev.slice(0, matchAwayScore); return prev; }); }, [matchAwayScore]);

  const saveMatchDetails = () => { if(selectedMatch) { const events: MatchEvent[] = []; homeGoalDetails.forEach(g => { if (g.scorer) events.push({ type: 'GOAL', playerId: g.scorer }); if (g.assist) events.push({ type: 'ASSIST', playerId: g.assist }); }); awayGoalDetails.forEach(g => { if (g.scorer) events.push({ type: 'GOAL', playerId: g.scorer }); if (g.assist) events.push({ type: 'ASSIST', playerId: g.assist }); }); if (matchMvpId) { events.push({ type: 'MVP', playerId: matchMvpId }); } onUpdateMatch(selectedMatch.id, { homeScore: matchHomeScore, awayScore: matchAwayScore, isFinished: true, mvpPlayerId: matchMvpId, events: events }); setSelectedMatch(null); } };
  const handleSimulateGroupStage = () => { if (!window.confirm("Isso vai gerar placares aleatórios. Continuar?")) return; const pendingMatches = displayMatches.filter(m => !m.isFinished); if (pendingMatches.length === 0) { alert("Não há jogos pendentes."); return; } pendingMatches.forEach(match => { const scoreH = Math.floor(Math.random() * 4); const scoreA = Math.floor(Math.random() * 3); onUpdateMatch(match.id, { homeScore: scoreH, awayScore: scoreA, isFinished: true }); }); alert(`Simulados ${pendingMatches.length} jogos!`); };
  const handleAutoSelectAwards = () => { const sortedByGoals = [...players].sort((a,b) => b.goals - a.goals); const topScorer = sortedByGoals[0]; const sortedByAssists = [...players].sort((a,b) => b.assists - a.assists); const topAssister = sortedByAssists[0]; const sortedByMvp = [...players].sort((a,b) => b.mvps - a.mvps || (b.rating || 0) - (a.rating || 0)); const topMvp = sortedByMvp[0]; const defenders = players.filter(p => ['ZGD','ZGE','ZGC','LD','LE','VOL'].includes(p.position)); const topDefender = defenders.sort((a,b) => (b.rating || 0) - (a.rating || 0))[0]; const gks = players.filter(p => p.position === 'GK'); const topGk = gks.sort((a,b) => (b.rating || 0) - (a.rating || 0))[0]; setAwardSelections({ mvpId: topMvp?.id, bestStrikerId: topScorer?.id, bestMidfielderId: topAssister?.id, bestDefenderId: topDefender?.id, goldenGloveId: topGk?.id }); };

  // Match Cards - UPDATED FOR COMPACTNESS & FLEX/GRID ROBUSTNESS
  const ClassicMatchCard = ({ match }: { match: Match }) => { 
      const h = teams.find(t => t.id === match.homeTeamId); 
      const a = teams.find(t => t.id === match.awayTeamId); 
      const hasHome = h && match.homeTeamId && match.homeTeamId !== 'TBD'; 
      const hasAway = a && match.awayTeamId && match.awayTeamId !== 'TBD'; 
      return ( 
          <div className="bg-brand-surface border border-brand-primary/50 rounded w-full relative z-10 shadow cursor-pointer hover:border-brand-primary transition-all flex flex-col overflow-hidden group" onClick={() => isOrganizer && openMatchModal(match)}> 
              <div className="bg-black/40 text-brand-textMuted text-[9px] text-center font-bold px-1 uppercase tracking-wider py-0.5 border-b border-white/5">{match.stage || 'JOGO'}</div> 
              <div className="p-1.5 grid gap-y-1"> 
                  <div className="flex items-center justify-between gap-2 h-5"> 
                      <div className="flex items-center gap-2 min-w-0 flex-1"> 
                          <div className="w-4 h-4 flex items-center justify-center shrink-0"> {hasHome ? (h.logoUrl ? <img src={h.logoUrl} className="w-full h-full object-contain" /> : <Shield size={10} className="text-brand-textMuted"/>) : <div className="w-4"/>} </div> 
                          <span className="text-[10px] font-bold truncate text-brand-text leading-tight block">{hasHome ? h.name : <span className="text-transparent">-</span>}</span> 
                      </div> 
                      <span className="text-brand-primary font-mono font-black text-xs w-5 text-center shrink-0 bg-black/20 rounded">{match.homeScore ?? '-'}</span> 
                  </div> 
                  <div className="flex items-center justify-between gap-2 h-5"> 
                      <div className="flex items-center gap-2 min-w-0 flex-1"> 
                          <div className="w-4 h-4 flex items-center justify-center shrink-0"> {hasAway ? (a.logoUrl ? <img src={a.logoUrl} className="w-full h-full object-contain" /> : <Shield size={10} className="text-brand-textMuted"/>) : <div className="w-4"/>} </div> 
                          <span className="text-[10px] font-bold truncate text-brand-text leading-tight block">{hasAway ? a.name : <span className="text-transparent">-</span>}</span> 
                      </div> 
                      <span className="text-brand-primary font-mono font-black text-xs w-5 text-center shrink-0 bg-black/20 rounded">{match.awayScore ?? '-'}</span> 
                  </div> 
              </div> 
          </div> 
      ); 
  };

  const NeonMatchCard = ({ match }: { match: Match }) => { 
      const h = teams.find(t => t.id === match.homeTeamId); 
      const a = teams.find(t => t.id === match.awayTeamId); 
      const hasHome = h && match.homeTeamId && match.homeTeamId !== 'TBD'; 
      const hasAway = a && match.awayTeamId && match.awayTeamId !== 'TBD'; 
      return ( 
          <div className="bg-brand-surface border border-brand-primary/40 rounded-lg shadow-[0_0_10px_rgba(var(--theme-primary),0.1)] w-full relative z-10 overflow-hidden cursor-pointer hover:border-brand-primary transition-all hover:shadow-[0_0_15px_rgba(var(--theme-primary),0.3)] flex flex-col" onClick={() => isOrganizer && openMatchModal(match)}> 
              <div className="bg-brand-primary/10 text-brand-primary text-[9px] text-center font-bold px-1 py-0.5 border-b border-brand-primary/20 uppercase tracking-widest">{match.stage || 'VS'}</div> 
              <div className="p-2 grid gap-y-1"> 
                  <div className="flex justify-between items-center gap-2 h-6"> 
                      <div className="flex items-center gap-2 min-w-0 flex-1"> 
                          <div className="w-5 h-5 rounded-full bg-black border border-brand-primary/30 flex items-center justify-center shrink-0 overflow-hidden"> {hasHome ? (h.logoUrl ? <img src={h.logoUrl} className="w-full h-full object-cover"/> : <Shield size={10} className="text-brand-primary"/>) : <div className="w-full h-full bg-transparent"></div>} </div> 
                          <span className="text-[10px] font-bold text-brand-text truncate group-hover:text-brand-primary transition-colors block">{hasHome ? h.name : <span className="text-transparent">-</span>}</span> 
                      </div> 
                      <span className="text-brand-primary font-mono text-sm font-bold drop-shadow-[0_0_3px_rgba(var(--theme-primary),0.8)] min-w-[1.2rem] text-center shrink-0">{match.homeScore ?? '-'}</span> 
                  </div> 
                  <div className="flex justify-between items-center gap-2 h-6"> 
                      <div className="flex items-center gap-2 min-w-0 flex-1"> 
                          <div className="w-5 h-5 rounded-full bg-black border border-brand-primary/30 flex items-center justify-center shrink-0 overflow-hidden"> {hasAway ? (a.logoUrl ? <img src={a.logoUrl} className="w-full h-full object-cover"/> : <Shield size={10} className="text-brand-primary"/>) : <div className="w-full h-full bg-transparent"></div>} </div> 
                          <span className="text-[10px] font-bold text-brand-text truncate group-hover:text-brand-primary transition-colors block">{hasAway ? a.name : <span className="text-transparent">-</span>}</span> 
                      </div> 
                      <span className="text-brand-primary font-mono text-sm font-bold drop-shadow-[0_0_3px_rgba(var(--theme-primary),0.8)] min-w-[1.2rem] text-center shrink-0">{match.awayScore ?? '-'}</span> 
                  </div> 
              </div> 
          </div> 
      ); 
  };

  const MatchCard: React.FC<{ match: Match }> = bracketStyle === 'CHAMPIONS' ? NeonMatchCard : ClassicMatchCard;
  const bracketBgClass = useMemo(() => tournament.knockoutBackground ? 'bg-black/20 backdrop-blur-sm' : bracketStyle === 'CHAMPIONS' ? 'bg-brand-dark' : 'bg-gradient-to-br from-brand-primary via-red-900 to-black', [bracketStyle, tournament.knockoutBackground]);
  const connectorColor = bracketStyle === 'CHAMPIONS' ? 'border-brand-primary/60' : 'border-white/60';
  const pendingRegistrations = registrations.filter(r => r.status === 'PENDING');
  const processedRegistrations = registrations.filter(r => r.status !== 'PENDING');
  const BracketColumn = ({ matches, title, slotHeightClass, isFirstColumn = false, isLastColumn = false }: { matches: Match[], title: string, slotHeightClass: string, isFirstColumn?: boolean, isLastColumn?: boolean }) => ( <div className="flex flex-col"> <div className="text-center text-white/50 text-[10px] font-bold uppercase mb-4 h-4">{title}</div> <div className="flex flex-col justify-center"> {matches.map((m, i) => ( <div key={m.id} className={`${slotHeightClass} flex items-center justify-center relative`}> {!isFirstColumn && <div className={`absolute left-[-1.25rem] w-5 border-b-2 ${connectorColor} top-1/2`}></div>} <div className="w-48"><MatchCard match={m} /></div> {!isLastColumn && ( <> <div className={`absolute right-[-1.25rem] w-5 border-b-2 ${connectorColor} top-1/2`}></div> <div className={`absolute right-[-1.25rem] w-0 border-r-2 ${connectorColor} ${i % 2 === 0 ? 'h-[50%] top-1/2' : 'h-[50%] bottom-1/2'}`}></div> </> )} </div> ))} </div> </div> );

  return (
    <div className="relative min-h-screen flex flex-col">
      {toast && (
          <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-xl shadow-2xl font-bold text-sm flex items-center gap-3 animate-in slide-in-from-top-4 fade-in duration-300 ${toast.type === 'error' ? 'bg-red-600 text-white border border-red-400' : 'bg-brand-primary text-white border border-blue-400'}`}>
              {toast.type === 'error' ? <AlertTriangle size={18}/> : <Info size={18}/>}
              {toast.message}
          </div>
      )}

      {backgroundImage && (
          <div className="fixed inset-0 z-0 bg-cover bg-center transition-all duration-1000" style={{ backgroundImage: `url(${backgroundImage})`, backgroundSize: tournament.bannerSize || 'cover', opacity: bgOpacity }}></div>
      )}
      
      <div className="relative z-10 p-6 flex-1">
          
          {/* HEADER */}
          <div className="bg-brand-surface/80 backdrop-blur-xl p-0 rounded-2xl border border-brand-border shadow-2xl mb-8 overflow-hidden">
              <div className="relative h-48 w-full overflow-hidden">
                  <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${tournament.bannerUrl || THEME_BACKGROUNDS[tournament.theme || 'THEME_EUROPA']})` }}></div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent"></div>
                  
                  <div className="absolute top-4 left-4">
                      <button onClick={onBack} className="bg-black/50 hover:bg-black/70 text-white px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs font-bold transition-all border border-white/10 backdrop-blur-sm"><ChevronLeft size={16}/> Voltar</button>
                  </div>

                  <div className="absolute bottom-6 left-6 right-6 flex flex-col md:flex-row justify-between items-end gap-4">
                      <div className="flex items-center gap-4">
                          <div className="w-16 h-16 md:w-20 md:h-20 bg-brand-surface rounded-xl flex items-center justify-center border-2 border-brand-primary shadow-lg shadow-brand-primary/20">
                              {tournament.trophyIconUrl ? <img src={tournament.trophyIconUrl} className="w-12 h-12 md:w-14 md:h-14 object-contain"/> : <Trophy className="text-brand-primary w-10 h-10 md:w-12 md:h-12"/>}
                          </div>
                          <div>
                              <div className="flex gap-2 mb-1">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${tournament.status === 'ACTIVE' ? 'bg-green-500/20 text-green-400 border-green-500/50' : tournament.status === 'FINISHED' ? 'bg-red-500/20 text-red-400 border-red-500/50' : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50'}`}>
                                      {tournament.status === 'ACTIVE' ? 'Em Andamento' : tournament.status === 'FINISHED' ? 'Finalizado' : 'Inscrições Abertas'}
                                  </span>
                                  {tournament.isOfficial && <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-yellow-500/20 text-yellow-400 border border-yellow-500/50 flex items-center gap-1"><Crown size={10}/> Oficial</span>}
                              </div>
                              <h1 className="text-3xl md:text-4xl font-black text-white italic tracking-wide drop-shadow-lg leading-none">{tournament.name}</h1>
                              <p className="text-slate-300 text-xs md:text-sm font-medium mt-1 flex items-center gap-2">
                                  <span>{tournament.sport}</span> • <span>{tournament.format}</span>
                              </p>
                          </div>
                      </div>

                      {currentUser?.role === UserRole.TEAM_OWNER && onRequestRegistration && (
                         <div>
                             <button 
                                onClick={() => {
                                    if (myTeamInTournament || (myRegistration && myRegistration.status === 'PENDING')) {
                                        showToast("Seu time já está inscrito neste torneio.", 'error');
                                        return;
                                    }
                                    setShowRegistrationModal(true);
                                }}
                                className={`px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg transition-transform hover:scale-105 border-b-4 ${
                                    myTeamInTournament 
                                        ? 'bg-green-600 border-green-800 text-white' 
                                        : myRegistration && myRegistration.status === 'PENDING'
                                            ? 'bg-yellow-600 border-yellow-800 text-white'
                                            : myRegistration && myRegistration.status === 'REJECTED'
                                                ? 'bg-red-600 border-red-800 text-white'
                                                : 'bg-brand-primary border-blue-800 text-white hover:bg-blue-500 animate-pulse'
                                }`}
                             >
                                 {myTeamInTournament ? <Check size={20}/> : myRegistration?.status === 'PENDING' ? <Clock size={20}/> : myRegistration?.status === 'REJECTED' ? <X size={20}/> : <Hand size={20}/>}
                                 {myTeamInTournament ? `Inscrito: ${myTeamInTournament.name}` : myRegistration?.status === 'PENDING' ? 'Aguardando Aprovação' : myRegistration?.status === 'REJECTED' ? 'Inscrição Recusada' : 'Inscrever Meu Time'}
                             </button>
                         </div>
                      )}
                  </div>
              </div>
          </div>

          {/* TABS */}
          <div className="flex gap-2 border-b border-brand-border mb-6 overflow-x-auto pb-1">
              <button onClick={() => setActiveTab('overview')} className={`px-4 py-2 font-bold whitespace-nowrap rounded-t-lg transition-colors flex items-center gap-2 ${activeTab === 'overview' ? 'bg-brand-surfaceHighlight text-brand-text border-b-2 border-brand-primary' : 'text-brand-textMuted hover:text-brand-text hover:bg-brand-surfaceHighlight/50'}`}>
                  <Info size={16}/> Visão Geral
              </button>
              
              {!isKnockout && (
                  <button onClick={() => setActiveTab('standings')} className={`px-4 py-2 font-bold whitespace-nowrap rounded-t-lg transition-colors flex items-center gap-2 ${activeTab === 'standings' ? 'bg-brand-surfaceHighlight text-brand-text border-b-2 border-brand-primary' : 'text-brand-textMuted hover:text-brand-text hover:bg-brand-surfaceHighlight/50'}`}>
                      <BarChart size={16}/> Classificação
                  </button>
              )}
              
              <button onClick={() => setActiveTab('matches')} className={`px-4 py-2 font-bold whitespace-nowrap rounded-t-lg transition-colors flex items-center gap-2 ${activeTab === 'matches' ? 'bg-brand-surfaceHighlight text-brand-text border-b-2 border-brand-primary' : 'text-brand-textMuted hover:text-brand-text hover:bg-brand-surfaceHighlight/50'}`}>
                  <Calendar size={16}/> Jogos
              </button>
              
              {(!isMD3 && !isLeague && (isKnockout || hasKnockoutStarted)) && (
                  <button onClick={() => setActiveTab('brackets')} className={`px-4 py-2 font-bold whitespace-nowrap rounded-t-lg transition-colors flex items-center gap-2 ${activeTab === 'brackets' ? 'bg-brand-surfaceHighlight text-brand-text border-b-2 border-brand-primary' : 'text-brand-textMuted hover:text-brand-text hover:bg-brand-surfaceHighlight/50'}`}>
                      <Trophy size={16}/> Chaveamento
                  </button>
              )}
              
              {isTeamOwner && myTeamInTournament && (
                  <button onClick={() => setActiveTab('my-roster')} className={`px-4 py-2 font-bold whitespace-nowrap rounded-t-lg transition-colors flex items-center gap-2 ${activeTab === 'my-roster' ? 'bg-brand-surfaceHighlight text-brand-text border-b-2 border-brand-primary' : 'text-brand-textMuted hover:text-brand-text hover:bg-brand-surfaceHighlight/50'}`}>
                      <Users size={16}/> Meu Elenco
                  </button>
              )}

              <button onClick={() => setActiveTab('teams')} className={`px-4 py-2 font-bold whitespace-nowrap rounded-t-lg transition-colors flex items-center gap-2 ${activeTab === 'teams' ? 'bg-brand-surfaceHighlight text-brand-text border-b-2 border-brand-primary' : 'text-brand-textMuted hover:text-brand-text hover:bg-brand-surfaceHighlight/50'}`}>
                  <Shield size={16}/> Todos os Times
              </button>
              
              {isOrganizer && (
                  <button onClick={() => setActiveTab('registrations')} className={`px-4 py-2 font-bold whitespace-nowrap rounded-t-lg transition-colors flex items-center gap-2 ${activeTab === 'registrations' ? 'bg-brand-surfaceHighlight text-brand-text border-b-2 border-brand-primary' : 'text-brand-textMuted hover:text-brand-text hover:bg-brand-surfaceHighlight/50'}`}>
                      <Hand size={16}/> Inscrições {pendingRegistrations.length > 0 && <span className="bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded-full">{pendingRegistrations.length}</span>}
                  </button>
              )}

              {/* MARKETING TAB FOR ORGANIZERS */}
              {isOrganizer && (
                  <button onClick={() => setActiveTab('marketing')} className={`px-4 py-2 font-bold whitespace-nowrap rounded-t-lg transition-colors flex items-center gap-2 ${activeTab === 'marketing' ? 'bg-brand-surfaceHighlight text-brand-text border-b-2 border-brand-primary' : 'text-brand-textMuted hover:text-brand-text hover:bg-brand-surfaceHighlight/50'}`}>
                      <Globe size={16}/> Divulgação
                  </button>
              )}

              {/* NEW APPEARANCE TAB FOR ORGANIZERS */}
              {isOrganizer && (
                  <button onClick={() => setActiveTab('appearance')} className={`px-4 py-2 font-bold whitespace-nowrap rounded-t-lg transition-colors flex items-center gap-2 ${activeTab === 'appearance' ? 'bg-brand-surfaceHighlight text-brand-text border-b-2 border-brand-primary' : 'text-brand-textMuted hover:text-brand-text hover:bg-brand-surfaceHighlight/50'}`}>
                      <Palette size={16}/> Aparência
                  </button>
              )}
          </div>

          <div className="bg-brand-surface/90 backdrop-blur rounded-xl border border-brand-border min-h-[400px] shadow-2xl relative overflow-hidden">
              
              {/* --- APPEARANCE TAB --- */}
              {activeTab === 'appearance' && isOrganizer && (
                  <div className="p-6 animate-in fade-in">
                      <h3 className="text-xl font-bold text-brand-text mb-4 flex items-center gap-2"><Palette/> Tema do Campeonato</h3>
                      <p className="text-sm text-brand-textMuted mb-6">Escolha um estilo visual personalizado para este torneio. Isso alterará as cores de toda a página de detalhes para os visitantes.</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {Object.entries(THEME_CONFIGS).map(([key, config]) => {
                              const isActive = tournament.theme === key;
                              return (
                                  <div 
                                      key={key} 
                                      className={`rounded-xl border-2 cursor-pointer relative overflow-hidden group transition-all ${isActive ? 'border-brand-primary ring-2 ring-brand-primary/30' : 'border-brand-border hover:border-brand-primary'}`}
                                      onClick={() => {
                                          if (onUpdateTournament) {
                                              onUpdateTournament(tournament.id, { theme: key as AppTheme });
                                          }
                                      }}
                                  >
                                      {/* Preview Color Strip */}
                                      <div className="h-16 w-full flex items-center justify-center relative" style={{ background: config.bg }}>
                                          <div className="absolute inset-0 opacity-20" style={{ background: config.surface }}></div>
                                          <div className="h-8 w-8 rounded-full flex items-center justify-center shadow-lg" style={{ background: config.surface, border: `2px solid ${config.border}` }}>
                                              <Trophy size={16} style={{ color: config.primary }} />
                                          </div>
                                      </div>
                                      <div className="p-3 bg-brand-surfaceHighlight">
                                          <div className="flex justify-between items-center">
                                              <h3 className="font-bold text-brand-text text-sm">{config.name}</h3>
                                              {isActive && <Check size={16} className="text-green-500"/>}
                                          </div>
                                      </div>
                                  </div>
                              );
                          })}
                      </div>
                  </div>
              )}

              {/* ... (Existing tabs remain unchanged) ... */}
              {activeTab === 'marketing' && isOrganizer && (
                  <div className="p-6 animate-in fade-in">
                      <h3 className="text-xl font-bold text-brand-text mb-4 flex items-center gap-2"><Globe/> Redes Sociais do Campeonato</h3>
                      
                      {!tournament.isOfficial ? (
                          <div className="flex flex-col items-center justify-center p-12 bg-black/30 border border-dashed border-slate-700 rounded-xl text-center">
                              <div className="bg-slate-800 p-4 rounded-full mb-4 shadow-inner">
                                  <Lock size={32} className="text-slate-400" />
                              </div>
                              <h4 className="text-lg font-bold text-brand-text mb-2">Recurso Bloqueado</h4>
                              <p className="text-brand-textMuted max-w-md text-sm">
                                  A gestão de redes sociais externas é exclusiva para campeonatos 
                                  <span className="text-yellow-500 font-bold mx-1">OFICIAIS</span>.
                              </p>
                              <p className="text-brand-textMuted text-xs mt-4 bg-brand-surfaceHighlight p-3 rounded border border-brand-border">
                                  Solicite a oficialização ao administrador para liberar este módulo.
                              </p>
                          </div>
                      ) : (
                          <>
                              <p className="text-sm text-brand-textMuted mb-6">
                                  Configure links que aparecerão na tela de login como <span className="text-yellow-500 font-bold">Links Oficiais</span>. 
                                  <span className="block mt-1 text-xs text-yellow-500/70">Nota: O posicionamento é livre (0-100% da tela). Teste para não cobrir elementos importantes.</span>
                              </p>

                              <div className="bg-brand-surfaceHighlight border border-brand-border p-4 rounded-xl mb-6 shadow-inner">
                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end mb-4">
                                      <div className="lg:col-span-2">
                                          <label className="text-xs font-bold text-brand-textMuted uppercase mb-1 block">Nome da Rede Social</label>
                                          <input 
                                              value={socialName} 
                                              onChange={e=>setSocialName(e.target.value)} 
                                              placeholder="Ex: Instagram Oficial, Canal YouTube..." 
                                              className="w-full bg-black border border-brand-border rounded p-2 text-white text-sm outline-none focus:border-brand-primary"
                                          />
                                      </div>
                                      <div className="lg:col-span-2">
                                          <label className="text-xs font-bold text-brand-textMuted uppercase mb-1 block">Link / URL</label>
                                          <input value={newSocialUrl} onChange={e=>setNewSocialUrl(e.target.value)} placeholder="https://..." className="w-full bg-black border border-brand-border rounded p-2 text-white text-sm outline-none focus:border-brand-primary"/>
                                      </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                                      {/* ICON CONFIG */}
                                      <div className="bg-black/30 p-3 rounded border border-brand-border">
                                          <label className="text-xs font-bold text-brand-textMuted uppercase mb-2 block">Ícone / Logotipo</label>
                                          <div className="flex gap-2 mb-3">
                                              <button 
                                                  onClick={() => setSocialIconMode('UPLOAD')} 
                                                  className={`flex-1 py-1.5 text-xs font-bold rounded ${socialIconMode === 'UPLOAD' ? 'bg-brand-primary text-white' : 'bg-brand-surface border border-brand-border text-brand-textMuted'}`}
                                              >
                                                  Upload Arquivo
                                              </button>
                                              <button 
                                                  onClick={() => setSocialIconMode('URL')} 
                                                  className={`flex-1 py-1.5 text-xs font-bold rounded ${socialIconMode === 'URL' ? 'bg-brand-primary text-white' : 'bg-brand-surface border border-brand-border text-brand-textMuted'}`}
                                              >
                                                  Link Direto
                                              </button>
                                          </div>
                                          
                                          {socialIconMode === 'UPLOAD' ? (
                                              <label className="flex items-center justify-center gap-2 cursor-pointer bg-brand-surface hover:bg-brand-surfaceHighlight text-brand-text border border-brand-border rounded p-2 text-xs transition-colors h-10">
                                                  <Upload size={14}/> {socialIconUrl ? 'Imagem Carregada' : 'Escolher PNG/JPG'}
                                                  <input type="file" hidden accept="image/*" onChange={handleSocialIconUpload} />
                                              </label>
                                          ) : (
                                              <input 
                                                  value={socialIconUrl} 
                                                  onChange={e=>setSocialIconUrl(e.target.value)} 
                                                  placeholder="https://imgur.com/..." 
                                                  className="w-full bg-black border border-brand-border rounded p-2 text-white text-xs h-10 outline-none"
                                              />
                                          )}

                                          {socialIconUrl && (
                                              <div className="mt-3 flex items-center justify-center bg-black/50 p-2 rounded border border-brand-border relative">
                                                  <img src={socialIconUrl} className="w-10 h-10 object-contain" alt="Preview"/>
                                                  <button onClick={() => setSocialIconUrl('')} className="absolute -top-2 -right-2 bg-red-600 rounded-full p-1 text-white hover:scale-110 transition-transform"><X size={10}/></button>
                                              </div>
                                          )}
                                      </div>

                                      {/* POSITION CONFIG */}
                                      <div className="bg-black/30 p-3 rounded border border-brand-border h-full flex flex-col justify-between">
                                          <div>
                                              <label className="text-xs font-bold text-brand-textMuted uppercase mb-1 flex justify-between">Posição Horizontal (X): {socialX}%</label>
                                              <input type="range" min="0" max="100" value={socialX} onChange={e=>setSocialX(parseInt(e.target.value))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-primary mb-3"/>
                                          
                                              <label className="text-xs font-bold text-brand-textMuted uppercase mb-1 flex justify-between">Posição Vertical (Y): {socialY}%</label>
                                              <input type="range" min="0" max="100" value={socialY} onChange={e=>setSocialY(parseInt(e.target.value))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-primary"/>
                                          </div>
                                          <button onClick={handleAddSocial} className="bg-green-600 hover:bg-green-500 text-white font-bold py-2 rounded text-sm flex items-center justify-center gap-2 mt-4 w-full shadow-lg"><Plus size={16}/> Adicionar Rede Oficial</button>
                                      </div>
                                  </div>
                              </div>

                              <div className="space-y-2">
                                  <h4 className="text-sm font-bold text-brand-text uppercase mb-2 flex items-center gap-2"><Crown size={14} className="text-yellow-500"/> Redes Ativas</h4>
                                  {tournament.socialLinks && tournament.socialLinks.length > 0 ? (
                                      tournament.socialLinks.map((link, idx) => (
                                          <div key={link.id} className="flex justify-between items-center bg-black/40 p-3 rounded border border-brand-border hover:border-yellow-500/50 transition-colors">
                                              <div className="flex items-center gap-3">
                                                  <div className="bg-brand-primary/10 p-2 rounded text-brand-primary border border-brand-primary/30 w-10 h-10 flex items-center justify-center overflow-hidden">
                                                      {link.customIconUrl ? (
                                                          <img src={link.customIconUrl} className="w-full h-full object-contain"/>
                                                      ) : (
                                                          <LinkIcon size={16}/>
                                                      )}
                                                  </div>
                                                  <div>
                                                      <p className="text-sm font-bold text-brand-text">{link.name || link.platform}</p>
                                                      <a href={link.url} target="_blank" rel="noreferrer" className="text-[10px] text-brand-textMuted truncate max-w-[200px] hover:text-brand-primary hover:underline block">{link.url}</a>
                                                  </div>
                                              </div>
                                              <div className="flex items-center gap-4">
                                                  <span className="text-[10px] text-brand-textMuted font-mono bg-black px-2 py-1 rounded border border-slate-800">Pos: {link.position?.x}% / {link.position?.y}%</span>
                                                  <button onClick={() => handleRemoveSocial(link.id)} className="text-red-500 hover:text-white p-2 hover:bg-red-500/20 rounded transition-colors"><Trash2 size={16}/></button>
                                              </div>
                                          </div>
                                      ))
                                  ) : (
                                      <p className="text-sm text-brand-textMuted italic bg-black/20 p-4 rounded text-center border border-dashed border-slate-700">Nenhuma rede social configurada para este campeonato.</p>
                                  )}
                              </div>
                          </>
                      )}
                  </div>
              )}

              {/* ... (Existing tabs code: overview, standings, matches, etc. remains unchanged) ... */}
              {activeTab === 'overview' && (
                  <div className="p-6 md:p-8 animate-in fade-in">
                      {/* ... existing overview content ... */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                          <div className="bg-brand-surfaceHighlight border border-brand-border p-4 rounded-xl flex items-center gap-4">
                              <div className="p-3 bg-blue-500/20 rounded-full text-blue-400"><Users size={24}/></div>
                              <div>
                                  <p className="text-brand-textMuted text-xs font-bold uppercase">Times Inscritos</p>
                                  <p className="text-2xl font-black text-brand-text">{teams.length}</p>
                              </div>
                          </div>
                          <div className="bg-brand-surfaceHighlight border border-brand-border p-4 rounded-xl flex items-center gap-4">
                              <div className="p-3 bg-green-500/20 rounded-full text-green-400"><Calendar size={24}/></div>
                              <div>
                                  <p className="text-brand-textMuted text-xs font-bold uppercase">Criado em</p>
                                  <p className="text-xl font-bold text-brand-text">{new Date(tournament.createdAt || Date.now()).toLocaleDateString()}</p>
                              </div>
                          </div>
                          {tournament.entryFee && (
                              <div className="bg-brand-surfaceHighlight border border-brand-border p-4 rounded-xl flex items-center gap-4">
                                  <div className="p-3 bg-yellow-500/20 rounded-full text-yellow-400"><DollarSign size={24}/></div>
                                  <div>
                                      <p className="text-brand-textMuted text-xs font-bold uppercase">Valor Inscrição</p>
                                      <p className="text-xl font-bold text-brand-text">R$ {tournament.entryFee}</p>
                                  </div>
                              </div>
                          )}
                      </div>
                      <h3 className="text-xl font-bold text-brand-text mb-4 flex items-center gap-2 border-b border-brand-border pb-2"><Shield size={20} className="text-brand-primary"/> Times Participantes Confirmados</h3>
                      {teams.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                              {teams.map(team => (
                                  <div key={team.id} className="bg-black/40 border border-brand-border p-4 rounded-xl flex items-center gap-4 hover:border-brand-primary transition-colors cursor-default">
                                      <div className="w-12 h-12 bg-brand-surface rounded-full flex items-center justify-center overflow-hidden border border-brand-border shrink-0">
                                          {team.logoUrl ? <img src={team.logoUrl} className="w-full h-full object-cover"/> : <Shield className="text-slate-600"/>}
                                      </div>
                                      <div>
                                          <p className="font-bold text-brand-text truncate">{team.name}</p>
                                          <p className="text-xs text-green-500 font-bold flex items-center gap-1"><Check size={10}/> Aprovado</p>
                                      </div>
                                  </div>
                              ))}
                          </div>
                      ) : (
                          <div className="text-center py-10 bg-brand-surfaceHighlight rounded-xl border border-dashed border-brand-border"><Users size={32} className="text-brand-textMuted mx-auto mb-2 opacity-50"/><p className="text-brand-textMuted">Nenhum time inscrito ou aprovado ainda.</p></div>
                      )}
                  </div>
              )}

              {/* ... (Include existing logic for my-roster, registrations, matches, standings, teams, brackets) ... */}
              
              {/* Re-inserting other tabs for completeness of the file */}
              {activeTab === 'my-roster' && myTeamInTournament && (
                  <div className="p-6 md:p-8 animate-in fade-in">
                      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                          <div><h3 className="text-2xl font-black text-brand-text italic uppercase flex items-center gap-2">{myTeamInTournament.name}</h3><p className="text-brand-textMuted text-sm">Elenco oficial registrado.</p></div>
                          <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-200 px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 max-w-md"><Info size={16}/><span>Snapshot do elenco na inscrição.</span></div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                          {myTournamentPlayers.map(p => (
                              <div key={p.id} className="bg-brand-surfaceHighlight border border-brand-border p-3 rounded-xl flex items-center gap-3 relative overflow-hidden group hover:border-brand-primary transition-all">
                                  <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center font-bold text-xs text-brand-textMuted border border-brand-border shrink-0 z-10">{p.position}</div>
                                  <div className="flex-1 z-10"><p className="font-bold text-brand-text text-sm truncate">{p.name}</p>{p.rating !== undefined && (<div className="flex items-center gap-1 mt-0.5"><span className="text-[10px] text-brand-textMuted uppercase font-bold">OVR</span><span className={`text-xs font-black ${p.rating >= 8 ? 'text-green-500' : p.rating >= 6 ? 'text-yellow-500' : 'text-red-500'}`}>{p.rating.toFixed(1)}</span></div>)}</div>
                                  {p.photoUrl && (<img src={p.photoUrl} className="absolute right-[-10px] bottom-[-10px] w-20 h-20 object-cover opacity-20 grayscale group-hover:grayscale-0 group-hover:opacity-40 transition-all z-0 pointer-events-none"/>)}
                              </div>
                          ))}
                      </div>
                      {myTournamentPlayers.length === 0 && <div className="text-center py-10"><p className="text-brand-textMuted">Nenhum jogador encontrado.</p></div>}
                  </div>
              )}

              {activeTab === 'registrations' && isOrganizer && (
                  <div className="p-6">
                      <h3 className="text-xl font-bold text-brand-text mb-6 flex items-center gap-2"><Hand/> Gestão de Inscrições</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div>
                              <h4 className="text-yellow-500 font-bold mb-4 flex items-center gap-2"><Zap size={16}/> Pendentes ({pendingRegistrations.length})</h4>
                              <div className="space-y-4">
                                  {pendingRegistrations.map(reg => (
                                      <div key={reg.id} className="bg-brand-surfaceHighlight border border-yellow-500/30 p-4 rounded-lg flex flex-col gap-3">
                                          <div className="flex items-center gap-3"><div className="w-12 h-12 bg-black rounded border border-brand-border flex items-center justify-center overflow-hidden">{reg.teamLogoUrl ? <img src={reg.teamLogoUrl} className="w-full h-full object-cover"/> : <Shield className="text-slate-500"/>}</div><div><p className="text-brand-text font-bold">{reg.teamName}</p><p className="text-brand-textMuted text-xs">Solicitado: {new Date(reg.timestamp).toLocaleString()}</p>{reg.roster && <p className="text-[10px] text-green-400 font-bold mt-1 flex items-center gap-1"><Check size={10}/> Elenco Anexado ({reg.roster.length} jogadores)</p>}</div></div>
                                          <div className="flex gap-2"><button onClick={() => onRegistrationAction && onRegistrationAction(reg.id, 'APPROVE')} className="flex-1 bg-green-600 hover:bg-green-500 text-white py-2 rounded font-bold text-xs flex items-center justify-center gap-1"><Check size={14}/> Aprovar Time</button><button onClick={() => onRegistrationAction && onRegistrationAction(reg.id, 'REJECT')} className="flex-1 bg-red-600 hover:bg-red-500 text-white py-2 rounded font-bold text-xs flex items-center justify-center gap-1"><X size={14}/> Recusar</button></div>
                                      </div>
                                  ))}
                                  {pendingRegistrations.length === 0 && <p className="text-brand-textMuted text-sm italic">Nenhuma solicitação pendente.</p>}
                              </div>
                          </div>
                          <div><h4 className="text-brand-textMuted font-bold mb-4 flex items-center gap-2"><ListPlus size={16}/> Histórico Recente</h4><div className="space-y-2 opacity-70">{processedRegistrations.slice(0, 5).map(reg => (<div key={reg.id} className="bg-brand-surfaceHighlight p-3 rounded flex justify-between items-center"><span className="text-brand-text text-sm font-bold">{reg.teamName}</span><span className={`text-[10px] px-2 py-0.5 rounded font-bold ${reg.status === 'APPROVED' ? 'bg-green-900 text-green-400' : 'bg-red-900 text-red-400'}`}>{reg.status === 'APPROVED' ? 'APROVADO' : 'RECUSADO'}</span></div>))}</div></div>
                      </div>
                  </div>
              )}

              {activeTab === 'matches' && (
                  <div className="p-6">
                      {/* Removed the inline style block for .match-grid */}
                      {isMD3 && isOrganizer && onMD3Action && (
                          <div className="bg-brand-surfaceHighlight border-2 border-brand-primary/30 p-4 rounded-xl mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
                              <div><h3 className="text-brand-text font-bold text-lg flex items-center gap-2"><Zap size={18} className="text-brand-primary"/> Gestão do Desafio</h3><p className="text-brand-textMuted text-sm">Controle jogos extras e finais.</p></div>
                              <div className="flex items-center gap-4">
                                  {teams.length === 2 && md3Stats && (<div className="bg-black px-4 py-2 rounded text-sm font-bold border border-brand-border"><span className="text-slate-400 mr-2">PLACAR SÉRIE:</span><span className="text-white">{md3Stats.wins1}</span> x <span className="text-white">{md3Stats.wins2}</span></div>)}
                                  {teams.length === 2 && md3Stats && ( <> {(md3Stats.finishedCount === 1 && md3Stats.totalCount === 1) && (<button onClick={() => onMD3Action(tournament.id)} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded font-bold text-sm shadow-lg flex items-center gap-2"><RefreshCw size={14}/> Gerar Jogo de Volta</button>)} {(md3Stats.wins1 === 1 && md3Stats.wins2 === 1 && md3Stats.totalCount < 3) && (<button onClick={() => onMD3Action(tournament.id)} className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded font-bold text-sm shadow-lg flex items-center gap-2 animate-pulse"><Zap size={14}/> Gerar Jogo Decisivo (Nega)</button>)} </> )}
                                  {teams.length >= 3 && (<button onClick={() => onMD3Action(tournament.id)} className="bg-yellow-600 hover:bg-yellow-500 text-white px-4 py-2 rounded font-bold text-sm shadow-lg flex items-center gap-2"><Crown size={14}/> Gerar Grande Final (Top 2)</button>)}
                              </div>
                          </div>
                      )}
                      
                      {isLeague && (
                          <div className="flex gap-2 mb-6 items-center">
                              <button onClick={() => setMatchTurnFilter(1)} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${matchTurnFilter === 1 ? 'bg-brand-primary text-white shadow-lg' : 'bg-brand-surfaceHighlight text-brand-textMuted hover:bg-brand-border'}`}>1º Turno (Ida)</button>
                              {tournament.doubleRoundRobin && ( <button onClick={() => { if (hasTurn2Matches) setMatchTurnFilter(2); }} disabled={!hasTurn2Matches} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${matchTurnFilter === 2 ? 'bg-brand-primary text-white shadow-lg' : hasTurn2Matches ? 'bg-brand-surfaceHighlight text-brand-textMuted hover:bg-brand-border' : 'bg-black/20 text-slate-600 cursor-not-allowed border border-dashed border-slate-700'}`}> {hasTurn2Matches ? '2º Turno (Volta)' : '2º Turno (Bloqueado)'} </button> )}
                              {isOrganizer && tournament.doubleRoundRobin && !hasTurn2Matches && isTurn1Finished && matchTurnFilter === 1 && ( <button onClick={onGenerateMatches} className="ml-auto bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded font-bold text-xs flex items-center gap-2 shadow-lg animate-pulse"> <Check size={14}/> Finalizar 1º Turno (Gerar Returno) </button> )}
                          </div>
                      )}

                      {!isSwiss && !isMD3 && !isKnockout && !isLeague && tournament.groups.length > 1 && (
                          <div className="flex gap-2 mb-6 overflow-x-auto">{tournament.groups.map(group => (<button key={group.id} onClick={() => setActiveGroupId(group.id)} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeGroupId === group.id ? 'bg-brand-primary text-white' : 'bg-brand-surfaceHighlight text-brand-textMuted'}`}>{group.name}</button>))}</div>
                      )}

                      {isOrganizer && !hasMatches && (
                          <div className="flex flex-col items-center justify-center py-16 bg-black/20 rounded-xl border border-dashed border-brand-border mb-6">
                              <Calendar size={48} className="text-brand-textMuted mb-4 opacity-50"/><h4 className="text-lg font-bold text-brand-text mb-2">Tabela de Jogos Vazia</h4><p className="text-brand-textMuted text-sm text-center max-w-md mb-6">{isSwiss ? 'Inicie a 1ª rodada do Sistema Suíço.' : isKnockout ? 'Gere o chaveamento inicial.' : isLeague ? 'Gere a tabela do 1º Turno.' : 'Configure os confrontos.'}</p><button onClick={onGenerateMatches} className="bg-brand-primary hover:bg-blue-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg transform hover:scale-105 transition-all"><RefreshCw size={20}/> Gerar Jogos</button>
                          </div>
                      )}

                      {isSwiss && isOrganizer && hasMatches && !isGroupStageFinished && (
                          <div className="flex justify-center mb-6"><button onClick={onGenerateMatches} className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg"><RefreshCw size={20}/> Gerar Próxima Rodada (Suíço)</button></div>
                      )}

                      {isOrganizer && (isKnockout || isGroupStageFinished) && !hasKnockoutStarted && hasMatches && !isLeague && (
                          <div className="flex flex-col items-center justify-center py-12 bg-black/20 rounded-xl border border-dashed border-brand-border mb-6 animate-in fade-in">
                              <Trophy size={48} className="text-yellow-500 mb-4 opacity-80"/><h4 className="text-lg font-bold text-brand-text mb-2">Chaveamento Disponível</h4><p className="text-brand-textMuted text-sm text-center max-w-md mb-6">{isKnockout ? 'O torneio está pronto para iniciar o mata-mata.' : 'Fase classificatória concluída. Gere os confrontos finais.'}</p><button onClick={() => onAdvanceToKnockout && onAdvanceToKnockout(tournament.id)} className="bg-brand-primary hover:bg-blue-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg transform hover:scale-105 transition-all"><Zap size={20}/> Gerar Chaveamento</button>
                          </div>
                      )}

                      {displayMatches.length > 0 ? (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
                              {Object.keys(matchesByRound).sort((a,b) => parseInt(a) - parseInt(b)).map(roundKey => {
                                  const round = parseInt(roundKey);
                                  const roundMatches = matchesByRound[round];
                                  const isExpanded = expandedRounds.includes(round);
                                  return (
                                      <div key={round} className="animate-in fade-in slide-in-from-bottom-2 h-full">
                                          <button onClick={() => toggleRound(round)} className="w-full flex items-center justify-between p-3 bg-brand-surfaceHighlight hover:bg-brand-surface border border-brand-border rounded-lg transition-colors group shadow-md"><span className="font-bold text-brand-text uppercase flex items-center gap-2 text-sm"><Calendar size={14} className="text-brand-primary"/> {isMD3 ? (round === 3 ? 'Jogo Decisivo' : `Jogo ${round}`) : `Rodada ${round}`}<span className="text-[10px] text-brand-textMuted font-normal normal-case ml-2">({roundMatches.length} jogos)</span></span><span className="text-brand-textMuted group-hover:text-brand-text">{isExpanded ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}</span></button>
                                          {isExpanded && (
                                              <div className="grid grid-cols-1 xl:grid-cols-2 gap-2 mt-2 p-2 bg-black/10 rounded-lg border border-brand-border/30">
                                                  {roundMatches.map(m => <MatchCard key={m.id} match={m} />)}
                                              </div>
                                          )}
                                      </div>
                                  );
                              })}
                          </div>
                      ) : ( hasMatches && <div className="text-center py-10 text-brand-textMuted">Nenhum jogo encontrado para este turno/filtro.</div> )}
                  </div>
              )}

              {activeTab === 'standings' && (
                  <div className="p-6 overflow-x-auto">
                      <div className="flex justify-between items-center mb-4">
                          {isLeague && ( <div className="flex gap-2"> <button onClick={() => setStandingsFilter('ALL')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${standingsFilter === 'ALL' ? 'bg-brand-primary text-white shadow-lg' : 'bg-brand-surfaceHighlight text-brand-textMuted hover:bg-brand-border'}`}>Classificação Geral</button> <button onClick={() => setStandingsFilter('TURN1')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${standingsFilter === 'TURN1' ? 'bg-brand-primary text-white shadow-lg' : 'bg-brand-surfaceHighlight text-brand-textMuted hover:bg-brand-border'}`}>1º Turno</button> {tournament.doubleRoundRobin && hasTurn2Matches && ( <button onClick={() => setStandingsFilter('TURN2')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${standingsFilter === 'TURN2' ? 'bg-brand-primary text-white shadow-lg' : 'bg-brand-surfaceHighlight text-brand-textMuted hover:bg-brand-border'}`}>2º Turno</button> )} </div> )}
                          {!isSwiss && !isLeague && tournament.groups.length > 1 && ( <div className="flex gap-2">{tournament.groups.map(g => <button key={g.id} onClick={()=>setActiveGroupId(g.id)} className={`px-3 py-1 rounded text-xs font-bold ${activeGroupId===g.id?'bg-brand-primary text-white':'bg-brand-surfaceHighlight text-brand-textMuted'}`}>{g.name}</button>)}</div> )}
                          <div className="flex gap-2"> {isOrganizer && <button onClick={handleSimulateGroupStage} className="bg-purple-600 text-white px-3 py-1 rounded text-xs font-bold">⚡ Simular (Dev)</button>} {(isGroups || isSwiss) && isOrganizer && !hasKnockoutStarted && isGroupStageFinished && ( <button id="btnFinalizarGrupos" onClick={() => { if (onAdvanceToKnockout) { if(window.confirm('Tem certeza? Isso vai encerrar a fase classificatória e gerar o mata-mata.')) { onAdvanceToKnockout(tournament.id); setActiveTab('brackets'); } } }} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded text-xs font-bold flex items-center gap-2 shadow-lg opacity-100 transition-opacity"> <Zap size={14}/> Finalizar Fase & Gerar Mata-Mata </button> )} </div>
                      </div>
                      <table className="w-full text-left text-xs text-brand-text">
                          <thead className="bg-black/40 text-brand-textMuted uppercase font-bold text-[10px]"><tr><th className="p-1.5">#</th><th className="p-1.5">Time</th><th className="p-1.5 text-center">Pts</th><th className="p-1.5 text-center">J</th><th className="p-1.5 text-center">V</th><th className="p-1.5 text-center">E</th><th className="p-1.5 text-center">D</th><th className="p-1.5 text-center">GP</th><th className="p-1.5 text-center">GC</th><th className="p-1.5 text-center">SG</th><th className="p-1.5 text-center">%</th></tr></thead>
                          <tbody className="divide-y divide-brand-border">{sortedTeams.map((t, i) => { const possiblePoints = t.played * 3; const percentage = possiblePoints > 0 ? Math.round((t.points / possiblePoints) * 100) : 0; const isMyTeam = myTeamInTournament?.id === t.id; return ( <tr key={t.id} className={`hover:bg-brand-surfaceHighlight transition-colors ${isMyTeam ? 'bg-brand-primary/10' : ''}`}> <td className="p-1.5">{i+1}</td> <td className="p-1.5 font-bold text-brand-text"> <div className="flex items-center gap-2"> <div className="w-6 h-6 bg-black/30 rounded border border-brand-border flex items-center justify-center overflow-hidden shrink-0"> {t.logoUrl ? <img src={t.logoUrl} className="w-full h-full object-contain" /> : <Shield size={12} className="text-slate-600"/>} </div> <span className={isMyTeam ? 'text-brand-primary' : ''}>{t.name} {isMyTeam && '(Você)'}</span> </div> </td> <td className="p-1.5 text-center font-black text-brand-text">{t.points}</td> <td className="p-1.5 text-center">{t.played}</td> <td className="p-1.5 text-center text-green-500">{t.won}</td> <td className="p-1.5 text-center">{t.drawn}</td> <td className="p-1.5 text-center text-red-500">{t.lost}</td> <td className="p-1.5 text-center">{t.goalsFor}</td> <td className="p-1.5 text-center">{t.goalsAgainst}</td> <td className="p-1.5 text-center">{t.goalsFor - t.goalsAgainst}</td> <td className="p-1.5 text-center font-mono text-[9px] text-brand-textMuted">{percentage}%</td> </tr> ); })}</tbody>
                      </table>
                  </div>
              )}

              {activeTab === 'teams' && (
                  <div className="flex flex-col h-full min-h-[500px]">
                      <div className="flex overflow-x-auto gap-2 p-4 border-b border-brand-border bg-black/20"> {teams.map(t => ( <button key={t.id} onClick={() => setActiveRosterTeamId(t.id)} className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap text-sm flex items-center gap-2 transition-all ${activeRosterTeamId === t.id ? 'bg-brand-primary text-white shadow-lg' : 'bg-brand-surfaceHighlight text-brand-textMuted hover:bg-brand-border'}`}> {t.logoUrl ? <img src={t.logoUrl} className="w-4 h-4 rounded-full"/> : <Shield size={12}/>} {t.name} </button> ))} </div>
                      <div className="p-4 bg-brand-surfaceHighlight border-b border-brand-border">
                          {isOrganizer && ( <div className="mb-4"> <button onClick={() => setShowBulkImport(!showBulkImport)} className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-transform hover:scale-[1.01]"><ListPlus size={20}/> Processar Lista (Bulk)</button> {showBulkImport && ( <div className="mt-2 bg-brand-surface p-4 rounded-lg border border-brand-border animate-in slide-in-from-top-2"> <textarea value={bulkList} onChange={e=>setBulkList(e.target.value)} className="w-full bg-black border border-brand-border rounded p-2 text-white h-24 text-sm font-mono mb-2" placeholder="Cole a lista de nicks aqui (ex: GK - PlayerName)..."/> <button onClick={handleBulkImport} className="bg-green-600 text-white px-4 py-2 rounded text-sm font-bold w-full">Confirmar Importação</button> </div> )} </div> )}
                          <div className="flex flex-col md:flex-row gap-2"> <div className="flex-1 relative"> <input value={rosterSearch} onChange={e => setRosterSearch(e.target.value)} placeholder="🔍 Buscar Jogador..." className="w-full bg-brand-surface border border-brand-border rounded-lg pl-3 pr-10 py-2 text-brand-text focus:border-brand-primary outline-none text-sm"/> <div className="absolute right-2 top-2 text-brand-textMuted"><Search size={16}/></div> </div> {isOrganizer && ( <> <div className="w-full md:w-48 flex gap-1"> <input value={newPlayerName} onChange={e => setNewPlayerName(e.target.value)} placeholder="Nome Novo Jogador" className="w-full bg-brand-surface border border-brand-border rounded-lg px-2 py-2 text-brand-text text-sm focus:border-green-500 outline-none"/> </div> <div className="w-full md:w-32"> <select value={newPlayerPos} onChange={e => { setNewPlayerPos(e.target.value); setRosterPosFilter(e.target.value); }} className="w-full bg-brand-surface border border-brand-border rounded-lg p-2 text-brand-text focus:border-brand-primary outline-none font-bold text-sm"> {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)} </select> </div> <button onClick={handleAddPlayer} className="bg-green-600 hover:bg-green-500 text-white px-4 rounded-lg flex items-center justify-center shadow-lg font-bold text-sm"><Plus size={16}/> Adicionar</button> </> )} </div>
                      </div>
                      <div className="flex-1 bg-brand-surfaceHighlight p-4 overflow-y-auto">
                          <div className="flex justify-between text-[10px] text-brand-textMuted font-bold uppercase mb-2 px-2"><span>Posição / Nome</span><span>Nota / Ações</span></div>
                          <div className="space-y-2"> {rosterPlayers.map(p => ( <div key={p.id} className="flex items-center justify-between bg-brand-surface hover:bg-brand-surfaceHighlight p-2 rounded-lg border border-brand-border transition-colors group"> <div className="flex items-center gap-3"> 
                              <div className="relative w-8 h-7 flex items-center justify-center bg-brand-surfaceHighlight rounded font-bold text-xs text-brand-textMuted border border-brand-border group-hover:border-brand-primary transition-colors cursor-pointer overflow-hidden">
                                  {p.position}
                                  {isOrganizer && onUpdatePlayer && (
                                      <select 
                                          className="absolute inset-0 opacity-0 cursor-pointer text-xs" 
                                          value={p.position} 
                                          onChange={(e) => onUpdatePlayer(p.id, { position: e.target.value as any })}
                                      >
                                          {POSITIONS.map(pos => <option key={pos} value={pos}>{pos}</option>)}
                                      </select>
                                  )}
                              </div>
                              <div> <p className="text-brand-text font-bold text-sm">{p.name}</p> <p className="text-[10px] text-brand-textMuted font-mono">#{p.id.substring(0,4)}</p> </div> </div> <div className="flex items-center gap-4"> {p.rating !== undefined && ( <div className="flex flex-col items-center"> <span className="text-[9px] text-brand-textMuted uppercase font-bold">OVR</span> <span className={`text-sm font-black ${p.rating >= 8 ? 'text-green-500' : p.rating >= 6 ? 'text-yellow-500' : 'text-red-500'}`}>{p.rating.toFixed(1)}</span> </div> )} <div className="text-xs text-brand-textMuted flex flex-col items-end mr-2"><span className="flex items-center gap-1"><img src="https://cdn-icons-png.flaticon.com/512/33/33736.png" className="w-3 h-3 invert opacity-50"/> {p.goals}</span></div> {isOrganizer && ( <button onClick={() => onRemovePlayer && onRemovePlayer(p.id)} className="text-brand-textMuted hover:text-red-500 p-2 hover:bg-red-500/10 rounded transition-colors"><Trash2 size={16}/></button> )} </div> </div> ))} {rosterPlayers.length === 0 && ( <div className="text-center py-10 text-brand-textMuted"><Users size={32} className="mx-auto mb-2 opacity-50"/><p>Nenhum jogador encontrado neste time.</p></div> )} </div>
                      </div>
                      {isOrganizer && activeRosterTeamId && ( <div className="p-4 border-t border-brand-border bg-black/40 flex justify-between items-center"> <div className="flex items-center gap-3"> <div className="w-10 h-10 bg-black border border-brand-border rounded-lg overflow-hidden flex items-center justify-center"> {teams.find(t=>t.id===activeRosterTeamId)?.logoUrl ? <img src={teams.find(t=>t.id===activeRosterTeamId)?.logoUrl} className="w-full h-full object-cover"/> : <Shield className="text-slate-700"/>} </div> <label className="text-xs bg-brand-surface hover:bg-brand-surfaceHighlight text-brand-text px-3 py-2 rounded cursor-pointer flex items-center gap-2 border border-brand-border"> <Upload size={12}/> Alterar Logo do Time <input type="file" hidden accept="image/*" onChange={handleTeamLogoUpload} /> </label> </div> <div className="text-xs text-brand-textMuted font-bold">TOTAL: {rosterPlayers.length}</div> </div> )}
                  </div>
              )}

              {activeTab === 'brackets' && !isMD3 && !isLeague && (
                  <div className={`p-8 min-h-[600px] overflow-x-auto flex items-center justify-center ${bracketBgClass}`}>
                      {hasKnockoutStarted ? (
                          <div className="flex flex-row items-center justify-center gap-10">
                               {bracketData.hasR16 && <BracketColumn matches={bracketData.r16} title="Oitavas" slotHeightClass="h-32" isFirstColumn={true}/>}
                               {bracketData.hasQuarters && <BracketColumn matches={bracketData.quarters} title="Quartas" slotHeightClass="h-64" isFirstColumn={!bracketData.hasR16}/>}
                               <BracketColumn matches={bracketData.semis} title="Semifinais" slotHeightClass="h-[32rem]" isFirstColumn={!bracketData.hasQuarters && !bracketData.hasR16}/>
                               <div className="flex flex-col">
                                    <div className="text-center text-white/50 text-[10px] font-bold uppercase mb-4 h-4">Final</div>
                                    <div className="h-[64rem] flex items-center justify-center relative">
                                         <div className="relative">
                                             <div className={`absolute left-[-1.25rem] w-5 border-b-2 ${connectorColor} top-1/2`}></div>
                                             <Trophy className="absolute -top-12 left-1/2 -translate-x-1/2 text-yellow-400 animate-bounce drop-shadow-[0_0_10px_rgba(250,204,21,0.5)]" size={40}/>
                                             <div className="w-48">
                                                {bracketData.finals.map(m => <MatchCard key={m.id} match={m} />)}
                                             </div>
                                         </div>
                                    </div>
                               </div>
                          </div>
                      ) : ( <div className="text-center text-white/50 italic"> O mata-mata ainda não foi gerado. Finalize a fase de grupos. </div> )}
                  </div>
              )}
          </div>

          {showRegistrationModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
                  <div className="bg-brand-surface border border-brand-border w-full max-w-sm p-6 rounded-xl shadow-2xl flex flex-col items-center text-center">
                      <div className="bg-brand-primary/20 p-4 rounded-full text-brand-primary mb-4 border border-brand-primary/50"><Hand size={32} /></div>
                      <h3 className="text-xl font-black text-white mb-2">CONFIRMAR INSCRIÇÃO?</h3>
                      <p className="text-brand-textMuted text-sm mb-6">Você está prestes a inscrever o time <b>{playerProfiles.find(p => p.userId === currentUser?.id)?.teamName || 'Seu Time'}</b> neste campeonato.</p>
                      <div className="flex gap-3 w-full"> <button onClick={() => setShowRegistrationModal(false)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-lg transition-colors">Cancelar</button> <button onClick={() => { if (onRequestRegistration) { onRequestRegistration(tournament); setShowRegistrationModal(false); } }} className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-lg shadow-lg transition-colors flex items-center justify-center gap-2"><Check size={18}/> Confirmar</button> </div>
                  </div>
              </div>
          )}

          {selectedMatch && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                  <div className="bg-brand-surface border border-brand-border p-6 rounded-xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                      <h3 className="text-brand-text font-bold mb-4 text-center">Editar Placar e Detalhes</h3>
                      <div className="flex justify-between items-center mb-6 bg-brand-surfaceHighlight p-4 rounded-lg border border-brand-border">
                          <div className="text-center"> <span className="block text-xs font-bold text-brand-text mb-1 truncate max-w-[80px]">{teams.find(t=>t.id===selectedMatch.homeTeamId)?.name}</span> <input type="number" value={matchHomeScore} onChange={e=>setMatchHomeScore(parseInt(e.target.value) || 0)} className="w-16 bg-black border border-brand-border rounded p-2 text-center text-white text-xl font-bold" /> </div> <span className="text-brand-textMuted font-bold text-xl">X</span> <div className="text-center"> <span className="block text-xs font-bold text-brand-text mb-1 truncate max-w-[80px]">{teams.find(t=>t.id===selectedMatch.awayTeamId)?.name}</span> <input type="number" value={matchAwayScore} onChange={e=>setMatchAwayScore(parseInt(e.target.value) || 0)} className="w-16 bg-black border border-brand-border rounded p-2 text-center text-white text-xl font-bold" /> </div>
                      </div>
                      <div className="mb-6"> <label className="block text-xs text-brand-textMuted uppercase font-bold mb-2 flex items-center gap-1"><Award size={14} className="text-purple-400"/> MVP da Partida</label> <select value={matchMvpId} onChange={(e) => setMatchMvpId(e.target.value)} className="w-full bg-brand-surfaceHighlight border border-brand-border rounded p-2 text-brand-text text-sm outline-none focus:border-purple-500"> <option value="">-- Selecione o MVP --</option> {matchPlayers.all.map(p => <option key={p.id} value={p.id}>{p.name} ({teams.find(t=>t.id===p.teamId)?.name})</option>)} </select> </div>
                      <button onClick={saveMatchDetails} className="w-full bg-brand-primary text-white font-bold py-3 rounded hover:opacity-90">{isKnockout ? 'Finalizar e Avançar Time' : 'Salvar Resultado'}</button> <button onClick={()=>setSelectedMatch(null)} className="w-full mt-2 text-brand-textMuted text-sm">Cancelar</button>
                  </div>
              </div>
          )}

          {showAwardsModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
                 <div className="bg-brand-surface border border-brand-border w-full max-w-2xl p-6 rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                     <div className="flex justify-between items-center mb-6 border-b border-brand-border pb-4"> <h2 className="text-xl font-bold text-brand-text flex items-center gap-2"><Crown size={24} className="text-yellow-500"/> Distribuição de Prêmios</h2> <button onClick={() => setShowAwardsModal(false)} className="text-brand-textMuted hover:text-white"><X size={24}/></button> </div>
                     <div className="space-y-4 mb-6"> {[ { key: 'mvpId', label: 'MVP da Temporada', icon: Crown, color: 'text-purple-400' }, { key: 'bestStrikerId', label: 'Artilheiro (Chuteira de Ouro)', icon: Trophy, color: 'text-yellow-400' }, { key: 'bestMidfielderId', label: 'Melhor Meio-Campo (Maestro)', icon: Zap, color: 'text-blue-400' }, { key: 'bestDefenderId', label: 'Melhor Defensor (Pitbull)', icon: Shield, color: 'text-red-400' }, { key: 'goldenGloveId', label: 'Luva de Ouro (Goleiro)', icon: Hand, color: 'text-orange-400' } ].map((award) => ( <div key={award.key} className="bg-brand-surfaceHighlight p-4 rounded-lg border border-brand-border"> <label className={`block text-xs uppercase font-bold mb-2 flex items-center gap-2 ${award.color}`}> <award.icon size={14}/> {award.label} </label> <select value={awardSelections[award.key as keyof TournamentAwards] || ''} onChange={(e) => setAwardSelections({ ...awardSelections, [award.key]: e.target.value })} className="w-full bg-black border border-brand-border rounded p-2.5 text-brand-text text-sm outline-none focus:border-brand-primary" > <option value="">-- Selecione o Vencedor --</option> {players.map(p => { const t = teams.find(tm => tm.id === p.teamId); return ( <option key={p.id} value={p.id}>{p.name} - {t?.name} ({p.position})</option> ) })} </select> </div> ))} </div>
                     <div className="flex flex-col md:flex-row gap-3 pt-2"> <button onClick={handleAutoSelectAwards} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded flex items-center justify-center gap-2"><Zap size={16}/> Auto-Selecionar (Estatísticas)</button> <button onClick={() => { onDistributeAwards(tournament.id, awardSelections); setShowAwardsModal(false); }} className="flex-1 bg-brand-primary text-white font-bold py-3 rounded flex items-center justify-center gap-2 shadow-lg" > <Award size={16}/> Confirmar Premiação </button> </div>
                 </div>
            </div>
          )}
      </div>
    </div>
  );
};

export default TournamentDetails;