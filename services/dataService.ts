
import { AppState, UserRole, PlanType, UserStatus, AppTheme, User, PlayerProfile, Tournament, Team, Match, Player, TournamentFormat, FinalFormat, SportType, ContractInvitation, TournamentRegistration, ClubPlayer } from '../types';
import { POSITIONS } from '../constants';

const STORAGE_KEY = 'rf_pro_arena_db_v1';

// --- MOCK DATA FOR TESTING ---
const MOCK_USERS: User[] = [];
const MOCK_PROFILES: PlayerProfile[] = [];

const INITIAL_STATE: AppState = {
  currentUser: null,
  users: [],
  playerProfiles: [],
  contractInvitations: [], // Init empty
  tournaments: [],
  registrations: [], // New registrations array
  teams: [],
  matches: [],
  players: [],
  ads: [],
  news: [],
  planConfigs: {
    [PlanType.FREE]: {
      type: PlanType.FREE,
      name: 'Plano Grátis',
      price: 'R$ 0,00',
      maxGroups: 2,
      maxTeams: 8,
      canExport: false,
      customization: false
    },
    [PlanType.PRO]: {
      type: PlanType.PRO,
      name: 'Plano Profissional',
      price: 'R$ 29,90',
      maxGroups: 8,
      maxTeams: 32,
      canExport: true,
      customization: false
    },
    [PlanType.ELITE]: {
      type: PlanType.ELITE,
      name: 'Plano Elite',
      price: 'R$ 59,90',
      maxGroups: 999,
      maxTeams: 999,
      canExport: true,
      customization: true
    }
  },
  settings: {
    adminWhatsapp: '',
    supportButtonText: 'Suporte Técnico VIP',
    loginLogoUrl: '',
    loginBannerLogoUrl: '',
    loginBackgroundUrl: '',
    loginBackgroundSize: 'cover',
    socialLinks: [
        { id: '1', platform: 'INSTAGRAM', url: 'https://instagram.com' },
        { id: '2', platform: 'WEBSITE', url: 'https://google.com' }
    ],
    defaultTournamentDurationDays: 30,
    theme: AppTheme.THEME_EUROPA, // CHANGED TO EUROPA LEAGUE DEFAULT
    loginLayout: {
        mode: 'STANDARD',
        brandingPos: { x: 5, y: 80 },
        formPos: { x: 85, y: 50 },
        plansPos: { x: 25, y: 50, scale: 100 },
        socialPos: { x: 50, y: 90, visible: true }
    },
    brandingTextPrimary: 'RF-PRO',
    brandingTextSecondary: 'ARENA',
    brandingSlogan: 'A plataforma definitiva para seu campeonato.',
    bracketStyle: 'CLASSIC',
    enableExternalCarousel: true,
    enableThemedBackground: true // Default true
  },
  systemLogs: [] // Init Change Log
};

// REGRAS DE ID: ÚNICO, PERMANENTE, BASEADO EM TIMESTAMP
export const generateId = () => {
    // Usa Date.now() string base + pequeno random para evitar colisão em loops de criação em massa
    return Date.now().toString() + Math.floor(Math.random() * 1000).toString();
};

export const loadState = (): AppState => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);

      // GARANTIA DE ID EM USUÁRIOS ANTIGOS
      if (parsed.users) {
          parsed.users = parsed.users.map((u: User) => {
              if (!u.id) {
                  u.id = generateId(); // Gera ID se não existir
              }
              return u;
          });
      }

      // Clean Mock Data
      const realUsers = (parsed.users || []).filter((u: User) => !u.id.startsWith('mock_'));
      const realProfiles = (parsed.playerProfiles || []).filter((p: PlayerProfile) => !p.userId.startsWith('mock_'));

      // Clean Orphans
      const validTournamentIds = new Set((parsed.tournaments || []).map((t: Tournament) => t.id));
      const validTeams = (parsed.teams || []).filter((t: Team) => validTournamentIds.has(t.tournamentId));
      const validTeamIds = new Set(validTeams.map((t: Team) => t.id));
      const validMatches = (parsed.matches || []).filter((m: Match) => validTournamentIds.has(m.tournamentId));
      const validPlayers = (parsed.players || []).filter((p: Player) => validTeamIds.has(p.teamId));

      return { 
        ...INITIAL_STATE, 
        ...parsed,
        users: realUsers,
        playerProfiles: realProfiles,
        contractInvitations: parsed.contractInvitations || [],
        tournaments: parsed.tournaments || [],
        registrations: parsed.registrations || [],
        teams: validTeams,
        matches: validMatches,
        players: validPlayers,
        ads: parsed.ads || [],
        news: parsed.news || INITIAL_STATE.news,
        settings: { 
            ...INITIAL_STATE.settings, 
            ...(parsed.settings || {}),
            // Ensure theme is loaded or defaults to Europa if not set
            theme: parsed.settings?.theme || AppTheme.THEME_EUROPA,
            supportButtonText: parsed.settings?.supportButtonText || INITIAL_STATE.settings.supportButtonText,
            loginLayout: { 
                ...INITIAL_STATE.settings.loginLayout, 
                ...(parsed.settings?.loginLayout || {}),
                plansPos: { 
                    ...INITIAL_STATE.settings.loginLayout.plansPos,
                    ...(parsed.settings?.loginLayout?.plansPos || {})
                },
                socialPos: {
                    ...INITIAL_STATE.settings.loginLayout.socialPos,
                    ...(parsed.settings?.loginLayout?.socialPos || {})
                }
            },
            bracketStyle: parsed.settings?.bracketStyle || 'CLASSIC',
            enableExternalCarousel: parsed.settings?.enableExternalCarousel ?? true,
            enableThemedBackground: parsed.settings?.enableThemedBackground ?? true
        },
        planConfigs: { ...INITIAL_STATE.planConfigs, ...(parsed.planConfigs || {}) },
        systemLogs: parsed.systemLogs || [] // Load existing logs
      };
    }
  } catch (e) {
    console.error("Failed to load state", e);
  }
  return INITIAL_STATE;
};

export const saveState = (state: AppState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save state", e);
  }
};

export const clearStorage = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('rf_pro_arena_session_v1');
};

// ... (rest of the file remains unchanged, mock scenarios etc)
// --- GENERATE TEAM OWNER SCENARIO ---
export const generateTeamOwnerScenario = (): { user: User, profile: PlayerProfile } => {
    const userId = 'dev_owner_fixed'; // ID fixo para dev, mas em prod usaria generateId()
    
    // Create Owner User
    const user: User = {
        id: userId,
        name: 'Presidente Exemplo',
        username: 'owner_dev',
        role: UserRole.TEAM_OWNER,
        status: UserStatus.APPROVED,
        plan: PlanType.FREE,
        password: '123' // Plaintext for dev
    };

    // Create Squad - NO FAKE PLAYERS
    const roster: any[] = [];
    
    const profile: PlayerProfile = {
        userId: userId,
        nickname: 'Presidente',
        platforms: ['PS5'],
        positions: [],
        mode: 'BOTH',
        teamName: 'Galácticos FC',
        teamLogoUrl: 'https://cdn-icons-png.flaticon.com/512/10156/10156948.png',
        trophies: [],
        clubData: {
            foundingYear: '2024',
            primaryColor: '#1e3a8a', // Blue
            secondaryColor: '#facc15', // Yellow
            roster: roster,
            notices: [],
            history: []
        }
    };

    return { user, profile };
};

// --- GENERATE PLAYER WITH INVITE SCENARIO (UPDATED: REAL & BARCA) ---
export const generatePlayerWithInviteScenario = () => {
    const realOwnerId = 'owner_real';
    const barcaOwnerId = 'owner_barca';
    const playerId = 'player_rafael';
    const inviteId = generateId();

    // 1. OWNER 1: REAL MADRID (Current Team)
    const realUser: User = {
        id: realOwnerId,
        name: 'Presidente Florentino',
        username: 'presida_real',
        role: UserRole.TEAM_OWNER,
        status: UserStatus.APPROVED,
        plan: PlanType.FREE,
        password: '123'
    };
    
    const realProfile: PlayerProfile = {
        userId: realOwnerId,
        nickname: 'Florentino',
        platforms: [],
        positions: [],
        mode: 'BOTH',
        teamName: 'Real Madrid',
        teamLogoUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/5/56/Real_Madrid_CF.svg/1200px-Real_Madrid_CF.svg.png',
        trophies: [],
        clubData: {
             foundingYear: '1902',
             primaryColor: '#ffffff',
             secondaryColor: '#FEBE10',
             roster: [], // EMPTY - NO FAKE PLAYERS
             notices: [],
             history: []
        }
    };

    // 2. OWNER 2: BARCELONA (Inviter)
    const barcaUser: User = {
        id: barcaOwnerId,
        name: 'Presidente Laporta',
        username: 'presida_barca',
        role: UserRole.TEAM_OWNER,
        status: UserStatus.APPROVED,
        plan: PlanType.FREE,
        password: '123'
    };

    const barcaProfile: PlayerProfile = {
        userId: barcaOwnerId,
        nickname: 'Laporta',
        platforms: [],
        positions: [],
        mode: 'BOTH',
        teamName: 'Barcelona',
        teamLogoUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/4/47/FC_Barcelona_%28crest%29.svg/1200px-FC_Barcelona_%28crest%29.svg.png',
        trophies: [],
        clubData: {
             foundingYear: '1899',
             primaryColor: '#004d98',
             secondaryColor: '#a50044',
             roster: [], 
             notices: [],
             history: []
        }
    };

    // 3. PLAYER: RAFAELPRO (Already in Real Madrid)
    const playerUser: User = {
        id: playerId,
        name: 'Rafael', 
        username: 'rafael_pro',
        role: UserRole.PLAYER,
        status: UserStatus.APPROVED,
        plan: PlanType.FREE,
        password: '123'
    };

    const playerProfile: PlayerProfile = {
        userId: playerId,
        nickname: 'RAFAELPRO', 
        photoUrl: 'https://media.contentapi.EA.com/content/dam/ea/fc/fc-24/ratings/common/full/player-portraits/p190871.png.adapt.crop16x9.575p.png',
        platforms: ['PS5'],
        positions: ['ST'],
        mode: 'VIRTUAL',
        teamName: 'Real Madrid', // CURRENTLY IN REAL
        teamLogoUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/5/56/Real_Madrid_CF.svg/1200px-Real_Madrid_CF.svg.png',
        trophies: []
    };

    // 4. INVITATION: From Barcelona to Rafael
    const invitation: ContractInvitation = {
        id: inviteId,
        senderUserId: barcaOwnerId,
        senderTeamName: barcaProfile.teamName!,
        senderTeamLogo: barcaProfile.teamLogoUrl!,
        recipientUserId: playerId,
        status: 'PENDING',
        timestamp: Date.now()
    };

    // Return everything needed to seed the state
    return { 
        users: [realUser, barcaUser, playerUser],
        profiles: [realProfile, barcaProfile, playerProfile],
        invitations: [invitation],
        targetUser: playerUser // The one to log in
    };
};

// --- GENERATE TEST SCENARIO ---
export const generateTestScenario = (currentAdminId: string): Partial<AppState> => {
    // CRITICAL FIX: If generated by Dev Admin, assign to Dev Organizer so they can see/edit it.
    const organizerId = currentAdminId === 'dev_admin_fixed' ? 'dev_org_fixed' : currentAdminId;

    const tournaments: Tournament[] = [];
    const teams: Team[] = [];
    const players: Player[] = [];
    const matches: Match[] = [];

    // Helper to create a team with players
    const createTeam = (name: string, tourneyId: string, groupId: string) => {
        const teamId = generateId();
        const team: Team = {
            id: teamId,
            name,
            tournamentId: tourneyId,
            groupId,
            played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0
        };
        teams.push(team);

        // NO DUMMY PLAYERS ADDED HERE
        return teamId;
    };

    // 1. LEAGUE (Pontos Corridos)
    const leagueId = generateId();
    const leagueGroup = generateId();
    tournaments.push({
        id: leagueId,
        organizerId: organizerId,
        name: 'Liga Teste (Pontos Corridos)',
        sport: SportType.VIRTUAL,
        format: TournamentFormat.LEAGUE,
        theme: AppTheme.THEME_BRASILEIRAO,
        status: 'ACTIVE',
        groups: [{ id: leagueGroup, name: 'Tabela Geral' }],
        currentRound: 0,
        doubleRoundRobin: true,
        finalFormat: FinalFormat.SINGLE,
        createdAt: Date.now(),
        bannerUrl: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=1936&auto=format&fit=crop'
    });
    ['Flamengo', 'Palmeiras', 'São Paulo', 'Corinthians', 'Vasco', 'Botafogo'].forEach(name => createTeam(name, leagueId, leagueGroup));

    // 2. GROUPS (Fase de Grupos)
    const groupsId = generateId();
    const g1 = generateId();
    const g2 = generateId();
    tournaments.push({
        id: groupsId,
        organizerId: organizerId,
        name: 'Copa Teste (Grupos)',
        sport: SportType.FIELD,
        format: TournamentFormat.GROUPS,
        theme: AppTheme.THEME_CHAMPIONS,
        status: 'ACTIVE',
        groups: [{ id: g1, name: 'Grupo A' }, { id: g2, name: 'Grupo B' }],
        currentRound: 0,
        doubleRoundRobin: false,
        hasBestThird: false,
        finalFormat: FinalFormat.SINGLE,
        createdAt: Date.now(),
        bannerUrl: 'https://images.unsplash.com/photo-1627916560965-09c06587d540?q=80&w=2070&auto=format&fit=crop'
    });
    ['Real Madrid', 'Man City', 'Bayern'].forEach(name => createTeam(name, groupsId, g1));
    ['Barcelona', 'Liverpool', 'PSG'].forEach(name => createTeam(name, groupsId, g2));

    // 3. KNOCKOUT (Mata-Mata Completo - 3 Rounds)
    const koId = generateId();
    const koGroup = generateId();
    tournaments.push({
        id: koId,
        organizerId: organizerId,
        name: 'Mata-Mata Teste',
        sport: SportType.FUTSAL,
        format: TournamentFormat.KNOCKOUT,
        theme: AppTheme.THEME_EUROPA,
        status: 'ACTIVE',
        groups: [{ id: koGroup, name: 'Chaveamento' }],
        currentRound: 3, 
        doubleRoundRobin: false,
        finalFormat: FinalFormat.SINGLE,
        createdAt: Date.now(),
        bannerUrl: 'https://images.unsplash.com/photo-1522778119026-d647f0565c6a?q=80&w=2070&auto=format&fit=crop'
    });
    
    const koTeams: {id: string, name: string}[] = [];
    ['Brasil', 'Argentina', 'França', 'Alemanha', 'Espanha', 'Itália', 'Portugal', 'Holanda'].forEach(name => {
        const id = createTeam(name, koId, koGroup);
        koTeams.push({id, name});
    });

    // QF
    matches.push({ id: generateId(), tournamentId: koId, groupId: koGroup, homeTeamId: koTeams[0].id, awayTeamId: koTeams[1].id, homeScore: 3, awayScore: 1, round: 1, isFinished: true, events: [] });
    matches.push({ id: generateId(), tournamentId: koId, groupId: koGroup, homeTeamId: koTeams[2].id, awayTeamId: koTeams[3].id, homeScore: 0, awayScore: 2, round: 1, isFinished: true, events: [] });
    matches.push({ id: generateId(), tournamentId: koId, groupId: koGroup, homeTeamId: koTeams[4].id, awayTeamId: koTeams[5].id, homeScore: 1, awayScore: 0, round: 1, isFinished: true, events: [] });
    matches.push({ id: generateId(), tournamentId: koId, groupId: koGroup, homeTeamId: koTeams[6].id, awayTeamId: koTeams[7].id, homeScore: 2, awayScore: 2, round: 1, isFinished: true, events: [] });

    // SF
    matches.push({ id: generateId(), tournamentId: koId, groupId: koGroup, homeTeamId: koTeams[0].id, awayTeamId: koTeams[3].id, homeScore: 2, awayScore: 1, round: 2, isFinished: true, events: [] });
    matches.push({ id: generateId(), tournamentId: koId, groupId: koGroup, homeTeamId: koTeams[4].id, awayTeamId: koTeams[7].id, homeScore: null, awayScore: null, round: 2, isFinished: false, events: [] });

    // Final
    matches.push({ id: generateId(), tournamentId: koId, groupId: koGroup, homeTeamId: koTeams[0].id, awayTeamId: 'TBD', homeScore: null, awayScore: null, round: 3, isFinished: false, events: [] });

    // 4. WORLD CUP SIMULATION (32 Teams, 8 Groups - READY FOR KNOCKOUT)
    const wcId = generateId();
    const wcGroups = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(l => ({ id: generateId(), name: `Grupo ${l}` }));

    tournaments.push({
        id: wcId,
        organizerId: organizerId,
        name: 'Copa do Mundo 2026 (Simulação)',
        sport: SportType.FIELD,
        format: TournamentFormat.GROUPS,
        theme: AppTheme.THEME_MUNDIAL,
        status: 'ACTIVE',
        groups: wcGroups,
        currentRound: 3,
        doubleRoundRobin: false,
        finalFormat: FinalFormat.SINGLE,
        createdAt: Date.now(),
        bannerUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=2070&auto=format&fit=crop'
    });

    // Create Teams & FULLY FINISHED MATCHES
    wcGroups.forEach((group, gIdx) => {
        const groupTeams: Team[] = [];
        // 4 teams per group
        for(let i=1; i<=4; i++) {
            const tId = createTeam(`Seleção ${group.name.split(' ')[1]}-${i}`, wcId, group.id);
            const t = teams.find(tm => tm.id === tId)!;
            groupTeams.push(t);
        }

        // Generate All vs All matches
        for(let i=0; i<groupTeams.length; i++) {
            for(let j=i+1; j<groupTeams.length; j++) {
                // Ensure distinct results to avoid tie-breaker hell for testing
                // i=0 wins everything, i=1 wins rest, etc.
                const finalScoreA = i === 0 ? 3 : (i === 1 && j > 1 ? 2 : 0);
                const finalScoreB = j === 0 ? 3 : (j === 1 && i > 1 ? 2 : (i < j ? 0 : 1));
                
                // Override for randomness but keeping hierarchy
                const scoreA = (4-i); // Team 0 gets 4 goals, Team 3 gets 1
                const scoreB = (4-j); 

                matches.push({
                    id: generateId(),
                    tournamentId: wcId,
                    groupId: group.id,
                    homeTeamId: groupTeams[i].id,
                    awayTeamId: groupTeams[j].id,
                    homeScore: scoreA,
                    awayScore: scoreB,
                    round: 1, 
                    isFinished: true, // CRITICAL: ALL FINISHED
                    events: [],
                    stage: 'GROUP'
                });
                
                // Update stats locally
                const tA = groupTeams[i];
                const tB = groupTeams[j];
                tA.played++; tB.played++;
                tA.goalsFor += scoreA; tA.goalsAgainst += scoreB;
                tB.goalsFor += scoreB; tB.goalsAgainst += scoreA;
                
                if(scoreA > scoreB) {
                    tA.won++; tA.points += 3; tB.lost++;
                } else if(scoreB > scoreA) {
                    tB.won++; tB.points += 3; tA.lost++;
                } else {
                    tA.drawn++; tA.points += 1; tB.drawn++; tB.points += 1;
                }
            }
        }
    });

    return { tournaments, teams, players, matches };
};
