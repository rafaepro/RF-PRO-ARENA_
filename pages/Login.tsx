
import React, { useState, useEffect, useMemo } from 'react';
import { User, UserRole, UserStatus, PlanType, Advertisement, SocialLink, PlayerProfile, LoginLayoutConfig, NewsItem, Tournament, PlanConfig } from '../types';
import { ADMIN_CREDENTIALS, POSITIONS, PLAN_LIMITS } from '../constants';
import { generateId } from '../services/dataService';
import { hashPassword } from '../services/authService'; 
import { Shield, Eye, Lock, Briefcase, Users, Upload, Camera, Check, LogIn, ChevronLeft, ChevronRight, Star, X, Info, FileText, Smartphone, MessageSquare, EyeOff, RefreshCw, Zap, Crown, Trash2, UserPlus, Play, Instagram, Facebook, Twitter, Youtube, Gamepad2, LinkIcon, Globe, Tag, Twitch, Music } from '../components/Icons';
import PlansModal from '../components/PlansModal'; 

interface LoginProps {
  onLogin: (user: User) => void;
  onRegister: (user: User, playerProfile?: PlayerProfile) => void;
  onResetPassword?: (username: string, newPass: string) => Promise<boolean>; 
  adminWhatsapp: string;
  supportButtonText?: string;
  customLogoUrl?: string;
  customBackgroundUrl?: string;
  customBackgroundSize?: 'cover' | 'contain' | '100% 100%';
  bannerLogoUrl?: string; 
  ads: Advertisement[];
  news: NewsItem[]; 
  socialLinks?: SocialLink[];
  loginLayout?: LoginLayoutConfig;
  enableExternalCarousel?: boolean; 
  enableThemedBackground?: boolean; 
  onSimulatePlayer?: () => void;
  onHardReset?: () => void; 
  tournaments?: Tournament[];
  planConfigs?: Record<PlanType, PlanConfig>;
  onVerifyEmailSim?: (email: string) => void; // Prop para simular clique no link
}

const Login: React.FC<LoginProps> = ({ 
    onLogin, onRegister, onResetPassword, adminWhatsapp, supportButtonText = 'Suporte Técnico VIP', customLogoUrl, customBackgroundUrl, customBackgroundSize, bannerLogoUrl, ads, news = [], socialLinks = [], loginLayout, enableExternalCarousel = true, enableThemedBackground = true, onSimulatePlayer, onHardReset, tournaments = [], planConfigs, onVerifyEmailSim
}) => {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER' | 'VERIFY_2FA' | 'FORGOT_PASSWORD' | 'EMAIL_VERIFICATION_SENT'>('LOGIN');
  const [registerType, setRegisterType] = useState<'ORGANIZER' | 'PLAYER' | 'TEAM_OWNER'>('ORGANIZER');
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [showPlansModal, setShowPlansModal] = useState(false); 
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [regTermsAccepted, setRegTermsAccepted] = useState(false);
  
  // Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [error, setError] = useState('');

  // Register Shared State
  const [regName, setRegName] = useState('');
  const [regUser, setRegUser] = useState('');
  const [regEmail, setRegEmail] = useState(''); 
  const [regPass, setRegPass] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regWhatsapp, setRegWhatsapp] = useState('');

  // Register Organizer State
  const [regPlan, setRegPlan] = useState<PlanType>(PlanType.FREE);

  // Register Player State
  const [regNick, setRegNick] = useState('');
  const [regPlatform, setRegPlatform] = useState<string[]>([]);
  const [regPos, setRegPos] = useState<string[]>([]);
  const [regMode, setRegMode] = useState<'VIRTUAL' | 'REAL' | 'BOTH'>('VIRTUAL');
  
  // Shared Team Info
  const [regTeamName, setRegTeamName] = useState('');

  const [currentPlanIndex, setCurrentPlanIndex] = useState(1); 
  const PLANS_LIST = [PlanType.FREE, PlanType.PRO, PlanType.ELITE];

  useEffect(() => {
    let interval: any;
    if (enableExternalCarousel && mode === 'LOGIN') {
        interval = setInterval(() => {
            setCurrentPlanIndex((prev) => (prev + 1) % PLANS_LIST.length);
        }, 5000);
    }
    return () => clearInterval(interval);
  }, [enableExternalCarousel, mode]);

  const isValidEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const db = JSON.parse(localStorage.getItem('rf_pro_arena_db_v1') || '{"users":[]}');
    const storedUsers = db.users || [];
    const hashedPassword = await hashPassword(password);
    
    // Procura o usuário
    const user = storedUsers.find((u: User) => 
        (u.username === username || u.email === username) && 
        (u.password === hashedPassword || u.password === password)
    );
    
    if (user) {
        if (isAdminLogin && user.role !== UserRole.ADMIN && user.role !== UserRole.MODERATOR) { 
            setError('Acesso restrito a administradores.'); 
            return; 
        }
        
        // 1. Bloqueio por e-mail não verificado (PRIORIDADE)
        if (user.email && user.emailVerified === false) { 
            setError('E-MAIL NÃO VERIFICADO! Verifique sua caixa de entrada e clique no link de ativação para liberar o acesso.'); 
            return; 
        }

        // 2. Bloqueio por aprovação pendente (Somente após e-mail verificado)
        if (user.role === UserRole.ORGANIZER && user.status === UserStatus.PENDING) { 
            setError('CONTA VERIFICADA, MAS AGUARDANDO APROVAÇÃO. O administrador da federação precisa autorizar seu perfil de organizador.'); 
            return; 
        }

        onLogin(user);
    } else {
        if (isAdminLogin && username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
            onLogin({ id: 'admin', name: 'Administrator', username: 'admin', role: UserRole.ADMIN, plan: PlanType.ELITE, emailVerified: true });
        } else {
            setError('Usuário ou senha incorretos.');
        }
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isValidEmail(regEmail)) {
        setError('Insira um endereço de e-mail real e válido.');
        return;
    }

    const db = JSON.parse(localStorage.getItem('rf_pro_arena_db_v1') || '{"users":[]}');
    const emailExists = db.users.some((u: User) => u.email?.toLowerCase() === regEmail.toLowerCase());
    if (emailExists) {
        setError('Este e-mail já está sendo utilizado por outra conta.');
        return;
    }

    if (regPass !== regConfirm) {
        setError('As senhas digitadas não coincidem.');
        return;
    }

    if (!regTermsAccepted) {
        setError('Você precisa aceitar os termos de uso para continuar.');
        return;
    }

    const userId = generateId();
    const hashedPassword = await hashPassword(regPass);
    const userRole = registerType === 'PLAYER' ? UserRole.PLAYER : registerType === 'TEAM_OWNER' ? UserRole.TEAM_OWNER : UserRole.ORGANIZER;
    
    const newUser: User = { 
        id: userId, 
        name: regName, 
        username: regUser, 
        email: regEmail, 
        emailVerified: false, 
        password: hashedPassword, 
        role: userRole, 
        status: userRole === UserRole.ORGANIZER ? UserStatus.PENDING : UserStatus.APPROVED, 
        plan: registerType === 'ORGANIZER' ? regPlan : PlanType.FREE, 
        whatsapp: regWhatsapp 
    };

    onRegister(newUser, registerType !== 'ORGANIZER' ? { userId, nickname: regNick || regName, platforms: regPlatform, positions: regPos, mode: regMode, teamName: regTeamName, trophies: [] } : undefined);
    
    setMode('EMAIL_VERIFICATION_SENT');
  };

  const getSocialIcon = (platform: string) => {
      switch(platform) {
          case 'INSTAGRAM': return <Instagram size={20} />;
          case 'FACEBOOK': return <Facebook size={20} />;
          case 'TWITTER': return <Twitter size={20} />;
          case 'YOUTUBE': return <Youtube size={20} />;
          case 'DISCORD': return <Gamepad2 size={20} />;
          case 'WEBSITE': return <Globe size={20} />;
          case 'WHATSAPP': return <MessageSquare size={20} />;
          case 'TWITCH': return <Twitch size={20} />;
          case 'TIKTOK': return <Music size={20} />;
          case 'KICK': return <Play size={20} />; // Kick as generic Play icon
          default: return <LinkIcon size={20} />;
      }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex flex-col md:flex-row bg-[#020408] text-sans">
        
        {/* === BRANDING SECTION === */}
        <div className="flex-1 relative z-10 p-10 md:p-20 flex flex-col justify-between overflow-hidden">
            <div className="absolute inset-0 z-0 opacity-40 bg-[url('https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=1936&auto=format&fit=crop')] bg-cover bg-center"></div>
            <div className="absolute inset-0 z-0 bg-gradient-to-r from-[#020408] via-[#020408]/80 to-transparent"></div>
            
            <div className="relative z-10 animate-in slide-in-from-left duration-700">
                <div className="flex items-center gap-6 mb-12">
                    <div className="relative">
                        <div className="absolute inset-0 bg-brand-primary blur-[30px] opacity-20 rounded-full"></div>
                        <div className="w-24 h-24 md:w-32 md:h-32 bg-[#121212]/80 backdrop-blur-md rounded-3xl border-2 border-brand-primary/30 p-4 flex items-center justify-center shadow-[0_0_40px_rgba(var(--theme-primary),0.2)] hover:scale-105 transition-transform duration-500 overflow-hidden">
                            {customLogoUrl ? (
                                <img src={customLogoUrl} className="w-full h-full object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]" alt="Logo" />
                            ) : (
                                <Shield size={60} className="text-brand-primary drop-shadow-[0_0_15px_rgba(var(--theme-primary),0.5)]" />
                            )}
                        </div>
                    </div>
                    <div>
                        <h2 className="text-4xl md:text-5xl font-black text-white italic tracking-tighter leading-none">
                            RF-PRO <span className="text-brand-primary">ARENA</span>
                        </h2>
                        <p className="text-slate-400 font-bold tracking-[0.3em] text-xs md:text-sm mt-1 uppercase">Portal Oficial</p>
                    </div>
                </div>

                <div className="inline-flex items-center gap-2 bg-[#1a1a1a]/80 backdrop-blur px-4 py-1.5 rounded-full border border-white/10 mb-10 shadow-lg">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_#22c55e]"></div>
                    <span className="text-[10px] md:text-xs font-black text-white uppercase tracking-widest">Sistema Online</span>
                </div>

                <div className="max-w-2xl">
                    <h1 className="text-6xl md:text-8xl font-black text-white italic leading-[0.9] tracking-tighter drop-shadow-2xl">
                        DOMINE A<br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary via-[#e5c687] to-[#38bdf8] uppercase">
                            Competição
                        </span>
                    </h1>
                </div>
            </div>

            {enableExternalCarousel && mode === 'LOGIN' && (
                <div className="relative z-10 mt-auto animate-in fade-in duration-1000 delay-500">
                    <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 max-w-sm">
                        <div className="flex justify-between items-center mb-4">
                             <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Planos e Valores</p>
                             <div className="flex gap-1">
                                {PLANS_LIST.map((_, i) => <div key={i} className={`h-1 rounded-full transition-all duration-300 ${i === currentPlanIndex ? 'w-4 bg-brand-primary' : 'w-1 bg-slate-700'}`}></div>)}
                             </div>
                        </div>
                        {(() => {
                            const planType = PLANS_LIST[currentPlanIndex];
                            const price = planConfigs?.[planType]?.price || 'R$ 0,00';
                            return (
                                <div className="animate-in slide-in-from-right-2">
                                    <div className="flex justify-between items-start">
                                        <h3 className="text-white font-black italic text-lg leading-tight">
                                            {PLAN_LIMITS[planType].maxTeams === 999 ? 'Gestão Ilimitada' : `Planos Profissionais`}
                                        </h3>
                                        <span className="bg-brand-primary text-white text-[10px] font-black px-2 py-1 rounded shadow-lg shadow-brand-primary/20">{price}</span>
                                    </div>
                                    <p className="text-slate-400 text-xs mt-2">Plano <span className="text-brand-primary font-bold">{planType}</span>: {PLAN_LIMITS[planType].maxTeams === 999 ? 'Tudo o que você precisa sem limites.' : `Gerencie até ${PLAN_LIMITS[planType].maxTeams} times com ferramentas oficiais.`}</p>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            )}
        </div>

        {/* === FORM SECTION === */}
        <div className="w-full md:w-[550px] bg-[#05070a]/95 backdrop-blur-3xl border-l border-white/10 flex flex-col relative z-20 h-full overflow-y-auto custom-scrollbar">
            <div className="p-8 md:p-12 flex-1 flex flex-col">
                
                {mode === 'EMAIL_VERIFICATION_SENT' ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center animate-in zoom-in duration-500">
                        <div className="w-20 h-20 bg-brand-primary/20 rounded-full flex items-center justify-center text-brand-primary mb-6 shadow-[0_0_30px_rgba(var(--theme-primary),0.2)]">
                            <RefreshCw size={40} className="animate-spin-slow" />
                        </div>
                        <h2 className="text-3xl font-black text-white italic uppercase mb-4 text-center">Verifique seu E-mail</h2>
                        <p className="text-slate-400 mb-8 leading-relaxed text-center">
                            Um link de ativação exclusivo foi enviado para o endereço:<br/>
                            <strong className="text-brand-primary">{regEmail}</strong><br/><br/>
                            Acesse sua caixa de entrada (e pasta de spam) e clique no link para validar sua conta e começar a usar o RF-PRO ARENA.
                        </p>
                        
                        <div className="w-full space-y-4 mb-8">
                            <div className="bg-blue-900/20 border border-blue-500/30 p-4 rounded-xl flex gap-3 items-start text-left">
                                <Info className="text-blue-400 shrink-0" size={18}/>
                                <p className="text-xs text-blue-200/80">O sistema exige verificação obrigatória para manter a integridade dos campeonatos e evitar perfis falsos.</p>
                            </div>
                            
                            {/* BOTÃO PARA SIMULAR O CLIQUE NO LINK (AMBIENTE DEMO) */}
                            <button 
                                onClick={() => {
                                    if(onVerifyEmailSim) onVerifyEmailSim(regEmail);
                                    alert("Link simulado com sucesso! Agora você pode logar.");
                                    setMode('LOGIN');
                                }}
                                className="w-full bg-slate-800 hover:bg-slate-700 text-brand-primary border border-brand-primary/30 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
                            >
                                <Zap size={14}/> Simular Clique no Link de Ativação
                            </button>
                        </div>

                        <button 
                            onClick={() => setMode('LOGIN')}
                            className="w-full bg-brand-primary hover:bg-blue-600 text-white font-black py-5 rounded-2xl shadow-xl transition-all uppercase tracking-widest"
                        >
                            Ir para o Login
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="mb-10 text-center md:text-left">
                            <h2 className="text-3xl font-black text-white italic uppercase tracking-tight">{mode === 'LOGIN' ? 'Acesso ao Painel' : 'Criar Nova Conta'}</h2>
                            <p className="text-slate-500 text-sm font-medium mt-2">{mode === 'LOGIN' ? 'Gerencie seus campeonatos e atletas.' : 'Escolha sua função no ecossistema e comece.'}</p>
                        </div>

                        {/* Role Selection */}
                        <div className="flex gap-2 mb-8 bg-white/5 p-1.5 rounded-2xl border border-white/5">
                            {[
                                { id: UserRole.ORGANIZER, icon: Shield, label: 'ORGANIZADOR' },
                                { id: UserRole.PLAYER, icon: Users, label: 'JOGADOR' },
                                { id: UserRole.TEAM_OWNER, icon: Briefcase, label: 'DONO TIME' }
                            ].map((role) => (
                                <button 
                                    key={role.id} 
                                    onClick={() => { setRegisterType(role.id as any); }}
                                    className={`flex-1 flex flex-col items-center justify-center py-4 rounded-xl transition-all duration-300 ${
                                        (registerType === role.id)
                                        ? 'bg-brand-primary text-white shadow-[0_5px_15px_rgba(var(--theme-primary),0.3)]' 
                                        : 'text-slate-500 hover:text-white hover:bg-white/5'
                                    }`}
                                >
                                    <role.icon size={20} className="mb-1.5"/>
                                    <span className="text-[10px] font-black tracking-widest">{role.label}</span>
                                </button>
                            ))}
                        </div>

                        {/* LOGIN FORM */}
                        {mode === 'LOGIN' ? (
                            <form onSubmit={handleLoginSubmit} className="space-y-6 animate-in slide-in-from-bottom-4">
                                <div className="space-y-4">
                                    <div className="relative">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-2 block">Usuário ou E-mail</label>
                                        <div className="absolute left-4 top-[38px] text-slate-500"><Users size={18}/></div>
                                        <input 
                                            type="text" 
                                            value={username} 
                                            onChange={e=>setUsername(e.target.value)} 
                                            className="w-full bg-[#121212] border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white text-sm focus:border-brand-primary outline-none transition-all placeholder:text-slate-800" 
                                            placeholder="Digite seu login"
                                        />
                                    </div>
                                    <div className="relative">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-2 block">Sua Senha</label>
                                        <div className="absolute left-4 top-[38px] text-slate-500"><Lock size={18}/></div>
                                        <input 
                                            type={showLoginPass ? "text" : "password"} 
                                            value={password} 
                                            onChange={e=>setPassword(e.target.value)} 
                                            className="w-full bg-[#121212] border border-white/10 rounded-xl py-4 pl-12 pr-12 text-white text-sm focus:border-brand-primary outline-none transition-all placeholder:text-slate-800" 
                                            placeholder="••••••••"
                                        />
                                        <button type="button" onClick={()=>setShowLoginPass(!showLoginPass)} className="absolute right-4 top-[38px] text-slate-600 hover:text-white transition-colors">
                                            {showLoginPass ? <EyeOff size={18}/> : <Eye size={18}/>}
                                        </button>
                                    </div>
                                </div>

                                {error && <p className="text-red-500 text-xs font-bold text-center bg-red-500/10 p-4 rounded-xl border border-red-500/20 leading-relaxed uppercase tracking-tighter">{error}</p>}

                                <div className="flex justify-between items-center px-1">
                                    <button type="button" onClick={()=>setIsAdminLogin(!isAdminLogin)} className="text-[10px] font-black uppercase tracking-widest text-slate-600 hover:text-brand-primary transition-colors">
                                        {isAdminLogin ? '← Voltar ao Acesso Comum' : 'Acesso Administrador'}
                                    </button>
                                    <button type="button" className="text-[10px] font-black uppercase tracking-widest text-slate-600 hover:text-brand-primary transition-colors">Esqueci minha senha</button>
                                </div>

                                <button type="submit" className="w-full bg-brand-primary hover:bg-blue-600 text-white font-black py-5 rounded-2xl shadow-xl shadow-brand-primary/30 transition-all transform hover:-translate-y-1 active:scale-95 uppercase tracking-widest flex items-center justify-center gap-3">
                                    <LogIn size={20}/> Entrar no Arena
                                </button>
                                
                                <div className="text-center pt-4 border-t border-white/5">
                                    <span className="text-slate-600 text-[11px] font-bold uppercase tracking-widest">Ainda não tem acesso? </span>
                                    <button type="button" onClick={()=>setMode('REGISTER')} className="text-brand-primary text-[11px] font-black uppercase tracking-widest hover:underline ml-1">Cadastre-se grátis</button>
                                </div>
                            </form>
                        ) : (
                            /* REGISTER FORM */
                            <form onSubmit={handleRegisterSubmit} className="space-y-6 animate-in slide-in-from-bottom-4">
                                <div className="space-y-4 max-h-[50vh] overflow-y-auto custom-scrollbar pr-2 pb-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-1 block">Nome Real</label>
                                            <input type="text" placeholder="Ex: João Silva" value={regName} onChange={e=>setRegName(e.target.value)} className="w-full bg-[#121212] border border-white/10 rounded-xl p-4 text-white text-sm focus:border-brand-primary outline-none" required/>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-1 block">Usuário Login</label>
                                            <input type="text" placeholder="Ex: joao_pro" value={regUser} onChange={e=>setRegUser(e.target.value)} className="w-full bg-[#121212] border border-white/10 rounded-xl p-4 text-white text-sm focus:border-brand-primary outline-none" required/>
                                        </div>
                                    </div>
                                    
                                    <div>
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-1 block">E-mail Real (Obrigatório para Ativação)</label>
                                        <input type="email" placeholder="contato@exemplo.com" value={regEmail} onChange={e=>setRegEmail(e.target.value)} className="w-full bg-[#121212] border border-white/10 rounded-xl p-4 text-white text-sm focus:border-brand-primary outline-none" required/>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-1 block">Sua Senha</label>
                                            <input type="password" placeholder="••••••••" value={regPass} onChange={e=>setRegPass(e.target.value)} className="w-full bg-[#121212] border border-white/10 rounded-xl p-4 text-white text-sm focus:border-brand-primary outline-none" required/>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-1 block">Confirmar Senha</label>
                                            <input type="password" placeholder="••••••••" value={regConfirm} onChange={e=>setRegConfirm(e.target.value)} className="w-full bg-[#121212] border border-white/10 rounded-xl p-4 text-white text-sm focus:border-brand-primary outline-none" required/>
                                        </div>
                                    </div>

                                    {registerType === 'ORGANIZER' && (
                                        <div>
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-1 block">Plano de Entrada</label>
                                            <select value={regPlan} onChange={e=>setRegPlan(e.target.value as any)} className="w-full bg-[#121212] border border-white/10 rounded-xl p-4 text-white text-sm outline-none focus:border-brand-primary cursor-pointer font-bold">
                                                <option value={PlanType.FREE}>PLANO FREE ({planConfigs?.[PlanType.FREE]?.price || 'Grátis'})</option>
                                                <option value={PlanType.PRO}>PLANO PRO ({planConfigs?.[PlanType.PRO]?.price || 'R$ 29,90'})</option>
                                                <option value={PlanType.ELITE}>PLANO ELITE ({planConfigs?.[PlanType.ELITE]?.price || 'R$ 59,90'})</option>
                                            </select>
                                        </div>
                                    )}

                                    {(registerType === 'PLAYER' || registerType === 'TEAM_OWNER') && (
                                        <div className="space-y-6 pt-4 border-t border-white/5">
                                            <div>
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-2 block">{registerType === 'PLAYER' ? 'NICKNAME / GAMERTAG' : 'NOME DO SEU TIME'}</label>
                                                <input 
                                                    type="text" 
                                                    placeholder={registerType === 'PLAYER' ? "Ex: RAFAEL_PRO_10" : "Ex: GALÁCTICOS FC"} 
                                                    value={registerType === 'PLAYER' ? regNick : regTeamName} 
                                                    onChange={e => registerType === 'PLAYER' ? setRegNick(e.target.value) : setRegTeamName(e.target.value)} 
                                                    className="w-full bg-[#121212] border border-white/10 rounded-xl p-4 text-white text-sm focus:border-brand-primary outline-none"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="pt-4 flex items-start gap-3">
                                        <input 
                                            type="checkbox" 
                                            id="terms" 
                                            checked={regTermsAccepted} 
                                            onChange={e => setRegTermsAccepted(e.target.checked)}
                                            className="mt-1 w-4 h-4 rounded border-white/10 bg-[#121212] accent-brand-primary cursor-pointer"
                                        />
                                        <label htmlFor="terms" className="text-xs text-slate-400 leading-tight">
                                            Eu li e aceito os <button type="button" onClick={() => setShowTermsModal(true)} className="text-brand-primary font-bold hover:underline">Termos de Uso</button> e a Política de Privacidade do Sistema.
                                        </label>
                                    </div>
                                </div>

                                {error && <p className="text-red-500 text-xs font-bold text-center bg-red-500/10 p-4 rounded-xl border border-red-500/20">{error}</p>}

                                <button type="submit" className="w-full bg-brand-primary text-white font-black py-5 rounded-2xl uppercase tracking-widest shadow-xl shadow-brand-primary/30 transform hover:-translate-y-1 transition-all">
                                    Finalizar meu Cadastro
                                </button>
                                <button type="button" onClick={()=>setMode('LOGIN')} className="w-full text-slate-600 text-[10px] font-black uppercase tracking-widest py-2 hover:text-white transition-colors">
                                    Já tenho uma conta
                                </button>
                            </form>
                        )}
                    </>
                )}
            </div>
            
            {/* Footer */}
            <div className="p-8 border-t border-white/5 flex flex-col items-center gap-4">
                <div className="flex gap-5">
                    {socialLinks.map(l => (
                        <a key={l.id} href={l.url} target="_blank" rel="noreferrer" className="text-slate-500 hover:text-brand-primary transition-all transform hover:scale-125">{getSocialIcon(l.platform)}</a>
                    ))}
                </div>
                <p className="text-[9px] text-slate-700 font-bold uppercase tracking-[0.3em]">© 2024 RF-PRO ARENA | Excellence in Competition</p>
            </div>
        </div>

        {/* --- TERMS OF USE MODAL --- */}
        {showTermsModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
                <div className="bg-[#05070a] border border-white/10 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
                    <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
                        <h3 className="text-xl font-black text-white italic uppercase">Termos de Uso & Privacidade</h3>
                        <button onClick={() => setShowTermsModal(false)} className="text-slate-400 hover:text-white"><X size={24}/></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar space-y-6 text-slate-400 text-sm leading-relaxed">
                        <section>
                            <h4 className="text-white font-bold uppercase mb-2">1. Aceitação dos Termos</h4>
                            <p>Ao utilizar o RF-PRO ARENA, você concorda integralmente com as regras de conduta e gerenciamento de competições aqui descritas.</p>
                        </section>
                        <section>
                            <h4 className="text-white font-bold uppercase mb-2">2. Verificação de Identidade</h4>
                            <p>O sistema exige um e-mail real e verificável. Contas com e-mails falsos ou temporários serão banidas sem aviso prévio. Um link de ativação será enviado e deve ser clicado para liberar o acesso total.</p>
                        </section>
                        <section>
                            <h4 className="text-white font-bold uppercase mb-2">3. Gestão de Dados</h4>
                            <p>Seus dados de perfil, estatísticas de jogos e informações de clube são armazenados para fins de ranking e histórico esportivo dentro da plataforma.</p>
                        </section>
                        <section>
                            <h4 className="text-white font-bold uppercase mb-2">4. Conduta Esportiva</h4>
                            <p>O uso de ferramentas para burlar placares ou estatísticas resultará em exclusão permanente de todos os campeonatos e da rede oficial do projeto.</p>
                        </section>
                        <p className="text-xs italic pt-4 border-t border-white/5 text-slate-500">Última atualização: 24 de Maio de 2024</p>
                    </div>
                    <div className="p-6 border-t border-white/10 bg-white/5">
                        <button 
                            onClick={() => { setRegTermsAccepted(true); setShowTermsModal(false); }}
                            className="w-full bg-brand-primary text-white font-black py-4 rounded-xl uppercase tracking-widest hover:bg-blue-600 transition-colors"
                        >
                            Compreendo e Aceito os Termos
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* Floating Developer Tools */}
        <div className="fixed top-6 right-6 z-50 flex gap-2">
             <button onClick={onSimulatePlayer} className="bg-purple-900/50 hover:bg-purple-700 text-white p-2 rounded-lg border border-purple-500/30 text-[10px] font-bold flex items-center gap-2"><Zap size={14}/> SIMULAR ATLETA</button>
             <button onClick={onHardReset} className="bg-red-900/50 hover:bg-red-700 text-white p-2 rounded-lg border border-red-500/30 text-[10px] font-bold flex items-center gap-2"><Trash2 size={14}/> RESET DB</button>
        </div>

        {/* Support floating button */}
        <a href={`https://wa.me/${adminWhatsapp.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" className="fixed bottom-8 left-8 z-50 bg-green-600 hover:bg-green-500 text-white p-4 rounded-full shadow-2xl transition-all transform hover:scale-110 active:scale-95 group">
            <MessageSquare size={24}/>
            <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-black text-white text-[10px] font-black px-4 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all whitespace-nowrap border border-white/10 pointer-events-none uppercase tracking-widest shadow-2xl ml-2">{supportButtonText}</span>
        </a>

        {showPlansModal && <PlansModal onClose={() => setShowPlansModal(false)} />}
    </div>
  );
};

export default Login;
