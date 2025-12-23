
import { PlanType, AppTheme } from "./types";

export const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'admintrihard'
};

export const PLAN_LIMITS = {
  [PlanType.FREE]: {
    maxGroups: 2,
    maxTeams: 8,
    canExport: false,
    customization: false
  },
  [PlanType.PRO]: {
    maxGroups: 8,
    maxTeams: 32,
    canExport: true,
    customization: false
  },
  [PlanType.ELITE]: {
    maxGroups: 999,
    maxTeams: 999,
    canExport: true,
    customization: true
  }
};

export const POSITIONS = [
  'GK',
  'ZGD', 'ZAG', 'ZGE', // Zaga
  'VLD', 'LD', 'LE', 'VLE', // Laterais/Alas
  'VOL', 'MCD', 'MCE', 'MLG', // Volantes/Meio Def
  'MD', 'MLD', 'MC', 'MLE', 'ME', 'MEI', 'MAT', // Meio-campo
  'ATD', 'ATE', 'ST', 'PTD', 'PTE', 'SA', 'CA' // Ataque
];

export const THEME_COLORS: Record<AppTheme, string> = {
  [AppTheme.THEME_CHAMPIONS]: '#38bdf8', 
  [AppTheme.THEME_EUROPA]: '#f97316',     
  [AppTheme.THEME_PREMIER]: '#7c3aed', // Roxo Premier
  [AppTheme.THEME_LALIGA]: '#ef4444', // Vermelho LaLiga
  [AppTheme.THEME_SERIE_A]: '#0284c7', // Azul Serie A
  [AppTheme.THEME_BUNDESLIGA]: '#dc2626', // Vermelho Bundesliga
  [AppTheme.THEME_LIGUE_1]: '#ccff00', // Verde Limão Ligue 1 (Modern) / ou Azul Escuro
  [AppTheme.THEME_PRIMEIRA_LIGA]: '#16a34a', // Verde Liga Portugal
  [AppTheme.THEME_BRASILEIRAO]: '#84cc16',  
  [AppTheme.THEME_MUNDIAL]: '#d4af37',    
  [AppTheme.THEME_LIBERTADORES]: '#ca8a04', 
  [AppTheme.THEME_ASIA_CHAMPIONS]: '#06b6d4', // Cyan
  [AppTheme.THEME_COPA_DEL_REY]: '#b91c1c', // Dark Red
  [AppTheme.THEME_FA_CUP]: '#dc2626', // Red
  [AppTheme.THEME_COPA_BRASIL]: '#16a34a',  
};

// FULL THEME CONFIGURATION FOR CSS VARIABLES
export const THEME_CONFIGS: Record<AppTheme, {
    bg: string;
    surface: string;
    surfaceHighlight: string;
    border: string;
    primary: string;
    textMain: string;
    textMuted: string;
    name: string; // Nome legível para o seletor
}> = {
    // 1. CHAMPIONS LEAGUE (Azul escuro + Estrelas Brancas)
    [AppTheme.THEME_CHAMPIONS]: {
        bg: '#020617', // Slate 950 (Night)
        surface: '#1e1b4b', // Indigo 950 (Translucent Blue)
        surfaceHighlight: '#312e81', // Indigo 900
        border: '#475569', // Slate 600 (Silverish)
        primary: '#38bdf8', // Sky 400 (Glow)
        textMain: '#ffffff',
        textMuted: '#94a3b8',
        name: 'Champions League'
    },
    // 2. EUROPA LEAGUE (Roxo + Laranja)
    [AppTheme.THEME_EUROPA]: {
        bg: '#1c1917', // Stone 950
        surface: '#292524', // Stone 900
        surfaceHighlight: '#44403c', // Stone 700
        border: '#f97316', // Orange 500 (Details)
        primary: '#f97316', // Orange 500
        textMain: '#ffffff',
        textMuted: '#a8a29e',
        name: 'Europa League'
    },
    // 3. PREMIER LEAGUE (Roxo + Branco/Ciano)
    [AppTheme.THEME_PREMIER]: {
        bg: '#2e003e', // Roxo Profundo
        surface: '#3d195b', // Roxo Médio
        surfaceHighlight: '#56257d', // Roxo Claro
        border: '#04f5ff', // Ciano Neon
        primary: '#ff2882', // Rosa Choque (Secondary Brand Color)
        textMain: '#ffffff',
        textMuted: '#d8b4fe',
        name: 'Premier League'
    },
    // 4. LA LIGA (Vermelho + Amarelo/Coral)
    [AppTheme.THEME_LALIGA]: {
        bg: '#111111', // Preto quase total
        surface: '#1a1a1a', 
        surfaceHighlight: '#262626',
        border: '#ff4b44', // Vermelho LaLiga
        primary: '#ff4b44', // Vermelho
        textMain: '#ffffff',
        textMuted: '#a3a3a3',
        name: 'La Liga'
    },
    // 5. SERIE A (Azul + Verde + Branco)
    [AppTheme.THEME_SERIE_A]: {
        bg: '#001f3f', // Azul Marinho Profundo
        surface: '#003366', // Azul Institucional
        surfaceHighlight: '#004080',
        border: '#00cc66', // Verde Itália
        primary: '#ffffff', // Branco
        textMain: '#ffffff',
        textMuted: '#99ccff',
        name: 'Serie A TIM'
    },
    // 6. BUNDESLIGA (Vermelho + Preto)
    [AppTheme.THEME_BUNDESLIGA]: {
        bg: '#0a0a0a', // Preto
        surface: '#171717', 
        surfaceHighlight: '#262626',
        border: '#d20515', // Vermelho Bundesliga
        primary: '#d20515', // Vermelho
        textMain: '#ffffff',
        textMuted: '#737373',
        name: 'Bundesliga'
    },
    // 7. LIGUE 1 (Azul Escuro + Verde Limão - Novo Branding)
    [AppTheme.THEME_LIGUE_1]: {
        bg: '#091c3e', // Azul Profundo
        surface: '#12254e', 
        surfaceHighlight: '#1e3a6e',
        border: '#ccff00', // Verde Limão Neon
        primary: '#ccff00',
        textMain: '#ffffff',
        textMuted: '#93c5fd',
        name: 'Ligue 1'
    },
    // 8. PRIMEIRA LIGA (Verde + Vermelho)
    [AppTheme.THEME_PRIMEIRA_LIGA]: {
        bg: '#022c22', // Verde Muito Escuro
        surface: '#064e3b', // Verde Escuro
        surfaceHighlight: '#065f46',
        border: '#ef4444', // Vermelho
        primary: '#fbbf24', // Dourado
        textMain: '#ffffff',
        textMuted: '#6ee7b7',
        name: 'Liga Portugal'
    },
    // 9. BRASILEIRÃO (Verde + Amarelo)
    [AppTheme.THEME_BRASILEIRAO]: {
        bg: '#f0f9ff', // Sky 50 (Fundo Claro)
        surface: '#ffffff',
        surfaceHighlight: '#e0f2fe',
        border: '#84cc16', // Verde Limão
        primary: '#facc15', // Amarelo
        textMain: '#1e3a8a', // Azul Escuro
        textMuted: '#60a5fa',
        name: 'Brasileirão'
    },
    // 10. COPA DO MUNDO (Azul + Branco + Dourado)
    [AppTheme.THEME_MUNDIAL]: {
        bg: '#450a1f', // Bordô Qatar/2026 Dark
        surface: '#6d1333', 
        surfaceHighlight: '#8a1c42',
        border: '#d4af37', // Dourado
        primary: '#ffffff', // Branco
        textMain: '#ffffff',
        textMuted: '#fda4af',
        name: 'Copa do Mundo'
    },
    // 11. LIBERTADORES (Vermelho + Prata/Ouro)
    [AppTheme.THEME_LIBERTADORES]: {
        bg: '#000000', // Preto
        surface: '#0a0a0a', 
        surfaceHighlight: '#171717', 
        border: '#ca8a04', // Dourado Escuro
        primary: '#ca8a04', // Dourado
        textMain: '#ffffff',
        textMuted: '#737373',
        name: 'Libertadores'
    },
    // 12. ASIA CHAMPIONS (Azul Claro + Prata)
    [AppTheme.THEME_ASIA_CHAMPIONS]: {
        bg: '#083344', // Cyan 950
        surface: '#155e75', 
        surfaceHighlight: '#164e63',
        border: '#06b6d4', // Cyan 500
        primary: '#22d3ee', // Cyan 400
        textMain: '#ffffff',
        textMuted: '#67e8f9',
        name: 'AFC Champions'
    },
    // 13. COPA DEL REY (Vermelho + Dourado)
    [AppTheme.THEME_COPA_DEL_REY]: {
        bg: '#450a0a', // Red 950
        surface: '#7f1d1d', // Red 900
        surfaceHighlight: '#991b1b', // Red 800
        border: '#fbbf24', // Amber 400
        primary: '#fbbf24', 
        textMain: '#ffffff',
        textMuted: '#fca5a5',
        name: 'Copa do Rei'
    },
    // 14. FA CUP (Branco + Vermelho)
    [AppTheme.THEME_FA_CUP]: {
        bg: '#f8fafc', // Slate 50
        surface: '#ffffff',
        surfaceHighlight: '#f1f5f9',
        border: '#dc2626', // Red 600
        primary: '#dc2626', 
        textMain: '#0f172a', // Slate 900
        textMuted: '#64748b',
        name: 'FA Cup'
    },
    // 15. COPA DO BRASIL (Verde + Amarelo + Azul)
    [AppTheme.THEME_COPA_BRASIL]: {
        bg: '#052e16', // Green 950
        surface: '#ffffff', // White Cards
        surfaceHighlight: '#f0fdf4', 
        border: '#16a34a', // Green 600
        primary: '#facc15', // Yellow 400
        textMain: '#064e3b', 
        textMuted: '#065f46',
        name: 'Copa do Brasil'
    }
};

// Optimized Images (Mapped to new themes)
export const THEME_BACKGROUNDS: Record<AppTheme, string> = {
  [AppTheme.THEME_CHAMPIONS]: 'https://images.unsplash.com/photo-1626246429158-963f4e3c9c94?q=70&w=1280&auto=format&fit=crop', 
  [AppTheme.THEME_EUROPA]: 'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_PREMIER]: 'https://images.unsplash.com/photo-1627916560965-09c06587d540?q=70&w=1280&auto=format&fit=crop', // Generic Stadium
  [AppTheme.THEME_LALIGA]: 'https://images.unsplash.com/photo-1522778119026-d647f0565c6a?q=70&w=1280&auto=format&fit=crop', 
  [AppTheme.THEME_SERIE_A]: 'https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_BUNDESLIGA]: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_LIGUE_1]: 'https://images.unsplash.com/photo-1556056504-5c7696c4c28d?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_PRIMEIRA_LIGA]: 'https://images.unsplash.com/photo-1563299796-b729d0af54a5?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_BRASILEIRAO]: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_MUNDIAL]: 'https://images.unsplash.com/photo-1522778119026-d647f0565c6a?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_LIBERTADORES]: 'https://images.unsplash.com/photo-1510051640316-cee39563ddab?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_ASIA_CHAMPIONS]: 'https://images.unsplash.com/photo-1575361204480-aadea25e6e68?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_COPA_DEL_REY]: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_FA_CUP]: 'https://images.unsplash.com/photo-1627916560965-09c06587d540?q=70&w=1280&auto=format&fit=crop',
  [AppTheme.THEME_COPA_BRASIL]: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=70&w=1280&auto=format&fit=crop'
};

// Mapeamento de Labels e Cores para Prêmios
export const AWARD_LABELS: Record<string, { label: string, color: string }> = {
  'TROPHY': { label: 'Troféu', color: 'bg-yellow-500' },
  'MEDAL': { label: 'Medalha', color: 'bg-slate-400' },
  'BANNER': { label: 'Banner', color: 'bg-indigo-500' },
  'AWARD': { label: 'Prêmio', color: 'bg-brand-primary' },
  
  // Specific Individual
  'GOLDEN_GLOVE': { label: 'Luva de Ouro', color: 'bg-yellow-600' }, // GK
  'PITBULL': { label: 'Pitbull', color: 'bg-red-700' }, // ZG
  'GUARDIAN': { label: 'Guardião', color: 'bg-blue-600' }, // VOL
  'ORCHESTRATOR': { label: 'Orquestrador', color: 'bg-cyan-600' }, // MC
  'PLAYMAKER': { label: 'Garçom', color: 'bg-green-600' }, // MEI/Assist
  'TOP_SCORER': { label: 'Artilheiro', color: 'bg-rose-600' }, // ST/Goals
  'MVP_AWARD': { label: 'MVP da Temporada', color: 'bg-purple-600' }, // MVP
};

// Banner Images for Automatic Awards
export const AWARD_IMAGES = {
    GOLDEN_GLOVE: 'https://cdn-icons-png.flaticon.com/512/3254/3254308.png', 
    PITBULL: 'https://cdn-icons-png.flaticon.com/512/2312/2312848.png',
    ORCHESTRATOR: 'https://cdn-icons-png.flaticon.com/512/3195/3195438.png',
    TOP_SCORER: 'https://cdn-icons-png.flaticon.com/512/5351/5351053.png',
    MVP_AWARD: 'https://cdn-icons-png.flaticon.com/512/2583/2583344.png'
};