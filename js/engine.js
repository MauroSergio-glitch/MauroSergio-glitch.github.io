/* Foco na Prevenção — Motor SST (porta fiel de SstManagementEngine.kt + SpreadsheetReportManager.kt) */
(function () {
  const RISK = {
    LOW: { key: 'LOW', label: 'Baixo', shortLabel: 'BAIXO', fullLabel: 'BAIXO — VERDE', priority: 'Programada', color: '#22C55E', bg: '#F0FDF4', text: '#15803D', emoji: '🟢' },
    MEDIUM: { key: 'MEDIUM', label: 'Médio', shortLabel: 'MÉDIO', fullLabel: 'MÉDIO — AMARELO', priority: 'Prioridade normal', color: '#F59E0B', bg: '#FFFBEB', text: '#B45309', emoji: '🟡' },
    HIGH: { key: 'HIGH', label: 'Alto', shortLabel: 'ALTO', fullLabel: 'ALTO — LARANJA', priority: 'Prioridade alta', color: '#F97316', bg: '#FFF7ED', text: '#C2410C', emoji: '🟠' },
    CRITICAL: { key: 'CRITICAL', label: 'Crítico', shortLabel: 'CRÍTICO', fullLabel: 'CRÍTICO — VERMELHO', priority: 'Tratativa imediata', color: '#EF4444', bg: '#FEF2F2', text: '#B91C1C', emoji: '🔴' }
  };
  const RISK_LABEL = { LOW: 'Baixo (Verde)', MEDIUM: 'Médio (Amarelo)', HIGH: 'Alto (Laranja)', CRITICAL: 'Crítico (Vermelho)' };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v | 0));
  const levelFromScore = (s) => (s <= 3 ? RISK.LOW : s <= 6 ? RISK.MEDIUM : s <= 9 ? RISK.HIGH : RISK.CRITICAL);

  function calculateRiskMatrix(p, s) {
    p = clamp(p, 1, 4); s = clamp(s, 1, 4);
    const score = p * s, level = levelFromScore(score);
    return { score, level, riskLabel: RISK_LABEL[level.key], priority: level.priority, description: `Matriz de Risco: P(${p}) × S(${s}) = Score ${score} -> ${level.fullLabel}` };
  }
  function riskFromString(str) {
    const n = (str || '').toLowerCase();
    if (n.includes('crítico') || n.includes('critico') || n.includes('vermelho')) return RISK.CRITICAL;
    if (n.includes('alto') || n.includes('laranja')) return RISK.HIGH;
    if (n.includes('médio') || n.includes('medio') || n.includes('amarelo')) return RISK.MEDIUM;
    return RISK.LOW;
  }
  function effectiveLevel(o) {
    if (o.probabilidade >= 1 && o.probabilidade <= 4 && o.severidade >= 1 && o.severidade <= 4) return levelFromScore(o.probabilidade * o.severidade);
    return riskFromString(o.risco);
  }
  function effectiveScore(o) {
    if (o.probabilidade >= 1 && o.probabilidade <= 4 && o.severidade >= 1 && o.severidade <= 4) return o.probabilidade * o.severidade;
    return { LOW: 2, MEDIUM: 4, HIGH: 8, CRITICAL: 12 }[riskFromString(o.risco).key];
  }
  const eq = (a, b) => (a || '').trim().toLowerCase() === b.toLowerCase();
  const isFinal = (st) => eq(st, 'Concluído') || eq(st, 'Concluido') || eq(st, 'Eficaz');
  const isCanceled = (o) => eq(o.statusAcao, 'Cancelado');
  function isAlertActive(o) {
    if (isCanceled(o)) return false;
    const lv = effectiveLevel(o);
    const critHigh = lv === RISK.CRITICAL || lv === RISK.HIGH;
    const finalized = isFinal(o.statusAcao) && (o.dataConclusao || '').trim() !== '';
    return critHigh || !finalized;
  }
  const CANCEL_REASONS = ['Relato duplicado', 'Registrado por engano', 'Não é ocorrência de SST', 'Informações incorretas (será refeito)', 'Outro'];
  function extractCancelReason(o) {
    const sol = (o.descricaoSolucao || '').trim();
    if (/^cancelado:/i.test(sol)) { const x = sol.replace(/^cancelado:/i, '').trim(); if (x) return x; }
    const line = (o.observacoesAcao || '').split('\n').map((l) => l.trim()).filter((l) => /^CANCELADO /i.test(l) && /Motivo:/i.test(l)).pop();
    if (line) { const x = line.split(/Motivo:/i).pop().trim(); if (x) return x; }
    return sol || 'Não informado';
  }
  const countActiveAlerts = (list) => list.filter(isAlertActive).length;

  // Datas
  const pad = (n) => String(n).padStart(2, '0');
  const fmtDate = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  const fmtTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const today = () => fmtDate(new Date());
  const nowTime = () => fmtTime(new Date());
  function parseBR(str) {
    const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(str || '');
    if (!m) return null;
    const d = new Date(+m[3], +m[2] - 1, +m[1]);
    if (d.getFullYear() !== +m[3] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[1]) return null;
    return d;
  }
  const isValidBR = (s) => parseBR(s) !== null;
  const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dayDiff = (a, b) => Math.round((midnight(a) - midnight(b)) / 86400000);
  function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return fmtDate(d); }

  function calculateDeadlineInfo(abertura, prazo, status) {
    const now = new Date();
    const ab = parseBR(abertura) || now;
    const pz = parseBR(prazo);
    const diasDesdeAbertura = Math.max(0, dayDiff(now, ab));
    const finalizado = eq(status, 'Concluído') || eq(status, 'Concluido') || eq(status, 'Eficaz') || eq(status, 'Cancelado');
    let diasRestantes = 0, diasEmAtraso = 0, isAtrasado = false;
    if (pz) {
      const diff = dayDiff(pz, now);
      if (diff < 0 && !finalizado) { isAtrasado = true; diasEmAtraso = Math.abs(diff); }
      else diasRestantes = Math.max(0, diff);
    }
    let badge;
    if (isAtrasado) badge = `🔴 AÇÃO ATRASADA (${diasEmAtraso} d)`;
    else if (eq(status, 'Cancelado')) badge = 'CANCELADO';
    else if (eq(status, 'Eficaz')) badge = '✓ EFICAZ';
    else if (eq(status, 'Concluído')) badge = '✓ CONCLUÍDO';
    else if (eq(status, 'Aguardando Validação')) badge = '⏳ AGUARDANDO VALIDAÇÃO';
    else if (eq(status, 'Em Tratativa')) badge = '⚙ EM TRATATIVA';
    else badge = '⏳ PENDENTE';
    return { diasDesdeAbertura, diasRestantes, diasEmAtraso, isAtrasado, statusDisplay: isAtrasado ? 'Atrasado' : status, badge };
  }

  function checkRecurrence(cur, all) {
    const none = { isRecurring: false, matchingCount: 0, reason: '' };
    if (isCanceled(cur)) return none;
    const n = (x) => (x || '').trim().toLowerCase();
    const displayLocal = (cur.local || '').trim(), L = n(cur.local), P = n(cur.perigo), C = n(cur.causa);
    const validP = !!P, validC = !!C && C !== 'a investigar' && C !== 'outros';
    if (!L || (!validP && !validC)) return none;
    const prev = all.filter((p) => p.id > 0 && p.id !== cur.id && !isCanceled(p));
    let anyP = false, anyC = false; const matches = [];
    prev.forEach((p) => {
      if (n(p.local) !== L) return;
      const pp = n(p.perigo), pc = n(p.causa);
      const pm = validP && !!pp && (pp.includes(P) || P.includes(pp));
      const cm = validC && !!pc && pc === C;
      if (pm || cm) { matches.push(p); if (pm) anyP = true; if (cm) anyC = true; }
    });
    if (!matches.length) return none;
    const phrase = anyP && anyC ? 'com o mesmo perigo e causa' : anyP ? 'com o mesmo perigo' : 'com a mesma causa';
    const ids = matches.slice(0, 5).map((m) => '#' + m.id).join(', ');
    const rest = matches.length - 5;
    return { isRecurring: true, matchingCount: matches.length, reason: `Identificada reincidência de ${matches.length} ocorrência(s) anterior(es) no mesmo local ('${displayLocal}') ${phrase}: ${rest > 0 ? ids + ' e mais ' + rest : ids}.` };
  }

  function dateTimeMillis(o) {
    const d = parseBR(o.data);
    if (d) { const [h, m] = (o.hora || '00:00').split(':'); d.setHours(+h || 0, +m || 0); return d.getTime(); }
    return o.timestamp || o.id;
  }
  const sortByDateAsc = (l) => [...l].sort((a, b) => dateTimeMillis(a) - dateTimeMillis(b) || a.id - b.id);
  const sortByIdDesc = (l) => [...l].sort((a, b) => b.id - a.id);

  // Eficácia padronizada (Pendente | Eficaz | Requer Ajustes)
  const EFICACIA_UI = { 'Pendente': 'Pendente de Avaliação', 'Eficaz': 'Eficaz (Risco Eliminado/Mitigado)', 'Requer Ajustes': 'Requer Ajustes no Plano' };
  function normEficacia(v) {
    const s = (v || '').trim();
    if (/^ineficaz$/i.test(s)) return 'Requer Ajustes';
    if (/ajuste/i.test(s)) return 'Requer Ajustes';
    if (/eficaz/i.test(s)) return 'Eficaz';
    return 'Pendente';
  }

  function resolveStatus(o) {
    const st = (o.statusAcao || '').trim(), av = normEficacia(o.avaliacaoEficacia);
    if (eq(st, 'Eficaz')) return 'Eficaz';
    if (eq(st, 'Concluído') || eq(st, 'Concluido')) return 'Concluído';
    if (eq(st, 'Em Tratativa')) return 'Em Tratativa';
    if (eq(st, 'Aguardando Validação') || eq(st, 'Aguardando Validacao')) return 'Aguardando Validação';
    if (eq(st, 'Atrasado')) return 'Atrasado';
    if (eq(st, 'Cancelado')) return 'Cancelado';
    if (st) return st;
    if (av === 'Eficaz') return 'Eficaz';
    return 'Pendente';
  }

  // ===== CSV (separador ;, UTF-8 com BOM) =====
  // Cabeçalho idêntico ao CSV_HEADER do app Android (SpreadsheetReportManager.kt) — 32 colunas
  const CSV_COLUMNS = ['ID', 'Data', 'Hora', 'Matrícula/RE', 'Colaborador', 'Setor', 'Local', 'Grau de Risco', 'Tipo Ocorrência', 'Classificação',
    'Causa Principal', 'Causa Secundária / Fator Contribuinte', 'Condição do Clima', 'Relato e Detalhes', 'Ação Imediata / Tomada',
    'Status da Ação (Status da Ocorrência)', 'Ação Preventiva Definitiva', 'Evidência da Conclusão', 'Responsável Técnico (Responsável pela Resolução)',
    'Setor Responsável', 'Prazo Limite de SLA (Prazo / Data Limite de Tratativa)', 'Avaliação de Eficácia', 'Validação do Supervisor', 'Validação do EHS',
    'Foto Anexa', 'Aparelho', 'ID Único', 'Probabilidade', 'Severidade', 'Score', 'Categoria da Situação', 'Situação Encontrada'];
  function sanitizeCsv(v) {
    const c = String(v == null ? '' : v).replace(/;/g, ',').replace(/[\r\n]/g, ' ');
    return c.includes(',') || c.includes('"') ? `"${c.replace(/"/g, '""')}"` : c;
  }
  function safeDeviceName(n) {
    return (n || '').trim().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '_').replace(/[^A-Za-z0-9_-]/g, '');
  }
  function uniqueId(o, device) {
    const d = parseBR(o.data) || new Date(o.timestamp || Date.now());
    const ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const hp = (o.hora || '').trim().split(':');
    let hm;
    if (hp.length >= 2 && /\d/.test(hp[0]) && /\d/.test(hp[1])) hm = hp[0].replace(/\D/g, '').padStart(2, '0').slice(-2) + hp[1].replace(/\D/g, '').padStart(2, '0').slice(-2);
    else { const dg = (o.hora || '').replace(/\D/g, ''); hm = dg.length >= 4 ? dg.slice(0, 4) : fmtTime(new Date(o.timestamp || Date.now())).replace(':', ''); }
    return `${safeDeviceName(o.aparelho || device) || 'Aparelho'}-${ymd}-${hm}-${o.id}`;
  }
  function buildCsvRow(o, device) {
    const status = resolveStatus(o);
    const acaoDef = (o.acaoPreventiva || '').trim() ? o.acaoPreventiva : (o.descricaoSolucao || '');
    let ef = normEficacia(o.avaliacaoEficacia); if (ef === 'Pendente' && eq(status, 'Eficaz')) ef = 'Eficaz';
    const p = clamp(o.probabilidade || 1, 1, 4), s = clamp(o.severidade || 1, 1, 4);
    const dev = (o.aparelho || '').trim() || (device || '').trim();
    const c = [o.data, o.hora, o.registro, o.nomeColaborador, o.setor, o.local, o.risco, o.ocorrencia, o.classificacao, o.causa, o.causaSecundaria, o.clima,
      o.relatoDetalhes, o.acaoTomada, status, acaoDef, o.descricaoSolucao, o.responsavelAcao, (o.setorResponsavel || '').trim() || o.setor, o.prazoAcao, ef,
      (o.responsavelValidacao || '').trim(), (o.validacaoEhs || '').trim()].map(sanitizeCsv);
    return [o.id, ...c, (o.fotos || []).length ? 'Sim' : 'Não', sanitizeCsv(dev), sanitizeCsv(uniqueId(o, dev)), p, s, p * s, sanitizeCsv(o.situacaoCategoria), sanitizeCsv(o.situacaoItem)].join(';');
  }
  function buildCsv(list, device) {
    return '\uFEFF' + CSV_COLUMNS.join(';') + '\n' + sortByDateAsc(list).map((o) => buildCsvRow(o, device) + '\n').join('');
  }
  function stamp() { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`; }
  const csvFileName = (device) => `SST_Ocorrencias_${stamp()}_${safeDeviceName(device)}.csv`;

  // Avisos de prazo (por dia de calendário)
  function deadlineGroups(list) {
    const now = new Date(), g = { atrasadas: [], hoje: [], ate2: [] };
    list.forEach((o) => {
      if (['Concluído', 'Concluido', 'Eficaz', 'Cancelado'].some((s) => eq(o.statusAcao, s))) return;
      const pz = parseBR(o.prazoAcao); if (!pz) return;
      const d = dayDiff(pz, now);
      if (d < 0) g.atrasadas.push(o); else if (d === 0) g.hoje.push(o); else if (d <= 2) g.ate2.push(o);
    });
    return g;
  }

  // ===== Situação Encontrada (SituacaoEncontrada.kt — 8 categorias, 71 itens) =====
  const SITUACAO = {
    'Segurança Operacional': ['Dispositivo de segurança ignorado', 'Dispositivo de segurança com mau funcionamento', 'Pontos de prensagem / risco de prensagem entre partes móveis', 'Queda de objetos', 'Içamento (ganchos e talhas)', 'Pessoa próxima à área de risco', 'Objetos pendurados', 'Uso incorreto / improviso de ferramenta', 'Uso incorreto / falta de EPI', 'Fluxo de movimentação de empilhadeiras', 'Distância entre empilhadeira e pedestres', 'Problema com escada ou plataforma', 'Queda e/ou projeção de objetos, peças e/ou parte destas', 'Contato com superfícies quentes', 'Princípio de incêndio'],
    'Energia': ['Eletricidade (riscos elétricos em geral)', 'Desperdício de energia', 'Desperdício de água'],
    'Ergonômicos': ['Levantamento excessivo / inadequado de peso', 'Levantamento, transporte e descarga manual de cargas', 'Posicionamento incorreto', 'Postura incorreta', 'Equipamento / mobiliário inadequado em posto de trabalho', 'Iluminação natural ou artificial inadequada ou deficiente', 'Ritmo excessivo de trabalho', 'Trabalho repetitivo'],
    'Comportamento Humano': ['Falta de atenção no trajeto', 'Falta de atenção na atividade', 'Uso impróprio do celular', 'Uso do laptop enquanto anda', 'Não utilizar corrimão nas escadas', 'Comportamento inseguro de pedestres', 'Comportamento inseguro de veículos', 'Complacência', 'Estresse / fadiga / cansaço', 'Alimentação em local inadequado', 'Pressa', 'Atalho na atividade', 'Não utilizar o caminho seguro', 'Operar equipamentos sem autorização', 'Não sinalizar ou advertir', 'Falhar ao bloquear / resguardar', 'Operar em velocidade inadequada'],
    'Infraestrutura e Instalações': ['Infraestrutura (danos, buracos, falhas estruturais)', 'Saída de emergência bloqueada', 'Extintor de incêndio bloqueado', 'Alarme e comunicação de emergência inoperantes', 'Problemas de visibilidade', 'Segurança ou acesso ao edifício', 'Bordas cortantes / afiadas', 'Perigo de escorregar, tropeçar ou cair', 'Piso irregular (saliências e/ou depressões)'],
    'Aspectos Positivos': ['Observou comportamento seguro de colega', 'Ação preventiva tomada', 'Atitude positiva de cuidado com segurança', 'Sugestão de melhoria'],
    'Produtos Químicos e Meio Ambiente': ['Projeção de respingos de produtos químicos', 'Produtos químicos sem aprovação / manuseio incorreto', 'Vazamento em tubulações', 'Vazamentos ou derramamentos', 'Resíduos - reciclagem contaminada / disposição inadequada', 'Gestão de resíduos - não reciclagem', 'Poluição de águas pluviais', 'Emissões atmosféricas', 'Falta de contenção'],
    'Saúde': ['Ruído', 'Ergonomia', 'Saúde mental', 'Contato com material infectante', 'Contato com animal peçonhento / inseto', 'Saúde em geral (sintomas observados, mal-estar etc.)']
  };
  function formatSituacao(cat, item) {
    const c = (cat || '').trim(), i = (item || '').trim();
    return c && i ? `${c} — ${i}` : i || c || '';
  }
  function topSituacoes(list, limit = 5) {
    const m = {};
    list.forEach((o) => { const k = (o.situacaoItem || '').trim(); if (k) m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit);
  }
  const CAUSE_SUGGESTIONS = {
    'Mão de Obra / Fator Humano': ['Falta de Atenção / Distração', 'Falta de Treinamento / Capacitação', 'Não Utilização de EPI', 'Comportamento de Risco / Imprudência', 'Pressa / Fadiga Operacional', 'Excesso de Autoconfiança'],
    'Método / Procedimentos': ['Procedimento Operacional Inexistente', 'Procedimento Incorreto ou Desatualizado', 'Não Cumprimento de APR / Permissão de Trabalho', 'Falta de Bloqueio LOTO (Desenergização)', 'Armazenamento / Empilhamento Inadequado', 'Trabalho em Altura sem Ancoragem'],
    'Máquinas / Equipamentos': ['Falha Mecânica / Rompimento', 'Falta de Proteção Coletiva (NR-12)', 'Sensor / Intertravamento Inoperante', 'Vazamento Hidráulico / Pneumático', 'Desgaste Prematuro de Componente', 'Equipamento sem Manutenção Preventiva'],
    'Material / EPI / Ferramentas': ['EPI Danificado ou Inadequado ao Risco', 'Ferramenta Improvisada / Inadequada', 'Produto Químico sem FISPQ / Rotulagem', 'Material Instável / Peso Excessivo', 'Falta de Dispositivo de Içamento Certificado'],
    'Meio Ambiente': ['Piso Escorregadio / Óleo ou Água', 'Iluminação Inadequada / Lâmpada Queimada', 'Ruído Excessivo / Área Ruidosa', 'Calor / Frio Extremo', 'Ventilação Insuficiente / Poeiras', 'Chuva / Piso Molhado Externo'],
    'Gestão / Organização': ['Falta de Planejamento da Atividade', 'Falha de Comunicação entre Turnos', 'Fiscalização / Auditoria Insuficiente', 'Pressão por Produtividade', 'Demora no Fornecimento de Recursos EHS']
  };

  window.SST = {
    SITUACAO, formatSituacao, topSituacoes, CAUSE_SUGGESTIONS,
    RISK, RISK_LABEL, isCanceled, CANCEL_REASONS, extractCancelReason, calculateRiskMatrix, riskFromString, effectiveLevel, effectiveScore, isAlertActive, countActiveAlerts,
    today, nowTime, fmtDate, fmtTime, parseBR, isValidBR, addDays, dayDiff, calculateDeadlineInfo, checkRecurrence,
    sortByDateAsc, sortByIdDesc, dateTimeMillis, EFICACIA_UI, normEficacia, resolveStatus, isFinal,
    CSV_COLUMNS, buildCsv, buildCsvRow, sanitizeCsv, safeDeviceName, uniqueId, csvFileName, stamp, deadlineGroups,
    CAUSE_CATEGORIES_6M: ['Mão de Obra / Fator Humano', 'Método / Procedimentos', 'Máquinas / Equipamentos', 'Material / EPI / Ferramentas', 'Meio Ambiente', 'Gestão / Organização']
  };
})();
