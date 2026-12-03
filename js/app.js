/* Foco na Prevenção — versão Web (PWA). Porta das telas do app Android (Jetpack Compose). */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VERSION = 'Web 1.0';

  // ===== Opções (idênticas ao MainFormScreen.kt) =====
  const OPT = {
    clima: ['Área Interna (não se aplica)', 'Ensolarado', 'Nublado', 'Chuvoso', 'Calor Intenso', 'Frio', 'Umidade Alta', 'Vento Forte', 'Outro'],
    categoriaCausa: ['Mão de Obra (Pessoas/Comportamento)', 'Método (Procedimentos/Instrução)', 'Máquinas (Equipamentos/Ferramentas)', 'Material (Insumos/EPI/Peças)', 'Meio Ambiente (Local/Piso/Iluminação)', 'Medição / Gestão (Supervisão/Treinamento)'],
    causa: ['A Investigar', 'Desvio de Procedimento / Atalho', 'Procedimento Inexistente ou Inadequado', 'Falha ou Desgaste de Equipamento', 'Proteção de Máquina Ausente ou Danificada', 'EPI Ausente, Inadequado ou Mal Utilizado', 'Ferramenta ou Material Inadequado', 'Piso, Organização ou Limpeza Inadequados', 'Iluminação, Ruído ou Ventilação Inadequados', 'Falta de Treinamento / Orientação', 'Falha de Supervisão / Planejamento', 'Outros'],
    ocorrencia: ['Condição Abaixo do Padrão', 'Ato Abaixo do Padrão', 'Quase Acidente (Near Miss)', 'Incidente com Dano Material', 'Acidente com Primeiros Socorros', 'Acidente sem Afastamento (SAF)', 'Acidente com Afastamento (CAF)', 'Incidente Ambiental'],
    classificacao: ['Desvio - Requer Ação Corretiva', 'Abordagem Positiva', 'Oportunidade de Melhoria', 'Recusa de Tarefa', 'Situação de Emergência'],
    tipoRisco: ['Biológico', 'Químico', 'Físico'],
    nivel: ['Baixo', 'Médio', 'Alto'],
    prioridade: ['Baixa', 'Média', 'Alta (crítico)'],
    statusForm: ['Pendente', 'Em Andamento', 'Resolvida'],
    statusCapa: ['Pendente', 'Em Tratativa', 'Concluído', 'Eficaz'],
    depts: ['Manutenção Industrial', 'Linha de Produção 01', 'Logística e Expedição', 'Controle de Qualidade', 'SESMT / Segurança', 'Almoxarifado Central', 'Engenharia de Processos', 'Operações Especiais', 'Recursos Humanos', 'Facilities & Utilidades'],
    probLabels: { 1: '1 - Baixa (Rara)', 2: '2 - Média (Possível)', 3: '3 - Alta (Provável)', 4: '4 - Muito Alta (Frequente)' },
    sevLabels: { 1: '1 - Leve (Sem afastamento)', 2: '2 - Moderada (Primeiros socorros)', 3: '3 - Grave (Com afastamento)', 4: '4 - Crítica (Invalidez / Fatal)' }
  };

  const defaultForm = () => ({
    data: SST.today(), hora: SST.nowTime(), registro: '', nomeColaborador: '', setor: '', relatoDetalhes: '', local: '', acaoTomada: '',
    clima: 'Área Interna (não se aplica)', causa: 'A Investigar', risco: 'Médio (Amarelo)', ocorrencia: 'Quase Acidente (Near Miss)', classificacao: 'Desvio - Requer Ação Corretiva',
    isEmployeeFound: null, isSavedAndSynced: false, lastSyncMessage: '', fotos: [],
    perigo: '', probabilidade: 2, severidade: 2, prioridade: 'Prioridade normal', acaoPreventiva: '', setorResponsavel: '', responsavelAcao: '', prazoAcao: '',
    categoriaCausa: 'Mão de Obra / Fator Humano', causaSecundaria: '', tipoRiscoAmbiental: 'Físico', statusAcao: 'Pendente', nivelRisco: 'Médio',
    isRiskRecurrent: false, recurrenceReason: '', situacaoCategoria: '', situacaoItem: '', showSituacaoError: false
  });

  const S = {
    tab: 0, occ: [], emp: [], form: defaultForm(),
    empForm: { registro: '', nome: '', setor: '', found: null, search: '' },
    email: 'seguranca@empresa.com', device: '', dashMode: 1,
    pbi: { period: 'Todos', risk: null, sector: null }, alertFilter: 'Todos', wfSub: 0, wfFilter: 'Todos',
    whys: {}, avisos: { prazo: true, export: true, lastExport: 0, lastReminder: 0, lastCheckDay: '' }, installPrompt: null
  };

  // ===== Utilidades =====
  let snackT;
  function snack(msg) { const el = $('#snack'); el.textContent = msg; el.classList.add('show'); clearTimeout(snackT); snackT = setTimeout(() => el.classList.remove('show'), 3800); }
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } };

  function field({ id, label, value, type, placeholder, lead, trail, multiline, rows, readonly, err, attrs }) {
    const ctl = multiline
      ? `<textarea id="${id}" rows="${rows || 4}" placeholder="${esc(placeholder || '')}" ${attrs || ''}>${esc(value)}</textarea>`
      : `<input id="${id}" type="${type || 'text'}" value="${esc(value)}" placeholder="${esc(placeholder || '')}" ${readonly ? 'readonly' : ''} ${attrs || ''}>`;
    return `<div class="field ${err ? 'err' : ''}" data-f="${id}"><label for="${id}">${esc(label)}</label>${lead ? `<span class="lead">${ic(lead)}</span>` : ''}${ctl}${trail ? `<span class="trail">${trail}</span>` : ''}</div>`;
  }
  function dropdown({ id, label, value, options, lead, map, placeholder, err, help, disabled }) {
    const opts = options.includes(value) || map || (placeholder && !value) ? options : [value, ...options];
    const ph = placeholder ? `<option value="" ${value ? '' : 'selected'} disabled>${esc(placeholder)}</option>` : '';
    return `<div class="field ${err ? 'err' : ''}" data-f="${id}"><label for="${id}">${esc(label)}</label>${lead ? `<span class="lead">${ic(lead)}</span>` : ''}<select id="${id}" ${disabled ? 'disabled' : ''}>${ph}${opts.map((o) => `<option value="${esc(map ? map[o] || o : o)}" ${(map ? map[o] || o : o) === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select><span class="chev">${ic('expand_more')}</span>${help ? `<div class="tiny" style="color:var(--error,#B3261E);margin:4px 0 0 14px">${esc(help)}</div>` : ''}</div>`;
  }
  function dropdownOld({ id, label, value, options, lead, map }) {
    const opts = options.includes(value) || map ? options : [value, ...options];
    return `<div class="field" data-f="${id}"><label for="${id}">${esc(label)}</label>${lead ? `<span class="lead">${ic(lead)}</span>` : ''}<select id="${id}">${opts.map((o) => `<option value="${esc(map ? map[o] || o : o)}" ${(map ? map[o] || o : o) === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select><span class="chev">${ic('expand_more')}</span></div>`;
  }
  const riskStyle = (lv) => `background:${lv.bg};border-color:${lv.color};color:${lv.text}`;

  // ===== Diálogos =====
  function dialog({ title, icon, iconColor, body, actions, sheet, dismissable = true, onMount, cls, onClose }) {
    const scrim = document.createElement('div');
    scrim.className = 'scrim' + (sheet ? ' sheet' : '');
    scrim.innerHTML = `<div class="dlg ${cls || ''}" role="dialog" aria-modal="true">${sheet ? '<div class="handle"></div>' : ''}${title ? `<div class="dh">${icon ? `<span style="color:${iconColor || 'var(--primary)'}">${ic(icon)}</span>` : ''}<span>${title}</span></div>` : ''}<div class="db">${body || ''}</div>${actions ? `<div class="df ${actions.col ? 'col' : ''}"></div>` : ''}</div>`;
    const close = () => { if (!scrim.isConnected) return; scrim.remove(); if (onClose) onClose(); };
    if (actions) {
      const df = $('.df', scrim);
      (actions.list || actions).forEach((a) => {
        const b = document.createElement('button');
        b.className = 'btn ' + (a.cls || 'text'); b.innerHTML = (a.icon ? ic(a.icon, 's18') : '') + esc(a.label);
        if (a.id) b.id = a.id;
        b.onclick = async () => { const r = a.onClick ? await a.onClick(close, scrim) : undefined; if (r !== false && !a.keep) close(); };
        df.appendChild(b);
      });
    }
    if (dismissable) scrim.addEventListener('click', (e) => { if (e.target === scrim) close(); });
    document.body.appendChild(scrim);
    if (onMount) onMount(scrim, close);
    return { el: scrim, close };
  }
  const confirmDlg = (title, text, okLabel, onOk, cancelLabel, okCls) => dialog({ title, body: `<div>${esc(text)}</div>`, actions: [{ label: cancelLabel || 'Cancelar' }, { label: okLabel, cls: okCls || 'text', onClick: onOk }] });

  // Arquivos gerados (equivalente ao seletor "Abrir / Compartilhar" do Android)
  function deliverFile(blob, name, title, kind, onClose) {
    const url = URL.createObjectURL(blob);
    const file = new File([blob], name, { type: blob.type });
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    const download = () => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
    const acts = [{ label: 'Fechar' }];
    if (kind === 'pdf') acts.push({ label: 'Abrir', cls: 'outline', icon: 'description', keep: true, onClick: () => { window.open(url, '_blank'); } });
    if (canShare) acts.push({ label: 'Compartilhar', cls: 'outline', icon: 'share', keep: true, onClick: async () => { try { await navigator.share({ files: [file], title: name }); } catch (e) { /* cancelado */ } } });
    acts.push({ label: 'Baixar de novo', cls: '', icon: 'download', keep: true, onClick: download });
    download();
    dialog({ title, icon: kind === 'pdf' ? 'picture_as_pdf' : kind === 'csv' ? 'table_chart' : 'storage', body: `<div class="quote"><b>✓ Arquivo salvo em Downloads</b>${esc(name)}</div><div class="small muted">No computador, aperte Ctrl+J para abrir a pasta de downloads${kind === 'csv' ? ' e abra a planilha no Excel ou no Google Planilhas' : ''}. Se o navegador pedir, permita o download. Você também pode compartilhar direto para e-mail, WhatsApp, OneDrive ou Google Drive.</div>`, actions: acts, onClose });
  }

  // ===== Dados =====
  async function reload() { S.occ = await DB.allOccurrences(); S.emp = await DB.allEmployees(); }
  async function refresh() { await reload(); render(); }
  function markExported() { S.avisos.lastExport = Date.now(); lsSet('avisos', S.avisos); }

  // ===== Fotos =====
  function compressImage(file, maxW = 1280, maxH = 960, q = 0.8) {
    return new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          const r = Math.min(1, maxW / img.width, maxH / img.height);
          const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', q));
        };
        img.onerror = () => res(null);
        img.src = fr.result;
      };
      fr.onerror = () => res(null);
      fr.readAsDataURL(file);
    });
  }
  function pickPhotos({ camera, multiple }) {
    return new Promise((res) => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      if (camera) inp.setAttribute('capture', 'environment');
      if (multiple) inp.multiple = true;
      inp.onchange = async () => { const out = []; for (const f of inp.files) { const d = await compressImage(f); if (d) out.push(d); } res(out); };
      inp.click();
    });
  }
  const dataUrlToFile = (d, name) => { const [h, b] = d.split(','); const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new File([u], name, { type: h.match(/:(.*?);/)[1] }); };

  // ===== Voz (Web Speech API) =====
  let recog = null;
  function dictate(onText, btn) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { snack('Reconhecimento de voz não disponível neste aparelho.'); return; }
    if (recog) { try { recog.stop(); } catch (e) { /* */ } recog = null; return; }
    recog = new SR(); recog.lang = 'pt-BR'; recog.interimResults = false; recog.maxAlternatives = 1;
    if (btn) btn.classList.add('listen');
    snack('🎙 Ouvindo... fale agora');
    recog.onresult = (e) => { const t = (e.results[0][0].transcript || '').trim(); if (t) { onText(t); snack('Áudio convertido em texto com sucesso!'); } };
    recog.onerror = (e) => { snack(e.error === 'not-allowed' ? 'Permissão de microfone necessária para ditar.' : 'Não foi possível reconhecer a voz. Tente novamente.'); };
    recog.onend = () => { if (btn) btn.classList.remove('listen'); recog = null; };
    try { recog.start(); } catch (e) { recog = null; if (btn) btn.classList.remove('listen'); }
  }

  // ===== Layout =====
  function renderShell() {
    $('#app').innerHTML = `
      <header class="topbar">
        <div class="brand"><img src="img/logo.jpg" alt="Logo Foco na Prevenção"><div style="min-width:0"><div class="t1">Foco na Prevenção</div><div class="t2">Registro de Ocorrências SST</div></div></div>
        <button class="iconbtn" id="tb-cloud" title="Enviar planilha para o OneDrive">${ic('cloud_upload')}</button>
        <button class="iconbtn" id="tb-backup" title="Backup Geral e Otimização">${ic('cleaning_services')}</button>
        <button class="iconbtn" id="tb-set" title="Configurações">${ic('settings')}</button>
      </header>
      <main id="view"></main>
      <button class="fab hidden" id="fab">${ic('add')}Novo Relato</button>
      <nav class="nav" id="nav"></nav>`;
    $('#tb-backup').onclick = openBackupDialog;
    $('#tb-cloud').onclick = sendToOneDrive;
    $('#tb-set').onclick = openSettingsMenu; $('#fab').onclick = () => selectTab(0);
  }
  function renderNav() {
    const n = SST.countActiveAlerts(S.occ);
    const items = [['edit_note', 'Registro'], ['assessment', 'Painel KPIs'], ['notification_important', 'Alertas'], ['account_tree', 'Matriz de Ações'], ['show_chart', 'Fluxo CAPA'], ['badge', 'Funcionários']];
    $('#nav').innerHTML = items.map(([i, l], k) => `<button data-tab="${k}" class="${S.tab === k ? 'on' : ''} ${k === 2 ? 'alert' : ''}"><span class="pillbg">${ic(i)}${k === 2 && n > 0 ? `<span class="badge">${n}</span>` : ''}</span>${l}</button>`).join('');
    $$('#nav button').forEach((b) => (b.onclick = () => selectTab(+b.dataset.tab)));
    $('#fab').classList.toggle('hidden', S.tab === 0);
  }
  function selectTab(i) { S.tab = i; render(); $('#view').scrollTop = 0; }
  function render() {
    renderNav();
    const v = $('#view');
    [renderForm, renderDashboard, renderAlerts, renderMatrixTab, renderWorkflow, renderEmployees][S.tab](v);
  }

  // ======================================================================
  // ABA 0 — REGISTRO
  // ======================================================================
  function renderForm(v) {
    const f = S.form;
    const ra = SST.calculateRiskMatrix(f.probabilidade, f.severidade);
    const micBtn = (t) => `<button class="iconbtn dark" data-mic="${t}" title="Ditar" style="color:var(--primary)">${ic('mic')}</button>`;
    v.innerHTML = `<div class="page">
      <div class="banner"><img src="img/banner.jpg" alt=""><div class="ov"></div><div class="bt"><img src="img/logo.jpg" alt=""><div><div style="font-size:18px;font-weight:700">Foco na Prevenção</div><div class="small" style="opacity:.9">Relato de Ocorrências SST — Protegendo a Equipe</div></div></div></div>
      <div class="row" style="justify-content:flex-end;margin:-8px 0"><button class="btn text" id="btn-exemplo">${ic('description', 's18')}Preencher Exemplo</button></div>

      <section class="card"><h3>Data e Hora</h3>
        <div class="row">
          <div class="grow">${field({ id: 'f-data', label: 'Selecione a Data', value: f.data, lead: 'calendar_today', readonly: true })}</div>
          <div class="grow">${field({ id: 'f-hora', label: 'Hora', value: f.hora, lead: 'access_time', readonly: true })}</div>
        </div>
        <input type="date" id="pick-date" class="hidden"><input type="time" id="pick-time" class="hidden">
      </section>

      <section class="card">
        <div class="row between"><h3>Identificação do Colaborador</h3><button class="btn text sm" id="btn-gerenciar">${ic('badge', 's16')}Gerenciar Cadastro</button></div>
        ${field({ id: 'f-registro', label: 'Registro (Matrícula / ID)', value: f.registro, placeholder: 'Ex: 1001, 1002', lead: 'badge', trail: `<span id="reg-ok" class="${f.isEmployeeFound ? '' : 'hidden'}" style="color:var(--primary);padding:8px;display:inline-block">${ic('check_circle')}</span>`, attrs: 'inputmode="numeric" autocomplete="off"' })}
        <div id="emp-msg"></div>
        ${field({ id: 'f-nomeColaborador', label: 'Nome do Colaborador', value: f.nomeColaborador, lead: 'person' })}
        ${field({ id: 'f-setor', label: 'Setor', value: f.setor, lead: 'business' })}
      </section>

      <div id="recurrence"></div>

      <section class="card"><h3>1. Identificação do Perigo e Tipologia</h3>
        <div id="situacao-box">${situacaoFields()}</div>
        <div class="row between"><span class="bold">Perigo Identificado (Fonte / Situação)</span><button class="btn text sm" data-mic="perigo">${ic('mic', 's16')}Ditar Perigo</button></div>
        ${field({ id: 'f-perigo', label: 'Perigo Identificado', value: f.perigo, placeholder: 'Ex: Piso escorregadio por vazamento de óleo, fio desencapado...', lead: 'report_problem', trail: micBtn('perigo'), multiline: true, rows: 2 })}
        ${dropdown({ id: 'f-ocorrencia', label: 'Tipo de Ocorrência', value: f.ocorrencia, options: OPT.ocorrencia, lead: 'category' })}
        ${dropdown({ id: 'f-classificacao', label: 'Classificação do Relato', value: f.classificacao, options: OPT.classificacao, lead: 'info' })}
        ${dropdown({ id: 'f-clima', label: 'Condição Climática', value: f.clima, options: OPT.clima, lead: 'cloud_done' })}
      </section>

      <section class="card"><h3>2. Avaliação de Risco (Matriz P × S)</h3>
        <div><div class="row between small"><span class="bold">Probabilidade (P):</span><span class="muted" id="p-label">${OPT.probLabels[f.probabilidade]}</span></div>
          <div class="seg" id="seg-p" style="margin-top:6px">${[1, 2, 3, 4].map((n) => `<button data-v="${n}" class="${f.probabilidade === n ? 'on' : ''}">P${n}</button>`).join('')}</div></div>
        <div><div class="row between small"><span class="bold">Severidade (S):</span><span class="muted" id="s-label">${OPT.sevLabels[f.severidade]}</span></div>
          <div class="seg secondary" id="seg-s" style="margin-top:6px">${[1, 2, 3, 4].map((n) => `<button data-v="${n}" class="${f.severidade === n ? 'on' : ''}">S${n}</button>`).join('')}</div></div>
        <div id="risk-panel">${riskPanel(ra, f)}</div>
      </section>

      <section class="card"><h3>3. Análise de Causa Raiz (6M)</h3>
        ${dropdown({ id: 'f-categoriaCausa', label: 'Categoria Causal (6M)', value: f.categoriaCausa, options: OPT.categoriaCausa, lead: 'account_tree' })}
        ${dropdown({ id: 'f-causa', label: 'Causa Principal Identificada', value: f.causa, options: OPT.causa, lead: 'psychology' })}
        ${field({ id: 'f-causaSecundaria', label: 'Causa Secundária / Fator Contribuinte (Opcional)', value: f.causaSecundaria, placeholder: 'Ex: Falta de sinalização no local, pressa na execução', lead: 'lightbulb' })}
      </section>

      <section class="card"><h3>4. Circunstâncias e Evidências</h3>
        ${field({ id: 'f-local', label: 'Local Específico', value: f.local, placeholder: 'Ex: Galpão B, Linha 3, Próximo à Prensa', lead: 'location_on' })}
        <div class="row between"><span class="bold">Detalhes da Ocorrência</span><button class="btn sm" data-mic="relato">${ic('mic', 's16')}Ditar por Voz</button></div>
        ${field({ id: 'f-relatoDetalhes', label: 'Detalhe a ocorrência do Relato', value: f.relatoDetalhes, placeholder: "Descreva com detalhes o que aconteceu (ou use o botão 'Ditar por Voz')...", trail: micBtn('relato'), multiline: true, rows: 5 })}
      </section>

      <section class="card"><h3>5. Plano de Ação, Responsável e SLA</h3>
        <div class="row between"><span class="bold">Ação Imediata (Contenção)</span><button class="btn text sm" data-mic="acao" style="color:var(--secondary)">${ic('mic', 's16')}Ditar Ação</button></div>
        ${field({ id: 'f-acaoTomada', label: 'Ação Imediata Adotada', value: f.acaoTomada, placeholder: 'Ação rápida executada no momento para isolar o perigo...', trail: micBtn('acao'), multiline: true, rows: 3 })}
        <div class="row between"><span class="bold">Ação Preventiva Definitiva</span><button class="btn text sm" data-mic="acaoPreventiva">${ic('mic', 's16')}Ditar</button></div>
        ${field({ id: 'f-acaoPreventiva', label: 'Ação Preventiva Definitiva', value: f.acaoPreventiva, placeholder: 'Solução definitiva de engenharia, processo ou treinamento...', trail: micBtn('acaoPreventiva'), multiline: true, rows: 3 })}
        <div class="row"><div class="grow">${field({ id: 'f-responsavelAcao', label: 'Responsável', value: f.responsavelAcao, placeholder: 'Nome / Função', lead: 'person' })}</div>
          <div class="grow">${field({ id: 'f-setorResponsavel', label: 'Setor Responsável', value: f.setorResponsavel, placeholder: 'Ex: Manutenção', lead: 'business' })}</div></div>
        <div class="row"><div class="grow">${field({ id: 'f-prazoAcao', label: 'Prazo / Data Limite', value: f.prazoAcao, placeholder: 'DD/MM/AAAA', lead: 'schedule', attrs: 'inputmode="numeric" maxlength="10"' })}</div>
          <div class="grow"><div class="tiny bold" style="color:var(--outline)">SLA Rápido:</div><div class="row" style="gap:4px;margin-top:4px"><button class="btn outline sm grow" data-sla="1">+24h</button><button class="btn outline sm grow" data-sla="7">+7d</button></div></div></div>
      </section>

      <section class="card"><h3>Anexo de Foto (Evidência / Local da Ocorrência)</h3>
        <div class="photos" id="photos"></div>
        <button class="photobtn" id="btn-cam">${ic('photo_camera')}Tirar Foto com a Câmera</button>
        <button class="photobtn alt" id="btn-gal">${ic('photo_library')}Escolher Foto da Galeria</button>
      </section>

      <button class="btn big" id="btn-save">${ic('save')}<span id="save-txt">${f.isSavedAndSynced ? '✓ Salvo no Banco Local' : 'Salvar dados'}</span></button>
      <div id="saved-card"></div>
      <button class="btn big sec" id="btn-email">${ic('send')}Enviar por E-mail</button>
      <div class="row"><button class="btn outline red grow" id="btn-clear">${ic('cleaning_services', 's18')}Limpar Campos</button><button class="btn outline grow" id="btn-exit">${ic('exit_to_app', 's18')}Fechar</button></div>
    </div>`;
    bindForm(v);
    updateEmpMsg(); updateRecurrence(); updatePhotos(); updateSaved();
  }

  function situacaoFields() {
    const f = S.form, err = f.showSituacaoError;
    return dropdown({ id: 'f-situacaoCategoria', label: 'Categoria da Situação', value: f.situacaoCategoria, options: Object.keys(SST.SITUACAO), lead: 'category', placeholder: 'Selecione', err: err && !f.situacaoCategoria })
      + dropdown({ id: 'f-situacaoItem', label: 'Situação Encontrada', value: f.situacaoItem, options: SST.SITUACAO[f.situacaoCategoria] || [], lead: 'task_alt', placeholder: 'Selecione', err, help: err ? 'Selecione a situação encontrada' : '', disabled: !f.situacaoCategoria });
  }
  function bindSituacao() {
    $('#f-situacaoCategoria').onchange = (e) => {
      const c = e.target.value, f = S.form;
      setForm({ situacaoCategoria: c, situacaoItem: c !== f.situacaoCategoria ? '' : f.situacaoItem, classificacao: c === 'Aspectos Positivos' ? 'Abordagem Positiva' : f.classificacao, showSituacaoError: false, isSavedAndSynced: false });
      $('#situacao-box').innerHTML = situacaoFields(); bindSituacao(); $('#f-classificacao').value = S.form.classificacao;
    };
    $('#f-situacaoItem').onchange = (e) => { setForm({ situacaoItem: e.target.value, showSituacaoError: false, isSavedAndSynced: false }); $('#situacao-box').innerHTML = situacaoFields(); bindSituacao(); };
  }
  function riskPanel(ra, f) {
    const lv = ra.level, high = lv === SST.RISK.CRITICAL || lv === SST.RISK.HIGH;
    return `<div class="riskbox" style="${riskStyle(lv)}">
      <div class="row between"><span class="bold">${lv.emoji} Classificação: ${lv.fullLabel}</span><span class="pill" style="background:${lv.color};color:#fff">Score ${ra.score}</span></div>
      <div class="small">Matriz P×S: Probabilidade ${f.probabilidade} (P) × Severidade ${f.severidade} (S) = ${ra.score} pontos</div>
      <div class="small bold">Diretriz de Ação: ${ra.priority}</div>
      ${high ? '<div class="small bold" style="color:#B91C1C;margin-top:4px">⚠️ Risco Elevado detectado: Esta ocorrência entrará na Central de Alertas e no Painel Gerencial SST após o salvamento.</div>' : ''}
    </div>`;
  }

  function setForm(patch, rerenderPart) {
    Object.assign(S.form, patch);
    lsSet('draft', { ...S.form, fotos: [] });
    if (rerenderPart) rerenderPart();
  }
  function syncFormInputs() {
    $$('#view [id^="f-"]').forEach((el) => {
      const k = el.id.slice(2); if (!(k in S.form)) return;
      if (document.activeElement === el) return;
      if (el.value !== String(S.form[k])) el.value = S.form[k];
    });
  }
  function updateRisk() {
    const f = S.form, ra = SST.calculateRiskMatrix(f.probabilidade, f.severidade);
    $('#risk-panel').innerHTML = riskPanel(ra, f);
    $$('#seg-p button').forEach((b) => b.classList.toggle('on', +b.dataset.v === f.probabilidade));
    $$('#seg-s button').forEach((b) => b.classList.toggle('on', +b.dataset.v === f.severidade));
    $('#p-label').textContent = OPT.probLabels[f.probabilidade]; $('#s-label').textContent = OPT.sevLabels[f.severidade];
    syncFormInputs();
  }
  function checkRecurrence() {
    const r = SST.checkRecurrence({ ...S.form, id: -1 }, S.occ);
    S.form.isRiskRecurrent = r.isRecurring; S.form.recurrenceReason = r.reason; updateRecurrence();
  }
  function updateRecurrence() {
    const el = $('#recurrence'); if (!el) return;
    el.innerHTML = S.form.isRiskRecurrent ? `<div class="card" style="background:#FEF3C7;border:1.5px solid #D97706;flex-direction:row;align-items:center;padding:14px"><span style="color:#D97706">${ic('warning', 's32')}</span><div><div class="bold" style="color:#92400E">⚠️ ATENÇÃO: PERIGO / LOCAL REINCIDENTE</div><div class="small" style="color:#78350F">${esc(S.form.recurrenceReason || 'Já constam registros anteriores similares neste mesmo setor/local.')}</div></div></div>` : '';
  }
  function updateEmpMsg() {
    const el = $('#emp-msg'); if (!el) return; const f = S.form;
    $('#reg-ok').classList.toggle('hidden', !f.isEmployeeFound);
    if (f.isEmployeeFound === true) el.innerHTML = '<div class="ok">✓ Colaborador localizado no banco de dados! Dados preenchidos.</div>';
    else if (f.isEmployeeFound === false) el.innerHTML = `<div class="info">ℹ Matrícula não encontrada. Preencha o nome e setor abaixo.</div>${f.nomeColaborador.trim() ? `<button class="btn outline sm" id="btn-cad-emp" style="margin-top:6px">${ic('save', 's16')}Cadastrar '${esc(f.nomeColaborador)}' no Banco de Dados</button>` : ''}`;
    else el.innerHTML = '';
    const b = $('#btn-cad-emp'); if (b) b.onclick = saveEmployeeFromForm;
  }
  function updatePhotos() {
    const el = $('#photos'); if (!el) return;
    el.innerHTML = S.form.fotos.map((p, i) => `<div class="ph"><img src="${p}" alt="Foto Anexada ${i + 1}"><button data-rm="${i}" title="Remover Foto">${ic('close', 's18')}</button></div>`).join('');
    $$('[data-rm]', el).forEach((b) => (b.onclick = () => { S.form.fotos.splice(+b.dataset.rm, 1); S.form.isSavedAndSynced = false; updatePhotos(); updateSaved(); }));
    $('#btn-cam').innerHTML = `${ic('photo_camera')}${S.form.fotos.length ? 'Tirar Mais uma Foto' : 'Tirar Foto com a Câmera'}`;
  }
  function updateSaved() {
    const t = $('#save-txt'); if (!t) return;
    t.textContent = S.form.isSavedAndSynced ? '✓ Salvo no Banco Local' : 'Salvar dados';
    $('#saved-card').innerHTML = S.form.isSavedAndSynced ? `<div class="card" style="background:var(--primary-c);flex-direction:row;align-items:center"><span style="color:var(--primary)">${ic('cloud_done', 's32')}</span><div><div class="bold" style="color:var(--primary)">Salvo com sucesso no Banco Local</div><div class="small">${esc(S.form.lastSyncMessage || 'A ocorrência foi salva no banco de dados local com sucesso.')}</div></div></div>` : '';
  }

  function maskDate(v) { const d = v.replace(/\D/g, '').slice(0, 8); return d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; }

  function bindForm(v) {
    const f = S.form;
    // Data e hora
    const pd = $('#pick-date'), pt = $('#pick-time');
    $('#f-data').onclick = () => { const d = SST.parseBR(f.data) || new Date(); pd.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; pd.showPicker ? pd.showPicker() : pd.click(); };
    pd.onchange = () => { if (!pd.value) return; const [y, m, d] = pd.value.split('-'); setForm({ data: `${d}/${m}/${y}` }); $('#f-data').value = f.data; };
    $('#f-hora').onclick = () => { pt.value = f.hora; pt.showPicker ? pt.showPicker() : pt.click(); };
    pt.onchange = () => { if (!pt.value) return; setForm({ hora: pt.value }); $('#f-hora').value = f.hora; };
    $('#btn-exemplo').onclick = preencherExemplo;
    $('#btn-gerenciar').onclick = () => selectTab(5);

    // Textos
    ['nomeColaborador', 'setor', 'perigo', 'causaSecundaria', 'local', 'relatoDetalhes', 'acaoTomada', 'acaoPreventiva', 'responsavelAcao', 'setorResponsavel'].forEach((k) => {
      const el = $('#f-' + k);
      el.oninput = () => { setForm({ [k]: el.value }); if (k === 'nomeColaborador') updateEmpMsg(); if (['perigo', 'local'].includes(k)) checkRecurrence(); };
    });
    const pz = $('#f-prazoAcao'); pz.oninput = () => { pz.value = maskDate(pz.value); setForm({ prazoAcao: pz.value }); };
    $$('[data-sla]').forEach((b) => (b.onclick = () => { setForm({ prazoAcao: SST.addDays(+b.dataset.sla) }); pz.value = f.prazoAcao; }));
    // Matrícula
    const reg = $('#f-registro');
    reg.oninput = async () => {
      const val = reg.value; setForm({ registro: val });
      const t = val.trim();
      if (!t) { setForm({ isEmployeeFound: null }); updateEmpMsg(); return; }
      const emp = S.emp.find((e) => e.registro === t);
      if (emp) { setForm({ nomeColaborador: emp.nome, setor: emp.setor, isEmployeeFound: true }); $('#f-nomeColaborador').value = emp.nome; $('#f-setor').value = emp.setor; checkRecurrence(); }
      else setForm({ isEmployeeFound: false });
      updateEmpMsg();
    };
    // Dropdowns
    bindSituacao();
    $('#f-ocorrencia').onchange = (e) => { setForm({ ocorrencia: e.target.value }); checkRecurrence(); };
    $('#f-classificacao').onchange = (e) => setForm({ classificacao: e.target.value });
    $('#f-clima').onchange = (e) => setForm({ clima: e.target.value });
    $('#f-categoriaCausa').onchange = (e) => setForm({ categoriaCausa: e.target.value });
    $('#f-causa').onchange = (e) => { setForm({ causa: e.target.value }); checkRecurrence(); };
    // Matriz
    $$('#seg-p button').forEach((b) => (b.onclick = () => { const a = SST.calculateRiskMatrix(+b.dataset.v, f.severidade); setForm({ probabilidade: +b.dataset.v, risco: a.riskLabel, prioridade: a.priority, isSavedAndSynced: false }, updateRisk); updateSaved(); checkRecurrence(); }));
    $$('#seg-s button').forEach((b) => (b.onclick = () => { const a = SST.calculateRiskMatrix(f.probabilidade, +b.dataset.v); setForm({ severidade: +b.dataset.v, risco: a.riskLabel, prioridade: a.priority, isSavedAndSynced: false }, updateRisk); updateSaved(); checkRecurrence(); }));
    // Voz
    const target = { perigo: 'perigo', relato: 'relatoDetalhes', acao: 'acaoTomada', acaoPreventiva: 'acaoPreventiva' };
    $$('[data-mic]', v).forEach((b) => (b.onclick = () => {
      const k = target[b.dataset.mic];
      dictate((t) => { const cur = S.form[k].trim(); setForm({ [k]: cur ? `${cur}. ${t}` : t }); $('#f-' + k).value = S.form[k]; if (k === 'perigo') checkRecurrence(); }, b);
    }));
    // Fotos
    $('#btn-cam').onclick = async () => { const p = await pickPhotos({ camera: true }); if (p.length) { S.form.fotos.push(...p); S.form.isSavedAndSynced = false; updatePhotos(); updateSaved(); } };
    $('#btn-gal').onclick = async () => { const p = await pickPhotos({ multiple: true }); if (p.length) { S.form.fotos.push(...p); S.form.isSavedAndSynced = false; updatePhotos(); updateSaved(); } };
    // Ações
    $('#btn-save').onclick = () => salvarDados();
    $('#btn-email').onclick = enviarOcorrencia;
    $('#btn-clear').onclick = () => confirmDlg('Confirmar Limpeza', 'Tem certeza de que deseja limpar todos os campos preenchidos no formulário?', 'Limpar', () => { S.form = defaultForm(); lsSet('draft', null); renderForm($('#view')); snack('Todos os campos foram limpos com sucesso.'); }, 'Cancelar');
    $('#btn-exit').onclick = () => confirmDlg('Fechar Aplicativo', 'Tem certeza de que deseja sair do aplicativo de Segurança do Trabalho?', 'Sair', () => { window.close(); setTimeout(() => snack('Para sair, feche esta aba ou o aplicativo instalado.'), 300); }, 'Continuar');
  }

  function preencherExemplo() {
    const e = [['1001', 'João Carlos Silva', 'Manutenção Industrial'], ['1002', 'Maria Eduarda Santos', 'Linha de Produção 01'], ['1003', 'Carlos Alberto Oliveira', 'Logística e Expedição']][Math.floor(Math.random() * 3)];
    const a = SST.calculateRiskMatrix(3, 3);
    Object.assign(S.form, {
      data: SST.today(), hora: SST.nowTime(), registro: e[0], nomeColaborador: e[1], setor: e[2], isEmployeeFound: true,
      local: 'Galpão A - Setor de Prensas', relatoDetalhes: 'Presenciada mancha de óleo hidráulico no corredor principal próximo às empilhadeiras. Risco iminente de escorregamento.',
      acaoTomada: 'Instalada sinalização de alerta zebrada, isolado o local e acionada equipe de limpeza industrial imediata.', clima: 'Área Interna (não se aplica)',
      causa: 'Falha ou Desgaste de Equipamento', risco: a.riskLabel, prioridade: a.priority, probabilidade: 3, severidade: 3,
      ocorrencia: 'Quase Acidente (Near Miss)', classificacao: 'Desvio - Requer Ação Corretiva', perigo: 'Vazamento de óleo sob pressão em piso industrial liso',
      acaoPreventiva: 'Revisão nas conexões hidráulicas e inspeção programada com checklist', setorResponsavel: 'Manutenção Mecânica',
      responsavelAcao: 'Eng. Roberto EHS', prazoAcao: SST.today(), situacaoCategoria: 'Infraestrutura e Instalações', situacaoItem: 'Perigo de escorregar, tropeçar ou cair', showSituacaoError: false, categoriaCausa: 'Máquinas (Equipamentos/Ferramentas)', causaSecundaria: 'Mão de Obra / Fator Humano', isSavedAndSynced: false
    });
    checkRecurrence(); renderForm($('#view'));
    snack('Formulário preenchido com dados de teste integrados SST!');
  }

  async function saveEmployeeFromForm() {
    const f = S.form, reg = f.registro.trim(), nome = f.nomeColaborador.trim();
    if (!reg || !nome) { snack('Informe o Registro/ID e Nome para salvar no banco.'); return; }
    await DB.saveEmployee({ registro: reg, nome, setor: f.setor.trim() || 'Geral' });
    await reload(); S.form.isEmployeeFound = true; updateEmpMsg();
    snack(`✓ Funcionário ${nome} (ID: ${reg}) cadastrado no banco de dados com sucesso!`);
  }

  async function salvarDados() {
    const c = S.form;
    if (!c.situacaoCategoria.trim() || !c.situacaoItem.trim()) {
      S.form.showSituacaoError = true; const b = $('#situacao-box');
      if (b) { b.innerHTML = situacaoFields(); bindSituacao(); b.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      return null;
    }
    if (!c.relatoDetalhes.trim() && !c.local.trim()) { snack('Por favor, preencha o local e o relato antes de salvar.'); return null; }
    if (c.prazoAcao.trim() && !SST.isValidBR(c.prazoAcao)) { snack('Prazo inválido: use o formato DD/MM/AAAA.'); return null; }
    const ra = SST.calculateRiskMatrix(c.probabilidade, c.severidade);
    const data = c.data || SST.today();
    const o = {
      id: 0, data, hora: c.hora || SST.nowTime(), registro: c.registro.trim(), nomeColaborador: c.nomeColaborador, setor: c.setor,
      relatoDetalhes: c.relatoDetalhes, local: c.local, acaoTomada: c.acaoTomada, clima: c.clima, causa: c.causa, risco: ra.riskLabel,
      ocorrencia: c.ocorrencia, classificacao: c.classificacao, fotos: [...c.fotos], timestamp: Date.now(),
      statusAcao: 'Pendente', responsavelAcao: c.responsavelAcao, prazoAcao: c.prazoAcao || data,
      perigo: c.perigo, probabilidade: c.probabilidade, severidade: c.severidade, prioridade: c.prioridade || ra.priority,
      acaoPreventiva: c.acaoPreventiva, setorResponsavel: c.setorResponsavel || c.setor, dataAbertura: data, dataConclusao: '',
      responsavelValidacao: '', validacaoEhs: '', observacoesAcao: '', fotoDepois: null, descricaoSolucao: '', avaliacaoEficacia: 'Pendente',
      categoriaCausa: c.categoriaCausa, causaSecundaria: c.causaSecundaria, tipoRiscoAmbiental: c.tipoRiscoAmbiental, aparelho: S.device,
      situacaoCategoria: c.situacaoCategoria, situacaoItem: c.situacaoItem
    };
    const id = await DB.saveOccurrence(o);
    if (o.registro && o.nomeColaborador.trim()) await DB.saveEmployee({ registro: o.registro, nome: o.nomeColaborador.trim(), setor: o.setor.trim() || 'Não informado' });
    await DB.setMeta('lastActiveDate', data);
    await reload();
    const lv = SST.effectiveLevel(o), high = lv === SST.RISK.CRITICAL || lv === SST.RISK.HIGH;
    const msg = `Relatório #${id} salvo!${high ? ` [⚠️ Alerta ${lv.shortLabel} ativo]` : ''} PDF e Planilha atualizados com sucesso.`;
    S.form.isSavedAndSynced = true; S.form.lastSyncMessage = msg; S.form.lastSavedId = id;
    updateSaved(); renderNav(); snack('✓ ' + msg);
    return o;
  }

  function emailBody(c) {
    return [
      '=== REGISTRO DE OCORRÊNCIA DE SEGURANÇA DO TRABALHO ===', '',
      `Data: ${c.data}`, `Hora: ${c.hora}`, `Registro (Matrícula): ${c.registro || 'N/A'}`, `Colaborador: ${c.nomeColaborador || 'Não informado'}`, `Setor: ${c.setor || 'Não informado'}`, '',
      `Local da Ocorrência: ${c.local || 'Não informado'}`, `Condição do Clima: ${c.clima}`, `Causa Provável: ${c.causa}`, `Grau de Risco: ${c.risco}`,
      `Tipo de Ocorrência: ${c.ocorrencia}`, `Classificação do Relato: ${c.classificacao}`, `Situação Encontrada: ${SST.formatSituacao(c.situacaoCategoria, c.situacaoItem) || 'Não informada'}`, '',
      '--- DETALHES DO RELATO ---', c.relatoDetalhes || 'Sem detalhes.', '', '--- AÇÃO TOMADA ---', c.acaoTomada || 'Nenhuma ação registrada.', '',
      '--- ANEXO DE FOTO ---', (c.fotos || []).length ? `Foto(s) anexada(s): ${c.fotos.length}` : 'Nenhuma foto anexada.', '',
      '[✓] Registro salvo localmente e pronto para auditoria.', 'Reportado via App Foco na Prevenção SST.'
    ].join('\n');
  }
  async function sendMail(subject, body, fotos) {
    const files = (fotos || []).map((p, i) => dataUrlToFile(p, `foto_${i + 1}.jpg`));
    if (files.length && navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.share({ files, title: subject, text: `Para: ${S.email}\n\n${body}` }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    location.href = `mailto:${encodeURIComponent(S.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
  async function enviarOcorrencia() {
    const c = S.form;
    if (!c.relatoDetalhes.trim() && !c.local.trim()) { snack('Por favor, preencha o local e o detalhe do relato antes de enviar.'); return; }
    if (!c.isSavedAndSynced) { const r = await salvarDados(); if (!r) return; }
    await sendMail(`[Relato SST] Ocorrência - ${c.local || 'Geral'} - ${c.data}`, emailBody(c), c.fotos);
    snack('Ocorrência salva e e-mail aberto!');
  }

  // ======================================================================
  // ABA 1 — PAINEL KPIs
  // ======================================================================
  function renderDashboard(v) {
    v.innerHTML = `<div class="page">
      <section class="card" style="background:#D3E8DC80;box-shadow:none">
        <div><div class="bold" style="font-size:18px;color:var(--primary)">Painel Gerencial SST</div><div class="small muted">Indicadores de Desempenho &amp; Gestão de Riscos</div></div>
      </section>
      <div id="dash-body"></div></div>`;
    renderResumo($('#dash-body'));
  }

  function renderResumo(el) {
    const L = S.occ.filter((o) => !SST.isCanceled(o)), tot = L.length, canc = S.occ.length - tot, c = (k) => L.filter((o) => SST.effectiveLevel(o).key === k).length;
    const cr = c('CRITICAL'), hi = c('HIGH'), me = c('MEDIUM'), lo = c('LOW'), crit = cr + hi;
    const done = L.filter((o) => SST.isFinal(o.statusAcao)).length, rate = tot ? Math.floor(done * 100 / tot) : 100;
    const tops = SST.topSituacoes(L, 5), withSit = L.filter((o) => (o.situacaoItem || '').trim()).length;
    const group = (fn) => Object.entries(L.reduce((a, o) => { const k = fn(o); a[k] = (a[k] || []).concat(o); return a; }, {})).sort((a, b) => b[1].length - a[1].length);
    const sites = group((o) => o.local || 'Área Não Especificada'), causes = group((o) => o.causa || 'Outros');
    const bar = (label, n, color) => `<div><div class="row between small"><span>${label}</span><span class="bold">${n} (${tot ? Math.floor(n * 100 / tot) : 0}%)</span></div><div class="bar"><i style="width:${tot ? n * 100 / tot : 0}%;background:${color}"></i></div></div>`;
    el.innerHTML = `<div style="display:flex;flex-direction:column;gap:16px">
      <div class="bold" style="color:var(--primary)">1. Indicadores Chave de Desempenho (KPIs)</div>
      <div class="grid4">
        ${kpi('Total Ocorrências', tot, `Total: ${tot} (${canc} cancelados)`, 'var(--primary)')}${kpi('Alertas Críticos', crit, 'Alto / Crítico', 'var(--red)')}
        ${kpi('Médio Risco', me, 'Sob Monitoramento', '#B45309')}${kpi('Resolução CAPA', rate + '%', done + ' tratados', '#15803D')}
      </div>
      ${crit > 0 ? `<button class="card" id="go-alerts" style="background:var(--red-c);border:1px solid var(--red);flex-direction:row;align-items:center;text-align:left"><span style="color:var(--red)">${ic('warning', 's32')}</span><div><div class="bold" style="color:var(--red)">Atenção: ${crit} alerta(s) de risco alto/crítico requerem ação!</div><div class="small">Clique para abrir a Central de Alertas Críticos e atualizar o plano CAPA.</div></div></button>` : ''}
      <section class="card"><div class="row between"><h3>2. Ocorrências por Local / Site</h3><span class="small muted">${sites.length} locais mapeados</span></div>
        ${sites.length ? sites.map(([s, l]) => { const hc = l.some((o) => /crítico|alto/i.test(o.risco)); return `<div><div class="row between small"><span class="bold">${esc(s)} ${hc ? '<span class="pill" style="background:#FEE2E2;color:#B91C1C">Risco Alto</span>' : ''}</span><span class="bold">${l.length} (${Math.floor(l.length * 100 / tot)}%)</span></div><div class="bar"><i style="width:${l.length * 100 / tot}%;background:${hc ? 'var(--red)' : 'var(--primary)'}"></i></div></div>`; }).join('') : '<div class="small muted">Nenhum local com ocorrências registradas no momento.</div>'}
      </section>
      <section class="card"><h3>3. Distribuição por Nível de Risco</h3>
        ${bar('🔴 Crítico (Score 10-16 / Risco Imediato)', cr, '#EF4444')}${bar('🟠 Alto (Score 8-9 / Prioridade Alta)', hi, '#F97316')}${bar('🟡 Médio (Score 4-6 / Monitoramento)', me, '#F59E0B')}${bar('🟢 Baixo (Score 1-3 / Rotina)', lo, '#22C55E')}
      </section>
      <section class="card"><div class="row between"><h3>4. Causas Mais Frequentes</h3><button class="btn text sm" id="go-wf">Ver Metodologia</button></div>
        ${causes.length ? causes.slice(0, 8).map(([cz, l]) => `<div class="row between"><span class="small">${esc(cz)}</span><span class="pill" style="background:var(--primary-c);color:var(--primary)">${l.length} registro(s)</span></div>`).join('') : '<div class="small muted">Sem dados de causas registradas.</div>'}
      </section>
      <section class="card"><div class="row between"><h3>Top 5 Situações Encontradas</h3><span class="small muted">${withSit} classificado(s)</span></div>
        ${tops.length ? tops.map(([it, n]) => `<div class="row between"><span class="small">${esc(it)}</span><span class="pill" style="background:var(--primary-c);color:var(--primary)">${n} registro(s)</span></div>`).join('') : '<div class="small muted">Sem situações encontradas registradas.</div>'}
      </section>
      <section class="card" style="background:var(--secondary-c)"><h3 style="color:var(--on-secondary-c)">Ações Rápidas do Gestor SST</h3>
        <div class="row wrap"><button class="btn sec sm" data-x="pdf">${ic('picture_as_pdf', 's16')}PDF Executivo</button><button class="btn sm" data-x="csv">${ic('table_chart', 's16')}Planilha CSV</button><button class="btn sm" data-x="cloud" style="background:#0F6CBD">${ic('cloud_upload', 's16')}Enviar ao OneDrive</button>
          <button class="btn outline sm" data-x="new">${ic('add', 's16')}Novo Registro</button><button class="btn outline red sm" data-x="alerts">${ic('notification_important', 's16')}Alertas Críticos</button></div>
        <button class="btn outline sm" id="btn-demo">${ic('refresh', 's16')}Carregar Dados</button>
      </section></div>`;
    const ga = $('#go-alerts'); if (ga) ga.onclick = () => selectTab(2);
    $('#btn-demo').onclick = () => confirmDlg('Carregar Dados', 'Isto vai adicionar relatos de demonstração ao aplicativo. Continuar?', 'Adicionar', populateDemo, 'Cancelar');
    $('#go-wf').onclick = () => { S.wfSub = 0; selectTab(4); };
    bindExportButtons(el);
  }
  const kpi = (t, v, s, color) => `<div class="kpi" style="border-top:4px solid ${color}"><span class="small muted bold">${t}</span><span class="v" style="color:${color}">${v}</span><span class="tiny muted">${s}</span></div>`;
  function bindExportButtons(el) {
    $$('[data-x]', el).forEach((b) => (b.onclick = () => ({ csv: exportCsv, cloud: sendToOneDrive, pdf: exportPdfAll, new: () => selectTab(0), alerts: () => selectTab(2), wf: () => selectTab(3) })[b.dataset.x]()));
  }

  async function populateDemo() {
    const t = SST.today();
    const demo = [
      ['08:30', '1001', 'João Carlos Silva', 'Manutenção Industrial', 'Vazamento de fluido hidráulico pressurizado próximo à Prensa Hidráulica 04. Risco iminente de projeção e queda.', 'Galpão A - Prensas', 'Máquina desenergizada e bloqueada com cadeado LOTO. Área isolada com fita zebrada.', 'Área Interna (não se aplica)', 'Falha ou Desgaste de Equipamento', 'Crítico (Vermelho)', 'Condição Abaixo do Padrão', 'Desvio - Requer Ação Corretiva', 'Em Tratativa', 'Eng. Roberto EHS'],
      ['09:45', '1003', 'Carlos Alberto Oliveira', 'Logística e Expedição', 'Palete de matéria-prima instável empilhado acima da altura permitida de 2,20m na Rua 03 da Expedição.', 'Pátio Logístico - Rua 03', 'Rebaixamento imediato do palete com empilhadeira e readequação da amarração com filme stretch.', 'Nublado', 'Desvio de Procedimento / Atalho', 'Alto (Laranja)', 'Quase Acidente (Near Miss)', 'Desvio - Requer Ação Corretiva', 'Pendente', 'Sup. Cláudio Logística'],
      ['14:15', '1002', 'Maria Eduarda Santos', 'Linha de Produção 01', 'Operador flagrado realizando abastecimento sem o protetor auricular do tipo concha em zona de 88 dB.', 'Linha de Montagem 01', 'Orientação preventiva realizada no ato com entrega de novo EPI e reforço das regras de ouro.', 'Calor Intenso', 'EPI Ausente, Inadequado ou Mal Utilizado', 'Médio (Amarelo)', 'Ato Abaixo do Padrão', 'Desvio - Requer Ação Corretiva', 'Concluído', 'Téc. Juliana SESMT'],
      ['16:00', '1005', 'Pedro Henrique Lima', 'Almoxarifado Central', 'Lâmpada tubular fluorescente queimada sobre o corredor de pedestres, dificultando a visualização de degrau.', 'Almoxarifado - Acesso B', 'Abertura de ordem de serviço emergencial de manutenção e sinalização provisória do desnível.', 'Área Interna (não se aplica)', 'Iluminação, Ruído ou Ventilação Inadequados', 'Baixo (Verde)', 'Condição Abaixo do Padrão', 'Oportunidade de Melhoria', 'Eficaz', 'Equipe Facilities'],
      ['11:20', '1007', 'Luciana Martins', 'Facilities & Utilidades', 'Sensor de barreira ótica de segurança com alinhamento intermitente na Célula Robotizada 02.', 'Célula Robotizada 02', 'Célula parada imediatamente, recalibragem do sensor e validação pelo técnico de automação e segurança.', 'Área Interna (não se aplica)', 'Proteção de Máquina Ausente ou Danificada', 'Crítico (Vermelho)', 'Quase Acidente (Near Miss)', 'Situação de Emergência', 'Eficaz', 'Eng. Automação / EHS']
    ];
    const ps = { LOW: [1, 2], MEDIUM: [2, 2], HIGH: [3, 3], CRITICAL: [4, 4] };
    const sits = [['Produtos Químicos e Meio Ambiente', 'Vazamentos ou derramamentos'], ['Segurança Operacional', 'Queda de objetos'], ['Segurança Operacional', 'Uso incorreto / falta de EPI'], ['Ergonômicos', 'Iluminação natural ou artificial inadequada ou deficiente'], ['Segurança Operacional', 'Dispositivo de segurança com mau funcionamento']];
    for (const [di, d] of demo.entries()) {
      const [p, s] = ps[SST.riskFromString(d[9]).key], a = SST.calculateRiskMatrix(p, s);
      await DB.saveOccurrence({
        id: 0, data: t, hora: d[0], registro: d[1], nomeColaborador: d[2], setor: d[3], relatoDetalhes: d[4], local: d[5], acaoTomada: d[6], clima: d[7], causa: d[8],
        risco: d[9], ocorrencia: d[10], classificacao: d[11], statusAcao: d[12], responsavelAcao: d[13], prazoAcao: t, fotos: [], timestamp: Date.now(),
        perigo: '', probabilidade: p, severidade: s, prioridade: a.priority, acaoPreventiva: '', setorResponsavel: d[3], dataAbertura: t,
        dataConclusao: SST.isFinal(d[12]) ? t : '', responsavelValidacao: '', validacaoEhs: SST.isFinal(d[12]) ? 'Téc. Segurança' : '', observacoesAcao: '', fotoDepois: null,
        descricaoSolucao: SST.isFinal(d[12]) ? 'Ação executada e verificada em campo.' : '', avaliacaoEficacia: d[12] === 'Eficaz' ? 'Eficaz' : 'Pendente',
        categoriaCausa: 'Mão de Obra / Fator Humano', causaSecundaria: '', tipoRiscoAmbiental: 'Físico', aparelho: S.device,
        situacaoCategoria: sits[di][0], situacaoItem: sits[di][1]
      });
    }
    await refresh(); snack('✓ Conjunto de dados gerenciais carregado com sucesso!');
  }

  // ======================================================================
  // ABA 2 — CENTRAL DE ALERTAS
  // ======================================================================
  function renderAlerts(v) {
    const ALL = SST.sortByIdDesc(S.occ), L = ALL.filter((o) => !SST.isCanceled(o)), CAN = ALL.filter(SST.isCanceled), lvl = (o) => SST.effectiveLevel(o).key;
    const c = (k) => L.filter((o) => lvl(o) === k).length;
    const pend = (o) => !o.statusAcao || o.statusAcao.toLowerCase() === 'pendente';
    const late = (o) => SST.calculateDeadlineInfo(o.dataAbertura || o.data, o.prazoAcao, o.statusAcao).isAtrasado;
    const filters = {
      'Todos': () => true, '🔴 Críticos': (o) => lvl(o) === 'CRITICAL', '🟠 Altos': (o) => lvl(o) === 'HIGH', '🟡 Médios': (o) => lvl(o) === 'MEDIUM', '🟢 Baixos': (o) => lvl(o) === 'LOW',
      '⏳ Pendentes': pend, '⚙ Em Tratativa': (o) => (o.statusAcao || '').toLowerCase() === 'em tratativa', '✓ Concluídos': (o) => SST.isFinal(o.statusAcao), '🔴 Atrasados': late, 'Cancelados': null
    };
    if (!(S.alertFilter in filters)) S.alertFilter = 'Todos';
    const list = S.alertFilter === 'Cancelados' ? CAN : L.filter(filters[S.alertFilter]);
    const overdue = L.filter(late).length;
    const mini = (t, col) => `<div class="pill grow" style="justify-content:center;background:${col}1f;color:${col};padding:6px 4px">${t}</div>`;
    const g = SST.deadlineGroups(S.occ), gtxt = deadlineText(g);
    v.innerHTML = `<div class="page">
      <section class="card"><div class="row"><span style="color:var(--red)">${ic('notification_important', 's32')}</span><div><div class="bold" style="font-size:17px">Central de Alertas & Riscos SST</div><div class="small muted">Controle integrado de severidade, matriz P×S e prazos CAPA</div></div></div>
        <div class="row"><span class="pill" style="background:var(--surface-v,#E2E8E4);color:#191C1A">Total: ${L.length}</span></div>
        <div class="row">${mini('🔴 Crít: ' + c('CRITICAL'), '#EF4444')}${mini('🟠 Alto: ' + c('HIGH'), '#F97316')}${mini('🟡 Méd: ' + c('MEDIUM'), '#CA8A04')}${mini('🟢 Baixo: ' + c('LOW'), '#16A34A')}</div>
        <div class="row">${mini('Pend: ' + L.filter(pend).length, '#DC2626')}${mini('Trat: ' + L.filter(filters['⚙ Em Tratativa']).length, '#B45309')}${mini('Concl: ' + L.filter(filters['✓ Concluídos']).length, '#1B4D3E')}${mini('Atras: ' + overdue, overdue ? '#B91C1C' : '#40493F')}</div>
      </section>
      ${gtxt ? `<div class="card" style="background:#FEF3C7;border:1px solid #D97706;flex-direction:row;align-items:center"><span style="color:#B45309">${ic('schedule')}</span><div class="small"><b>Ações com prazo:</b> ${gtxt}</div></div>` : ''}
      <div class="chips">${Object.keys(filters).map((k) => `<button class="chip ${S.alertFilter === k ? 'on' : ''}" data-af="${k}">${k}</button>`).join('')}</div>
      <div id="alert-list" style="display:flex;flex-direction:column;gap:12px">${list.length ? list.map(alertCard).join('') : `<div class="empty">${ic('verified', 's48')}<div class="bold" style="margin-top:8px">${S.occ.length ? `Nenhuma ocorrência encontrada para o filtro '${S.alertFilter}'.` : 'Nenhuma ocorrência registrada no sistema.'}</div><div class="small">Utilize o formulário para registrar desvios e ocorrências com classificação de risco.</div><button class="btn" style="margin-top:12px" data-x="new">Novo Registro SST</button></div>`}</div></div>`;
    $$('[data-af]', v).forEach((b) => (b.onclick = () => { S.alertFilter = b.dataset.af; renderAlerts(v); }));
    bindExportButtons(v);
    $$('[data-capa]', v).forEach((b) => (b.onclick = () => openCapaDialog(S.occ.find((o) => o.id === +b.dataset.capa))));
    $$('[data-share]', v).forEach((b) => (b.onclick = () => shareAlert(S.occ.find((o) => o.id === +b.dataset.share))));
    $$('[data-pdf1]', v).forEach((b) => (b.onclick = () => exportSinglePdf(S.occ.find((o) => o.id === +b.dataset.pdf1))));
  }
  function statusStyle(st) {
    const s = (st || '').toLowerCase();
    if (s === 'concluído' || s === 'concluido') return ['#16A34A', 'Concluído'];
    if (s === 'eficaz') return ['#16A34A', 'Eficaz / Validado'];
    if (s === 'em tratativa') return ['#B45309', 'Em Tratativa'];
    if (s === 'aguardando validação') return ['#2563EB', 'Aguardando Validação'];
    if (s === 'cancelado') return ['#475569', 'CANCELADO'];
    return ['#DC2626', st || 'Pendente'];
  }
  function alertCard(o) {
    const lv = SST.effectiveLevel(o), sc = SST.effectiveScore(o), [col, txt] = statusStyle(o.statusAcao), cx = SST.isCanceled(o);
    const dl = SST.calculateDeadlineInfo(o.dataAbertura || o.data, o.prazoAcao, o.statusAcao);
    return `<article class="occ" style="border-left-color:${cx ? '#94A3B8' : lv.color}${cx ? ';opacity:.85' : ''}">
      <div class="row between wrap"><span class="pill" style="background:${lv.bg};color:${lv.text};border:1px solid ${lv.color}">${lv.emoji} ${lv.label.toUpperCase()} (Score ${sc} • P${o.probabilidade} × S${o.severidade})</span><span class="pill" style="background:${cx ? '#E2E8F0' : col + '22'};color:${col}">Status: ${esc(txt)}</span></div>
      <div class="bold">Ocorrência #${o.id} - ${esc(o.local || 'Local não informado')}</div>
      <div class="small muted">${esc(o.data)} às ${esc(o.hora)}${(o.fotos || []).length ? ` • 📷 ${o.fotos.length} foto(s)` : ''}</div>
      ${(o.situacaoItem || '').trim() ? `<div class="small" style="color:var(--primary)"><b>Situação:</b> ${esc(o.situacaoItem)}</div>` : ''}
      ${cx ? `<div class="small" style="color:#475569"><b>Motivo do cancelamento:</b> ${esc(SST.extractCancelReason(o))}</div>` : ''}
      ${o.perigo ? `<div class="small"><b>Perigo:</b> ${esc(o.perigo)}</div>` : ''}${o.causa ? `<div class="small"><b>Causa:</b> ${esc(o.causa)}</div>` : ''}
      <div class="quote"><b>Relato da Ocorrência:</b>${esc(o.relatoDetalhes || 'Sem relato informado.')}</div>
      <div class="quote" style="background:var(--ok-c)"><b style="color:#166534">Ação Imediata / Contenção Adotada:</b>${esc(o.acaoTomada || 'Nenhuma ação imediata registrada.')}</div>
      <div class="row between wrap small"><span>${ic('person', 's16')} ${o.responsavelAcao ? 'Resp: ' + esc(o.responsavelAcao) : 'Resp: Não atribuído'}</span><span style="color:${dl.isAtrasado ? '#B91C1C' : 'inherit'}">${ic('schedule', 's16')} ${o.prazoAcao ? 'Prazo: ' + esc(o.prazoAcao) : 'Sem prazo definido'} ${dl.isAtrasado ? `• ${dl.badge}` : ''}</span></div>
      <div class="row"><button class="btn sm grow" data-capa="${o.id}">${ic('edit', 's16')}Gerenciar CAPA</button><button class="btn outline red sm grow" data-share="${o.id}">${ic('send', 's16')}Disparar</button><button class="iconbtn dark" data-pdf1="${o.id}" title="PDF" style="color:var(--secondary)">${ic('picture_as_pdf')}</button></div>
    </article>`;
  }
  async function shareAlert(o) {
    const lv = SST.effectiveLevel(o), sc = SST.effectiveScore(o);
    let t = `🚨 *ALERTA DE SEGURANÇA (SST) — ${lv.label.toUpperCase()}* 🚨\n\n📍 *Local:* ${o.local}\n📅 *Data/Hora:* ${o.data} às ${o.hora}\n⚠️ *Classificação do Risco:* ${lv.fullLabel} (Score: ${sc} | P${o.probabilidade} × S${o.severidade})\n🔍 *Tipo de Evento:* ${o.ocorrencia}\n📋 Situação Encontrada: ${SST.formatSituacao(o.situacaoCategoria, o.situacaoItem) || 'Não informada'}\n`;
    if (o.perigo) t += `⚠️ *Perigo:* ${o.perigo}\n`;
    if (o.causa) t += `🔬 *Causa Raiz:* ${o.causa}\n`;
    t += `\n📝 *Relato:* ${o.relatoDetalhes}\n\n🛡️ *Ação Imediata:* ${o.acaoTomada}\n\n⚙️ *Status CAPA:* ${o.statusAcao || 'Pendente'}\n`;
    if (o.responsavelAcao) t += `👤 *Responsável:* ${o.responsavelAcao}\n`;
    if (o.prazoAcao) t += `⏱️ *Prazo:* ${o.prazoAcao}\n`;
    const subject = `[ALERTA SST] ${o.local} - ${o.data}`;
    if (navigator.share) { try { await navigator.share({ title: subject, text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    dialog({ title: 'Disparar Alerta SST', icon: 'send', body: `<textarea readonly style="width:100%;min-height:220px;border:1px solid var(--outline-v);border-radius:8px;padding:8px">${esc(t)}</textarea>`, actions: [
      { label: 'Fechar' },
      { label: 'Copiar', cls: 'outline', icon: 'content_copy', keep: true, onClick: async () => { try { await navigator.clipboard.writeText(t); snack('Texto copiado!'); } catch (e) { snack('Não foi possível copiar.'); } } },
      { label: 'WhatsApp', cls: '', onClick: () => { window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank'); } }
    ] });
  }

  // ===== Diálogo único CAPA (Gerenciamento de Ação SST) =====
  function openCapaDialog(o) {
    if (!o) return;
    const st = { status: o.statusAcao || 'Pendente', p: o.probabilidade || 2, s: o.severidade || 2, ef: SST.normEficacia(o.avaliacaoEficacia), fotoDepois: o.fotoDepois || null };
    const efMap = SST.EFICACIA_UI;
    const body = `
      <div class="small bold muted">Ocorrência #${o.id}: ${esc(o.local)}</div>
      <div id="capa-risk"></div>
      <div class="small bold">Probabilidade (P):</div><div class="seg" id="c-p">${[1, 2, 3, 4].map((n) => `<button data-v="${n}">P${n}</button>`).join('')}</div>
      <div class="small bold">Severidade (S):</div><div class="seg secondary" id="c-s">${[1, 2, 3, 4].map((n) => `<button data-v="${n}">S${n}</button>`).join('')}</div>
      ${dropdown({ id: 'c-status', label: 'Status da Ação', value: st.status, options: OPT.statusCapa })}
      ${field({ id: 'c-prev', label: 'Ação Preventiva Definitiva', value: o.acaoPreventiva, placeholder: 'Solução definitiva de engenharia/procedimento', multiline: true, rows: 2 })}
      ${field({ id: 'c-evid', label: 'Evidência / Descrição da Conclusão', value: o.descricaoSolucao, placeholder: 'Descreva o que foi realizado na prática...', multiline: true, rows: 3 })}
      <div class="errtxt hidden" id="e-evid">Descreva a evidência da conclusão</div>
      <div class="row"><div class="grow"><button class="photobtn alt" id="c-foto" style="padding:10px">${ic('add_a_photo')}<span id="c-foto-t">${st.fotoDepois ? 'Trocar foto do depois' : 'Foto do depois (resolvido)'}</span></button></div>${st.fotoDepois ? '' : ''}</div>
      <div class="photos" id="c-foto-prev"></div>
      ${field({ id: 'c-resp', label: 'Responsável Técnico', value: o.responsavelAcao, placeholder: 'Ex: Eng. Roberto / Supervisor' })}
      ${field({ id: 'c-setor', label: 'Setor Responsável', value: o.setorResponsavel, placeholder: 'Ex: Manutenção, EHS, Operação' })}
      ${field({ id: 'c-prazo', label: 'Prazo Limite / SLA', value: o.prazoAcao, placeholder: 'DD/MM/AAAA', attrs: 'inputmode="numeric" maxlength="10"' })}
      <div class="errtxt hidden" id="e-prazo">Use o formato DD/MM/AAAA</div>
      ${dropdown({ id: 'c-ef', label: 'Avaliação de Eficácia', value: st.ef, options: Object.keys(efMap).map((k) => efMap[k]), map: Object.fromEntries(Object.entries(efMap).map(([k, v]) => [v, k])) })}
      ${field({ id: 'c-sup', label: 'Validação do Supervisor', value: o.responsavelValidacao, placeholder: 'Nome do supervisor do setor' })}
      ${field({ id: 'c-ehs', label: 'Validação do EHS (obrigatória para concluir)', value: o.validacaoEhs, placeholder: 'Nome do técnico ou engenheiro de segurança' })}
      <div class="errtxt hidden" id="e-ehs">Informe a Validação do EHS</div>`;
    const d = dialog({
      title: 'Gerenciamento de Ação SST (CAPA)', body, dismissable: false,
      actions: [{ label: 'Cancelar' }, { label: 'Salvar Alterações', cls: '', icon: 'save', onClick: () => save() }],
      onMount: (el) => {
        const upd = () => {
          const a = SST.calculateRiskMatrix(st.p, st.s);
          $('#capa-risk', el).innerHTML = `<div class="riskbox" style="${riskStyle(a.level)}"><span class="bold">${a.level.emoji} ${a.level.fullLabel}</span><span class="small">Score: ${a.score} (P${st.p} × S${st.s}) • Prioridade: ${a.priority}</span></div>`;
          $$('#c-p button', el).forEach((b) => b.classList.toggle('on', +b.dataset.v === st.p));
          $$('#c-s button', el).forEach((b) => b.classList.toggle('on', +b.dataset.v === st.s));
          $('#c-foto-prev', el).innerHTML = st.fotoDepois ? `<div class="ph"><img src="${st.fotoDepois}" alt="Depois"><button id="c-foto-rm">${ic('close', 's18')}</button></div>` : '';
          const rm = $('#c-foto-rm', el); if (rm) rm.onclick = () => { st.fotoDepois = null; upd(); };
        };
        $$('#c-p button', el).forEach((b) => (b.onclick = () => { st.p = +b.dataset.v; upd(); }));
        $$('#c-s button', el).forEach((b) => (b.onclick = () => { st.s = +b.dataset.v; upd(); }));
        const take = async (camera) => { const p = await pickPhotos({ camera }); if (p[0]) { st.fotoDepois = p[0]; $('#c-foto-t', el).textContent = 'Trocar foto do depois'; upd(); } };
        $('#c-foto', el).onclick = () => {
          const m = dialog({ title: 'Foto do depois (resolvido)', icon: 'add_a_photo', body: `<button class="photobtn" id="fd-cam">${ic('photo_camera')}Tirar foto com a câmera</button><button class="photobtn alt" id="fd-gal">${ic('photo_library')}Escolher da galeria</button>`, actions: [{ label: 'Cancelar' }] });
          $('#fd-cam', m.el).onclick = () => { m.close(); take(true); };
          $('#fd-gal', m.el).onclick = () => { m.close(); take(false); };
        };
        const pz = $('#c-prazo', el); pz.oninput = () => { pz.value = maskDate(pz.value); hideErr('prazo'); };
        $('#c-evid', el).oninput = () => hideErr('evid'); $('#c-ehs', el).oninput = () => hideErr('ehs');
        upd();
      }
    });
    const el = d.el;
    function showErr(k) { $('#e-' + k, el).classList.remove('hidden'); $(`[data-f="c-${k}"]`, el).classList.add('err'); }
    function hideErr(k) { $('#e-' + k, el).classList.add('hidden'); $(`[data-f="c-${k}"]`, el).classList.remove('err'); }
    async function save() {
      const v = (id) => $('#' + id, el).value;
      const status = v('c-status'), evid = v('c-evid').trim(), ehs = v('c-ehs').trim(), prazo = v('c-prazo').trim();
      let ef = v('c-ef');
      const finaliz = status === 'Concluído' || status === 'Eficaz';
      const errs = [];
      if (finaliz && !evid) { showErr('evid'); errs.push('c-evid'); }
      if (prazo && !SST.isValidBR(prazo)) { showErr('prazo'); errs.push('c-prazo'); }
      if (finaliz && !ehs) { showErr('ehs'); errs.push('c-ehs'); }
      if (errs.length) { const first = ['c-evid', 'c-prazo', 'c-ehs'].find((x) => errs.includes(x)); $(`[data-f="${first}"]`, el).scrollIntoView({ behavior: 'smooth', block: 'center' }); return false; }
      if (status === 'Eficaz' && ef === 'Pendente') ef = 'Eficaz';
      const a = SST.calculateRiskMatrix(st.p, st.s);
      const upd = Object.assign({}, o, {
        statusAcao: status, responsavelAcao: v('c-resp'), prazoAcao: prazo, acaoPreventiva: v('c-prev'), setorResponsavel: v('c-setor'),
        descricaoSolucao: evid, fotoDepois: st.fotoDepois, responsavelValidacao: v('c-sup').trim(), validacaoEhs: ehs, avaliacaoEficacia: ef,
        dataConclusao: finaliz && !o.dataConclusao ? SST.today() : o.dataConclusao,
        probabilidade: st.p, severidade: st.s, risco: a.riskLabel, prioridade: a.priority
      });
      await DB.saveOccurrence(upd); await refresh();
      snack(`✓ Plano de Ação & Eficácia da Ocorrência #${upd.id} atualizados!`);
      return true;
    }
  }

  // ======================================================================
  // ABA 3 — FLUXO CAPA
  // ======================================================================
  function renderWorkflow(v) {
    const tabs = [['account_tree', 'Causas 6M'], ['forum', '5 Porquês'], ['sync', 'CAPA / PDCA']];
    v.innerHTML = `<div class="tabs">${tabs.map(([i, l], k) => `<button data-st="${k}" class="${S.wfSub === k ? 'on' : ''}">${ic(i, 's18')} ${l}</button>`).join('')}</div><div class="page" id="wf-body"></div>`;
    $$('[data-st]', v).forEach((b) => (b.onclick = () => { S.wfSub = +b.dataset.st; renderWorkflow(v); }));
    const body = $('#wf-body', v);
    if (S.wfSub === 0) { body.innerHTML = causesSection(); $$('[data-m6]', body).forEach((c) => (c.onclick = () => { S.m6Open = S.m6Open === c.dataset.m6 ? null : c.dataset.m6; renderWorkflow(v); })); }
    else if (S.wfSub === 1) renderFiveWhys(body);
    else { body.innerHTML = capaFlowSection(); $('#capa-mx', body).onclick = () => selectTab(3); $('#capa-new', body).onclick = () => selectTab(0); }
  }
  function renderMatrixTab(v) {
    v.innerHTML = `<div class="page"><section class="card" style="background:var(--primary-c);box-shadow:none"><div class="row"><span style="color:var(--primary)">${ic('account_tree', 's32')}</span><div><div class="bold" style="font-size:16px">Matriz de Ações (${S.occ.length})</div><div class="small">Acompanhamento do plano CAPA de cada ocorrência</div></div></div></section><div id="mx-body" style="display:flex;flex-direction:column;gap:12px"></div></div>`;
    renderActionMatrix($('#mx-body', v));
  }
  const WHY_KEYS = [['problema', 'Problema / Condição Observada', 'Descreva o desvio inicial encontrado...'], ['p1', '1º Por quê?'], ['p2', '2º Por quê?'], ['p3', '3º Por quê?'], ['p4', '4º Por quê?'], ['p5', '5º Por quê?'], ['causaRaiz', 'Causa Raiz Identificada', 'Resumo da causa raiz para lançar no relato']];
  const WHY_EXAMPLES = [
    { t: 'Exemplo 1: Vazamento em Prensa', prob: 'Óleo hidráulico vazando no piso ao lado da Prensa 04 (risco de queda e projeção).', whys: [
      ['1º Por quê? Por que há óleo no piso?', 'Porque a mangueira hidráulica de alta pressão rompeu próximo à conexão.'],
      ['2º Por quê? Por que a mangueira rompeu?', 'Porque apresentava desgaste avançado e ressecamento por atrito na proteção.'],
      ['3º Por quê? Por que estava desgastada sem ser trocada?', 'Porque não foi substituída antes de atingir a vida útil recomendada.'],
      ['4º Por quê? Por que não foi substituída no prazo?', 'Porque a máquina não possuía plano de inspeção preventiva periódica de mangueiras.'],
      ['5º Por quê? Por que não existia plano preventivo?', 'Porque o checklist de manutenção preventiva de segurança (NR-12) não incluía linhas hidráulicas críticas.']],
      m6: 'Máquinas / Equipamentos • Gestão / Organização (Ausência de preventiva NR-12 em mangueiras)', capa: 'Incluir inspeção e troca programada de mangueiras no plano preventivo mensal e instalar proteção contra atrito.' },
    { t: 'Exemplo 2: Ausência de EPI Auditivo', prob: 'Operador atuando na Linha de Montagem 01 (88 dB) sem protetor auricular tipo concha.', whys: [
      ['1º Por quê? Por que estava sem o protetor auricular?', 'Porque a haste do protetor quebrou no início do turno.'],
      ['2º Por quê? Por que continuou operando sem substituir?', 'Porque não havia protetor reserva disponível no posto de trabalho.'],
      ['3º Por quê? Por que não solicitou no almoxarifado?', 'Porque o almoxarifado fica em outro galpão e o colaborador priorizou não parar a linha.'],
      ['4º Por quê? Por que não parou a atividade sem EPI?', 'Porque faltou clareza sobre o direito de recusa e procedimento de troca imediata.'],
      ['5º Por quê? Por que faltou ponto de reposição e reforço?', 'Porque o posto de trabalho não possui kit de emergência de EPIs nem DDS recorrente sobre PCA.']],
      m6: 'Material / EPI / Ferramentas • Método / Procedimentos', capa: 'Disponibilizar kit de reposição rápida de EPIs na célula e aplicar DDS sobre Programa de Conservação Auditiva (PCA).' }
  ];
  function renderFiveWhys(el) {
    const w = S.whys, ex = WHY_EXAMPLES[S.whyEx || 0];
    el.innerHTML = `<section class="card" style="background:var(--secondary-c)"><div class="row">${ic('psychology')}<div><b>Exemplo Prático: Técnica dos 5 Porquês</b><div class="small">Aprofundamento do sintoma até a causa raiz sistêmica</div></div></div>
        <div class="small">Pergunte "Por quê?" sucessivamente a partir do desvio observado até encontrar a falha de processo, equipamento ou gestão que realmente originou o risco — evitando ações paliativas que permitem a reincidência.</div>
        <div class="chips">${WHY_EXAMPLES.map((e, k) => `<button class="chip ${(S.whyEx || 0) === k ? 'on' : ''}" data-wex="${k}">${e.t}</button>`).join('')}</div>
        <div class="quote small"><b>PROBLEMA / DESVIO INICIAL</b>${esc(ex.prob)}</div>
        ${ex.whys.map(([q, a], k) => `<div class="step"><div class="n" style="width:26px;height:26px;font-size:12px">${k + 1}</div><div class="small"><b>${esc(q)}</b><br>${esc(a)}</div></div>`).join('')}
        <div class="quote small" style="background:#FEE2E2"><b style="color:#B91C1C">CAUSA RAIZ &amp; AÇÃO CAPA DEFINITIVA</b>Enquadramento 6M: ${esc(ex.m6)}<br>Ação Preventiva: ${esc(ex.capa)}</div></section>
      <section class="card"><h3>Rascunho Rápido em Campo (5 Porquês)</h3>
        ${WHY_KEYS.map(([k, l, ph]) => field({ id: 'w-' + k, label: l, value: w[k] || '', placeholder: ph || '', multiline: true, rows: k === 'causaRaiz' ? 3 : 2 })).join('')}
        <div class="row"><button class="btn outline red grow" id="w-clear">${ic('cleaning_services', 's18')}Limpar</button><button class="btn grow" id="w-go">${ic('edit_note', 's18')}Ir para Registro</button></div>
      </section>`;
    $$('[data-wex]', el).forEach((b) => (b.onclick = () => { S.whyEx = +b.dataset.wex; renderFiveWhys(el); }));
    WHY_KEYS.forEach(([k]) => { $('#w-' + k, el).oninput = (e) => { w[k] = e.target.value; }; });
    $('#w-clear', el).onclick = () => { S.whys = {}; renderFiveWhys(el); };
    $('#w-go', el).onclick = () => selectTab(0);
  }
  const M6 = [
    ['M1', 'Mão de Obra / Fator Humano', 'Analisa capacitação, percepção de risco, ergonomia, fadiga, atenção e cumprimento de regras de ouro.', 'groups', '#1B4D3E'],
    ['M2', 'Método / Procedimentos', 'Avalia instruções de trabalho, APR, Permissão de Trabalho (PT), bloqueio LOTO e fluxos operacionais.', 'description', '#0284C7'],
    ['M3', 'Máquinas / Equipamentos', 'Verifica proteções coletivas (NR-12), sensores, intertravamentos, válvulas, mangueiras e manutenção.', 'build', '#DC2626'],
    ['M4', 'Material / EPI / Ferramentas', 'Inspeciona adequação e integridade de EPIs, ferramentas certificadas, cargas e rotulagem química.', 'inventory', '#B45309'],
    ['M5', 'Meio Ambiente', 'Identifica condições do ambiente de trabalho: piso, iluminação, ruído, ventilação, calor e clima.', 'location_on', '#0D9488'],
    ['M6', 'Gestão / Organização', 'Examina planejamento, comunicação entre turnos, auditorias preventivas, recursos e metas seguras.', 'trending_up', '#7C3AED']
  ];
  function causesSection() {
    if (S.m6Open === undefined) S.m6Open = M6[0][1];
    return `<section class="card" style="background:var(--primary-c);box-shadow:none"><div class="row"><span style="color:var(--primary)">${ic('account_tree', 's32')}</span><div><div class="bold" style="font-size:16px">Padronização de Causa Raiz 6M</div><div class="small">Metodologia Ishikawa 6M aplicada à investigação SST</div></div></div>
        <div class="small">Como funciona: em vez de atribuir culpa imediata ao operador, o diagrama 6M organiza os fatores contribuintes em 6 pilares padronizados (Mão de Obra, Método, Máquinas, Material, Meio Ambiente e Gestão). Cada ocorrência registrada na aba Registro utiliza essas mesmas categorias para gerar indicadores consistentes e planos de ação definitivos.</div></section>
      ${M6.map(([code, t, d, i, c]) => {
      const open = S.m6Open === t, sug = SST.CAUSE_SUGGESTIONS[t] || [];
      const n = S.occ.filter((o) => !SST.isCanceled(o) && (o.categoriaCausa || '').toLowerCase() === t.toLowerCase()).length;
      return `<section class="card" style="border:${open ? '1.5px' : '1px'} solid ${open ? c : 'var(--outline-v)'};cursor:pointer" data-m6="${esc(t)}">
        <div class="row"><span class="pill" style="background:${c};color:#fff">${code}</span><span style="color:${c}">${ic(i)}</span><div class="grow"><div class="bold">${t}</div><div class="tiny muted">${n} ocorrência(s) vinculada(s) • ${sug.length} causas padrão</div></div><span class="tiny bold" style="color:${c}">${open ? 'Recolher' : 'Expandir'}</span></div>
        <div class="small">${d}</div>
        ${open ? `<div class="tiny bold muted">Causas Padronizadas desta Categoria:</div>${sug.map((x) => `<div class="small">• ${esc(x)}</div>`).join('')}` : ''}
      </section>`;
    }).join('')}`;
  }
  function capaFlowSection() {
    const L = S.occ, st = (x) => L.filter((o) => (o.statusAcao || '').toLowerCase() === x.toLowerCase()).length;
    const pend = L.filter((o) => !o.statusAcao || o.statusAcao.toLowerCase() === 'pendente').length;
    const box = (l, n, c) => `<div class="kpi grow" style="border-top:4px solid ${c}"><span class="small muted bold">${l}</span><span class="v" style="color:${c}">${n}</span></div>`;
    const stages = [
      ['P', 'Plan — Planejar & Investigar', 'Diagnóstico do Risco e Plano CAPA', ['Classificar Probabilidade × Severidade (Matriz 4×4) para definir o SLA.', 'Aplicar Causa Raiz 6M (Ishikawa) + Técnica dos 5 Porquês.', 'Definir Responsável Técnico, Setor Responsável e Prazo limite.'], '#2563EB', 'Pendente'],
      ['D', 'Do — Executar Ações (CAPA)', 'Contenção Imediata & Correção Definitiva', ['Executar ação imediata de contenção (isolamento, bloqueio LOTO, EPI).', 'Implementar a Ação Corretiva e Preventiva Definitiva no equipamento/processo.', 'Anexar fotos de evidência (Antes e Depois) para rastreabilidade.'], '#B45309', 'Em Tratativa'],
      ['C', 'Check — Verificar Eficácia', 'Inspeção de Campo & Auditoria', ['Validar em campo se o perigo foi eliminado ou reduzido para nível seguro.', 'Registrar avaliação de eficácia (Eficaz vs. Requer Ajustes) pelo SESMT/Supervisor.', 'Monitorar detecção automática de reincidência no mesmo local/setor.'], '#15803D', 'Concluído'],
      ['A', 'Act — Agir & Padronizar', 'Melhoria Contínua e Prevenção', ['Atualizar procedimentos, APR, checklists e treinamentos/DDS da equipe.', 'Replicar a solução preventiva para áreas ou máquinas similares.', 'Consolidar o encerramento nos relatórios PDF e Planilhas de auditoria.'], '#7C3AED', 'Eficaz']
    ];
    const cnt = { 'Pendente': pend, 'Em Tratativa': st('Em Tratativa'), 'Concluído': st('Concluído'), 'Eficaz': st('Eficaz') };
    return `<section class="card" style="background:var(--primary-c);box-shadow:none"><div class="row"><span style="color:var(--primary)">${ic('sync', 's32')}</span><div><div class="bold" style="font-size:16px">Fluxo CAPA / PDCA</div><div class="small">Ciclos de Respostas &amp; Ações Corretivas e Preventivas (CAPA)</div></div></div>
        <div class="small">O fluxo CAPA/PDCA garante que toda ocorrência registrada percorra um ciclo fechado de resposta: desde a contenção inicial até a comprovação de eficácia e padronização preventiva.</div></section>
      <section class="card"><h3>Ciclos de Respostas &amp; Status CAPA (Tempo Real)</h3>
        <div class="row">${box('Pendentes', pend, '#DC2626')}${box('Em Tratativa', cnt['Em Tratativa'], '#B45309')}</div>
        <div class="row">${box('Concluídos', cnt['Concluído'], '#15803D')}${box('Eficazes', cnt['Eficaz'], 'var(--primary)')}</div>
        <div class="small bold">Priorização de Resposta por Nível de Risco (P × S):</div>
        ${['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((k) => { const lv = SST.RISK[k]; return `<div class="row between" style="background:${lv.bg};border:0.8px solid ${lv.color}99;border-radius:8px;padding:7px 10px"><span class="small bold" style="color:${lv.text}">${lv.emoji} ${lv.fullLabel}</span><span class="small" style="color:${lv.text}">${ic('schedule', 's16')} ${lv.priority}</span></div>`; }).join('')}
      </section>
      ${stages.map(([l, t, sub, items, c, sk]) => `<section class="card" style="border-left:5px solid ${c}"><div class="row"><div class="n" style="width:34px;height:34px;border-radius:50%;background:${c};color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;flex:none">${l}</div><div class="grow"><div class="bold">${t}</div><div class="small muted">${sub}</div></div><span class="pill" style="background:${c}22;color:${c}">${cnt[sk]}</span></div>
        ${items.map((x) => `<div class="small">✓ ${x}</div>`).join('')}</section>`).join('')}
      <div class="row"><button class="btn outline grow" id="capa-mx">${ic('account_tree', 's18')}Abrir Matriz</button><button class="btn grow" id="capa-new">${ic('add', 's18')}Novo Registro</button></div>`;
  }
  function renderActionMatrix(el) {
    const fl = { 'Todos': () => true, 'Pendentes': (o) => !o.statusAcao || o.statusAcao.toLowerCase() === 'pendente', 'Em Tratativa': (o) => o.statusAcao === 'Em Tratativa', 'Concluídos': (o) => o.statusAcao === 'Concluído', 'Eficazes': (o) => o.statusAcao === 'Eficaz', 'Cancelados': SST.isCanceled };
    if (!(S.wfFilter in fl)) S.wfFilter = 'Todos';
    const L = SST.sortByIdDesc(S.occ).filter(S.wfFilter === 'Todos' ? (o) => !SST.isCanceled(o) : fl[S.wfFilter]);
    el.innerHTML = `<div class="chips">${Object.keys(fl).map((k) => `<button class="chip ${S.wfFilter === k ? 'on' : ''}" data-wf="${k}">${k}</button>`).join('')}</div>
      ${L.length ? L.map((o) => {
      const lv = SST.effectiveLevel(o), [col] = statusStyle(o.statusAcao), dl = SST.calculateDeadlineInfo(o.dataAbertura || o.data, o.prazoAcao, o.statusAcao);
      return `<article class="occ" style="border-left-color:${col}"><div class="row between"><span class="bold">Ocorrência #${o.id} - ${esc(o.local)}</span><span class="pill" style="background:${col}22;color:${col}">${esc(o.statusAcao || 'Pendente')}</span></div>
          <span class="pill" style="align-self:flex-start;background:${lv.bg};color:${lv.text}">${lv.emoji} ${lv.label.toUpperCase()} (Score ${SST.effectiveScore(o)} • P${o.probabilidade} × S${o.severidade})</span>
          ${(o.situacaoItem || '').trim() ? `<div class="small" style="color:var(--primary)"><b>Situação:</b> ${esc(o.situacaoItem)}</div>` : ''}
          ${SST.isCanceled(o) ? `<div class="small" style="color:#475569"><b>Motivo do cancelamento:</b> ${esc(SST.extractCancelReason(o))}</div>` : ''}
          <div class="small"><b>Causa Identificada:</b> ${esc(o.causa || 'Não especificada')}</div><div class="small"><b>Ação Corretiva:</b> ${esc(o.acaoTomada || 'Pendente de definição.')}</div>
          ${o.descricaoSolucao ? `<div class="small"><b>Evidência:</b> ${esc(o.descricaoSolucao)}</div>` : ''}
          <div class="row between wrap small"><span>${o.responsavelAcao ? 'Resp: ' + esc(o.responsavelAcao) : 'Sem responsável atribuído'}</span><span style="color:${dl.isAtrasado ? '#B91C1C' : 'inherit'};font-weight:${dl.isAtrasado ? 700 : 400}">${o.prazoAcao ? 'Prazo: ' + esc(o.prazoAcao) : 'Sem prazo'} • ${dl.badge}</span></div>
          ${SST.isCanceled(o) ? '' : `<button class="btn outline sm" data-capa="${o.id}">${ic('edit', 's16')}Gerenciar Ação</button>`}</article>`;
    }).join('') : `<div class="empty">${ic('task_alt', 's48')}<div class="bold">Nenhuma ação no status selecionado.</div></div>`}`;
    $$('[data-wf]', el).forEach((b) => (b.onclick = () => { S.wfFilter = b.dataset.wf; renderActionMatrix(el); }));
    $$('[data-capa]', el).forEach((b) => (b.onclick = () => openCapaDialog(S.occ.find((o) => o.id === +b.dataset.capa))));
  }

  // ======================================================================
  // ABA 4 — FUNCIONÁRIOS
  // ======================================================================
  function renderEmployees(v) {
    const E = S.empForm;
    v.innerHTML = `<div class="page">
      <section class="card" style="background:var(--primary);color:var(--on-primary)"><div class="row">${ic('badge', 's32')}<div><div class="bold" style="font-size:17px">Cadastro de Funcionários</div><div class="small" style="opacity:.85">Preenchimento automático inteligente por ID / Matrícula com sincronização no banco local</div></div></div></section>
      <section class="card"><div class="row between"><h3>Formulário de Cadastro & Consulta</h3><button class="btn text sm" id="e-clear">${ic('clear', 's16')}Limpar</button></div>
        ${field({ id: 'e-reg', label: 'Matrícula / ID do Funcionário', value: E.registro, placeholder: 'Ex: 1001, 1002, 1009...', lead: 'badge', attrs: 'autocomplete="off"' })}
        <div id="e-msg"></div>
        ${field({ id: 'e-nome', label: 'Nome Completo do Funcionário', value: E.nome, placeholder: 'Ex: João Carlos Silva', lead: 'person' })}
        ${field({ id: 'e-setor', label: 'Departamento / Setor', value: E.setor, placeholder: 'Ex: Manutenção Industrial, Produção...', lead: 'business' })}
        <div class="tiny bold muted">Sugestões de Departamentos:</div>
        <div class="chips">${OPT.depts.map((d) => `<button class="chip" data-dept="${esc(d)}">${esc(d)}</button>`).join('')}</div>
        <div class="row"><button class="btn grow" id="e-save">${ic('save', 's18')}<span id="e-save-t"></span></button><button class="btn outline red ${E.found ? '' : 'hidden'}" id="e-del">${ic('delete', 's18')}</button></div>
      </section>
      <div class="row between"><h3 style="margin:0;color:var(--primary)">Colaboradores Cadastrados</h3><span class="pill" style="background:var(--primary-c);color:var(--primary)">${S.emp.length} no banco</span></div>
      ${field({ id: 'e-search', label: 'Buscar', value: E.search, placeholder: 'Buscar por Matrícula, Nome ou Setor...', lead: 'search' })}
      <div id="e-list" style="display:flex;flex-direction:column;gap:10px"></div></div>`;
    const updMsg = () => {
      $('#e-msg').innerHTML = E.found === true ? '<div class="ok">✓ ID localizado no banco de dados! Nome e departamento preenchidos automaticamente.</div>' : E.found === false ? '<div class="info">ℹ ID não encontrado no banco. Preencha o nome e setor para cadastrar um novo colaborador.</div>' : '';
      $('#e-save-t').textContent = E.found ? 'Atualizar no Banco' : 'Cadastrar no Banco';
      $('#e-del').classList.toggle('hidden', !E.found);
    };
    const updList = () => {
      const q = E.search.trim().toLowerCase();
      const L = q ? S.emp.filter((e) => e.registro.toLowerCase().includes(q) || e.nome.toLowerCase().includes(q) || e.setor.toLowerCase().includes(q)) : S.emp;
      $('#e-list').innerHTML = L.length ? L.map((e) => { const p = e.nome.trim().split(/\s+/); const ini = p.length >= 2 ? p[0][0] + p[1][0] : p[0] ? p[0].slice(0, 2) : 'ID';
        return `<div class="card" style="padding:12px"><div class="row"><div class="avatar">${esc(ini.toUpperCase())}</div><div class="grow"><div class="bold">${esc(e.nome)}</div><div class="small muted">Matrícula: ${esc(e.registro)} • ${esc(e.setor)}</div></div><button class="iconbtn dark" data-ed="${esc(e.registro)}" title="Editar" style="color:var(--primary)">${ic('edit')}</button><button class="iconbtn dark" data-dl="${esc(e.registro)}" title="Excluir" style="color:var(--red)">${ic('delete')}</button></div><button class="btn outline sm" data-use="${esc(e.registro)}">${ic('edit_note', 's16')}Preencher no Relato SST</button></div>`; }).join('')
        : `<div class="empty">${ic('person', 's48')}<div>${q ? `Nenhum colaborador encontrado com '${esc(E.search)}'.` : 'Nenhum colaborador cadastrado no banco.'}</div></div>`;
      const find = (r) => S.emp.find((e) => e.registro === r);
      $$('[data-ed]').forEach((b) => (b.onclick = () => { const e = find(b.dataset.ed); Object.assign(E, { registro: e.registro, nome: e.nome, setor: e.setor, found: true }); renderEmployees(v); $('#view').scrollTop = 0; }));
      $$('[data-dl]').forEach((b) => (b.onclick = () => askDelete(find(b.dataset.dl))));
      $$('[data-use]').forEach((b) => (b.onclick = () => { const e = find(b.dataset.use); Object.assign(S.form, { registro: e.registro, nomeColaborador: e.nome, setor: e.setor, isEmployeeFound: true }); selectTab(0); snack(`✓ Colaborador ${e.nome} preenchido no formulário SST!`); }));
    };
    const askDelete = (e) => confirmDlg('Excluir Funcionário', `Deseja realmente remover o colaborador ${e.nome} (Matrícula: ${e.registro}) do banco de dados?`, 'Excluir', async () => {
      await DB.deleteEmployee(e.registro); if (E.registro === e.registro) Object.assign(E, { registro: '', nome: '', setor: '', found: null });
      await refresh(); snack(`Colaborador ${e.nome} (ID: ${e.registro}) removido do banco.`);
    }, 'Cancelar', 'red');
    $('#e-reg').oninput = (ev) => { E.registro = ev.target.value; const t = E.registro.trim(); const e = S.emp.find((x) => x.registro === t);
      if (!t) E.found = null; else if (e) { E.found = true; E.nome = e.nome; E.setor = e.setor; $('#e-nome').value = e.nome; $('#e-setor').value = e.setor; } else { E.found = false; }
      updMsg(); };
    $('#e-nome').oninput = (ev) => (E.nome = ev.target.value);
    $('#e-setor').oninput = (ev) => (E.setor = ev.target.value);
    $$('[data-dept]').forEach((b) => (b.onclick = () => { E.setor = b.dataset.dept; $('#e-setor').value = E.setor; }));
    $('#e-search').oninput = (ev) => { E.search = ev.target.value; updList(); };
    $('#e-clear').onclick = () => { Object.assign(E, { registro: '', nome: '', setor: '', found: null }); renderEmployees(v); };
    $('#e-del').onclick = () => { const e = S.emp.find((x) => x.registro === E.registro.trim()); if (e) askDelete(e); };
    $('#e-save').onclick = async () => {
      const reg = E.registro.trim(), nome = E.nome.trim(), setor = E.setor.trim() || 'Geral';
      if (!reg) { snack('Por favor, informe a Matrícula / ID do funcionário.'); return; }
      if (!nome) { snack('Por favor, preencha o Nome Completo do funcionário.'); return; }
      await DB.saveEmployee({ registro: reg, nome, setor });
      Object.assign(E, { registro: '', nome: '', setor: '', found: null });
      await refresh(); snack(`✓ Colaborador ${nome} (ID: ${reg}) salvo no banco de dados com sucesso!`);
    };
    updMsg(); updList();
  }

  // ======================================================================
  // EXPORTAÇÕES
  // ======================================================================
  async function exportPdfAll() {
    if (!S.occ.length) { snack('Nenhuma ocorrência registrada para gerar o relatório executivo.'); return; }
    snack('Gerando Relatório Executivo SST em PDF...');
    try {
      const list = SST.sortByDateAsc(S.occ);
      const r = await PDFREPORT.build(list, SST.today(), { device: S.device });
      deliverFile(r.blob, `Relatorio_Executivo_SST_${SST.stamp()}.pdf`, 'Relatório PDF SST', 'pdf');
      snack(r.failedPhotos ? `${r.failedPhotos} de ${r.totalPhotos} fotos não puderam ser incluídas no PDF` : `✓ Relatório Executivo SST em PDF gerado com ${list.length} ocorrência(s)!`);
    } catch (e) { console.error(e); snack('Erro ao gerar relatório executivo: ' + e.message); }
  }
  async function exportSinglePdf(o) {
    try {
      const r = await PDFREPORT.build([o], o.data, { device: S.device });
      deliverFile(r.blob, `Relatorio_SST_Ocorrencia_${o.id}_${SST.stamp()}.pdf`, 'Relatório PDF SST', 'pdf');
      snack(r.failedPhotos ? `${r.failedPhotos} de ${r.totalPhotos} fotos não puderam ser incluídas no PDF` : `✓ Relatório PDF da ocorrência #${o.id} gerado com sucesso!`);
    } catch (e) { snack('Erro ao gerar PDF da ocorrência: ' + e.message); }
  }
  const csvBlob = () => new Blob([SST.buildCsv(S.occ, S.device)], { type: 'text/csv;charset=utf-8' });
  function exportCsv() {
    if (!S.occ.length) { snack('Nenhuma ocorrência registrada para exportar a planilha.'); return; }
    deliverFile(csvBlob(), SST.csvFileName(S.device), 'Planilha SST (Excel / Google Planilhas)', 'csv');
    markExported();
    snack(`✓ Planilha consolidada CSV gerada com ${S.occ.length} registro(s)!`);
  }
  function jsonBlob() {
    const data = { app: 'Foco na Prevenção', versao: VERSION, aparelho: S.device, exportadoEm: new Date().toISOString(), ocorrencias: SST.sortByDateAsc(S.occ), funcionarios: S.emp };
    return new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  }

  // ===== Backup e otimização =====
  const FORMATS = {
    PDF: ['Relatório Executivo PDF', 'Documento diagramado com tabelas de ocorrências, causas, status de ações e gráficos para impressão e auditoria.', '.PDF', 'picture_as_pdf'],
    GOOGLE_SHEETS_CSV: ['Planilha Google Sheets / Excel', 'Arquivo CSV com colunas formatadas e UTF-8 BOM, pronto para abrir diretamente no Google Planilhas ou Microsoft Excel.', '.CSV', 'table_chart'],
    JSON_DATA: ['Arquivo de Dados Estruturado (JSON)', 'Backup técnico completo contendo todos os registros em JSON para restauração, integração ou arquivo de segurança.', '.JSON', 'storage'],
    ALL_FORMATS: ['Pacote Completo (PDF + Planilha CSV)', 'Gera e exporta simultaneamente o Relatório Executivo em PDF e a Planilha consolidada em CSV.', '.PDF + .CSV', 'inventory']
  };
  function openBackupDialog() {
    let sel = 'GOOGLE_SHEETS_CSV';
    const body = () => `<div class="card flat" style="flex-direction:row;align-items:center;padding:12px"><span style="color:var(--primary)">${ic('storage', 's32')}</span><div><div class="bold">Status da Base Local</div><div class="small">${S.occ.length} registro(s) no banco de dados</div></div></div>
      <div class="small bold">Escolha o formato do arquivo para exportação:</div>
      ${Object.entries(FORMATS).map(([k, f]) => `<button class="optcard ${k === sel ? 'on' : ''}" data-fmt="${k}"><span style="color:var(--primary)">${ic(f[3])}</span><span><span class="bold small">${f[0]} <span class="pill" style="background:var(--secondary-c);color:var(--secondary)">${f[2]}</span></span><br><span class="tiny muted">${f[1]}</span></span></button>`).join('')}
      <div class="quote tiny" style="background:var(--secondary-c)">Fluxo Seguro: O arquivo ${FORMATS[sel][2]} será gerado e aberto para sua visualização no Excel/leitor antes que qualquer limpeza seja solicitada para confirmação.</div>
      <button class="photobtn alt" id="bk-import" style="padding:10px">${ic('upload_file')}Restaurar Backup (.JSON)</button>`;
    const d = dialog({
      title: 'Backup e Otimização de Registros', icon: 'storage', body: body(),
      actions: { col: true, list: [
        { label: 'Fazer Backup e Limpar Registros', cls: 'red', icon: 'cleaning_services', onClick: () => runBackup(sel, true) },
        { label: 'Apenas Fazer Backup (Sem Limpar)', cls: '', icon: 'save', onClick: () => runBackup(sel, false) },
        { label: 'Cancelar', cls: 'text' }
      ] },
      onMount: (el) => bind(el)
    });
    function bind(el) {
      $$('[data-fmt]', el).forEach((b) => (b.onclick = () => { sel = b.dataset.fmt; $('.db', el).innerHTML = body(); bind(el); }));
      $('#bk-import', el).onclick = () => { d.close(); importBackup(); };
    }
  }
  async function makeBackupFiles(fmt) {
    const out = [];
    if (fmt === 'PDF' || fmt === 'ALL_FORMATS') { const r = await PDFREPORT.build(SST.sortByDateAsc(S.occ), SST.today(), { device: S.device }); out.push([r.blob, `Backup_Relatorio_PDF_SST_${SST.stamp()}.pdf`, 'pdf']); }
    if (fmt === 'GOOGLE_SHEETS_CSV' || fmt === 'ALL_FORMATS') { out.push([csvBlob(), SST.csvFileName(S.device), 'csv']); markExported(); }
    if (fmt === 'JSON_DATA') out.push([jsonBlob(), `Backup_Dados_SST_${SST.stamp()}.json`, 'json']);
    return out;
  }
  function deliverMany(files, title, onClose) {
    if (files.length === 1) { deliverFile(files[0][0], files[0][1], title, files[0][2], onClose); return; }
    const all = files.map(([b, n]) => new File([b], n, { type: b.type }));
    const canShare = !!(navigator.canShare && navigator.canShare({ files: all }));
    const dlAll = () => files.forEach(([b, n], i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; document.body.appendChild(a); a.click(); a.remove(); }, i * 400));
    dlAll();
    dialog({ title, icon: 'inventory', body: `<div class="small bold">✓ Arquivos salvos em Downloads (Ctrl+J para abrir a pasta):</div>` + files.map(([, n]) => `<div class="quote">${esc(n)}</div>`).join(''), actions: [
      { label: 'Fechar' },
      ...(canShare ? [{ label: 'Compartilhar', cls: 'outline', icon: 'share', keep: true, onClick: async () => { try { await navigator.share({ files: all, title: `[Backup Consolidado SST] ${SST.today()}` }); } catch (e) { /* */ } } }] : []),
      { label: 'Baixar de novo', cls: '', icon: 'download', keep: true, onClick: dlAll }
    ], onClose });
  }
  async function runBackup(fmt, clearAfter) {
    if (!S.occ.length) { snack('Nenhum registro encontrado no banco de dados para backup.'); return; }
    try {
      const files = await makeBackupFiles(fmt);
      const count = S.occ.length;
      deliverMany(files, fmt === 'ALL_FORMATS' ? 'Exportar Pacote Completo SST (PDF e Planilha CSV)' : 'Exportar Backup SST', clearAfter ? () => setTimeout(askClear, 150) : null);
      if (!clearAfter) { snack('✓ Backup gerado com sucesso!'); return; }
      snack('✓ Backup gerado com sucesso! Baixe ou compartilhe o arquivo e depois feche para confirmar a limpeza.');
      const askClear = () => dialog({
        title: 'Backup Gerado com Sucesso!', icon: 'check_circle', dismissable: false,
        body: `<div class="card flat" style="padding:12px"><div class="bold">Arquivo de Backup Salvo</div><div class="small">Formato: ${FORMATS[fmt][0]} • ${count} ocorrência(s) exportada(s)</div></div>
          <div class="small">A planilha foi enviada para abertura no seu aplicativo (Excel / Google Planilhas).</div>
          <div class="small">Após visualizar e conferir os dados no Excel, confirme abaixo se deseja limpar o banco de dados local do aplicativo e reiniciar a contagem para #1:</div>
          <div class="quote tiny" style="background:var(--primary-c)">O arquivo de backup gerado fica com você (baixado ou compartilhado) e não será apagado.</div>`,
        actions: { col: true, list: [
          { label: 'Visualizar Novamente no Arquivo', cls: 'outline', icon: 'table_chart', keep: true, onClick: () => deliverMany(files, 'Exportar Backup SST') },
          { label: 'Confirmar Limpeza e Resetar Base', cls: 'red', icon: 'delete', onClick: async () => { await DB.clearOccurrences(); await refresh(); snack(`✓ Base local de ${count} registro(s) limpa e numeração reiniciada para #1. Seu backup permanece preservado!`); } },
          { label: 'Manter Registros Salvos (Não Limpar)', cls: 'text', onClick: () => snack(`Limpeza cancelada: os ${count} registros locais foram mantidos intactos no aplicativo.`) }
        ] }
      });
    } catch (e) { console.error(e); snack('Erro durante a geração do backup: ' + e.message); }
  }
  function importBackup() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = async () => {
      try {
        const data = JSON.parse(await inp.files[0].text());
        const occ = Array.isArray(data) ? data : data.ocorrencias || [];
        if (!occ.length) { snack('Arquivo sem ocorrências para restaurar.'); return; }
        confirmDlg('Restaurar Backup', `Importar ${occ.length} ocorrência(s)${data.funcionarios ? ` e ${data.funcionarios.length} funcionário(s)` : ''}? Registros com o mesmo ID serão substituídos.`, 'Importar', async () => {
          const norm = occ.map((o) => ({ ...defaultForm(), ...o, fotos: o.fotos || (o.fotoUri && o.fotoUri.startsWith('data:') ? [o.fotoUri] : []), validacaoEhs: o.validacaoEhs || '', avaliacaoEficacia: SST.normEficacia(o.avaliacaoEficacia) }));
          norm.forEach((o) => { ['isEmployeeFound', 'isSavedAndSynced', 'lastSyncMessage', 'isRiskRecurrent', 'recurrenceReason', 'nivelRisco'].forEach((k) => delete o[k]); });
          await DB.importOccurrences(norm);
          for (const e of data.funcionarios || []) await DB.saveEmployee(e);
          await refresh(); snack(`✓ ${norm.length} ocorrência(s) restaurada(s) com sucesso!`);
        });
      } catch (e) { snack('Arquivo inválido: não foi possível ler o backup JSON.'); }
    };
    inp.click();
  }

  // ===== Histórico =====
  function openHistory() {
    const L = SST.sortByIdDesc(S.occ);
    const d = dialog({
      sheet: true, title: `${ic('history')} Histórico (${L.length})`,
      body: `<div class="row"><button class="btn outline red sm grow" id="h-clear">${ic('cleaning_services', 's16')}Limpar</button><button class="btn outline sm grow" id="h-backup">${ic('storage', 's16')}Backup</button></div>
        ${L.length ? L.map((o) => { const lv = SST.effectiveLevel(o), cx = SST.isCanceled(o); return `<div class="occ" style="border-left-color:${cx ? '#94A3B8' : lv.color}${cx ? ';background:#F8FAFC' : ''}"><div class="row between"><div>${cx ? '<span class="pill" style="background:#E2E8F0;color:#475569;border:1px solid #94A3B8;margin-right:4px">CANCELADO</span>' : ''}<span class="pill" style="background:${lv.bg};color:${lv.text}">${lv.emoji} ${lv.label} (P${o.probabilidade}×S${o.severidade}=${SST.effectiveScore(o)})</span><div class="tiny muted" style="margin-top:4px">#${o.id} • ${esc(o.data)} às ${esc(o.hora)} • Salvo no Banco Local</div></div><div class="row" style="gap:0"><button class="iconbtn dark" data-hp="${o.id}" title="Gerar e Abrir PDF" style="color:var(--secondary)">${ic('picture_as_pdf')}</button><button class="iconbtn dark" data-he="${o.id}" title="Reenviar por e-mail" style="color:var(--primary)">${ic('email')}</button>${cx ? `<button class="iconbtn dark" data-hr="${o.id}" title="Reativar" style="color:var(--primary)">${ic('refresh')}</button>` : `<button class="iconbtn dark" data-hc="${o.id}" title="Cancelar relato" style="color:var(--red)">${ic('close')}</button>`}</div></div><div class="small"><b>Local:</b> ${esc(o.local)}</div><div class="small muted">Colaborador: ${esc(o.nomeColaborador)} (${esc(o.setor)})</div>${cx ? `<div class="small" style="color:#475569"><b>Motivo do cancelamento:</b> ${esc(SST.extractCancelReason(o))}</div>` : ''}<div class="small">${esc((o.relatoDetalhes || '').slice(0, 160))}</div></div>`; }).join('') : '<div class="empty">Nenhuma ocorrência registrada ainda.</div>'}`,
      actions: [{ label: 'Fechar Histórico', cls: 'block' }]
    });
    const el = d.el, find = (id) => S.occ.find((o) => o.id === +id);
    $('#h-clear', el).onclick = () => { d.close(); openBackupDialog(); };
    $('#h-backup', el).onclick = () => { d.close(); openBackupDialog(); };
    $$('[data-hp]', el).forEach((b) => (b.onclick = () => exportSinglePdf(find(b.dataset.hp))));
    $$('[data-he]', el).forEach((b) => (b.onclick = () => { const o = find(b.dataset.he);
      const body = ['=== OCORRÊNCIA SST REGISTRADA ===', `Data: ${o.data} - Hora: ${o.hora}`, `Colaborador: ${o.nomeColaborador} (${o.registro}) - Setor: ${o.setor}`, `Local: ${o.local}`, `Grau de Risco: ${o.risco}`, `Tipo: ${o.ocorrencia}`, `Classificação: ${o.classificacao}`, `Clima: ${o.clima}`, `Causa: ${o.causa}`, `\nDetalhes:\n${o.relatoDetalhes}`, `\nAção Tomada:\n${o.acaoTomada}`].join('\n');
      sendMail(`[Relato SST] Re: Ocorrência - ${o.local} - ${o.data}`, body, o.fotos); }));
    const reopen = () => { d.close(); openHistory(); };
    $$('[data-hc]', el).forEach((b) => (b.onclick = () => openCancelDialog(find(b.dataset.hc), reopen)));
    $$('[data-hr]', el).forEach((b) => (b.onclick = () => { const o = find(b.dataset.hr);
      dialog({ title: `Reativar relato #${o.id}`, icon: 'refresh', body: `<div>Reativar o relato #${o.id}? Ele voltará como Pendente.</div>`, actions: [{ label: 'Voltar' }, { label: 'Reativar', cls: '', onClick: async () => {
        const line = `REATIVADO em ${SST.today()} ${SST.nowTime()}`;
        await DB.saveOccurrence(Object.assign({}, o, { statusAcao: 'Pendente', observacoesAcao: (o.observacoesAcao || '').trim() ? `${o.observacoesAcao.trimEnd()}\n${line}` : line }));
        await refresh(); reopen(); snack(`Relato #${o.id} reativado como Pendente.`);
      } }] });
    }));
  }
  function openCancelDialog(o, after) {
    const st = { motivo: '' };
    const body = `<div class="small">O relato não será apagado. Ele ficará marcado como Cancelado, sairá dos alertas e dos indicadores e continuará na planilha para o histórico.</div>
      ${dropdown({ id: 'x-motivo', label: 'Motivo do cancelamento *', value: '', options: SST.CANCEL_REASONS, placeholder: 'Selecione' })}
      <div id="x-det-box"></div>
      ${field({ id: 'x-por', label: 'Cancelado por *', value: S.device || '' })}`;
    const d = dialog({ title: `Cancelar relato #${o.id}`, icon: 'warning', iconColor: 'var(--red)', body, dismissable: false, actions: [{ label: 'Voltar' }, { label: 'Cancelar relato', cls: 'red', id: 'x-ok', onClick: async () => {
      const el = d.el, motivo = st.motivo.trim(), det = ($('#x-det', el) ? $('#x-det', el).value : '').trim(), por = $('#x-por', el).value.trim();
      if (!motivo || !por || (motivo === 'Outro' && !det)) return false;
      const outro = motivo.toLowerCase() === 'outro';
      const line = `CANCELADO em ${SST.today()} ${SST.nowTime()} por ${por} - Motivo: ${det ? `${motivo} - ${det}` : motivo}`;
      await DB.saveOccurrence(Object.assign({}, o, { statusAcao: 'Cancelado', dataConclusao: SST.today(), descricaoSolucao: outro ? `Cancelado: Outro - ${det}` : `Cancelado: ${motivo}`, observacoesAcao: (o.observacoesAcao || '').trim() ? `${o.observacoesAcao.trimEnd()}\n${line}` : line }));
      await refresh(); if (after) after(); snack(`Relato #${o.id} cancelado. Ele continua na planilha como Cancelado.`);
    } }] });
    const el = d.el, ok = $('#x-ok', el);
    const check = () => { const det = $('#x-det', el); ok.disabled = !st.motivo || !$('#x-por', el).value.trim() || (st.motivo === 'Outro' && !(det && det.value.trim())); };
    $('#x-motivo', el).onchange = (e) => {
      st.motivo = e.target.value;
      $('#x-det-box', el).innerHTML = st.motivo === 'Outro' ? field({ id: 'x-det', label: 'Detalhe do motivo *', value: '' }) + '<div class="tiny muted" style="margin:-6px 0 0 14px">Obrigatório quando o motivo for Outro</div>' : '';
      const dt = $('#x-det', el); if (dt) dt.oninput = check; check();
    };
    $('#x-por', el).oninput = check; check();
  }

  // ===== Configurações =====
  function openSettingsMenu(ev) {
    ev.stopPropagation();
    const old = $('.menu'); if (old) { old.remove(); return; }
    const m = document.createElement('div'); m.className = 'menu';
    m.innerHTML = `<button data-m="pdf">${ic('picture_as_pdf')}Relatório PDF Executivo</button><button data-m="csv">${ic('table_chart')}Exportar Planilha CSV / Excel</button><button data-m="cloud">${ic('cloud_upload')}Enviar planilha para o OneDrive</button><button data-m="hist">${ic('history')}Histórico de Ocorrências</button><hr><button data-m="backup">${ic('storage')}Backup Geral e Otimização</button><button data-m="email">${ic('email')}Configurar E-mail do Setor</button><button data-m="device">${ic('smartphone')}Nome do aparelho</button><button data-m="odlink">${ic('folder')}Pasta do OneDrive</button><button data-m="avisos">${ic('notifications')}Avisos</button>${S.installPrompt ? `<button data-m="install">${ic('download')}Instalar aplicativo</button>` : ''}<hr><button data-m="about">${ic('info')}<b>Sobre</b></button>`;
    $('#app').appendChild(m);
    const close = () => { m.remove(); document.removeEventListener('click', close); };
    setTimeout(() => document.addEventListener('click', close), 0);
    $$('[data-m]', m).forEach((b) => (b.onclick = () => { close(); ({ pdf: exportPdfAll, csv: exportCsv, cloud: sendToOneDrive, odlink: openOneDriveLink, hist: openHistory, backup: openBackupDialog, email: openEmailSettings, device: () => openDeviceName(false), avisos: openAvisos, install: doInstall, about: openAbout })[b.dataset.m](); }));
  }
  // ===== Enviar planilha para o OneDrive (pelo compartilhamento do aparelho) =====
  async function sendToOneDrive() {
    if (!S.occ.length) { snack('Nenhuma ocorrência registrada para enviar.'); return; }
    const name = SST.csvFileName(S.device), blob = csvBlob();
    const file = new File([blob], name, { type: 'text/csv' });
    const link = (S.odLink || '').trim();
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (canShare && mobile) {
      try {
        await navigator.share({ files: [file], title: name });
        markExported();
        snack('✓ Planilha enviada. No OneDrive, confirme a pasta "Planilhas de Excel".');
      } catch (e) {
        if (e.name !== 'AbortError') snack('Não foi possível abrir o compartilhamento: ' + e.message);
      }
      return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    markExported();
    const acts = [{ label: 'Fechar' }];
    if (link) acts.push({ label: 'Abrir pasta do OneDrive', cls: '', icon: 'folder', keep: true, onClick: () => window.open(link, '_blank', 'noopener') });
    dialog({ title: 'Enviar para o OneDrive', icon: 'cloud_upload',
      body: `<div class="quote"><b>✓ Planilha gerada</b>${esc(name)}</div>
        <div class="small">Se o navegador já salva os downloads na pasta <b>"Planilhas de Excel"</b> do OneDrive, pronto: o arquivo já está lá.</div>
        <div class="small">Se não, ${link ? 'toque em <b>Abrir pasta do OneDrive</b> e arraste o arquivo (Ctrl+J abre os downloads) para dentro da pasta.' : 'abra a pasta "Planilhas de Excel" no OneDrive e arraste o arquivo para dentro dela (Ctrl+J abre os downloads). Dica: cadastre o link da pasta em Configurações → Pasta do OneDrive.'}</div>
        <div class="tiny muted">Não abra a planilha no Excel antes de enviar: se abrir, feche sem salvar.</div>`,
      actions: acts });
  }
  function openOneDriveLink() {
    dialog({ title: 'Pasta do OneDrive', icon: 'folder',
      body: `<div class="small">Cole o link da pasta <b>"Planilhas de Excel"</b> (OneDrive → pasta → Compartilhar → Copiar link). No computador, o botão de envio abre essa pasta para você arrastar a planilha.</div>${field({ id: 'od-link', label: 'Link da pasta', value: S.odLink || '', attrs: 'autocomplete="off" inputmode="url"' })}`,
      actions: [{ label: 'Cancelar' }, { label: 'Salvar', cls: '', onClick: () => {
        const v = $('#od-link').value.trim();
        if (v && !/^https:\/\//i.test(v)) { snack('O link precisa começar com https://'); return false; }
        S.odLink = v; lsSet('odLink', v); snack(v ? 'Link da pasta salvo.' : 'Link da pasta removido.');
      } }] });
  }
  function openEmailSettings() {
    dialog({ title: 'E-mail da Equipe de Segurança', body: `<div class="small">Informe o endereço de e-mail de destino do setor de SST:</div>${field({ id: 'set-email', label: 'E-mail do Destinatário', value: S.email, type: 'email', lead: 'email' })}`,
      actions: [{ label: 'Cancelar' }, { label: 'Salvar', cls: '', onClick: async () => { S.email = $('#set-email').value.trim(); await DB.setMeta('email', S.email); snack('E-mail do setor atualizado.'); } }] });
  }
  function openDeviceName(first) {
    const valid = (s) => s.trim().length >= 3 && s.trim().length <= 30;
    dialog({
      title: 'Nome deste aparelho', icon: 'smartphone', dismissable: !first,
      body: `<div class="small">Este nome identifica o celular nos arquivos exportados. Exemplos: Celular Mauro, Celular Linha 1.</div>${field({ id: 'dev-name', label: 'Nome do aparelho', value: S.device, attrs: 'maxlength="30" autocomplete="off"' })}<div class="tiny muted">De 3 a 30 caracteres.</div>`,
      actions: first ? [{ label: 'Continuar', cls: '', id: 'dev-ok', onClick: () => saveDev() }] : [{ label: 'Cancelar' }, { label: 'Salvar', cls: '', id: 'dev-ok', onClick: () => saveDev() }],
      onMount: (el) => { const i = $('#dev-name', el), b = $('#dev-ok', el); const u = () => (b.disabled = !valid(i.value)); i.oninput = u; u(); setTimeout(() => i.focus(), 50); }
    });
    async function saveDev() { const v = $('#dev-name').value.trim(); if (!valid(v)) return false; S.device = v; await DB.setMeta('device', v); if (!first) snack('Nome do aparelho atualizado'); else afterDeviceReady(); return true; }
  }
  function deadlineText(g) {
    const parts = [];
    if (g.atrasadas.length) parts.push(`${g.atrasadas.length} atrasada${g.atrasadas.length > 1 ? 's' : ''}`);
    if (g.hoje.length) parts.push(`${g.hoje.length} vence${g.hoje.length > 1 ? 'm' : ''} hoje`);
    if (g.ate2.length) parts.push(`${g.ate2.length} vence${g.ate2.length > 1 ? 'm' : ''} em até 2 dias`);
    return parts.join(', ');
  }
  const fmtDT = (ms) => (ms ? `${SST.fmtDate(new Date(ms))} ${SST.fmtTime(new Date(ms))}` : 'Nunca');
  function notify(title, body) {
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then((r) => r.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }));
        else new Notification(title, { body, icon: 'icons/icon-192.png' });
        return true;
      }
    } catch (e) { /* */ }
    return false;
  }
  function openAvisos() {
    const A = S.avisos, perm = 'Notification' in window ? Notification.permission : 'unsupported';
    dialog({
      title: 'Avisos', icon: 'notifications',
      body: `<label class="switch"><span>Aviso de prazo das ações</span><input type="checkbox" id="av-prazo" ${A.prazo ? 'checked' : ''}></label>
        <label class="switch"><span>Lembrete semanal de exportação</span><input type="checkbox" id="av-exp" ${A.export ? 'checked' : ''}></label>
        <div class="small muted">Os avisos são verificados uma vez por dia, a partir das 08:00, quando o aplicativo é aberto.</div>
        <div class="small">Última exportação: <b>${fmtDT(A.lastExport)}</b></div>
        ${perm === 'granted' ? '' : perm === 'unsupported' ? '<div class="info">Este navegador não suporta notificações. Os avisos aparecem dentro do app.</div>' : `<div class="info">Notificações desativadas no navegador.</div><button class="btn outline sm" id="av-perm">${ic('notifications', 's16')}Ativar notificações</button>`}`,
      actions: [{ label: 'Fechar', onClick: () => { A.prazo = $('#av-prazo').checked; A.export = $('#av-exp').checked; lsSet('avisos', A); } },
        { label: 'Enviar aviso de teste', cls: 'outline', keep: true, onClick: () => { if (!notify('Foco na Prevenção: ações com prazo', 'Aviso de teste: as notificações estão funcionando')) snack('Aviso de teste: as notificações estão funcionando'); } }],
      onMount: (el) => { const b = $('#av-perm', el); if (b) b.onclick = async () => { const r = await Notification.requestPermission(); snack(r === 'granted' ? 'Notificações ativadas.' : 'Notificações não permitidas.'); }; }
    });
  }
  function dailyChecks() {
    const A = S.avisos, now = new Date(), today = SST.today();
    if (now.getHours() < 8 || A.lastCheckDay === today) return;
    A.lastCheckDay = today;
    if (A.prazo) {
      const g = SST.deadlineGroups(S.occ), t = deadlineText(g);
      if (t) { const items = [...g.atrasadas, ...g.hoje, ...g.ate2].slice(0, 5).map((o) => `#${o.id} - ${o.responsavelAcao || 'Sem responsável'} - ${o.prazoAcao}`).join('\n');
        if (!notify('Foco na Prevenção: ações com prazo', `${t}\n${items}`)) snack(`Ações com prazo: ${t}`); }
    }
    if (A.export && S.occ.length) {
      const oldest = Math.min(...S.occ.map((o) => o.timestamp || Date.now()));
      const base = A.lastExport || oldest, week = 7 * 86400000;
      if (Date.now() - base >= week && Date.now() - (A.lastReminder || 0) >= week) {
        A.lastReminder = Date.now();
        const msg = `Faltam exportar as ocorrências deste aparelho. Última exportação: ${A.lastExport ? SST.fmtDate(new Date(A.lastExport)) : 'Ainda não exportou'}`;
        if (!notify('Hora de exportar a planilha', msg)) setTimeout(() => snack('Hora de exportar a planilha. ' + msg), 4200);
      }
    }
    lsSet('avisos', A);
  }
  async function doInstall() { if (!S.installPrompt) return; S.installPrompt.prompt(); await S.installPrompt.userChoice; S.installPrompt = null; }

  function openAbout() {
    const v = $('#view'), prevTab = S.tab;
    $('#nav').classList.add('hidden'); $('#fab').classList.add('hidden');
    const email = 'suporte.ofertaoceano@gmail.com';
    const info = (icn, t, val, badge) => `<section class="card"><div class="row"><span style="color:var(--primary)">${ic(icn)}</span><div><div class="tiny muted bold">${t}</div><div class="bold">${val}</div><span class="pill" style="background:var(--primary-c);color:var(--primary);margin-top:4px">${badge}</span></div></div></section>`;
    v.innerHTML = `<div class="page" style="padding-bottom:24px">
      <div class="row"><button class="btn text" id="ab-back">${ic('arrow_back')}Voltar</button><div><div class="bold">Sobre o Aplicativo</div><div class="tiny muted">Foco na Prevenção • SST</div></div></div>
      <section class="card" style="align-items:center;text-align:center"><img src="img/logo.jpg" alt="" style="width:96px;height:96px;border-radius:20px"><div class="bold" style="font-size:22px;color:var(--primary)">Foco na Prevenção</div><div class="small muted">Sistema de Gestão & Registro de Ocorrências SST</div><span class="pill" style="background:var(--primary);color:var(--on-primary)">Versão ${VERSION}</span></section>
      ${info('person', 'Desenvolvedor', 'Mauro S.O.Candido', 'Engenharia de Software & Segurança do Trabalho')}
      ${info('shield', 'Finalidade do Aplicativo', 'App para registro de ocorrências de segurança SST.', 'Prevenção & Gestão Ativa de Incidentes')}
      ${info('verified', 'Versão do Sistema', VERSION, 'Edição Corporativa Oficial • PWA')}
      <section class="card"><div class="row">${ic('smartphone')}<div><div class="bold">Acesso PWA (iPhone, Android e PC)</div><div class="tiny muted">Uso via navegador sem lojas de aplicativos</div></div></div><div class="small">O sistema conta com arquitetura Progressive Web App (PWA). No iPhone (iOS), os colaboradores podem abrir o link no Safari, tocar em 'Compartilhar' e 'Adicionar à Tela de Início'. No Android e PC, a instalação ocorre diretamente pelo Chrome.</div></section>
      <section class="card"><div class="row">${ic('email')}<div><div class="bold">Contato e Suporte</div><div class="tiny muted">Canal oficial para dúvidas, melhorias e suporte técnico</div></div></div><div class="quote bold">${email}</div>
        <div class="row"><a class="btn grow" href="mailto:${email}?subject=${encodeURIComponent('[Foco na Prevenção] Suporte ao Aplicativo')}" style="text-decoration:none">${ic('send', 's16')}Enviar E-mail</a><button class="btn outline grow" id="ab-copy">${ic('content_copy', 's16')}Copiar E-mail</button></div></section>
      <section class="card"><div class="row">${ic('shield')}<div><div class="bold">Política de Privacidade</div><div class="tiny muted">Aplicativo de Relato de Incidentes</div></div></div><div class="small">Política de Privacidade do Aplicativo de Relato de Incidentes. Este aplicativo é uma ferramenta corporativa para registro de incidentes laborais. Os dados pessoais inseridos, como os nomes dos funcionários, são fornecidos diretamente pelo empregador para fins de relatório. O aplicativo não coleta, processa, nem compartilha dados com terceiros para outros fins que não os relatórios corporativos da empresa.</div>
        <div class="quote tiny" style="background:var(--primary-c)">Garantia de Privacidade: Ferramenta 100% corporativa, sem compartilhamento externo ou rastreamento comercial. Na versão web, os registros ficam somente no navegador deste aparelho.</div></section>
      <div class="tiny muted" style="text-align:center">Foco na Prevenção © 2026<br>Desenvolvido por Mauro S.O.Candido para Gestão de SST</div></div>`;
    v.scrollTop = 0;
    $('#ab-back').onclick = () => { $('#nav').classList.remove('hidden'); S.tab = prevTab; render(); };
    $('#ab-copy').onclick = async () => { try { await navigator.clipboard.writeText(email); snack('E-mail copiado para a área de transferência!'); } catch (e) { snack(email); } };
  }

  // ===== Aviso do dia anterior =====
  async function checkPreviousDay() {
    const last = await DB.getMeta('lastActiveDate', null), today = SST.today();
    if (!last || last === today) return;
    const list = S.occ.filter((o) => o.data === last);
    if (!list.length) { await DB.setMeta('lastActiveDate', today); return; }
    dialog({
      title: 'Aviso: Relatório do Dia Anterior', icon: 'warning', iconColor: '#B45309', dismissable: false,
      body: `<div>Foram identificadas ${list.length} ocorrência(s) registrada(s) no dia anterior (${last}).</div><div class="small muted">Para não perder essas informações, exporte o relatório em PDF padronizado antes de iniciar os registros de hoje.</div>`,
      actions: { col: true, list: [
        { label: 'Exportar PDF de Ontem e Limpar', cls: '', icon: 'picture_as_pdf', onClick: async () => { const r = await PDFREPORT.build(SST.sortByDateAsc(list), last, { device: S.device }); await DB.setMeta('lastActiveDate', today); deliverFile(r.blob, `Relatorio_SST_${last.replace(/\//g, '-')}.pdf`, 'Relatório PDF SST', 'pdf'); snack(`✓ Relatório de ${last} exportado em PDF e pasta zerada para o novo dia!`); } },
        { label: 'Zerar Pasta Sem Exportar', cls: 'text', onClick: async () => { await DB.setMeta('lastActiveDate', today); snack('Pasta de arquivos zerada. Pronto para os registros de hoje!'); } }
      ] }
    });
  }

  // ===== Inicialização =====
  function afterDeviceReady() {
    if ('Notification' in window && Notification.permission === 'default' && !lsGet('notifAsked', false)) {
      lsSet('notifAsked', true);
      setTimeout(() => dialog({ title: 'Ativar avisos?', icon: 'notifications', body: '<div class="small">Receba avisos de ações com prazo vencendo e lembrete semanal para exportar a planilha.</div>', actions: [{ label: 'Agora não' }, { label: 'Ativar', cls: '', onClick: () => Notification.requestPermission() }] }), 600);
    }
    checkPreviousDay(); dailyChecks();
  }
  async function init() {
    renderShell();
    try { await DB.open(); } catch (e) { $('#view').innerHTML = '<div class="empty">Este navegador bloqueou o armazenamento local. Abra o app em uma janela normal (não anônima) do Chrome ou Safari.</div>'; return; }
    S.email = await DB.getMeta('email', 'seguranca@empresa.com');
    S.device = await DB.getMeta('device', '');
    S.avisos = Object.assign(S.avisos, lsGet('avisos', {}));
    S.odLink = lsGet('odLink', '') || '';
    S.whys = {}; try { localStorage.removeItem('cincoPorques'); } catch (e) { /* ok */ }
    const draft = lsGet('draft', null); if (draft) S.form = Object.assign(defaultForm(), draft, { fotos: [], isSavedAndSynced: false, showSituacaoError: false });
    await reload(); render();
    if (!S.device) openDeviceName(true); else afterDeviceReady();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installPrompt = e; });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  document.addEventListener('DOMContentLoaded', init);
  window.__FOCO = { S, SST };
})();
