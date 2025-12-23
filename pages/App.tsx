
import React, { useState, useEffect, useMemo } from 'react';
import { 
  AppState, User, UserRole, PlanType, AppTheme, 
  PlayerProfile, Tournament, Match, Team, Player, 
  TournamentAwards, MatchEvent, SportType, TournamentFormat, 
  FinalFormat, PlanConfig, Advertisement, NewsItem, ContractInvitation, SocialLink, ClubPlayer, UserStatus,
  TournamentRegistration, ChangeLogEntry 
} from '../types';
import { loadState, saveState, clearStorage, generateId, generatePlayerWithInviteScenario, generateTestScenario } from '../services/dataService';
import { THEME_CONFIGS } from '../constants';
import { hashPassword, clearSession } from '../services/authService';

// Components
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import CreateTournament from './pages/CreateTournament';
import TournamentDetails from './pages/TournamentDetails';
import OrganizerSettings from './pages/OrganizerSettings';
import PlayerDashboard from './pages/PlayerDashboard';
import Market from './pages/Market';
import Stats from './pages/Stats';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    currentUser: null,
    users: [],
    playerProfiles: [],
    contractInvitations: [],
    tournaments: [],
    registrations: [],
    teams: [],
    matches: [],
    players: [],
    ads: [],
    news: [],
    planConfigs: {} as any, // Initialized in loadState
    settings: {
        adminWhatsapp: '',
        socialLinks: [],
        defaultTournamentDurationDays: 30,
        theme: AppTheme.THEME_EUROPA, // DEFAULT EUROPA LEAGUE
        loginLayout: { mode: 'STANDARD', brandingPos: {x:0,y:0}, formPos: {x:0,y:0}, plansPos: {x:0,y:0,scale:100}, socialPos: { x: 50, y: 90, visible: true } },
        bracketStyle: 'CLASSIC',
        enableExternalCarousel: true,
        enableThemedBackground: true
    },
    systemLogs: []
  });

  const [currentPage, setCurrentPage] = useState<string>('login');
  const [isSidebarRetracted, setIsSidebarRetracted] = useState(false);
  const [selectedTournamentId, setSelectedTournamentId] = useState<string | null>(null);

  // Load Data
  useEffect(() => {
    const loaded = loadState();
    // Enforce Europa League on load if not set
    if (!loaded.settings.theme) loaded.settings.theme = AppTheme.THEME_EUROPA;
    setState(loaded);
    
    if (loaded.currentUser) {
        // Redirect based on role
        if (loaded.currentUser.role === UserRole.ADMIN) setCurrentPage('admin-dashboard');
        else if (loaded.currentUser.role === UserRole.PLAYER) setCurrentPage('player-profile');
        else if (loaded.currentUser.role === UserRole.TEAM_OWNER) setCurrentPage('team-dashboard');
        else setCurrentPage('dashboard');
    } else {
        setCurrentPage('login');
    }
  }, []);

  // PERMISSION GUARD: Redirect players if they try to access restricted pages
  useEffect(() => {
      if (!state.currentUser) return;

      const role = state.currentUser.role;
      
      // RULES: Players cannot create tournaments or access admin/organizer settings
      if (role === UserRole.PLAYER) {
          const restrictedPages = ['create-tournament', 'admin-dashboard', 'settings', 'organizers'];
          if (restrictedPages.includes(currentPage)) {
              setCurrentPage('player-profile');
          }
      }
      
      // RULES: Team Owners cannot create tournaments
      if (role === UserRole.TEAM_OWNER) {
          const restrictedPages = ['create-tournament', 'admin-dashboard', 'organizers'];
           if (restrictedPages.includes(currentPage)) {
              setCurrentPage('team-dashboard');
          }
      }

  }, [currentPage, state.currentUser]);

  // Save Data with DEBOUNCE (Performance Fix)
  // Instead of saving on every render/keystroke, wait 1s after last change
  useEffect(() => {
    const handler = setTimeout(() => {
        if (state.users.length > 0 || state.currentUser) { 
            saveState(state);
        }
    }, 1000);

    return () => clearTimeout(handler);
  }, [state]);

  // Apply Theme Variables
  useEffect(() => {
      const theme = state.settings.theme || AppTheme.THEME_EUROPA;
      let config = THEME_CONFIGS[theme];
      
      // If Themed Background is disabled, override background with neutral dark color
      if (state.settings.enableThemedBackground === false) {
          config = {
              ...config,
              bg: '#0f172a', // Slate 900
              surface: '#1e293b', // Slate 800
              surfaceHighlight: '#334155' // Slate 700
          };
      }

      const root = document.documentElement;
      
      root.style.setProperty('--theme-bg', config.bg);
      root.style.setProperty('--theme-surface', config.surface);
      root.style.setProperty('--theme-surface-highlight', config.surfaceHighlight);
      root.style.setProperty('--theme-border', config.border);
      root.style.setProperty('--theme-primary', config.primary);
      root.style.setProperty('--theme-text-main', config.textMain);
      root.style.setProperty('--theme-text-muted', config.textMuted);

  }, [state.settings.theme, state.settings.enableThemedBackground]);

  // --- LOGGING HELPER ---
  const logSystemAction = (module: string, description: string, isRequested: boolean = true) => {
      const newLog: ChangeLogEntry = {
          id: generateId(),
          timestamp: Date.now(),
          module,
          description,
          isRequested,
          status: 'PENDING'
      };
      
      setState(prev => ({
          ...prev,
          systemLogs: [...(prev.systemLogs || []), newLog]
      }));
  };

  const handleUpdateLogStatus = (id: string, status: 'ACCEPTED' | 'REVERT_NEEDED') => {
      setState(prev => ({
          ...prev,
          systemLogs: prev.systemLogs.map(log => log.id === id ? { ...log, status } : log)
      }));
  };

  const handleLogin = (user: User) => {
    setState(prev => ({ ...prev, currentUser: user }));
    if (user.role === UserRole.ADMIN) setCurrentPage('admin-dashboard');
    else if (user.role === UserRole.PLAYER) setCurrentPage('player-profile');
    else if (user.role === UserRole.TEAM_OWNER) setCurrentPage('team-dashboard');
    else setCurrentPage('dashboard');
  };

  const handleLogout = () => {
    // FIX: Only clear the current user from state and the session token.
    // Do NOT call clearStorage() here, as it wipes the database.
    setState(prev => ({ ...prev, currentUser: null }));
    setCurrentPage('login');
    clearSession(); 
  };

  const handleRegister = (newUser: User, newProfile?: PlayerProfile) => {
    setState(prev => {
        const updatedUsers = [...prev.users, newUser];
        let updatedProfiles = prev.playerProfiles;
        if (newProfile) {
            updatedProfiles = [...updatedProfiles, newProfile];
        }
        return { ...prev, users: updatedUsers, playerProfiles: updatedProfiles };
    });
    logSystemAction('Autenticação', `Novo usuário registrado: ${newUser.username} (${newUser.role})`, true);
  };

  const handleUpdatePassword = async (oldPass: string, newPass: string): Promise<{success: boolean, msg: string}> => {
      if (!state.currentUser) return { success: false, msg: "Usuário não logado." };
      
      const user = state.users.find(u => u.id === state.currentUser!.id);
      if (!user) return { success: false, msg: "Usuário não encontrado." };

      const hashedOld = await hashPassword(oldPass);
      
      // Check legacy plain text or hash
      if (user.password !== oldPass && user.password !== hashedOld) {
          return { success: false, msg: "Senha atual incorreta." };
      }

      const hashedNew = await hashPassword(newPass);
      
      const updatedUser = { ...user, password: hashedNew };
      setState(prev => ({
          ...prev,
          users: prev.users.map(u => u.id === user.id ? updatedUser : u),
          currentUser: updatedUser
      }));
      
      logSystemAction('Segurança', `Senha alterada para usuário: ${user.username}`, true);
      return { success: true, msg: "Senha alterada com sucesso!" };
  };

  // --- ACTIONS ---

  const handleCreateTournament = (data: any) => {
      const newTournament: Tournament = {
          id: generateId(),
          organizerId: state.currentUser!.id,
          name: data.name,
          sport: data.sport,
          format: data.format,
          theme: data.theme,
          status: 'ACTIVE',
          groups: Array.from({ length: data.groupCount }).map((_, i) => ({
              id: generateId(),
              name: data.groupCount > 1 ? `Grupo ${String.fromCharCode(65 + i)}` : 'Grupo Único'
          })),
          currentRound: 0,
          teams: [],
          matches: [],
          createdAt: Date.now(),
          ...data 
      };

      const newTeams: Team[] = [];
      const newPlayers: Player[] = [];
      const newRegistrations: any[] = [];
      const createdTeamNames = new Set<string>();

      // 1. Process SELECTED EXISTING TEAMS (Priority - Real Teams from Panel)
      // These teams get linked Owner ID and Snapshot Roster
      if (data.selectedExistingTeams && Array.isArray(data.selectedExistingTeams)) {
          data.selectedExistingTeams.forEach((profile: PlayerProfile) => {
              const groupIndex = newTeams.length % newTournament.groups.length;
              const teamId = generateId();
              
              // Register Team Linked to Owner
              newTeams.push({
                  id: teamId,
                  name: profile.teamName || 'Time Sem Nome',
                  tournamentId: newTournament.id,
                  groupId: newTournament.groups[groupIndex].id,
                  played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0,
                  logoUrl: profile.teamLogoUrl,
                  ownerId: profile.userId // LINK TO OWNER
              });
              
              // Create Registration Record (Auto-approve so it shows in 'My Tournaments')
              newRegistrations.push({
                   id: generateId(),
                   tournamentId: newTournament.id,
                   teamOwnerId: profile.userId,
                   teamName: profile.teamName || 'Time Sem Nome',
                   teamLogoUrl: profile.teamLogoUrl,
                   status: 'APPROVED',
                   timestamp: Date.now(),
                   roster: profile.clubData?.roster || []
              });

              // SNAPSHOT ROSTER (Copy players from owner profile to tournament)
              if (profile.clubData && profile.clubData.roster) {
                  profile.clubData.roster.forEach((clubPlayer) => {
                      newPlayers.push({
                          id: generateId(),
                          name: clubPlayer.name,
                          position: clubPlayer.position as any,
                          teamId: teamId,
                          goals: 0, assists: 0, mvps: 0,
                          photoUrl: clubPlayer.photoUrl,
                          rating: clubPlayer.averageRating
                      });
                  });
              }

              createdTeamNames.add(profile.teamName || '');
          });
      }

      // 2. Process MANUAL TEXT NAMES (If not already created via selection)
      // These are dummy teams without owners
      data.teamNames.forEach((name: string) => {
          if (name.trim() === '' || createdTeamNames.has(name.trim())) return; // Skip duplicates

          const groupIndex = newTeams.length % newTournament.groups.length;
          const teamId = generateId();
          newTeams.push({
              id: teamId,
              name: name,
              tournamentId: newTournament.id,
              groupId: newTournament.groups[groupIndex].id,
              played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0
          });

          // REMOVED: Automatic fake players generation. 
          // The team starts empty.
      });

      setState(prev => ({
          ...prev,
          tournaments: [...prev.tournaments, newTournament],
          teams: [...prev.teams, ...newTeams],
          players: [...prev.players, ...newPlayers],
          registrations: [...prev.registrations, ...newRegistrations]
      }));
      
      logSystemAction('Campeonatos', `Novo campeonato criado: ${newTournament.name} (${newTournament.format})`, true);
      
      setCurrentPage('dashboard');
  };

  // --- COMPREHENSIVE MATCH GENERATION ---
  const handleGenerateMatches = () => {
      if (!selectedTournamentId) return;
      const tournament = state.tournaments.find(t => t.id === selectedTournamentId);
      if (!tournament) return;

      const newMatches: Match[] = [];
      const teams = state.teams.filter(t => t.tournamentId === tournament.id);

      // --- LOGIC 1: LEAGUE (PONTOS CORRIDOS - BRASILEIRÃO STYLE) ---
      if (tournament.format === TournamentFormat.LEAGUE) {
          const existingMatches = state.matches.filter(m => m.tournamentId === tournament.id);
          const teamsCount = teams.length;
          
          // Rounds per turn: N-1 if even, N if odd (but handling odd usually implies a BYE which is N rounds)
          // Simplified standard logic: Even teams -> N-1 rounds per turn.
          const roundsPerTurn = teamsCount % 2 === 0 ? teamsCount - 1 : teamsCount;

          if (existingMatches.length === 0) {
              // --- GENERATE 1ST TURN (Circle Method) ---
              let tournamentTeams = [...teams];
              if (tournamentTeams.length % 2 !== 0) {
                  tournamentTeams.push({ id: 'BYE', name: 'BYE', tournamentId: '', groupId: '', played:0, won:0, drawn:0, lost:0, goalsFor:0, goalsAgainst:0, points:0 });
              }
              
              const numTeams = tournamentTeams.length;
              const matchesPerRound = numTeams / 2;
              const fixedTeam = tournamentTeams[0];
              let rotatingTeams = tournamentTeams.slice(1);

              for (let r = 1; r <= roundsPerTurn; r++) {
                  const roundMatches: {home: Team, away: Team}[] = [];
                  roundMatches.push({ home: fixedTeam, away: rotatingTeams[rotatingTeams.length - 1] });
                  
                  for (let i = 0; i < matchesPerRound - 1; i++) {
                      roundMatches.push({ home: rotatingTeams[i], away: rotatingTeams[rotatingTeams.length - 2 - i] });
                  }

                  roundMatches.forEach(matchup => {
                      if (matchup.home.id !== 'BYE' && matchup.away.id !== 'BYE') {
                          // Randomize home/away for the first turn to balance (simple swap on even rounds)
                          const isSwap = r % 2 === 0; 
                          newMatches.push({
                              id: generateId(),
                              tournamentId: tournament.id,
                              groupId: tournament.groups[0].id,
                              homeTeamId: isSwap ? matchup.away.id : matchup.home.id,
                              awayTeamId: isSwap ? matchup.home.id : matchup.away.id,
                              homeScore: null, awayScore: null,
                              round: r,
                              isFinished: false, events: [], 
                              stage: 'LEAGUE'
                          });
                      }
                  });
                  rotatingTeams.unshift(rotatingTeams.pop()!);
              }
              alert(`1º Turno gerado com sucesso! (${roundsPerTurn} rodadas)`);

          } else {
              // --- GENERATE 2ND TURN (Mirror of 1st Turn) ---
              
              // 1. Validate if 1st Turn is finished
              const turn1Matches = existingMatches.filter(m => m.round <= roundsPerTurn);
              const allTurn1Finished = turn1Matches.every(m => m.isFinished);
              
              if (!allTurn1Finished) {
                  alert("Finalize todos os jogos do 1º turno antes de gerar o returno.");
                  return;
              }

              // 2. Validate if 2nd Turn already exists
              const turn2Matches = existingMatches.filter(m => m.round > roundsPerTurn);
              if (turn2Matches.length > 0) {
                  alert("O 2º turno já foi gerado!");
                  return;
              }

              if (!tournament.doubleRoundRobin) {
                  alert("Este campeonato está configurado apenas para turno único.");
                  return;
              }

              // 3. Generate matches by mirroring Turn 1
              // We create exact copies but swap Home/Away and add roundsPerTurn to the round number
              turn1Matches.forEach(m1 => {
                  newMatches.push({
                      id: generateId(),
                      tournamentId: tournament.id,
                      groupId: tournament.groups[0].id,
                      homeTeamId: m1.awayTeamId, // Swap Home
                      awayTeamId: m1.homeTeamId, // Swap Away
                      homeScore: null,
                      awayScore: null,
                      round: m1.round + roundsPerTurn, // Continue round numbering (e.g., 20, 21...)
                      isFinished: false,
                      events: [],
                      stage: 'LEAGUE'
                  });
              });
              
              alert(`2º Turno (Returno) gerado com sucesso! Rodadas ${roundsPerTurn + 1} a ${roundsPerTurn * 2}.`);
          }
      }
      // --- LOGIC 2: GROUPS (Fase de Grupos + Mata-Mata) ---
      else if (tournament.format === TournamentFormat.GROUPS) {
          // Prevent duplicates if already generated
          if (state.matches.some(m => m.tournamentId === tournament.id && m.stage === 'GROUP')) {
              alert("Jogos já foram gerados!");
              return;
          }

          tournament.groups.forEach(group => {
              const groupTeams = teams.filter(t => t.groupId === group.id);
              for (let i = 0; i < groupTeams.length; i++) {
                  for (let j = i + 1; j < groupTeams.length; j++) {
                      // Rodada 1 (Ida / 1º Turno)
                      newMatches.push({
                          id: generateId(),
                          tournamentId: tournament.id,
                          groupId: group.id,
                          homeTeamId: groupTeams[i].id,
                          awayTeamId: groupTeams[j].id,
                          homeScore: null, awayScore: null, 
                          round: 1, 
                          isFinished: false, events: [], stage: 'GROUP'
                      });
                      
                      // Rodada 2 (Volta / 2º Turno) - Checks doubleRoundRobin flag (set in CreateTournament)
                      const isDoubleLeg = tournament.fase_grupo === 'Ida e Volta' || tournament.doubleRoundRobin;
                      if (isDoubleLeg) {
                          newMatches.push({
                              id: generateId(),
                              tournamentId: tournament.id,
                              groupId: group.id,
                              homeTeamId: groupTeams[j].id, awayTeamId: groupTeams[i].id,
                              homeScore: null, awayScore: null, 
                              round: 2, 
                              isFinished: false, events: [], stage: 'GROUP'
                          });
                      }
                  }
              }
          });
      } 
      // --- LOGIC 3: SWISS SYSTEM (Pairing) ---
      else if (tournament.format === TournamentFormat.SWISS) {
          const currentRoundMatches = state.matches.filter(m => m.tournamentId === tournament.id);
          const roundNumber = currentRoundMatches.length > 0 ? Math.max(...currentRoundMatches.map(m => m.round)) + 1 : 1;
          const totalRounds = tournament.swissRounds || 3;

          if (roundNumber > totalRounds) {
              alert(`Todas as ${totalRounds} rodadas do sistema suíço já foram geradas. Finalize para o mata-mata.`);
              return;
          }

          // If not round 1, check if previous round finished
          if (roundNumber > 1) {
              const prevRoundMatches = currentRoundMatches.filter(m => m.round === roundNumber - 1);
              if (prevRoundMatches.some(m => !m.isFinished)) {
                  alert("Finalize todos os jogos da rodada anterior antes de gerar a próxima.");
                  return;
              }
          }

          // Sort teams by Points (Swiss Logic: High vs High)
          const sortedTeams = [...teams].sort((a, b) => b.points - a.points || (b.goalsFor - a.goalsAgainst) - (a.goalsFor - a.goalsAgainst));
          
          // Pairing
          const paired = new Set<string>();
          for (let i = 0; i < sortedTeams.length; i++) {
              if (paired.has(sortedTeams[i].id)) continue;
              
              const teamA = sortedTeams[i];
              let teamB: Team | undefined;

              // Find next available opponent
              for (let j = i + 1; j < sortedTeams.length; j++) {
                  if (!paired.has(sortedTeams[j].id)) {
                      teamB = sortedTeams[j];
                      break;
                  }
              }

              if (teamB) {
                  newMatches.push({
                      id: generateId(),
                      tournamentId: tournament.id,
                      groupId: 'swiss_stage',
                      homeTeamId: teamA.id,
                      awayTeamId: teamB.id,
                      homeScore: null, awayScore: null, round: roundNumber, isFinished: false, events: [], stage: 'SWISS'
                  });
                  paired.add(teamA.id);
                  paired.add(teamB.id);
              }
          }
      } 
      // --- LOGIC 4: KNOCKOUT DIRECT (No Groups) ---
      else if (tournament.format === TournamentFormat.KNOCKOUT) {
           if (state.matches.some(m => m.tournamentId === tournament.id)) {
               alert("Chaveamento já gerado!");
               return;
           }

           const teamCount = teams.length;
           // Determine starting stage
           let stageName: Match['stage'] = 'R16';
           let totalRounds = 4;
           if (teamCount <= 2) { stageName = 'FINAL'; totalRounds = 1; }
           else if (teamCount <= 4) { stageName = 'SF'; totalRounds = 2; }
           else if (teamCount <= 8) { stageName = 'QF'; totalRounds = 3; }
           
           // Simple shuffle or seeded if available (Random for now)
           const shuffledTeams = [...teams].sort(() => Math.random() - 0.5);
           
           // Generate Round 1 (Filled with teams)
           for (let i = 0; i < shuffledTeams.length; i += 2) {
               if (shuffledTeams[i+1]) {
                   const teamA = shuffledTeams[i];
                   const teamB = shuffledTeams[i+1];
                   newMatches.push({
                       id: generateId(),
                       tournamentId: tournament.id,
                       groupId: 'knockout_bracket',
                       homeTeamId: teamA.id,
                       awayTeamId: teamB.id,
                       homeScore: null, awayScore: null, round: 1, isFinished: false, events: [], stage: stageName
                   });
               }
           }

           // Generate subsequent empty rounds for tree structure
           let matchesInRound = newMatches.length;
           let currentRound = 1;
           const stages = ['R16', 'QF', 'SF', 'FINAL'];
           let currentStageIndex = stages.indexOf(stageName || 'R16');

           while (matchesInRound > 1) {
               matchesInRound = Math.ceil(matchesInRound / 2);
               currentRound++;
               currentStageIndex++;
               const nextStageName = stages[currentStageIndex] || 'FINAL';

               for(let i=0; i<matchesInRound; i++) {
                   newMatches.push({
                       id: generateId(),
                       tournamentId: tournament.id,
                       groupId: 'knockout_bracket',
                       homeTeamId: 'TBD',
                       awayTeamId: 'TBD',
                       homeScore: null, awayScore: null, round: currentRound, isFinished: false, events: [], stage: nextStageName
                   });
               }
           }
      }

      setState(prev => ({
          ...prev,
          matches: [...prev.matches, ...newMatches]
      }));
      
      logSystemAction('Motor de Partidas', `Geradas ${newMatches.length} partidas para ${tournament.name}`, true);
  };

  // --- UPDATED MATCH HANDLER WITH AUTO-PROGRESSION ---
  const handleUpdateMatch = (matchId: string, updates: Partial<Match>) => {
      // 1. Log the update (Action Recording)
      const match = state.matches.find(m => m.id === matchId);
      if (match) {
          let desc = `Atualização na partida ${matchId.substring(0,4)}`;
          if (updates.homeScore !== undefined) desc = `Placar atualizado: Casa ${updates.homeScore} x Fora ${updates.awayScore}`;
          if (updates.isFinished) desc += " (Finalizado)";
          logSystemAction('Partidas', desc, true);
      }

      setState(prev => {
          // 2. Update the specific match
          let updatedMatches = prev.matches.map(m => m.id === matchId ? { ...m, ...updates } : m);
          
          // 3. Logic for Tournament Stats (Groups/League)
          if (updates.isFinished || updates.homeScore !== undefined) {
              const match = updatedMatches.find(m => m.id === matchId);
              if (match && (match.stage === 'GROUP' || match.stage === 'SWISS' || match.stage === 'LEAGUE' || !match.stage)) {
                   // Recalculate stats for Groups/League... (Existing Logic)
                   // CUMULATIVE LOGIC: This recalculates stats from ALL finished matches in the tournament
                   // So Pontos Corridos works automatically for cumulative points.
                   
                   const tourneyMatches = updatedMatches.filter(m => m.tournamentId === match.tournamentId && m.isFinished && (m.stage === 'GROUP' || m.stage === 'SWISS' || m.stage === 'LEAGUE' || !match.stage));
                   const teamsMap = new Map<string, Team>();
                   
                   prev.teams.filter(t => t.tournamentId === match.tournamentId).forEach(t => {
                       teamsMap.set(t.id, { ...t, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 });
                   });

                   tourneyMatches.forEach(m => {
                        const h = teamsMap.get(m.homeTeamId);
                        const a = teamsMap.get(m.awayTeamId);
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
                   const newTeams = prev.teams.map(t => teamsMap.get(t.id) || t);
                   return { ...prev, matches: updatedMatches, teams: newTeams };
              }

              // 4. LOGIC FOR KNOCKOUT PROGRESSION (MATA-MATA TREE)
              if (match && match.stage && match.stage !== 'GROUP' && match.stage !== 'SWISS' && match.stage !== 'LEAGUE' && match.isFinished) {
                  // Determine Winner
                  let winnerId = '';
                  if ((match.homeScore ?? -1) > (match.awayScore ?? -1)) winnerId = match.homeTeamId;
                  else if ((match.awayScore ?? -1) > (match.homeScore ?? -1)) winnerId = match.awayTeamId;
                  
                  // Handle Penalties or Tie-Breaker logic if needed (Assuming clean win for now or handled via UI)
                  // If tied, usually requires penalties input, but for auto-progression we need a winner.
                  // Default to Home if tie (simplified) or prevent finishing if tie.
                  if (match.homeScore === match.awayScore) {
                      // alert("Empates não permitidos no mata-mata!"); // Can't alert inside reducer
                      // Ideally, logic handles penalties. For now, simplistic check.
                  }

                  if (winnerId && winnerId !== 'TBD') {
                      // Find the "Next Match" in the tree
                      // Bracket Matches are strictly ordered by ID/Creation in handleAdvanceToKnockout
                      // We need to find matches of the *current round*
                      const currentRoundMatches = updatedMatches
                          .filter(m => m.tournamentId === match.tournamentId && m.stage === match.stage)
                          .sort((a, b) => a.id.localeCompare(b.id)); // Sort by creation order
                      
                      const matchIndex = currentRoundMatches.findIndex(m => m.id === match.id);
                      
                      if (matchIndex !== -1) {
                          // Next Round Mapping:
                          // Matches 0 & 1 -> Next Round Match 0
                          // Matches 2 & 3 -> Next Round Match 1
                          const nextMatchIndex = Math.floor(matchIndex / 2);
                          const isHomeSlot = matchIndex % 2 === 0;

                          // Find the actual match object for the next round
                          // We need to know the next stage name or simply find matches with round + 1
                          const nextRoundNumber = match.round + 1;
                          const nextRoundMatches = updatedMatches
                              // Comment: Fixed undefined 'tournament' variable by using 'match.tournamentId'
                              .filter(m => m.tournamentId === match.tournamentId && m.round === nextRoundNumber)
                              .sort((a, b) => a.id.localeCompare(b.id));
                          
                          if (nextRoundMatches[nextMatchIndex]) {
                              const targetMatch = nextRoundMatches[nextMatchIndex];
                              // UPDATE THE TARGET MATCH
                              updatedMatches = updatedMatches.map(m => {
                                  if (m.id === targetMatch.id) {
                                      if (isHomeSlot) return { ...m, homeTeamId: winnerId };
                                      else return { ...m, awayTeamId: winnerId };
                                  }
                                  return m;
                              });
                          }
                      }
                  }
              }
          }
          
          return { ...prev, matches: updatedMatches };
      });
  };

  // ... (Rest of App.tsx remains unchanged)
  // ✅ 3) FINALIZAR FASE (GRUPO/SUIÇO) -> MATA-MATA (CORRIGIDO PARA CRUZAMENTO)
  const handleAdvanceToKnockout = (tournamentId: string) => {
      const tournament = state.tournaments.find(t => t.id === tournamentId);
      if (!tournament) return;

      // GUARD: Check if knockout matches ALREADY exist.
      if (state.matches.some(m => m.tournamentId === tournament.id && m.stage && m.stage !== 'GROUP' && m.stage !== 'SWISS' && m.stage !== 'LEAGUE')) {
          alert("O mata-mata já foi gerado. Se precisar refazer, resete o torneio.");
          return;
      }

      const allTeams = state.teams.filter(t => t.tournamentId === tournamentId);
      const newMatches: Match[] = [];
      let nextRoundMatchesCount = 0; // To track how many matches in R1

      // A) SWISS SYSTEM CUT (Standard Top N)
      if (tournament.format === TournamentFormat.SWISS) {
          const sorted = [...allTeams].sort((a, b) => b.points - a.points || (b.goalsFor - a.goalsAgainst) - (a.goalsFor - a.goalsAgainst));
          const count = sorted.length;
          const cutSize = count >= 16 ? 16 : (count >= 8 ? 8 : 4);
          const qualifiedTeams = sorted.slice(0, count >= cutSize ? cutSize : count % 2 === 0 ? count : count - 1);
          
          // Pair Top vs Bottom (1 vs 16, 2 vs 15...)
          for (let i = 0; i < qualifiedTeams.length / 2; i++) {
              newMatches.push({
                  id: generateId(),
                  tournamentId,
                  groupId: 'knockout_bracket',
                  homeTeamId: qualifiedTeams[i].id,
                  awayTeamId: qualifiedTeams[qualifiedTeams.length - 1 - i].id,
                  homeScore: null, awayScore: null, round: 1, isFinished: false, events: [], 
                  stage: cutSize === 16 ? 'R16' : (cutSize === 8 ? 'QF' : 'SF')
              });
          }
          nextRoundMatchesCount = newMatches.length;
      }
      // B) GROUP STAGE CUT (CROSS GROUP LOGIC: 1A vs 2B, 1B vs 2A)
      else {
          const qualifiersPerGroup = tournament.classificados_por_grupo || 2;
          const groups = tournament.groups; // Ordered list of groups [A, B, C, D...]
          
          // We iterate groups in pairs: (A & B), (C & D), etc.
          for (let i = 0; i < groups.length; i += 2) {
              const group1 = groups[i];
              const group2 = groups[i+1]; // Valid if groups count is even

              if (group1 && group2) {
                  // Get sorted teams for Group 1
                  const teamsG1 = allTeams
                      .filter(t => t.groupId === group1.id)
                      .sort((a, b) => b.points - a.points || (b.goalsFor - a.goalsAgainst) - (a.goalsFor - a.goalsAgainst));
                  
                  // Get sorted teams for Group 2
                  const teamsG2 = allTeams
                      .filter(t => t.groupId === group2.id)
                      .sort((a, b) => b.points - a.points || (b.goalsFor - a.goalsAgainst) - (a.goalsFor - a.goalsAgainst));

                  // Match 1: 1st G1 vs 2nd G2
                  if (teamsG1[0] && teamsG2[1]) {
                      newMatches.push({
                          id: generateId(), tournamentId, groupId: 'knockout_bracket',
                          homeTeamId: teamsG1[0].id, awayTeamId: teamsG2[1].id,
                          homeScore: null, awayScore: null, round: 1, isFinished: false, events: [], 
                          stage: groups.length * qualifiersPerGroup === 16 ? 'R16' : (groups.length * qualifiersPerGroup === 8 ? 'QF' : 'SF')
                      });
                  }

                  // Match 2: 1st G2 vs 2nd G1
                  if (teamsG2[0] && teamsG1[1]) {
                      newMatches.push({
                          id: generateId(), tournamentId, groupId: 'knockout_bracket',
                          homeTeamId: teamsG2[0].id, awayTeamId: teamsG1[1].id,
                          homeScore: null, awayScore: null, round: 1, isFinished: false, events: [], 
                          stage: groups.length * qualifiersPerGroup === 16 ? 'R16' : (groups.length * qualifiersPerGroup === 8 ? 'QF' : 'SF')
                      });
                  }
              } else if (group1 && !group2) {
                  // Odd number of groups edge case (rare in even bracket), 
                  // usually handle Best 3rds here, simplifying to 1st vs 2nd internal if only 1 group
                  const teamsG1 = allTeams.filter(t => t.groupId === group1.id).sort((a,b) => b.points - a.points);
                  if (teamsG1[0] && teamsG1[1] && teamsG1[2] && teamsG1[3]) {
                      // 1 vs 4
                      newMatches.push({ id: generateId(), tournamentId, groupId: 'knockout_bracket', homeTeamId: teamsG1[0].id, awayTeamId: teamsG1[3].id, homeScore: null, awayScore: null, round: 1, isFinished: false, events: [], stage: 'SF' });
                      // 2 vs 3
                      newMatches.push({ id: generateId(), tournamentId, groupId: 'knockout_bracket', homeTeamId: teamsG1[1].id, awayTeamId: teamsG1[2].id, homeScore: null, awayScore: null, round: 1, isFinished: false, events: [], stage: 'SF' });
                  }
              }
          }
          nextRoundMatchesCount = newMatches.length;
      }

      // --- GENERATE EMPTY SLOTS FOR FUTURE ROUNDS (TREE STRUCTURE) ---
      // If we generated 8 matches (R16), we need 4 QF, 2 SF, 1 Final slots.
      // The `handleUpdateMatch` logic relies on these existing with 'TBD' to move winners forward.
      
      let currentStageName = newMatches[0]?.stage || 'FINAL';
      const stagesOrder = ['R16', 'QF', 'SF', 'FINAL'];
      let stageIdx = stagesOrder.indexOf(currentStageName);
      let currentRoundNum = 1;

      while (nextRoundMatchesCount > 1) {
          nextRoundMatchesCount = Math.ceil(nextRoundMatchesCount / 2);
          currentRoundNum++;
          stageIdx++;
          const nextStageName = stagesOrder[stageIdx] || 'FINAL';

          for (let i = 0; i < nextRoundMatchesCount; i++) {
              newMatches.push({
                  id: generateId(), // ID generation order ensures correct index mapping (0,1 -> 0)
                  tournamentId,
                  groupId: 'knockout_bracket',
                  homeTeamId: 'TBD',
                  awayTeamId: 'TBD',
                  homeScore: null, awayScore: null, round: currentRoundNum, isFinished: false, events: [], 
                  stage: nextStageName
              });
          }
      }

      setState(prev => ({
          ...prev,
          matches: [...prev.matches, ...newMatches]
      }));
      
      logSystemAction('Motor de Partidas', `Fase de Mata-Mata gerada para ${tournament.name}`, true);
      alert(`Mata-Mata Gerado! ${newMatches.length} jogos criados na árvore.`);
  };

  const handleAddPlayer = (teamId: string, player: Partial<Player>) => {
      const newPlayer: Player = {
          id: generateId(),
          name: player.name || 'Novo Jogador',
          position: player.position || 'ST',
          teamId,
          goals: 0, assists: 0, mvps: 0,
          ...player
      };
      setState(prev => ({ ...prev, players: [...prev.players, newPlayer] }));
      logSystemAction('Elenco', `Jogador adicionado ao time ${teamId}`, true);
  };

  const handleUpdateProfile = (updates: Partial<PlayerProfile>) => {
      if (!state.currentUser) return;
      setState(prev => ({
          ...prev,
          playerProfiles: prev.playerProfiles.map(p => 
              p.userId === state.currentUser!.id ? { ...p, ...updates } : p
          )
      }));
  };

  const handleDistributeAwards = (tournamentId: string, awards: TournamentAwards) => {
      // 1. Update Tournament with Awards
      setState(prev => ({
          ...prev,
          tournaments: prev.tournaments.map(t => 
              t.id === tournamentId ? { ...t, awards } : t
          )
      }));

      // 2. Distribute Trophies to Profiles
      const awardMapping: { key: keyof TournamentAwards, type: any, title: string }[] = [
          { key: 'goldenGloveId', type: 'GOLDEN_GLOVE', title: 'Luva de Ouro' },
          { key: 'bestDefenderId', type: 'PITBULL', title: 'Pitbull da Zaga' },
          { key: 'bestMidfielderId', type: 'ORCHESTRATOR', title: 'Maestro do Meio' },
          { key: 'bestStrikerId', type: 'TOP_SCORER', title: 'Artilheiro Máximo' },
          { key: 'mvpId', type: 'MVP_AWARD', title: 'MVP da Temporada' }
      ];

      setState(prev => {
          const newProfiles = [...prev.playerProfiles];
          
          awardMapping.forEach(aw => {
              const winnerId = awards[aw.key];
              if (winnerId) {
                  const player = prev.players.find(p => p.id === winnerId);
                  if (player) {
                      // Try to find linked profile or fallback to name matching
                      let profileIdx = -1;
                      if (player.linkedProfileId) {
                          profileIdx = newProfiles.findIndex(p => p.userId === player.linkedProfileId);
                      }
                      
                      if (profileIdx !== -1) {
                           newProfiles[profileIdx] = {
                               ...newProfiles[profileIdx],
                               trophies: [
                                   ...newProfiles[profileIdx].trophies,
                                   {
                                       id: generateId(),
                                       title: `${aw.title}`,
                                       type: aw.type,
                                       imageUrl: '',
                                       date: Date.now()
                                   }
                               ]
                           };
                      }
                  }
              }
          });
          
          return { ...prev, playerProfiles: newProfiles };
      });
      logSystemAction('Premiação', `Prêmios distribuídos para torneio ${tournamentId}`, true);
      alert("Premiação distribuída e enviada para a galeria dos jogadores!");
  };

  const handleRespondContractInvite = (inviteId: string, accept: boolean) => {
     setState(prev => {
         // 1. Find the invite
         const invite = prev.contractInvitations.find(i => i.id === inviteId);
         if (!invite) return prev;

         // 2. Update Invitations list
         const updatedInvitations = prev.contractInvitations.map(i =>
             i.id === inviteId ? { ...i, status: accept ? 'ACCEPTED' : 'REJECTED' as any } : i
         );

         // If rejected, just return updated invitations
         if (!accept) {
             return { ...prev, contractInvitations: updatedInvitations };
         }

         // 3. Handle Acceptance - Data Manipulation
         const senderIndex = prev.playerProfiles.findIndex(p => p.userId === invite.senderUserId);
         const recipientIndex = prev.playerProfiles.findIndex(p => p.userId === invite.recipientUserId);

         if (senderIndex > -1 && recipientIndex > -1) {
             // Create a shallow copy of profiles to modify
             const updatedProfiles = [...prev.playerProfiles];
             const senderProfile = updatedProfiles[senderIndex];
             const recipientProfile = updatedProfiles[recipientIndex];

             // A. PREPARE ROSTER PLAYER
             const newRosterPlayer: ClubPlayer = {
                 id: recipientProfile.userId,
                 name: recipientProfile.nickname || prev.users.find(u => u.id === recipientProfile.userId)?.name || 'Jogador',
                 position: recipientProfile.positions[0] || 'ST',
                 photoUrl: recipientProfile.photoUrl || '', // Ensure photo carries over
                 status: 'ACTIVE',
                 matches: 0,
                 goals: 0,
                 assists: 0,
                 averageRating: 6.0,
                 isCaptain: false,
                 isViceCaptain: false
             };

             // B. UPDATE OWNER (SENDER) PROFILE
             const currentClubData = senderProfile.clubData || {
                 foundingYear: '2024',
                 primaryColor: '#000000',
                 secondaryColor: '#ffffff',
                 roster: [],
                 notices: [],
                 history: []
             };

             // Prevent duplicates
             let newRoster = [...currentClubData.roster];
             if (!newRoster.some(p => p.id === newRosterPlayer.id)) {
                 newRoster.push(newRosterPlayer);
             }

             updatedProfiles[senderIndex] = {
                 ...senderProfile,
                 clubData: {
                     ...currentClubData,
                     roster: newRoster
                 }
             };

             // C. UPDATE PLAYER (RECIPIENT) PROFILE
             updatedProfiles[recipientIndex] = {
                 ...recipientProfile,
                 teamName: invite.senderTeamName,
                 teamLogoUrl: invite.senderTeamLogo
             };

             return {
                 ...prev,
                 contractInvitations: updatedInvitations,
                 playerProfiles: updatedProfiles
             };
         }

         return { ...prev, contractInvitations: updatedInvitations };
     });
     logSystemAction('Mercado', `Convite ${accept ? 'Aceito' : 'Recusado'}`, true);
  };

  const handleSendInvite = (targetPlayerId: string) => {
      if (!state.currentUser || state.currentUser.role !== UserRole.TEAM_OWNER) return;
      const ownerProfile = state.playerProfiles.find(p => p.userId === state.currentUser!.id);
      if (!ownerProfile || !ownerProfile.teamName) {
          alert("Configure seu time antes de contratar.");
          return;
      }

      const newInvite: ContractInvitation = {
          id: generateId(),
          senderUserId: state.currentUser.id,
          senderTeamName: ownerProfile.teamName,
          senderTeamLogo: ownerProfile.teamLogoUrl || '',
          recipientUserId: targetPlayerId,
          status: 'PENDING',
          timestamp: Date.now()
      };
      
      setState(prev => ({ ...prev, contractInvitations: [...prev.contractInvitations, newInvite] }));
      logSystemAction('Mercado', `Convite enviado para jogador ${targetPlayerId}`, true);
      alert("Proposta enviada!");
  };
  
  // Calculate Team Data for Player View
  const playerTeamData = useMemo(() => {
    if (!state.currentUser) return undefined;
    if (state.currentUser.role === UserRole.TEAM_OWNER) return undefined;
    
    // Find if player is in a Roster
    // Safe access with optional chaining
    for (const p of state.playerProfiles) {
        if (p.clubData && p.clubData.roster && p.clubData.roster.some(rp => rp.id === state.currentUser!.id)) {
            return p.clubData;
        }
    }
    return undefined;
  }, [state.currentUser, state.playerProfiles]);

  // Fallback profile generation for non-existing profiles
  const currentProfile = useMemo(() => {
    if (!state.currentUser) return null;
    const existing = state.playerProfiles.find(p => p.userId === state.currentUser!.id);
    if (existing) return existing;

    // Create a temporary fallback profile if none exists
    return { 
        userId: state.currentUser.id, 
        nickname: state.currentUser.name, 
        platforms: [], 
        positions: [], 
        mode: 'VIRTUAL', 
        trophies: [],
        // If team owner, provide empty club data structure
        ...(state.currentUser.role === UserRole.TEAM_OWNER ? {
            clubData: {
                foundingYear: new Date().getFullYear().toString(),
                primaryColor: '#000000',
                secondaryColor: '#ffffff',
                roster: [],
                notices: [],
                history: []
            }
        } : {})
    } as PlayerProfile;
  }, [state.currentUser, state.playerProfiles]);

  const inscreverMeuTime = (tournament: Tournament) => {
       if (!state.currentUser) return;
       
       const ownerProfile = state.playerProfiles.find(p => p.userId === state.currentUser!.id);
       if (!ownerProfile || !ownerProfile.teamName) { alert("Configure seu time antes."); return; }
       
       // VERIFICAÇÃO DE DUPLICIDADE
       const jaInscrito = state.registrations.some(r => r.tournamentId === tournament.id && r.teamOwnerId === state.currentUser!.id);
       if (jaInscrito) {
           alert("Sua equipe já está inscrita neste campeonato.");
           return;
       }

       const newReg: TournamentRegistration = {
           id: generateId(),
           tournamentId: tournament.id,
           teamOwnerId: state.currentUser!.id,
           teamName: ownerProfile.teamName,
           teamLogoUrl: ownerProfile.teamLogoUrl,
           status: 'PENDING',
           timestamp: Date.now(),
           roster: ownerProfile.clubData?.roster || [] 
       };
       setState(prev => ({ ...prev, registrations: [...prev.registrations, newReg] }));
       alert("Solicitação enviada ao Organizador!");
  };

  const themeColor = THEME_CONFIGS[state.settings.theme || AppTheme.THEME_EUROPA].primary;

  return (
    <div className="flex bg-brand-dark min-h-screen text-brand-text font-sans">
      {currentPage === 'login' && (
        <Login 
          onLogin={handleLogin} 
          onRegister={handleRegister} 
          onResetPassword={async (u, p) => {
              const user = state.users.find(us => us.username === u || us.email === u);
              if(!user) return false;
              const hashed = await hashPassword(p);
              setState(prev => ({
                  ...prev,
                  users: prev.users.map(us => us.id === user.id ? { ...us, password: hashed } : us)
              }));
              logSystemAction('Segurança', `Senha redefinida para usuário: ${user.username}`, true);
              return true;
          }}
          adminWhatsapp={state.settings.adminWhatsapp}
          customLogoUrl={state.settings.loginLogoUrl}
          bannerLogoUrl={state.settings.loginBannerLogoUrl}
          customBackgroundUrl={state.settings.loginBackgroundUrl}
          customBackgroundSize={state.settings.loginBackgroundSize}
          ads={state.ads || []}
          news={state.news || []}
          socialLinks={state.settings.socialLinks}
          loginLayout={state.settings.loginLayout}
          enableExternalCarousel={state.settings.enableExternalCarousel} // PASS PROP
          enableThemedBackground={state.settings.enableThemedBackground} // NEW PROP
          tournaments={state.tournaments} // PASS TOURNAMENTS FOR OFFICIAL SOCIALS
          onSimulatePlayer={() => {
               const { users, profiles, invitations, targetUser } = generatePlayerWithInviteScenario();
               setState(prev => ({
                   ...prev,
                   users: [...prev.users, ...users],
                   playerProfiles: [...prev.playerProfiles, ...profiles],
                   contractInvitations: [...prev.contractInvitations, ...invitations],
                   currentUser: targetUser
               }));
               setCurrentPage('player-profile');
               logSystemAction('Sistema', 'Simulação de Jogador ativada (Massa de Dados)', false);
          }}
          onHardReset={() => {
              clearStorage();
              const { tournaments, teams, players, matches } = generateTestScenario('dev_admin_fixed');
              const defaultState = loadState(); 
              setState({
                  ...defaultState,
                  tournaments: tournaments || [],
                  teams: teams || [],
                  players: players || [],
                  matches: matches || []
              });
              alert("Sistema resetado com dados de teste!");
              logSystemAction('Sistema', 'RESET TOTAL do sistema (Dados de Teste)', true);
          }}
        />
      )}

      {/* Rest of App.tsx remains mostly unchanged */}
      {currentPage !== 'login' && state.currentUser && currentProfile && (
        <>
          <Sidebar 
            role={state.currentUser.role} 
            onNavigate={setCurrentPage} 
            currentPage={currentPage}
            onLogout={handleLogout}
            isRetracted={isSidebarRetracted}
            toggleRetract={() => setIsSidebarRetracted(!isSidebarRetracted)}
            themeColor={themeColor}
          />
          
          <main className={`flex-1 overflow-auto transition-all duration-300 ${isSidebarRetracted ? 'ml-0' : 'ml-0'}`}>
             {currentPage === 'dashboard' && (
                <div className="p-8">
                   <div className="flex justify-between items-center mb-8">
                       <h1 className="text-3xl font-bold text-white">
                           {state.currentUser.role === UserRole.TEAM_OWNER ? 'Campeonatos Disponíveis' : 'Meus Campeonatos'}
                       </h1>
                       
                       {/* ADMIN/ORGANIZER ONLY: CREATE TOURNAMENT BUTTON */}
                       {(state.currentUser.role === UserRole.ORGANIZER || state.currentUser.role === UserRole.ADMIN) && (
                           <button 
                               onClick={() => setCurrentPage('create-tournament')} 
                               className="bg-brand-primary hover:opacity-90 text-white font-bold py-2 px-6 rounded-lg shadow-lg admin-only"
                           >
                               + Novo Campeonato
                           </button>
                       )}
                   </div>
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                       {(state.tournaments || []).filter(t => {
                           // Show all active tournaments for Team Owners
                           if (state.currentUser?.role === UserRole.TEAM_OWNER) return t.status === 'ACTIVE' || t.status === 'FINISHED';
                           // Show created tournaments for Organizers
                           return t.organizerId === state.currentUser?.id;
                       }).map(t => {
                           // Calculate registration status for badge
                           const myReg = state.currentUser?.role === UserRole.TEAM_OWNER 
                                ? state.registrations.find(r => r.tournamentId === t.id && r.teamOwnerId === state.currentUser?.id)
                                : null;
                                
                           return (
                               <div key={t.id} onClick={() => { setSelectedTournamentId(t.id); setCurrentPage('tournament-details'); }} className="bg-brand-surface border border-slate-700 rounded-xl overflow-hidden cursor-pointer hover:border-brand-primary transition-all group relative">
                                   <div className="h-32 bg-slate-800 relative">
                                       {t.bannerUrl && <img src={t.bannerUrl} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />}
                                       <div className="absolute bottom-0 left-0 p-4 bg-gradient-to-t from-black/80 to-transparent w-full">
                                           <h3 className="text-xl font-bold text-white">{t.name}</h3>
                                           <span className="text-xs text-brand-primary font-bold uppercase">{t.sport} • {t.format}</span>
                                       </div>
                                       {myReg && (
                                           <div className={`absolute top-2 right-2 px-2 py-1 rounded text-[10px] font-bold uppercase shadow-lg border ${myReg.status === 'APPROVED' ? 'bg-green-900 text-green-300 border-green-500' : myReg.status === 'REJECTED' ? 'bg-red-900 text-red-300 border-red-500' : 'bg-yellow-900 text-yellow-300 border-yellow-500'}`}>
                                               {myReg.status === 'APPROVED' ? 'Inscrito' : myReg.status === 'REJECTED' ? 'Recusado' : 'Pendente'}
                                           </div>
                                       )}
                                   </div>
                               </div>
                           );
                       })}
                       {(state.tournaments || []).filter(t => {
                           if (state.currentUser?.role === UserRole.TEAM_OWNER) return t.status === 'ACTIVE' || t.status === 'FINISHED';
                           return t.organizerId === state.currentUser?.id;
                       }).length === 0 && <p className="text-slate-500 italic col-span-full text-center">Nenhum campeonato encontrado.</p>}
                   </div>
                </div>
             )}

             {currentPage === 'create-tournament' && (state.currentUser.role === UserRole.ORGANIZER || state.currentUser.role === UserRole.ADMIN) && (
                <CreateTournament 
                   userPlan={state.currentUser.plan || PlanType.FREE}
                   planLimits={state.planConfigs[state.currentUser.plan || PlanType.FREE] || state.planConfigs[PlanType.FREE]}
                   onBack={() => setCurrentPage('dashboard')}
                   onSubmit={handleCreateTournament}
                   existingTeams={state.playerProfiles.filter(p => p.teamName && p.clubData)} // PASS REAL TEAMS ONLY
                />
             )}

             {currentPage === 'tournament-details' && selectedTournamentId && (
                <TournamentDetails 
                   tournament={state.tournaments.find(t => t.id === selectedTournamentId)!}
                   teams={state.teams.filter(t => t.tournamentId === selectedTournamentId)}
                   matches={state.matches.filter(m => m.tournamentId === selectedTournamentId)}
                   players={state.players.filter(p => state.teams.find(t => t.id === p.teamId)?.tournamentId === selectedTournamentId)}
                   playerProfiles={state.playerProfiles}
                   registrations={state.registrations.filter(r => r.tournamentId === selectedTournamentId)}
                   currentUser={state.currentUser}
                   isOrganizer={state.currentUser.role === UserRole.ORGANIZER && state.tournaments.find(t => t.id === selectedTournamentId)?.organizerId === state.currentUser.id}
                   onUpdateMatch={handleUpdateMatch}
                   onAddPlayer={handleAddPlayer}
                   onBulkAddPlayers={(teamId, names) => {
                       names.forEach(line => {
                           const trimmed = line.trim();
                           if(!trimmed) return;
                           // Regex for "POS - Name" format. Handles En-Dash, Em-Dash, Hyphen
                           const match = trimmed.match(/^([a-zA-Z0-9]{2,4})\s*[-–—]\s*(.+)$/);
                           if(match) {
                               handleAddPlayer(teamId, { 
                                   position: match[1].toUpperCase().trim() as any, 
                                   name: match[2].trim() 
                               });
                           } else {
                               handleAddPlayer(teamId, { name: trimmed });
                           }
                       });
                   }}
                   onUpdateTeam={(teamId, updates) => {
                       setState(prev => ({ ...prev, teams: prev.teams.map(t => t.id === teamId ? { ...t, ...updates } : t) }));
                       logSystemAction('Times', `Time ${teamId} atualizado`, true);
                   }}
                   onGenerateMatches={handleGenerateMatches}
                   onDeleteTournament={(id) => { 
                       setState(prev => ({ ...prev, tournaments: prev.tournaments.filter(t => t.id !== id) })); 
                       logSystemAction('Campeonatos', 'Torneio excluído permanentemente', true);
                       setCurrentPage('dashboard'); 
                   }}
                   onResetTournament={(id) => {
                       setState(prev => ({
                           ...prev,
                           matches: prev.matches.filter(m => m.tournamentId !== id),
                           teams: prev.teams.map(t => t.tournamentId === id ? { ...t, played:0, won:0, drawn:0, lost:0, points:0, goalsFor:0, goalsAgainst:0 } : t)
                       }));
                       logSystemAction('Campeonatos', 'Torneio resetado (partidas apagadas)', true);
                   }}
                   onDistributeAwards={handleDistributeAwards}
                   onAdvanceToKnockout={handleAdvanceToKnockout}
                   onRegistrationAction={(regId, action) => {
                       const reg = state.registrations.find(r => r.id === regId);
                       if (reg && action === 'APPROVE') {
                           const newTeamId = generateId();
                           const newTeam: Team = {
                               id: newTeamId,
                               name: reg.teamName,
                               logoUrl: reg.teamLogoUrl,
                               tournamentId: reg.tournamentId,
                               groupId: state.tournaments.find(t => t.id === reg.tournamentId)?.groups[0].id || '',
                               ownerId: reg.teamOwnerId,
                               played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0
                           };

                           // Create Players from Snapshot (Fix for roster not showing)
                           const newPlayers: Player[] = (reg.roster || []).map(p => ({
                               id: generateId(),
                               name: p.name,
                               position: p.position as any,
                               teamId: newTeamId,
                               goals: 0, assists: 0, mvps: 0,
                               photoUrl: p.photoUrl,
                               rating: p.averageRating
                           }));

                           setState(prev => ({
                               ...prev,
                               registrations: prev.registrations.map(r => r.id === regId ? { ...r, status: 'APPROVED' } : r),
                               teams: [...prev.teams, newTeam],
                               players: [...prev.players, ...newPlayers] // Add snapshot players to tournament
                           }));
                           logSystemAction('Inscrições', `Time aprovado: ${reg.teamName}`, true);
                       } else {
                           setState(prev => ({
                               ...prev,
                               registrations: prev.registrations.map(r => r.id === regId ? { ...r, status: 'REJECTED' } : r)
                           }));
                           if(reg) logSystemAction('Inscrições', `Time recusado: ${reg.teamName}`, true);
                       }
                   }}
                   onBack={() => setCurrentPage('dashboard')}
                   themeColor={themeColor}
                   bracketStyle={state.settings.bracketStyle}
                   onRequestRegistration={inscreverMeuTime}
                   onUpdateTournament={(id, updates) => setState(prev => ({ ...prev, tournaments: prev.tournaments.map(t => t.id === id ? { ...t, ...updates } : t) }))} // Add social handler
                   onUpdatePlayer={(playerId, updates) => {
                       setState(prev => ({ ...prev, players: prev.players.map(p => p.id === playerId ? { ...p, ...updates } : p) }));
                       logSystemAction('Jogadores', `Jogador ${playerId} atualizado`, true);
                   }}
                />
             )}

             {currentPage === 'admin-dashboard' && state.currentUser.role === UserRole.ADMIN && (
                <AdminDashboard 
                   state={state}
                   onApproveOrganizer={(id) => setState(prev => ({ ...prev, users: prev.users.map(u => u.id === id ? { ...u, status: UserStatus.APPROVED } : u) }))}
                   onRejectOrganizer={(id) => setState(prev => ({ ...prev, users: prev.users.map(u => u.id === id ? { ...u, status: UserStatus.REJECTED } : u) }))}
                   onUpdateSettings={(s) => setState(prev => ({ ...prev, settings: { ...prev.settings, ...s } }))}
                   onLogoUpload={() => {}} 
                   onCreateModerator={(u) => setState(prev => ({ ...prev, users: [...prev.users, u] }))}
                   onDeleteUser={(id) => setState(prev => ({ ...prev, users: prev.users.filter(u => u.id !== id) }))}
                   onUpdatePlan={(type, cfg) => setState(prev => ({ ...prev, planConfigs: { ...prev.planConfigs, [type]: cfg } }))}
                   onAddAd={(ad) => setState(prev => ({ ...prev, ads: [...prev.ads, ad] }))}
                   onDeleteAd={(id) => setState(prev => ({ ...prev, ads: prev.ads.filter(a => a.id !== id) }))}
                   onToggleOfficialTournament={(id) => setState(prev => ({ ...prev, tournaments: prev.tournaments.map(t => t.id === id ? { ...t, isOfficial: !t.isOfficial } : t) }))}
                   onDeleteTournament={(id) => setState(prev => ({ ...prev, tournaments: prev.tournaments.filter(t => t.id !== id) }))}
                   onResetTournament={(id) => {}}
                   onAddNews={(n) => setState(prev => ({ ...prev, news: [...prev.news, n] }))}
                   onDeleteNews={(id) => setState(prev => ({ ...prev, news: prev.news.filter(n => n.id !== id) }))}
                   onSeedData={() => {
                       const { tournaments, teams, players, matches } = generateTestScenario(state.currentUser!.id);
                       setState(prev => ({ ...prev, tournaments: [...prev.tournaments, ...(tournaments||[])], teams: [...prev.teams, ...(teams||[])], players: [...prev.players, ...(players||[])], matches: [...prev.matches, ...(matches||[])] }));
                       logSystemAction('Admin', 'Reset completo com dados de teste', true);
                   }}
                />
             )}

             {/* Other routes unchanged */}
             {(currentPage === 'player-profile' || currentPage === 'team-dashboard') && state.currentUser && (
                <PlayerDashboard 
                    user={state.currentUser} 
                    profile={state.playerProfiles.find(p => p.userId === state.currentUser!.id) || currentProfile!} 
                    allProfiles={state.playerProfiles}
                    playersData={state.players} 
                    onUpdateProfile={handleUpdateProfile} 
                    onUpdatePassword={handleUpdatePassword}
                    themeColor={themeColor}
                    invitations={(state.contractInvitations || []).filter(i => i.recipientUserId === state.currentUser!.id && i.status === 'PENDING')}
                    onRespondInvite={handleRespondContractInvite}
                    teamData={playerTeamData}
                    allTournaments={state.tournaments}
                    allTeams={state.teams}
                    registrations={state.registrations}
                    onRequestRegistration={inscreverMeuTime}
                />
             )}

             {currentPage === 'market' && (
                 <Market 
                    playerProfiles={state.playerProfiles}
                    users={state.users}
                    themeColor={themeColor}
                    currentUser={state.currentUser}
                    onSendInvite={handleSendInvite}
                 />
             )}

             {currentPage === 'stats' && (
                 <Stats 
                    tournaments={state.tournaments}
                    teams={state.teams}
                    players={state.players}
                    currentUser={state.currentUser}
                    onUpdatePlayer={(pid, up) => setState(prev => ({ ...prev, players: prev.players.map(p => p.id === pid ? { ...p, ...up } : p) }))}
                 />
             )}

              {currentPage === 'settings' && state.currentUser?.role === UserRole.ORGANIZER && (
                 <OrganizerSettings 
                    user={state.currentUser}
                    planConfig={state.planConfigs[state.currentUser.plan || PlanType.FREE] || state.planConfigs[PlanType.FREE]}
                    usage={{
                        tournaments: (state.tournaments || []).filter(t => t.organizerId === state.currentUser!.id).length,
                        groups: (state.tournaments || []).filter(t => t.organizerId === state.currentUser!.id).reduce((acc, t) => acc + t.groups.length, 0),
                        // Comment: Fixed missing arrow operator in filter callback
                        teams: (state.teams || []).filter(t => state.tournaments.find(to => to.id === t.tournamentId)?.organizerId === state.currentUser!.id).length
                    }}
                    systemLogs={state.systemLogs} // Pass logs
                    onUpdateUser={(u) => setState(prev => ({ ...prev, users: prev.users.map(us => us.id === state.currentUser!.id ? { ...us, ...u } : us), currentUser: { ...state.currentUser!, ...u } }))}
                    onUpdateLogStatus={handleUpdateLogStatus} // Pass handler
                 />
             )}

          </main>
        </>
      )}
    </div>
  );
};

export default App;
