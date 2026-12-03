/* Relatório Técnico PDF — mesmo layout do OpenPdfExportService do app Android */
(function () {
  const C = {
    navy: [24, 43, 73], accent: [22, 101, 52], light: [248, 250, 252], rowAlt: [241, 245, 249], detail: [245, 247, 250],
    action: [240, 253, 244], dark: [30, 41, 59], muted: [100, 116, 139], border: [226, 232, 240], borderAction: [187, 247, 208], white: [255, 255, 255]
  };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  let logoData = null;
  async function loadLogo() {
    if (logoData) return logoData;
    try {
      const b = await (await fetch('img/logo.jpg')).blob();
      logoData = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
    } catch (e) { logoData = null; }
    return logoData;
  }
  function imgSize(dataUrl) {
    return new Promise((r) => { const i = new Image(); i.onload = () => r({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => r(null); i.src = dataUrl; });
  }

  async function build(list, dateStr, opts) {
    opts = opts || {};
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const W = 210, M = 12, CW = W - 2 * M, H = 297, BOTTOM = H - 16;
    const emit = `${SST.today()} ${SST.nowTime()}`;
    const logo = await loadLogo();
    let y = 0;
    let failedPhotos = 0, totalPhotos = 0;

    const font = (style, size, color) => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...(color || C.dark)); };
    const fill = (c) => doc.setFillColor(...c);
    const stroke = (c) => doc.setDrawColor(...c);
    const ensure = (h) => { if (y + h > BOTTOM) { doc.addPage(); y = 20; } };
    const wrap = (t, w) => doc.splitTextToSize(String(t || ''), w);

    // Cabeçalho de marca
    y = 12;
    stroke(C.border); fill(C.light); doc.roundedRect(M, y, CW, 32, 2, 2, 'FD');
    if (logo) doc.addImage(logo, 'JPEG', M + 3, y + 3, 20, 20);
    font('bold', 7.5, C.navy); doc.text('FOCO NA PREVENÇÃO', M + 13, y + 27, { align: 'center' });
    font('bold', 9.5, C.navy); doc.text(['RELATÓRIO TÉCNICO DE INVESTIGAÇÃO', 'DE OCORRÊNCIAS SST'], M + 27, y + 7);
    font('bold', 7.5, C.accent); doc.text('SISTEMA DE GESTÃO EM SEGURANÇA E SAÚDE OCUPACIONAL', M + 27, y + 17.5);
    font('normal', 6.3, C.muted); doc.text(['Registro Oficial de Quase-Acidentes, Atos Inseguros', 'e Condições de Risco (NR-01 / NR-12)'], M + 27, y + 21.5);
    const rx = W - M - 50;
    font('bold', 6.5, C.muted); doc.text('EMISSÃO:', rx, y + 9); doc.text('DATA BASE:', rx, y + 14); doc.text('VOLUME:', rx, y + 19);
    font('bold', 7, C.navy); doc.text(emit, rx + 15, y + 9); doc.text(dateStr, rx + 15, y + 14);
    font('bold', 7, C.accent); doc.text(`${list.length} registro(s)`, rx + 15, y + 19);
    if (opts.device) { font('normal', 6, C.muted); doc.text(`Aparelho: ${opts.device}`, rx, y + 23.5); }
    y += 36;

    // KPIs
    const cnt = (k) => list.filter((o) => SST.effectiveLevel(o).key === k).length;
    const kpis = [
      ['TOTAL DE RELATOS', list.length, C.light, C.navy, C.navy],
      ['CRÍTICO (VERMELHO)', cnt('CRITICAL'), hex(SST.RISK.CRITICAL.bg), hex(SST.RISK.CRITICAL.color), hex(SST.RISK.CRITICAL.text)],
      ['ALTO (LARANJA)', cnt('HIGH'), hex(SST.RISK.HIGH.bg), hex(SST.RISK.HIGH.color), hex(SST.RISK.HIGH.text)],
      ['MÉDIO (AMARELO)', cnt('MEDIUM'), hex(SST.RISK.MEDIUM.bg), hex(SST.RISK.MEDIUM.color), hex(SST.RISK.MEDIUM.text)],
      ['BAIXO (VERDE)', cnt('LOW'), hex(SST.RISK.LOW.bg), hex(SST.RISK.LOW.color), hex(SST.RISK.LOW.text)]
    ];
    const kw = (CW - 8) / 5;
    kpis.forEach((k, i) => {
      const x = M + i * (kw + 2);
      fill(k[2]); stroke(k[3]); doc.setLineWidth(0.4); doc.roundedRect(x, y, kw, 15, 1.5, 1.5, 'FD');
      font('bold', 5.8, k[4]); doc.text(k[0], x + kw / 2, y + 5, { align: 'center' });
      font('bold', 13, k[4]); doc.text(String(k[1]), x + kw / 2, y + 12.5, { align: 'center' });
    });
    doc.setLineWidth(0.2);
    y += 20;

    const banner = (t, color) => { ensure(10); fill(color || C.navy); doc.rect(M, y, CW, 7, 'F'); font('bold', 8.5, C.white); doc.text(t, M + 3, y + 4.8); y += 10; };
    banner('1. REGISTROS TÉCNICOS DETALHADOS DAS OCORRÊNCIAS');

    if (!list.length) { font('normal', 8.5, C.muted); doc.text('Nenhuma ocorrência registrada para o período selecionado.', M, y + 4); y += 10; }

    for (let idx = 0; idx < list.length; idx++) {
      const it = list[idx];
      const lv = SST.effectiveLevel(it), p = it.probabilidade, s = it.severidade, score = SST.effectiveScore(it);
      const half = (CW - 8) / 2;
      const kv = (o) => o.map(([k, v]) => [k, wrap(v, half - 30)]);
      const left = kv([
        ['Colaborador:', it.nomeColaborador ? `${it.nomeColaborador} (RE: ${it.registro || 'N/A'})` : 'Não identificado / Geral'],
        ['Local Específico:', it.local || 'Não informado'],
        ['Situação Encontrada:', SST.formatSituacao(it.situacaoCategoria, it.situacaoItem) || 'Não informada'],
        ['Perigo Identificado:', it.perigo || 'Não especificado'],
        ['Causa Raiz (6M):', it.categoriaCausa ? `${it.categoriaCausa} — ${it.causa}` : (it.causa || 'A apurar')]
      ]);
      const valid = [];
      if ((it.responsavelValidacao || '').trim()) valid.push(`Supervisor: ${it.responsavelValidacao.trim()}`);
      if ((it.validacaoEhs || '').trim()) valid.push(`EHS: ${it.validacaoEhs.trim()}`);
      const right = kv([
        ['Setor / Área:', it.setor || 'Não informado'],
        ['Classificação SST:', it.classificacao || 'SST'],
        ['Matriz Risco (P×S):', `Prob. ${p} × Sev. ${s} = Score ${score} (${it.prioridade || lv.priority})`],
        ['Status da Ação:', `${it.statusAcao}${it.responsavelAcao ? ' | Resp: ' + it.responsavelAcao : ''}${it.prazoAcao ? ' | Prazo: ' + it.prazoAcao : ''}`]
      ]);
      const colH = (arr) => arr.reduce((a, [, v]) => a + Math.max(1, v.length) * 3.1 + 1, 0);
      const infoH = Math.max(colH(left), colH(right)) + 3;
      const relato = wrap(it.relatoDetalhes || 'Sem relato ou circunstâncias detalhadas informadas.', CW - 8);
      const cx = SST.isCanceled(it);
      const acaoLines = cx ? wrap('Motivo do cancelamento: ' + SST.extractCancelReason(it), CW - 8) : [];
      acaoLines.push(...wrap('Ação Imediata: ' + (it.acaoTomada || 'Nenhuma ação imediata registrada.'), CW - 8));
      if (it.acaoPreventiva) acaoLines.push(...wrap('Ação Preventiva: ' + it.acaoPreventiva, CW - 8));
      if (it.descricaoSolucao || SST.normEficacia(it.avaliacaoEficacia) !== 'Pendente') {
        acaoLines.push(...wrap(`${it.descricaoSolucao ? 'Solução: ' + it.descricaoSolucao + ' | ' : ''}Eficácia: ${SST.normEficacia(it.avaliacaoEficacia)}`, CW - 8));
      }
      if (valid.length) acaoLines.push(...wrap(valid.join(' | '), CW - 8));
      const relH = relato.length * 3.1 + 7, acH = acaoLines.length * 3.1 + 7;

      ensure(10 + infoH + relH + 4);
      const top = y;
      // cabeçalho do card
      fill(C.rowAlt); stroke(C.border); doc.rect(M, y, CW, 8, 'FD');
      font('bold', 8, C.navy); const head = `#${String(idx + 1).padStart(2, '0')} | `;
      doc.text(head, M + 2.5, y + 5.3);
      let hx = M + 2.5 + doc.getTextWidth(head);
      font('bold', 7.5, C.dark); const dt = `${it.data} às ${it.hora} — `; doc.text(dt, hx, y + 5.3); hx += doc.getTextWidth(dt);
      font('bold', 7.5, C.navy); doc.text(`${it.ocorrencia || 'Relato SST'}  (ID ${it.id})`, hx, y + 5.3);
      const badge = cx ? 'CANCELADO' : `RISCO: ${lv.fullLabel}`; font('bold', 6.5, cx ? hex('#475569') : hex(lv.text));
      const bw = doc.getTextWidth(badge) + 5; fill(cx ? hex('#E2E8F0') : hex(lv.bg)); stroke(cx ? hex('#64748B') : hex(lv.color)); doc.roundedRect(M + CW - bw - 2, y + 1.6, bw, 4.8, 1, 1, 'FD');
      doc.text(badge, M + CW - bw / 2 - 2, y + 4.9, { align: 'center' });
      y += 9.5;
      const drawCol = (arr, x) => {
        let yy = y + 2;
        arr.forEach(([k, v]) => { font('bold', 6.6, C.muted); doc.text(k, x, yy); font('normal', 7, C.dark); doc.text(v, x + 28, yy); yy += Math.max(1, v.length) * 3.1 + 1; });
      };
      drawCol(left, M + 3); drawCol(right, M + 6 + half);
      y += infoH;
      // relato
      ensure(relH); fill(C.detail); stroke(C.border); doc.rect(M + 2, y, CW - 4, relH - 1, 'FD');
      font('bold', 6.5, C.navy); doc.text('DESCRIÇÃO CIRCUNSTANCIADA DO FATO / RELATO:', M + 4, y + 4);
      font('normal', 7, C.dark); doc.text(relato, M + 4, y + 7.5); y += relH;
      // ação
      ensure(acH); fill(C.action); stroke(C.borderAction); doc.rect(M + 2, y, CW - 4, acH - 1, 'FD');
      font('bold', 6.5, C.accent); doc.text('PLANO DE AÇÃO IMEDIATA, CONTENÇÃO E AÇÃO PREVENTIVA DEFINITIVA:', M + 4, y + 4);
      font('normal', 7, C.dark); doc.text(acaoLines, M + 4, y + 7.5); y += acH;

      // fotos
      const fotos = (it.fotos || []).map((f, i) => ({ src: f, title: (it.fotos.length === 1 ? (it.fotoDepois ? 'EVIDÊNCIA DO RELATO (ANTES)' : 'EVIDÊNCIA DO RELATO') : `FOTO #${i + 1} DO RELATO`), sub: 'Registro de campo da condição/ato no ato da constatação.', color: C.navy }));
      if (it.fotoDepois) fotos.push({ src: it.fotoDepois, title: 'EVIDÊNCIA (DEPOIS / RESOLVIDO)', sub: 'Comprovação da ação corretiva/preventiva concluída.', color: C.accent });
      if (fotos.length) {
        ensure(8); font('bold', 6.5, C.navy); doc.text(`REGISTRO FOTOGRÁFICO DO RELATO / EVIDÊNCIAS VISUAIS (${fotos.length} foto(s)):`, M + 3, y + 3); y += 5;
        const pw = (CW - 10) / 2, ph = 55;
        for (let i = 0; i < fotos.length; i += 2) {
          ensure(ph + 12);
          for (let j = 0; j < 2 && i + j < fotos.length; j++) {
            const f = fotos[i + j], x = M + 3 + j * (pw + 4);
            totalPhotos++;
            stroke(C.border); fill(C.white); doc.rect(x, y, pw, ph + 9, 'FD');
            font('bold', 6, f.color); doc.text(f.title, x + 2, y + 3.5);
            font('normal', 5.6, C.muted); doc.text(f.sub, x + 2, y + 6.5);
            const sz = await imgSize(f.src);
            if (sz) {
              const r = Math.min((pw - 4) / sz.w, (ph - 2) / sz.h), iw = sz.w * r, ih = sz.h * r;
              try { doc.addImage(f.src, f.src.startsWith('data:image/png') ? 'PNG' : 'JPEG', x + (pw - iw) / 2, y + 8 + (ph - 2 - ih) / 2, iw, ih); }
              catch (e) { failedPhotos++; font('italic', 7, C.muted); doc.text('Imagem indisponível ou removida', x + pw / 2, y + 8 + ph / 2, { align: 'center' }); }
            } else { failedPhotos++; font('italic', 7, C.muted); doc.text('Imagem indisponível ou removida', x + pw / 2, y + 8 + ph / 2, { align: 'center' }); }
          }
          y += ph + 11;
        }
      }
      stroke(C.border); doc.setLineWidth(0.3); doc.line(M, y + 1, M + CW, y + 1); doc.setLineWidth(0.2);
      y += 5;
      void top;
    }

    // Termo de encerramento
    ensure(62);
    banner('2. TERMO DE ENCERRAMENTO E VALIDAÇÃO TÉCNICA FORMAL', C.accent);
    font('normal', 7, C.dark);
    const termo = wrap('Certificamos para os devidos fins de conformidade com as Normas Regulamentadoras (NR-01/NR-12) que as ocorrências e ações corretivas foram apuradas tecnicamente, tendo sido direcionadas aos responsáveis para imediato cumprimento.', CW - 4);
    doc.text(termo, M + 2, y + 2); y += termo.length * 3.2 + 14;
    const sig = (x, t, l1, l2) => {
      font('normal', 7.5, C.dark); doc.text('_____________________________________', x, y);
      font('bold', 7.2, C.navy); doc.text(t, x, y + 4.5);
      font('normal', 6.5, C.muted); doc.text(l1, x, y + 9); doc.text(l2, x, y + 13);
    };
    sig(M + 4, 'RESPONSÁVEL TÉCNICO DE SEGURANÇA (SST)', 'Nome: _____________________________________', 'Reg. Profissional / MTE: _________  Data: ___/___/______');
    sig(M + CW / 2 + 4, 'SUPERVISOR / GESTOR DA ÁREA ENVOLVIDA', 'Nome: _____________________________________', 'Cargo / Setor: _________________  Data: ___/___/______');
    y += 20;
    font('italic', 6.2, C.muted);
    doc.text(`Documento gerado e validado eletronicamente através do aplicativo oficial Foco na Prevenção SST em ${emit}`, W / 2, y, { align: 'center' });

    // cabeçalho/rodapé em todas as páginas
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      if (i > 1) {
        font('bold', 6.5, C.navy); doc.text('FOCO NA PREVENÇÃO SST / GESTÃO DE SEGURANÇA E SAÚDE OCUPACIONAL — RELATÓRIO TÉCNICO', M, 9);
        font('normal', 6.5, C.muted); doc.text(`Data Base: ${dateStr}`, W - M, 9, { align: 'right' });
        stroke(C.border); doc.line(M, 11, W - M, 11);
      }
      stroke(C.border); doc.line(M, H - 11, W - M, H - 11);
      font('normal', 6, C.muted); doc.text('Documento Técnico de SST — Conforme Diretrizes da NR-01 / NR-12 — Confidencial e Auditável', M, H - 7);
      font('bold', 6.5, C.navy); doc.text(`Página ${i}`, W - M, H - 7, { align: 'right' });
    }
    return { blob: doc.output('blob'), failedPhotos, totalPhotos };
  }

  window.PDFREPORT = { build };
})();
