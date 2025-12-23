
import React, { useState, useEffect, useMemo } from 'react';
import { SportType, PlanType, PlanConfig, TournamentFormat, AppTheme, FinalFormat, PlayerProfile } from '../types';
import { ChevronLeft, Upload, Image, Check, Settings, Trophy, CreditCard, Hand, Shield, Users, Filter, Zap, LayoutGrid, ListPlus, RefreshCw } from '../components/Icons';
import { THEME_BACKGROUNDS } from '../constants';

interface CreateTournamentProps {
  userPlan: PlanType;
  planLimits: PlanConfig;
  onBack: () => void;
  onSubmit: (data: any) => void;
  existingTeams?: PlayerProfile[]; 
}

const CreateTournament: React.FC<CreateTournamentProps> = ({ userPlan, planLimits, onBack, onSubmit, existingTeams = [] }) => {
  const [name, setName] = useState('');
  const [sport, setSport] = useState<SportType>(SportType.VIRTUAL);
  const [format, setFormat] = useState<TournamentFormat>(TournamentFormat.GROUPS);
  const [theme, setTheme] = useState<AppTheme>(AppTheme.THEME_CHAMPIONS);
  
  const [groupCount, setGroupCount] = useState(1);
  const [swissRounds, setSwissRounds] = useState(3);
  
  // Group Distribution State
  const [distributionMode, setDistributionMode] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [manualAssignments, setManualAssignments] = useState<Record<string, number>>({});

  const [doubleRoundRobin, setDoubleRoundRobin] = useState(false);
  const [hasBestThird, setHasBestThird] = useState(false);
  const [finalFormat, setFinalFormat] = useState<FinalFormat>(FinalFormat.SINGLE);

  const [classificadosPorGrupo, setClassificadosPorGrupo] = useState(2);
  const [melhorTerceiro, setMelhorTerceiro] = useState(false);
  const [faseGrupo, setFaseGrupo] = useState<'Ida' | 'Ida e Volta'>('Ida');
  const [eyeMata, setEyeMata] = useState<'Somente ida' | 'Ida e volta'>('Somente ida');
  const [endType, setEndType] = useState<'Jogo único' | 'Ida e Volta'>('Jogo único');
  const [golFora, setGolFora] = useState(false);

  const [leagueTurns, setLeagueTurns] = useState<'SINGLE' | 'DOUBLE'>('SINGLE');

  const [isPaid, setIsPaid] = useState(false);
  const [entryFee, setEntryFee] = useState('');
  const [paymentInfo, setPaymentInfo] = useState('');

  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerSize, setBannerSize] = useState<'cover' | 'contain' | '100% 100%'>('cover');
  
  const [groupStageBackground, setGroupStageBackground] = useState('');
  const [knockoutBackground, setKnockoutBackground] = useState('');
  const [knockoutOpacity, setKnockoutOpacity] = useState(30); 
  const [trophyIconUrl, setTrophyIconUrl] = useState('');

  const [teamsText, setTeamsText] = useState('');
  const [isCustomBanner, setIsCustomBanner] = useState(false);

  const [selectedExistingTeamIds, setSelectedExistingTeamIds] = useState<string[]>([]);

  const uniqueNames = useMemo(() => {
    const rawNames = teamsText.split('\n').map(t => t.trim()).filter(t => t !== '');
    return Array.from(new Set(rawNames));
  }, [teamsText]);

  useEffect(() => {
    if (!isCustomBanner && THEME_BACKGROUNDS[theme]) {
      setBannerUrl(THEME_BACKGROUNDS[theme]);
    }
  }, [theme, isCustomBanner]);

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setBannerUrl(reader.result as string);
              setIsCustomBanner(true);
          };
          reader.readAsDataURL(file);
      }
  };

  const handleGroupBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => setGroupStageBackground(reader.result as string);
          reader.readAsDataURL(file);
      }
  };

  const handleKnockoutBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => setKnockoutBackground(reader.result as string);
          reader.readAsDataURL(file);
      }
  };

  const handleTrophyUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => setTrophyIconUrl(reader.result as string);
          reader.readAsDataURL(file);
      }
  };

  const toggleExistingTeam = (profile: PlayerProfile) => {
      if (!profile.teamName) return;
      if (selectedExistingTeamIds.includes(profile.userId)) {
          setSelectedExistingTeamIds(prev => prev.filter(id => id !== profile.userId));
          setTeamsText(prev => {
              const lines = prev.split('\n');
              const newLines = lines.filter(l => l.trim() !== profile.teamName);
              return newLines.join('\n');
          });
      } else {
          setSelectedExistingTeamIds(prev => [...prev, profile.userId]);
          setTeamsText(prev => {
              const trimmed = prev.trim();
              return trimmed ? `${trimmed}\n${profile.teamName}` : profile.teamName!;
          });
      }
  };

  const handleManualAssignment = (teamName: string, groupIdx: number) => {
    setManualAssignments(prev => ({
      ...prev,
      [teamName]: groupIdx
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const selectedObjects = existingTeams.filter(p => selectedExistingTeamIds.includes(p.userId));
    const isLeagueDouble = format === TournamentFormat.LEAGUE && leagueTurns === 'DOUBLE';

    onSubmit({
      name,
      sport,
      format,
      theme,
      groupCount: format === TournamentFormat.GROUPS ? groupCount : 1, 
      swissRounds: format === TournamentFormat.SWISS ? swissRounds : undefined,
      distributionMode: format === TournamentFormat.GROUPS && groupCount > 1 ? distributionMode : 'AUTO',
      manualAssignments: distributionMode === 'MANUAL' ? manualAssignments : undefined,
      bannerUrl,
      bannerSize,
      groupStageBackground,
      knockoutBackground,
      knockoutOpacity,
      trophyIconUrl,
      teamNames: uniqueNames,
      selectedExistingTeams: selectedObjects, 
      doubleRoundRobin: isLeagueDouble || doubleRoundRobin, 
      hasBestThird: format === TournamentFormat.GROUPS ? hasBestThird : false,
      finalFormat,
      classificados_por_grupo: classificadosPorGrupo,
      melhor_terceiro: melhorTerceiro,
      fase_grupo: faseGrupo,
      eye_mata: eyeMata,
      end_type: endType,
      gol_fora: golFora,
      entryFee: isPaid ? entryFee : '',
      paymentInfo: isPaid ? paymentInfo : ''
    });
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <button onClick={onBack} className="flex items-center text-slate-400 hover:text-white mb-6">
        <ChevronLeft className="mr-2" /> Voltar
      </button>

      <h1 className="text-3xl font-bold text-white mb-8">Novo Campeonato</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Basic Info */}
        <div className="bg-brand-surface p-6 rounded-xl border border-slate-700">
          <h2 className="text-xl font-semibold text-white mb-4">Informações Básicas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-2">Nome do Torneio</label>
              <input 
                type="text" 
                required
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-2">Modalidade</label>
              <select 
                value={sport}
                onChange={e => setSport(e.target.value as SportType)}
                className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
              >
                {Object.values(SportType).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-2">Formato de Disputa</label>
              <select 
                value={format}
                onChange={e => setFormat(e.target.value as TournamentFormat)}
                className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
              >
                <option value={TournamentFormat.GROUPS}>Fase de Grupos (+ Mata-mata)</option>
                <option value={TournamentFormat.LEAGUE}>Pontos Corridos (Liga)</option>
                <option value={TournamentFormat.KNOCKOUT}>Mata-mata Direto</option>
                <option value={TournamentFormat.SWISS}>Sistema Suíço (Swiss System)</option>
                <option value={TournamentFormat.MD3}>Desafio MD3 / Triangular</option>
              </select>
            </div>

            {format === TournamentFormat.GROUPS && (
              <div>
                <label className="block text-slate-400 mb-2">Quantidade de Grupos</label>
                <input 
                  type="number" 
                  min="1"
                  max={planLimits.maxGroups}
                  value={groupCount}
                  onChange={e => setGroupCount(parseInt(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
                />
              </div>
            )}

            {format === TournamentFormat.LEAGUE && (
                <div>
                    <label className="block text-slate-400 mb-2 font-bold text-brand-primary">Turnos</label>
                    <select 
                        value={leagueTurns}
                        onChange={e => setLeagueTurns(e.target.value as any)}
                        className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
                    >
                        <option value="SINGLE">1 Turno (Somente Ida)</option>
                        <option value="DOUBLE">2 Turnos (Ida e Volta)</option>
                    </select>
                </div>
            )}
          </div>
        </div>

        {format !== TournamentFormat.LEAGUE && (
            <div className="bg-brand-surface p-6 rounded-xl border border-slate-700">
                <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2"><Settings size={20}/> Regras de Classificação e Mata-Mata</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {format === TournamentFormat.GROUPS && (
                        <div>
                            <label className="block text-slate-400 mb-2 text-sm font-bold uppercase">Classificados por Grupo</label>
                            <input 
                                type="number" 
                                min="1" 
                                value={classificadosPorGrupo}
                                onChange={(e) => setClassificadosPorGrupo(parseInt(e.target.value))}
                                className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
                            />
                        </div>
                    )}

                    {format === TournamentFormat.GROUPS && (
                        <div className="flex items-end pb-2">
                            <label className="flex items-center gap-2 cursor-pointer bg-slate-900 border border-slate-700 rounded p-2 w-full text-white hover:bg-slate-800 transition-colors">
                                <input 
                                    type="checkbox" 
                                    checked={melhorTerceiro} 
                                    onChange={(e) => { setMelhorTerceiro(e.target.checked); setHasBestThird(e.target.checked); }}
                                    className="w-5 h-5 rounded accent-brand-primary"
                                />
                                <span className="text-sm font-bold">Classificar Melhores Terceiros</span>
                            </label>
                        </div>
                    )}

                    {format === TournamentFormat.GROUPS && (
                        <div>
                            <label className="block text-slate-400 mb-2 text-sm font-bold uppercase">Fase de Grupo (Formato)</label>
                            <select 
                                value={faseGrupo}
                                onChange={(e) => setFaseGrupo(e.target.value as any)}
                                className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
                            >
                                <option value="Ida">Somente Ida</option>
                                <option value="Ida e Volta">Ida e Volta</option>
                            </select>
                        </div>
                    )}

                    <div>
                        <label className="block text-slate-400 mb-2 text-sm font-bold uppercase">Formato Mata-Mata (Geral)</label>
                        <select 
                            value={eyeMata}
                            onChange={(e) => setEyeMata(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
                        >
                            <option value="Somente ida">Somente Ida (Jogo Único)</option>
                            <option value="Ida e volta">Ida e Volta</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-slate-400 mb-2 text-sm font-bold uppercase">Formato da Final</label>
                        <select 
                            value={endType}
                            onChange={(e) => setEndType(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
                        >
                            <option value="Jogo único">Jogo Único (Neutro)</option>
                            <option value="Ida e Volta">Ida e Volta</option>
                        </select>
                    </div>

                    <div className="flex items-end pb-2">
                        {eyeMata === 'Ida e volta' ? (
                            <label className="flex items-center gap-2 cursor-pointer bg-slate-900 border border-slate-700 rounded p-2 w-full text-white hover:bg-slate-800 transition-colors">
                                <input 
                                    type="checkbox" 
                                    checked={golFora} 
                                    onChange={(e) => setGolFora(e.target.checked)}
                                    className="w-5 h-5 rounded accent-brand-primary"
                                />
                                <span className="text-sm font-bold">Gol Fora de Casa (Critério Desempate)</span>
                            </label>
                        ) : (
                            <div className="text-slate-600 text-xs italic p-2 border border-transparent">
                                * Regra de gol fora disponível apenas para mata-mata de ida e volta.
                            </div>
                        )}
                    </div>

                </div>
            </div>
        )}
        
        {/* PAYMENT SETTINGS */}
        <div className="bg-brand-surface p-6 rounded-xl border border-slate-700">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2"><CreditCard size={20}/> Inscrição e Pagamento</h2>
            
            <div className="flex gap-4 mb-4">
                <button 
                    type="button"
                    onClick={() => setIsPaid(false)}
                    className={`flex-1 py-3 rounded-lg border font-bold ${!isPaid ? 'bg-green-600 border-green-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
                >
                    Gratuito (Free)
                </button>
                <button 
                    type="button"
                    onClick={() => setIsPaid(true)}
                    className={`flex-1 py-3 rounded-lg border font-bold ${isPaid ? 'bg-brand-primary border-brand-primary text-white' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
                >
                    Inscrição Paga
                </button>
            </div>
            
            {isPaid && (
                <div className="space-y-4 animate-in fade-in">
                    <div>
                        <label className="block text-slate-400 mb-2">Valor da Inscrição (R$)</label>
                        <input 
                            type="text" 
                            value={entryFee}
                            onChange={e => setEntryFee(e.target.value)}
                            placeholder="Ex: 50,00"
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none font-mono text-lg"
                        />
                    </div>
                    <div>
                        <label className="block text-slate-400 mb-2">Dados para Pagamento (PIX / Banco)</label>
                        <textarea 
                            value={paymentInfo}
                            onChange={e => setPaymentInfo(e.target.value)}
                            placeholder="Chave PIX: 000.000.000-00&#10;Nome: Organizador..."
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none h-24"
                        />
                        <p className="text-xs text-slate-500 mt-1">Essas informações aparecerão para os donos de time ao se inscreverem.</p>
                    </div>
                </div>
            )}
        </div>

        {/* Visual appearance */}
        <div className="bg-brand-surface p-6 rounded-xl border border-slate-700">
           <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2"><Image size={20} /> Aparência Visual</h2>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                  <label className="block text-slate-400 mb-2 font-bold text-brand-primary">Tema do Torneio</label>
                  <select 
                    value={theme}
                    onChange={e => setTheme(e.target.value as AppTheme)}
                    className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
                  >
                    {Object.values(AppTheme).map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
              </div>

              {/* Banner Upload */}
              <div>
                <label className="block text-slate-400 mb-2">Banner da Federação</label>
                <div className="flex gap-2">
                    <label className="flex-1 cursor-pointer bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 rounded p-2 flex items-center justify-center gap-2 transition-colors">
                        {isCustomBanner ? <Check size={16} className="text-green-500"/> : <Upload size={16}/>}
                        {isCustomBanner ? 'Imagem Carregada' : 'Fazer Upload'}
                        <input type="file" hidden accept="image/*" onChange={handleBannerUpload} />
                    </label>
                </div>
              </div>

              {/* Knockout Background & Opacity */}
              {format !== TournamentFormat.LEAGUE && (
                  <div>
                      <label className="block text-slate-400 mb-2">Fundo do Mata-Mata (Opcional)</label>
                      <label className="w-full cursor-pointer bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 rounded p-2 flex items-center justify-center gap-2 transition-colors h-10">
                          {knockoutBackground ? <Check size={16} className="text-green-500"/> : <Upload size={16}/>}
                          {knockoutBackground ? 'Fundo Carregado' : 'Fazer Upload'}
                          <input type="file" hidden accept="image/*" onChange={handleKnockoutBgUpload} />
                      </label>
                      
                      {knockoutBackground && (
                          <div className="mt-4 bg-black/30 p-3 rounded border border-slate-700">
                              <div className="flex justify-between text-xs text-slate-400 mb-2 font-bold uppercase">
                                  <span>Opacidade do Fundo</span>
                                  <span>{knockoutOpacity}%</span>
                              </div>
                              <input 
                                  type="range" 
                                  min="0" 
                                  max="100" 
                                  value={knockoutOpacity} 
                                  onChange={(e) => setKnockoutOpacity(parseInt(e.target.value))}
                                  className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-brand-primary"
                              />
                              <div className="mt-3 h-16 w-full rounded bg-slate-900 overflow-hidden relative border border-slate-600 shadow-inner">
                                  <div 
                                      className="absolute inset-0 bg-cover bg-center"
                                      style={{ 
                                          backgroundImage: `url(${knockoutBackground})`, 
                                          opacity: knockoutOpacity / 100 
                                      }}
                                  ></div>
                                  <div className="absolute inset-0 flex items-center justify-center text-[10px] text-white font-bold drop-shadow-md z-10">
                                      Prévia Visual
                                  </div>
                              </div>
                          </div>
                      )}
                  </div>
              )}

              {/* Trophy Icon */}
              <div>
                  <label className="block text-slate-400 mb-2 font-bold flex items-center gap-2"><Trophy size={14}/> Ícone do Troféu Personalizado</label>
                  <div className="flex items-center gap-4">
                      <label className="flex-1 cursor-pointer bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 rounded p-2 flex items-center justify-center gap-2 transition-colors h-10">
                          {trophyIconUrl ? <Check size={16} className="text-green-500"/> : <Upload size={16}/>}
                          {trophyIconUrl ? 'Ícone Carregada' : 'Fazer Upload'}
                          <input type="file" hidden accept="image/*" onChange={handleTrophyUpload} />
                      </label>
                  </div>
              </div>

           </div>
        </div>

        {/* Existing Teams Selection */}
        {existingTeams.length > 0 && (
            <div className="bg-brand-surface p-6 rounded-xl border border-slate-700">
                <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2"><Shield size={20}/> Seleção de Equipes Oficiais (Sorteio)</h2>
                <p className="text-sm text-slate-400 mb-4">Selecione times já cadastrados no sistema. Eles serão adicionados automaticamente à lista e vinculados aos donos.</p>
                
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-h-60 overflow-y-auto custom-scrollbar p-1">
                    {existingTeams.map(profile => {
                        const isSelected = selectedExistingTeamIds.includes(profile.userId);
                        return (
                            <div 
                                key={profile.userId}
                                onClick={() => toggleExistingTeam(profile)}
                                className={`cursor-pointer rounded-lg border p-3 flex flex-col items-center justify-center gap-2 transition-all relative ${isSelected ? 'bg-brand-primary/20 border-brand-primary shadow-[0_0_10px_rgba(var(--theme-primary),0.3)]' : 'bg-slate-900 border-slate-700 hover:bg-slate-800'}`}
                            >
                                <div className="w-10 h-10 bg-black rounded-full overflow-hidden border border-slate-600">
                                    {profile.teamLogoUrl ? <img src={profile.teamLogoUrl} className="w-full h-full object-cover"/> : <Shield className="m-auto mt-2 text-slate-600" size={20}/>}
                                </div>
                                <span className="text-xs font-bold text-white text-center truncate w-full">{profile.teamName}</span>
                                <span className="text-[10px] text-slate-400">Dono: {profile.nickname}</span>
                                {profile.clubData && profile.clubData.roster.length > 0 && (
                                    <span className="text-[9px] bg-green-900 text-green-300 px-1.5 rounded flex items-center gap-1"><Users size={8}/> {profile.clubData.roster.length}</span>
                                )}
                                {isSelected && <div className="absolute top-2 right-2 bg-brand-primary text-white rounded-full p-0.5"><Check size={10}/></div>}
                            </div>
                        );
                    })}
                </div>
            </div>
        )}

        {/* Teams Manual Input */}
        <div className="bg-brand-surface p-6 rounded-xl border border-slate-700">
          <h2 className="text-xl font-semibold text-white mb-4">Lista Final de Participantes</h2>
          <label className="block text-slate-400 mb-2">Edite ou cole mais times (um por linha) abaixo. Times selecionados acima aparecerão aqui automaticamente.</label>
          <textarea 
            rows={10}
            value={teamsText}
            onChange={e => setTeamsText(e.target.value)}
            placeholder="Time A&#10;Time B&#10;Time C..."
            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:border-brand-primary outline-none"
          />
          <p className="text-sm text-slate-400 mt-2">
            Total de times identificados: <span className="text-brand-primary font-bold">{uniqueNames.length}</span>
          </p>
        </div>

        {/* DISTRIBUIÇÃO DOS GRUPOS (AUTO / MANUAL) */}
        {format === TournamentFormat.GROUPS && groupCount > 1 && uniqueNames.length > 0 && (
          <div className="bg-brand-surface p-6 rounded-xl border border-slate-700 animate-in slide-in-from-bottom-4">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white flex items-center gap-2"><LayoutGrid size={20}/> Distribuição dos Grupos</h2>
                <p className="text-sm text-slate-400 mt-1">Escolha se o sistema deve sortear automaticamente ou se você definirá os grupos agora.</p>
              </div>
              <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-700 shrink-0">
                <button 
                  type="button"
                  onClick={() => setDistributionMode('AUTO')}
                  className={`px-4 py-2 rounded-md text-xs font-bold transition-all ${distributionMode === 'AUTO' ? 'bg-brand-primary text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Automático (Sorteio)
                </button>
                <button 
                  type="button"
                  onClick={() => setDistributionMode('MANUAL')}
                  className={`px-4 py-2 rounded-md text-xs font-bold transition-all ${distributionMode === 'MANUAL' ? 'bg-brand-primary text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Manual (Você Escolhe)
                </button>
              </div>
            </div>

            {distributionMode === 'MANUAL' ? (
              <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                {uniqueNames.map((teamName) => (
                  <div key={teamName} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg border border-slate-700 hover:border-slate-500 transition-colors">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <Shield size={16} className="text-slate-500 shrink-0" />
                      <span className="text-sm font-bold text-white truncate">{teamName}</span>
                    </div>
                    <select 
                      value={manualAssignments[teamName] ?? 0}
                      onChange={(e) => handleManualAssignment(teamName, parseInt(e.target.value))}
                      className="bg-black border border-slate-700 rounded px-3 py-1.5 text-xs font-bold text-brand-primary focus:border-brand-primary outline-none"
                    >
                      {Array.from({ length: groupCount }).map((_, i) => (
                        <option key={i} value={i}>Grupo {String.fromCharCode(65 + i)}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center bg-black/20 rounded-lg border border-dashed border-slate-800">
                <RefreshCw size={32} className="mx-auto text-slate-700 mb-3 animate-spin-slow" />
                <p className="text-slate-500 text-sm italic">O sistema irá distribuir as {uniqueNames.length} equipes balanceadamente entre os {groupCount} grupos.</p>
              </div>
            )}
          </div>
        )}

        <button 
          type="submit" 
          disabled={uniqueNames.length === 0}
          className={`w-full font-bold py-4 rounded-xl transition-all shadow-xl uppercase tracking-widest ${uniqueNames.length === 0 ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-brand-primary hover:bg-blue-600 text-white shadow-blue-900/40 transform hover:-translate-y-1 active:scale-95'}`}
        >
          {distributionMode === 'MANUAL' ? 'Criar com Grupos Definidos' : 'Gerar Torneio e Sorteio'}
        </button>

      </form>
    </div>
  );
};

export default CreateTournament;
