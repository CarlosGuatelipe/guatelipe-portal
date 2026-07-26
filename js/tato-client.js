/**
 * ==========================================================================
 * TATO.ia — ASSISTENTE DO PORTAL DO CLIENTE
 * Reutiliza o design do widget do portfólio (css/tato-ai.css) e responde
 * usando os dados REAIS do projeto (PortalStore). Nunca inventa: só fala o
 * que existe no "CRM". Pronto para plugar a Claude API depois (ver replyFor).
 * ==========================================================================
 */
(function () {
  'use strict';
  const S = window.PortalStore;
  const WA = { phone: '5531999191545', display: '(31) 99919-1545' };

  /* ---- helpers de dados ---- */
  const MONTHS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const fmtDate = (iso) => { if (!iso) return '—'; const d = new Date(iso); return `${d.getDate()} de ${MONTHS[d.getMonth()]}. de ${d.getFullYear()}`; };
  const fmtMoney = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  const daysLeft = (iso) => Math.round((new Date(iso) - new Date()) / 86400000);

  /* ---- base de conhecimento orientada a dados ---- */
  const KB = [
    { keys: ['ola','olá','oi','opa','bom dia','boa tarde','boa noite','tato','tudo bem','ajuda','ajudar'],
      resp: () => { const c = S.client(); return {
        text: `Olá, **${c.name}**! Sou o **TATO.ia**, seu assistente do projeto. 🤖\n\nConheço tudo sobre o seu projeto: status, prazos, arquivos, pagamentos, domínio, hospedagem e SEO. O que você quer saber?`,
        chips: ['Como está meu projeto?','Quanto falta?','Existe alguma pendência?','Meu site já está online?'] }; } },

    { keys: ['como esta','como está','status','andamento','projeto','resumo','geral','situacao','situação'],
      resp: () => { const p = S.project(); const active = p.timeline.find(t=>t.state==='active'); return {
        text: `Seu projeto **${p.name}** está **${p.progress}% concluído**. ✅\n\nEtapa atual: **${active ? active.label : 'finalização'}**.\nEntrega prevista: **${fmtDate(p.due)}** (${daysLeft(p.due)>0?`faltam ${daysLeft(p.due)} dias`:'concluído'}).\nÚltima atualização: há pouco.`,
        actions: [{ text: '📊 Ver painel do projeto', nav: `#/project/${p.id}` }],
        chips: ['Qual etapa estamos?','Quanto falta?','Quem está no projeto?'] }; } },

    { keys: ['quanto falta','falta','restante','prazo','quando','entrega','entregue','termina','pronto'],
      resp: () => { const p = S.project(); const dl = daysLeft(p.due); return {
        text: dl > 0
          ? `Faltam **${100-p.progress}%** para concluir. A entrega está prevista para **${fmtDate(p.due)}** — ou seja, **${dl} dias** a partir de hoje. ⏳`
          : `Boa notícia: o projeto **${p.name}** já foi **concluído**! 🎉`,
        actions: [{ text: '🗓️ Ver cronograma', nav: '#/timeline' }], chips: ['Qual etapa estamos?','Existe alguma pendência?'] }; } },

    { keys: ['etapa','fase','estamos','linha do tempo','cronograma','timeline'],
      resp: () => { const p = S.project(); const done = p.timeline.filter(t=>t.state==='done'); const active = p.timeline.find(t=>t.state==='active'); const todo = p.timeline.filter(t=>t.state==='todo');
        return { text: `No cronograma do **${p.name}**:\n\n✅ Concluídas: **${done.map(t=>t.label).join(', ') || '—'}**\n🟢 Em andamento: **${active ? active.label : '—'}**\n⬜ A fazer: **${todo.map(t=>t.label).join(', ') || 'nada, tudo pronto!'}**`,
        actions: [{ text: '🗓️ Abrir cronograma', nav: '#/timeline' }] }; } },

    { keys: ['pendencia','pendência','pendente','falta algo','pendencias','preciso fazer','de mim'],
      resp: () => { const p = S.project(); const ck = p.checklist.filter(c=>!c.done); const pay = S.pendingPayments();
        let t = ck.length ? `Há **${ck.length} item(ns)** no seu checklist:\n${ck.map(c=>`• ${c.label}`).join('\n')}` : `Seu checklist está **em dia** — nada pendente do seu lado. ✅`;
        if (pay > 0) t += `\n\n💳 Há também **${pay} fatura(s)** em aberto.`;
        return { text: t, actions: pay>0?[{ text:'💳 Ver pagamentos', nav:'#/payments' }]:[{ text:'📂 Ver projeto', nav:`#/project/${p.id}` }] }; } },

    { keys: ['dominio','domínio','dns','ssl','cloudflare','configurado'],
      resp: () => { const d = S.get().domain; return {
        text: `Seu domínio **${d.name}** está **configurado e ativo**. 🌐\n\n• DNS: **${d.dns}**\n• SSL: **${d.ssl}** (até ${fmtDate(d.sslValidUntil)})\n• Cloudflare: **${d.cloudflare}**`,
        actions: [{ text: '🌐 Ver detalhes do domínio', nav: '#/domain' }] }; } },

    { keys: ['online','no ar','publicado','site esta','site está','hospedagem','servidor','deploy'],
      resp: () => { const h = S.get().hosting; return {
        text: `Sim, seu site está **${h.status}**! 🟢\n\n• Servidor: **${h.server}**\n• Disponibilidade: **${h.uptime}%**\n• Último deploy: recente\n• Backups: **${h.backups}**`,
        actions: [{ text: '🖥️ Ver hospedagem', nav: '#/hosting' }] }; } },

    { keys: ['logo','arquivo','arquivos','enviaram','enviado','mockup','contrato','nota','baixar','download','manual'],
      resp: () => { const files = S.get().files; const preview = files.slice(0,5); return {
        text: `Você tem **${files.length} arquivos** disponíveis. 📁 Os mais recentes:\n${preview.map(f=>`• ${f.name} (${f.category})`).join('\n')}\n\nTodos podem ser baixados na área de Arquivos.`,
        actions: [{ text: '📁 Abrir arquivos', nav: '#/files' }] }; } },

    { keys: ['pagamento','parcela','fatura','pagar','valor','pix','boleto','cobranca','cobrança','pendente pagar'],
      resp: () => { const pay = S.get().payments; const paid = pay.history.filter(h=>h.status==='paid').reduce((a,b)=>a+b.amount,0); const pend = pay.history.filter(h=>h.status==='pending');
        return { text: `Resumo financeiro:\n\n• Total: **${fmtMoney(pay.total)}**\n• Pago: **${fmtMoney(paid)}**\n• Em aberto: **${fmtMoney(pay.total-paid)}**${pend.length?`\n\nPróximo vencimento: **${fmtDate(pend[0].date)}** (${fmtMoney(pend[0].amount)}).`:'\n\nTudo quitado! ✅'}`,
        actions: [{ text: '💳 Ver pagamentos', nav: '#/payments' }] }; } },

    { keys: ['visitante','visitantes','analytics','trafego','tráfego','acesso','acessos','hoje','visitas','conversao','conversão'],
      resp: () => { const a = S.get().analytics; return {
        text: `Hoje seu site teve **${a.visitorsToday} visitantes** (${a.visitorsTrend>0?'+':''}${a.visitorsTrend}% vs. ontem). 📈\n\n• Conversão: **${a.conversions}%**\n• Tempo médio: **${a.avgTime}**\n• Principal origem: **${a.sources[0].label}** (${a.sources[0].value}%)`,
        actions: [{ text: '📈 Ver analytics', nav: '#/analytics' }] }; } },

    { keys: ['seo','performance','google','core web','desempenho','velocidade','indexado'],
      resp: () => { const s = S.get().seo; return {
        text: `Seu SEO está **excelente**! 🚀\n\n• Performance: **${s.performance}/100**\n• SEO: **${s.seo}/100**\n• Acessibilidade: **${s.accessibility}/100**\n• LCP: **${s.lcp}** · Indexado no Google: **${s.indexed?'Sim':'Não'}**`,
        actions: [{ text: '🔎 Ver relatório SEO', nav: '#/seo' }] }; } },

    { keys: ['quem','equipe','time','trabalhando','responsavel','responsável','dev'],
      resp: () => { const p = S.project(); return {
        text: `Trabalhando no **${p.name}**:\n${p.team.map(m=>`• **${m.name}** — ${m.role}`).join('\n')}`,
        actions: [{ text: '👥 Ver projeto', nav: `#/project/${p.id}` }] }; } },

    { keys: ['atualizacao','atualização','ultima','última','novidade','mudou','novidades'],
      resp: () => { const n = S.get().notifications[0]; const p = S.project(); return {
        text: `A última atualização foi: ${n ? n.text.replace(/<\/?b>/g,'**') : `progresso em ${p.progress}%`}\n\nQuer que eu te leve para lá?`,
        actions: [{ text: '🔔 Ver atividade', nav: '#/dashboard' }] }; } },

    { keys: ['mensagem','mensagens','falar','conversar','chat','contato'],
      resp: () => { const u = S.unreadMessages(); return {
        text: u>0 ? `Você tem **${u} mensagem(ns) não lida(s)** do Carlos Guatelipe. 💬` : `Você está em dia com as mensagens. Quer abrir o chat?`,
        actions: [{ text: '💬 Abrir mensagens', nav: '#/messages' }, { text: '📱 Falar no WhatsApp', wa: true }] }; } },

    { keys: ['solicitar','solicitacao','solicitação','alteracao','alteração','pedido','mudar','ajuste'],
      resp: () => ({ text: `Você pode abrir uma **solicitação de alteração** a qualquer momento — o time é notificado na hora e responde por aqui. Quer abrir uma agora?`,
        actions: [{ text: '📝 Nova solicitação', nav: '#/requests' }] }) },

    { keys: ['obrigado','obrigada','valeu','show','otimo','ótimo','perfeito','legal','top'],
      resp: () => ({ text: `Por nada! 😊 Estou aqui 24/7 para o que você precisar sobre o projeto. É só chamar.`,
        chips: ['Como está meu projeto?','Quanto falta?'] }) },
  ];

  function normalize(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); }

  // ➜ Ponto de plug da Claude API: troque replyFor() por uma chamada ao backend
  //   passando o contexto do PortalStore.get() como system prompt/tools.
  function replyFor(msg) {
    const q = normalize(msg);
    let best = null, score = 0;
    for (const item of KB) {
      let s = 0;
      for (const k of item.keys) { const nk = normalize(k); if (q.includes(nk)) s += nk.length > 4 ? 2 : 1; }
      if (s > score) { score = s; best = item; }
    }
    if (best && score > 0) return best.resp();
    const p = S.project();
    return { text: `Ainda estou aprendendo essa! 🤔 Mas posso te ajudar com **status, prazo, arquivos, pagamentos, domínio, hospedagem, SEO e analytics** do projeto **${p.name}**. O que você quer saber?`,
      chips: ['Como está meu projeto?','Existe alguma pendência?','Meu site já está online?'], actions: [{ text:'📱 Falar com o Carlos', wa:true }] };
  }

  /* ---------------------------------------------------------- widget UI */
  const UI = {
    open: false, typing: false, el: {},
    init() { this.build(); this.bind(); },
    build() {
      const wrap = document.createElement('div');
      wrap.className = 'tato-fab-container';
      wrap.innerHTML = `
        <div class="tato-tooltip" id="tatoTooltip" role="dialog">
          <div class="tato-tooltip-header"><div class="tato-tooltip-badge"><span></span> TATO.ia ONLINE</div>
            <button class="tato-tooltip-close" id="tatoTipClose" aria-label="Fechar">&times;</button></div>
          <p>👋 Sou o <strong>TATO.ia</strong>. Pergunte qualquer coisa sobre o seu projeto!</p>
        </div>
        <button class="tato-fab" id="tatoFab" type="button" aria-label="Abrir assistente TATO.ia">
          <span class="tato-status-dot"></span>
          <div class="tato-fab-avatar">
            <svg class="tato-fab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="4" y="8" width="16" height="12" rx="4" fill="rgba(20,121,255,0.2)"></rect><path d="M12 2v4"></path>
              <circle cx="9" cy="14" r="1.5" fill="#68d7ff"></circle><circle cx="15" cy="14" r="1.5" fill="#68d7ff"></circle><path d="M10 18h4" stroke-linecap="round"></path></svg>
            <svg class="tato-fab-close-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </div>
        </button>
        <div class="tato-widget" id="tatoWidget" role="region" aria-label="Chat TATO.ia">
          <div class="tato-header">
            <div class="tato-header-info">
              <div class="tato-avatar-wrapper"><img class="tato-avatar-img" src="images/guatelipe-badge.jpg" alt="TATO.ia"></div>
              <div class="tato-header-title"><strong>TATO<span>.ia</span></strong>
                <small><span class="tato-online-pulse"></span> Conectado ao seu projeto</small></div>
            </div>
            <div class="tato-header-actions">
              <button class="tato-header-btn wa-btn" id="tatoWa" title="WhatsApp" aria-label="WhatsApp">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/></svg></button>
              <button class="tato-header-btn" id="tatoClose" title="Fechar" aria-label="Fechar">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
            </div>
          </div>
          <div class="tato-messages" id="tatoMsgs"></div>
          <div class="tato-chips-container" id="tatoChips"></div>
          <form class="tato-input-bar" id="tatoForm">
            <div class="tato-input-wrapper"><input type="text" class="tato-input" id="tatoInput" placeholder="Pergunte sobre seu projeto..." autocomplete="off" required></div>
            <button type="submit" class="tato-send-btn" aria-label="Enviar">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg></button>
          </form>
          <div class="tato-footer-brand">Powered by <strong>TATO.ia</strong> • Guatelipe Web Development</div>
        </div>`;
      document.body.appendChild(wrap);
      this.el = {
        fab: wrap.querySelector('#tatoFab'), widget: wrap.querySelector('#tatoWidget'),
        tooltip: wrap.querySelector('#tatoTooltip'), tipClose: wrap.querySelector('#tatoTipClose'),
        close: wrap.querySelector('#tatoClose'), wa: wrap.querySelector('#tatoWa'),
        msgs: wrap.querySelector('#tatoMsgs'), chips: wrap.querySelector('#tatoChips'),
        form: wrap.querySelector('#tatoForm'), input: wrap.querySelector('#tatoInput')
      };
      // saudação inicial + chips
      const greet = KB[0].resp();
      this.addBot(greet.text, greet); this.renderChips(greet.chips);
      setTimeout(() => { if (!this.open) this.el.tooltip.classList.add('visible'); }, 2600);
    },
    bind() {
      this.el.fab.addEventListener('click', () => this.toggle());
      this.el.close.addEventListener('click', () => this.hide());
      this.el.tipClose.addEventListener('click', () => this.el.tooltip.classList.remove('visible'));
      this.el.wa.addEventListener('click', () => window.open(`https://wa.me/${WA.phone}?text=${encodeURIComponent('Olá! Sou cliente e vim pelo portal.')}`,'_blank'));
      this.el.form.addEventListener('submit', (e) => { e.preventDefault(); const v = this.el.input.value.trim(); if (!v) return; this.el.input.value=''; this.send(v); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.open) this.hide(); });
    },
    toggle() { this.open ? this.hide() : this.show(); },
    show() { this.open = true; this.el.tooltip.classList.remove('visible'); this.el.fab.classList.add('open'); this.el.widget.classList.add('open'); setTimeout(()=>this.el.input.focus(),300); },
    hide() { this.open = false; this.el.fab.classList.remove('open'); this.el.widget.classList.remove('open'); },
    renderChips(list) {
      const chips = list && list.length ? list : ['Como está meu projeto?','Quanto falta?','Meu site já está online?','Existe alguma pendência?'];
      this.el.chips.innerHTML = chips.map(c=>`<button class="tato-chip" data-ask="${c.replace(/"/g,'&quot;')}">${c}</button>`).join('');
      this.el.chips.querySelectorAll('.tato-chip').forEach(b=>b.addEventListener('click',()=>this.send(b.getAttribute('data-ask'))));
    },
    send(text) {
      this.addUser(text); this.showTyping();
      const delay = Math.min(1100, Math.max(500, text.length*18));
      setTimeout(() => {
        this.hideTyping();
        const r = replyFor(text);
        this.addBot(r.text, r);
        if (r.chips) this.renderChips(r.chips);
      }, delay);
    },
    fmt(t) {
      var e = String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
      return e.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
    },
    time() { const d = new Date(); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; },
    addUser(text) {
      const d = document.createElement('div'); d.className='tato-msg user';
      d.innerHTML = `<div class="tato-msg-bubble">${this.fmt(text)}</div><span class="tato-msg-time">${this.time()}</span>`;
      this.el.msgs.appendChild(d); this.scroll();
    },
    addBot(text, data) {
      const d = document.createElement('div'); d.className='tato-msg bot';
      let actions = '';
      if (data && data.actions && data.actions.length) {
        actions = `<div class="tato-action-group">${data.actions.map((a,i)=>`<button type="button" class="tato-action-btn ${a.wa?'wa-action':''}" data-i="${i}"><span>${a.text}</span></button>`).join('')}</div>`;
      }
      d.innerHTML = `<div class="tato-msg-bubble">${this.fmt(text)}${actions}</div><span class="tato-msg-time">${this.time()}</span>`;
      if (data && data.actions) {
        d.querySelectorAll('.tato-action-btn').forEach(btn=>btn.addEventListener('click',()=>{
          const a = data.actions[+btn.getAttribute('data-i')];
          if (a.wa) window.open(`https://wa.me/${WA.phone}`,'_blank');
          if (a.nav) { location.hash = a.nav; this.hide(); }
        }));
      }
      this.el.msgs.appendChild(d); this.scroll();
    },
    showTyping() { this.typing=true; const d=document.createElement('div'); d.className='tato-typing-indicator'; d.id='tatoTyping'; d.innerHTML='<span></span><span></span><span></span>'; this.el.msgs.appendChild(d); this.scroll(); },
    hideTyping() { this.typing=false; const t=document.getElementById('tatoTyping'); if(t)t.remove(); },
    scroll() { this.el.msgs.scrollTop = this.el.msgs.scrollHeight; }
  };

  window.TatoClient = { open: () => UI.show(), ask: (q) => { UI.show(); setTimeout(()=>UI.send(q), 350); } };

  function boot() { (S.ready || Promise.resolve()).then(() => UI.init()); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
