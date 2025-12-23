
export enum UserRole {
  ADMIN = 'ADMIN',
  ORGANIZER = 'ORGANIZER',
  PLAYER = 'PLAYER',
  TEAM_OWNER = 'TEAM_OWNER',
  MODERATOR = 'MODERATOR',
  GUEST = 'GUEST'
}

export enum UserStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export enum PlanType {
  FREE = 'FREE',
  PRO = 'PRO',
  ELITE = 'ELITE'
}

export enum SportType {
  VIRTUAL = 'VIRTUAL',
  FIELD = 'FIELD',
  FUTSAL = 'FUTSAL'
}

export enum TournamentFormat {
  GROUPS = 'GROUPS',
  LEAGUE = 'LEAGUE',
  KNOCKOUT = 'KNOCKOUT',
  SWISS = 'SWISS',
  MD3 = 'MD3'
}

export enum FinalFormat {
  SINGLE = 'SINGLE',
  DOUBLE = 'DOUBLE'
}

export enum AppTheme {
  THEME_CHAMPIONS = 'THEME_CHAMPIONS', // Azul escuro + estrelas
  THEME_EUROPA = 'THEME_EUROPA', // Roxo + Laranja
  THEME_PREMIER = 'THEME_PREMIER', // Roxo + Branco/Neon
  THEME_LALIGA = 'THEME_LALIGA', // Vermelho + Amarelo/Coral
  THEME_SERIE_A = 'THEME_SERIE_A', // Azul + Verde + Branco
  THEME_BUNDESLIGA = 'THEME_BUNDESLIGA', // Vermelho + Preto
  THEME_LIGUE_1 = 'THEME_LIGUE_1', // Azul escuro + Vermelho/Branco
  THEME_PRIMEIRA_LIGA = 'THEME_PRIMEIRA_LIGA', // Verde + Vermelho
  THEME_BRASILEIRAO = 'THEME_BRASILEIRAO', // Verde + Amarelo
  THEME_MUNDIAL = 'THEME_MUNDIAL', // Azul + Branco + Dourado (Copa do Mundo)
  THEME_LIBERTADORES = 'THEME_LIBERTADORES', // Vermelho + Prata/Ouro
  THEME_ASIA_CHAMPIONS = 'THEME_ASIA_CHAMPIONS', // Azul Claro + Prata
  THEME_COPA_DEL_REY = 'THEME_COPA_DEL_REY', // Vermelho + Dourado
  THEME_FA_CUP = 'THEME_FA_CUP', // Branco + Vermelho
  THEME_COPA_BRASIL = 'THEME_COPA_BRASIL' // Verde + Amarelo + Azul
}

export interface User {
  id: string;
  name: string;
  username: string;
  email?: string;
  emailVerified?: boolean; // Tracking verification
  password?: string;
  role: UserRole;
  status?: UserStatus;
  plan?: PlanType;
  whatsapp?: string;
}

export interface SocialLink {
  id: string;
  platform: 'INSTAGRAM' | 'FACEBOOK' | 'TWITTER' | 'YOUTUBE' | 'DISCORD' | 'WEBSITE' | 'WHATSAPP' | 'TIKTOK' | 'TWITCH' | 'KICK' | 'CUSTOM';
  name?: string; // Custom name for the social network
  url: string;
  customIconUrl?: string; // URL or Base64 of the logo
  label?: string;
  position?: { x: number, y: number }; // x,y percentages for free positioning
}

export interface AuthSession {
  token: string;
  userId: string;
  expiresAt: number;
}

export interface LoginLayoutConfig {
    mode: 'STANDARD' | 'CUSTOM';
    brandingPos: { x: number, y: number };
    formPos: { x: number, y: number };
    plansPos: { x: number, y: number, scale?: number };
    socialPos: { x: number, y: number, visible: boolean }; // Container position for project socials
}

export interface AppSettings {
    adminWhatsapp: string;
    supportButtonText?: string;
    loginLogoUrl?: string;
    loginBannerLogoUrl?: string;
    loginBackgroundUrl?: string;
    loginBackgroundSize?: 'cover' | 'contain' | '100% 100%';
    socialLinks: SocialLink[];
    defaultTournamentDurationDays: number;
    theme: AppTheme;
    loginLayout: LoginLayoutConfig;
    brandingTextPrimary?: string;
    brandingTextSecondary?: string;
    brandingSlogan?: string;
    bracketStyle?: 'CHAMPIONS' | 'CLASSIC';
    enableExternalCarousel: boolean;
    enableThemedBackground: boolean; 
}

export interface PlanConfig {
  type: PlanType;
  name: string;
  price: string;
  maxGroups: number;
  maxTeams: number;
  canExport: boolean;
  customization: boolean;
}

export interface Advertisement {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl: string;
  isActive: boolean;
}

export interface NewsItem {
    id: string;
    title: string;
    content: string;
    type: 'INFO' | 'PROMO' | 'ALERT';
    date: number;
}

export interface TrophyItem {
    id: string;
    title: string;
    imageUrl: string;
    type: 'TROPHY' | 'MEDAL' | 'BANNER' | 'AWARD' | 'GOLDEN_GLOVE' | 'PITBULL' | 'ORCHESTRATOR' | 'TOP_SCORER' | 'MVP_AWARD';
    date: number;
}

export interface TeamTactics {
    formation: string;
    style?: string;
}

export interface ClubPlayer {
    id: string;
    name: string;
    position: string;
    photoUrl?: string;
    status: 'ACTIVE' | 'SUSPENDED' | 'INJURED';
    matches: number;
    goals: number;
    assists: number;
    averageRating: number;
    isCaptain?: boolean;
    isViceCaptain?: boolean;
    // NEW FIELDS FOR ROSTER MANAGEMENT
    kitNumber?: number;
    isStar?: boolean; // Star Player
    badges?: string[]; // Custom tags like "Paredão", "Artilheiro"
}

export interface Notice {
    id: string;
    text: string;
    date: number;
}

export interface HistoryItem {
    id: string;
    event: string;
    date: number;
}

export interface ClubData {
    foundingYear: string;
    primaryColor: string;
    secondaryColor: string;
    roster: ClubPlayer[];
    notices: Notice[];
    history: HistoryItem[];
    tactics?: TeamTactics;
}

export interface PlayerProfile {
  userId: string;
  nickname: string;
  platforms: string[];
  positions: string[];
  mode: 'VIRTUAL' | 'REAL' | 'BOTH';
  teamName?: string;
  teamLogoUrl?: string;
  trophies: TrophyItem[];
  clubData?: ClubData;
  photoUrl?: string;
}

export interface ContractInvitation {
    id: string;
    senderUserId: string;
    senderTeamName: string;
    senderTeamLogo: string;
    recipientUserId: string;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
    timestamp: number;
}

export interface TournamentRegistration {
    id: string;
    tournamentId: string;
    teamOwnerId: string;
    teamName: string;
    teamLogoUrl?: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    timestamp: number;
    roster?: ClubPlayer[];
}

export interface Group {
    id: string;
    name: string;
}

export interface TournamentAwards {
    mvpId?: string;
    bestStrikerId?: string;
    bestMidfielderId?: string;
    bestDefenderId?: string;
    goldenGloveId?: string;
}

export interface Tournament {
  id: string;
  organizerId: string;
  name: string;
  sport: SportType;
  format: TournamentFormat;
  theme?: AppTheme;
  swissRounds?: number;
  currentRound?: number;
  bannerUrl?: string;
  bannerSize?: 'cover' | 'contain' | '100% 100%';

  // Phase Specific Visuals
  groupStageBackground?: string;
  knockoutBackground?: string;
  knockoutOpacity?: number; // Opacity for knockout background
  trophyIconUrl?: string;

  status: 'DRAFT' | 'ACTIVE' | 'FINISHED';
  isOfficial?: boolean;
  groups: Group[];
  awards?: TournamentAwards;
  createdAt?: number;
  expiresAt?: number;
  
  // Marketing / Social
  socialLinks?: SocialLink[];

  // Advanced Rules (Legacy)
  doubleRoundRobin?: boolean;
  hasBestThird?: boolean;
  finalFormat?: FinalFormat;

  // NOVOS CAMPOS DE CONFIGURAÇÃO (CONFIG_CAMPEONATO)
  classificados_por_grupo?: number;
  melhor_terceiro?: boolean; // Sobrescreve/complementa hasBestThird
  fase_grupo?: 'Ida' | 'Ida e Volta';
  eye_mata?: 'Somente ida' | 'Ida e volta';
  end_type?: 'Jogo único' | 'Ida e Volta';
  gol_fora?: boolean;

  // REGISTRATION & PAYMENT
  entryFee?: string; // Value like "50.00" or empty/0 for Free
  paymentInfo?: string; // PIX Key or Instructions
}

export interface Team {
    id: string;
    name: string;
    logoUrl?: string;
    tournamentId: string;
    groupId: string;
    ownerId?: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    points: number;
}

export interface MatchEvent {
    type: 'GOAL' | 'ASSIST' | 'MVP';
    playerId: string;
}

export interface Match {
    id: string;
    tournamentId: string;
    groupId: string;
    homeTeamId: string;
    awayTeamId: string;
    homeScore: number | null;
    awayScore: number | null;
    round: number;
    isFinished: boolean;
    events: MatchEvent[];
    mvpPlayerId?: string;
    stage?: string; // For Knockout (R16, QF, SF, FINAL)
}

export interface Player {
    id: string;
    name: string;
    position: string; 
    teamId: string;
    goals: number;
    assists: number;
    mvps: number;
    rating?: number;
    photoUrl?: string;
    linkedProfileId?: string;
}

export interface ChangeLogEntry {
    id: string;
    timestamp: number;
    module: string; // 'Partidas', 'Times', 'Sistema', etc.
    description: string;
    isRequested: boolean; // True = Ação do usuário, False = Automático/Sistema
    status: 'PENDING' | 'ACCEPTED' | 'REVERT_NEEDED';
}

export interface AppState {
  currentUser: User | null;
  users: User[];
  playerProfiles: PlayerProfile[];
  contractInvitations: ContractInvitation[];
  tournaments: Tournament[];
  registrations: TournamentRegistration[];
  teams: Team[];
  matches: Match[];
  players: Player[];
  ads: Advertisement[];
  news: NewsItem[];
  planConfigs: Record<PlanType, PlanConfig>;
  settings: AppSettings;
  systemLogs: ChangeLogEntry[]; // New Log Array
}
