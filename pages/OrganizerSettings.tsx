
import React, { useState } from 'react';
import { User, PlanType, PlanConfig, ChangeLogEntry } from '../types';
import { Save, User as UserIcon, Shield, CreditCard, AlertTriangle, Check, LayoutDashboard, Clock, Eye, RefreshCw, XCircle } from '../components/Icons';

interface OrganizerSettingsProps {
  user: User;
  planConfig: PlanConfig;
  usage: {
    tournaments: number;
    groups: number;
    teams: number;
  };
  systemLogs?: ChangeLogEntry[]; // New prop
  onUpdateUser: (updates: Partial<User>) => void;
  onUpgradePlan?: () => void;
  onUpdateLogStatus?: (id: string, status: 'ACCEPTED' | 'REVERT_NEEDED') => void; // New prop
}

const OrganizerSettings: React.FC<OrganizerSettingsProps> = ({ user, planConfig, usage, systemLogs = [], onUpdateUser, onUpgradePlan, onUpdateLogStatus }) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'logs'>('profile');
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email || '');
  const [whatsapp, setWhatsapp] = useState(user.whatsapp || '');
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({
      name,
      email,
      whatsapp
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const getUsageColor = (current: number, max: number) => {
    if (max === 999) return 'text-green-500';
    const percentage = current / max;
    if (percentage >= 1) return 'text-red-500';
    if (percentage >= 0.8) return 'text-yellow-500';
    return 'text-blue-500';
  };

  const formatTime = (ts: number) => new Date(ts).toLocaleString();

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold text-brand-text mb-2 flex items-center gap-2">
        <Shield className="text-brand-primary" /> Configurações do Organizador
      </h1>
      <p className="text-brand-textMuted mb-8">Gerencie seus dados, plano e audite o sistema.</p>

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b border-brand-border">
          <button 
            onClick={() => setActiveTab('profile')} 
            className={`px-4 py-2 font-bold text-sm border-b-2 transition-colors ${activeTab === 'profile' ? 'border-brand-primary text-brand-text' : 'border-transparent text-brand-textMuted hover:text-brand-text'}`}
          >
              Perfil e Plano
          </button>
          <button 
            onClick={() => setActiveTab('logs')} 
            className={`px-4 py-2 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'logs' ? 'border-brand-primary text-brand-text' : 'border-transparent text-brand-textMuted hover:text-brand-text'}`}
          >
              <Clock size={16}/> Registro de Alterações (Logs)
          </button>
      </div>

      {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in">
            
            {/* Profile Settings */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-brand-surface rounded-xl border border-brand-border p-6">
                 <h2 className="text-xl font-bold text-brand-text mb-6 flex items-center gap-2">
                    <UserIcon /> Dados Pessoais
                 </h2>
                 <form onSubmit={handleSave} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs text-brand-textMuted uppercase font-bold mb-1">Nome da Organização</label>
                            <input 
                              type="text" 
                              value={name}
                              onChange={e => setName(e.target.value)}
                              className="w-full bg-brand-surfaceHighlight border border-brand-border rounded-lg p-3 text-brand-text focus:border-brand-primary outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-brand-textMuted uppercase font-bold mb-1">WhatsApp de Contato</label>
                            <input 
                              type="text" 
                              value={whatsapp}
                              onChange={e => setWhatsapp(e.target.value)}
                              className="w-full bg-brand-surfaceHighlight border border-brand-border rounded-lg p-3 text-brand-text focus:border-brand-primary outline-none"
                              placeholder="(00) 00000-0000"
                            />
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-xs text-brand-textMuted uppercase font-bold mb-1">E-mail de Recuperação</label>
                        <input 
                          type="email" 
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          className="w-full bg-brand-surfaceHighlight border border-brand-border rounded-lg p-3 text-brand-text focus:border-brand-primary outline-none"
                        />
                    </div>

                    <div className="pt-4 flex items-center gap-4">
                        <button 
                          type="submit" 
                          className="bg-brand-primary hover:bg-blue-600 text-white font-bold py-2.5 px-6 rounded-lg shadow-lg flex items-center gap-2 transition-all"
                        >
                           <Save size={18} /> Salvar Alterações
                        </button>
                        {isSaved && <span className="text-green-500 font-bold text-sm flex items-center gap-1 animate-in fade-in"><Check size={16}/> Salvo com sucesso!</span>}
                    </div>
                 </form>
              </div>

              <div className="bg-brand-surface rounded-xl border border-brand-border p-6">
                 <h2 className="text-xl font-bold text-brand-text mb-4 flex items-center gap-2">
                    <LayoutDashboard /> Preferências Globais
                 </h2>
                 <p className="text-brand-textMuted text-sm">
                     Configurações de aparência padrão para novos campeonatos serão adicionadas aqui em breve.
                 </p>
              </div>
            </div>

            {/* Plan & Usage */}
            <div className="space-y-6">
                 {/* Plan Card */}
                 <div className="bg-gradient-to-br from-brand-surfaceHighlight to-brand-surface rounded-xl border border-brand-border p-6 relative overflow-hidden">
                     <div className="absolute top-0 right-0 p-3 opacity-10">
                        <Shield size={100} />
                     </div>
                     
                     <div className="relative z-10">
                         <p className="text-brand-textMuted text-xs font-bold uppercase mb-1">Seu Plano Atual</p>
                         <h2 className={`text-3xl font-black italic tracking-tighter mb-4 ${user.plan === PlanType.ELITE ? 'text-yellow-500' : user.plan === PlanType.PRO ? 'text-blue-500' : 'text-brand-text'}`}>
                             {planConfig.name.toUpperCase()}
                         </h2>

                         <div className="space-y-4 mb-6">
                             <div>
                                 <div className="flex justify-between text-xs font-bold mb-1 text-brand-textMuted">
                                     <span>Grupos Ativos</span>
                                     <span className={getUsageColor(usage.groups, planConfig.maxGroups)}>
                                         {usage.groups} / {planConfig.maxGroups === 999 ? '∞' : planConfig.maxGroups}
                                     </span>
                                 </div>
                                 <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                                     <div 
                                        className={`h-full ${getUsageColor(usage.groups, planConfig.maxGroups).replace('text-', 'bg-')}`} 
                                        style={{ width: planConfig.maxGroups === 999 ? '5%' : `${Math.min((usage.groups / planConfig.maxGroups) * 100, 100)}%` }}
                                     ></div>
                                 </div>
                             </div>

                             <div>
                                 <div className="flex justify-between text-xs font-bold mb-1 text-brand-textMuted">
                                     <span>Times Cadastrados</span>
                                     <span className={getUsageColor(usage.teams, planConfig.maxTeams)}>
                                         {usage.teams} / {planConfig.maxTeams === 999 ? '∞' : planConfig.maxTeams}
                                     </span>
                                 </div>
                                 <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                                     <div 
                                        className={`h-full ${getUsageColor(usage.teams, planConfig.maxTeams).replace('text-', 'bg-')}`} 
                                        style={{ width: planConfig.maxTeams === 999 ? '5%' : `${Math.min((usage.teams / planConfig.maxTeams) * 100, 100)}%` }}
                                     ></div>
                                 </div>
                             </div>
                         </div>
                        
                         {user.plan !== PlanType.ELITE && (
                             <button 
                                onClick={onUpgradePlan}
                                className="w-full bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-500 hover:to-yellow-600 text-white font-bold py-2 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all border border-yellow-500/20"
                             >
                                 <CreditCard size={16}/> Fazer Upgrade
                             </button>
                         )}
                     </div>
                 </div>

                 <div className="bg-yellow-900/20 border border-yellow-600/30 rounded-xl p-4 flex gap-3 items-start">
                     <AlertTriangle className="text-yellow-500 shrink-0" size={20} />
                     <div>
                         <h4 className="text-yellow-500 font-bold text-sm">Precisa de Ajuda?</h4>
                         <p className="text-yellow-200/70 text-xs mt-1">
                             Para suporte técnico, dúvidas sobre cobrança ou reportar bugs, entre em contato com o administrador.
                         </p>
                     </div>
                 </div>
            </div>

          </div>
      )}

      {activeTab === 'logs' && (
          <div className="bg-brand-surface rounded-xl border border-brand-border p-6 animate-in fade-in">
              <div className="flex justify-between items-center mb-6">
                  <div>
                      <h2 className="text-xl font-bold text-brand-text flex items-center gap-2"><Clock/> Change Log (Auditoria)</h2>
                      <p className="text-sm text-brand-textMuted">Histórico completo de alterações no sistema. Ações não solicitadas são destacadas.</p>
                  </div>
                  <div className="flex gap-2">
                      <div className="flex items-center gap-2 px-3 py-1 bg-red-900/20 border border-red-500/30 rounded text-xs text-red-300 font-bold">
                          <AlertTriangle size={12}/> Não Solicitado
                      </div>
                      <div className="flex items-center gap-2 px-3 py-1 bg-green-900/20 border border-green-500/30 rounded text-xs text-green-300 font-bold">
                          <Check size={12}/> Aceito
                      </div>
                  </div>
              </div>

              <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                      <thead className="bg-brand-surfaceHighlight text-brand-textMuted uppercase font-bold text-xs">
                          <tr>
                              <th className="p-4">Data/Hora</th>
                              <th className="p-4">Módulo</th>
                              <th className="p-4">Descrição da Alteração</th>
                              <th className="p-4 text-center">Origem</th>
                              <th className="p-4 text-center">Status</th>
                              <th className="p-4 text-right">Ação</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border">
                          {[...systemLogs].sort((a,b) => b.timestamp - a.timestamp).map(log => (
                              <tr key={log.id} className={`hover:bg-brand-surfaceHighlight transition-colors ${!log.isRequested && log.status === 'PENDING' ? 'bg-red-900/10' : ''}`}>
                                  <td className="p-4 font-mono text-brand-textMuted text-xs whitespace-nowrap">{formatTime(log.timestamp)}</td>
                                  <td className="p-4 font-bold text-brand-text whitespace-nowrap">{log.module}</td>
                                  <td className="p-4 text-brand-text max-w-md">
                                      {log.description}
                                      {!log.isRequested && log.status === 'PENDING' && (
                                          <div className="mt-1 text-xs text-red-400 font-bold flex items-center gap-1 animate-pulse">
                                              <AlertTriangle size={12}/> Alteração não solicitada detectada
                                          </div>
                                      )}
                                  </td>
                                  <td className="p-4 text-center">
                                      {log.isRequested ? (
                                          <span className="bg-green-500/20 text-green-400 px-2 py-1 rounded text-[10px] font-bold uppercase">Solicitado</span>
                                      ) : (
                                          <span className="bg-red-500/20 text-red-400 px-2 py-1 rounded text-[10px] font-bold uppercase border border-red-500/50">Não Solicitado</span>
                                      )}
                                  </td>
                                  <td className="p-4 text-center">
                                      {log.status === 'ACCEPTED' && <span className="text-green-500 font-bold text-xs flex justify-center items-center gap-1"><Check size={14}/> Aceito</span>}
                                      {log.status === 'REVERT_NEEDED' && <span className="text-red-500 font-bold text-xs flex justify-center items-center gap-1"><RefreshCw size={14}/> Reversão Req.</span>}
                                      {log.status === 'PENDING' && <span className="text-yellow-500 font-bold text-xs flex justify-center items-center gap-1"><Clock size={14}/> Pendente</span>}
                                  </td>
                                  <td className="p-4 text-right">
                                      {onUpdateLogStatus && log.status === 'PENDING' && (
                                          <div className="flex justify-end gap-2">
                                              <button onClick={() => onUpdateLogStatus(log.id, 'ACCEPTED')} className="p-1.5 bg-green-600 hover:bg-green-500 text-white rounded shadow" title="Aceitar Alteração"><Check size={14}/></button>
                                              <button onClick={() => onUpdateLogStatus(log.id, 'REVERT_NEEDED')} className="p-1.5 bg-red-600 hover:bg-red-500 text-white rounded shadow" title="Marcar para Reversão Manual"><XCircle size={14}/></button>
                                          </div>
                                      )}
                                  </td>
                              </tr>
                          ))}
                          {systemLogs.length === 0 && (
                              <tr><td colSpan={6} className="p-8 text-center text-brand-textMuted italic">Nenhuma alteração registrada no sistema.</td></tr>
                          )}
                      </tbody>
                  </table>
              </div>
          </div>
      )}

    </div>
  );
};

export default OrganizerSettings;
