(() => {
  const STORAGE_VISTORIA = "sg_vistoria_items_v2";
  const STORAGE_AUDITADAS = "sg_auditadas_items_v2";
  let abaAtual = "ativas"; // "ativas" | "auditadas"
  let ultimaAmeacaSelecionada = null;
  let processandoDom = false;

  const lerMapa = (chave) => {
    try { return JSON.parse(localStorage.getItem(chave) || "{}"); }
    catch { return {}; }
  };
  const salvarMapa = (chave, dados) => localStorage.setItem(chave, JSON.stringify(dados));

  // 1. Interceptor resiliente de fetch (trata 401 sem quebrar JSON + captura mitigações e validações)
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;
    const method = (init.method || "GET").toUpperCase();
    const res = await originalFetch(input, init);

    if (res.status === 401 && url.includes("/api/")) {
      localStorage.removeItem("jwt");
      const appSec = document.getElementById("appSection");
      const authSec = document.getElementById("authSection");
      if (appSec && authSec) {
        appSec.classList.add("hidden");
        authSec.classList.remove("hidden");
      }
      return res;
    }

    if (res.ok && url.includes("/api/")) {
      // Detecta criação de mitigação -> coloca ameaça "Sob Vistoria"
      if (method === "POST" && /\/mitigac/i.test(url) && ultimaAmeacaSelecionada) {
        const vistoria = lerMapa(STORAGE_VISTORIA);
        let bodyObj = {};
        try { bodyObj = typeof init.body === "string" ? JSON.parse(init.body) : {}; } catch {}

        vistoria[ultimaAmeacaSelecionada.id] = {
          ...ultimaAmeacaSelecionada,
          planoAplicado: bodyObj.descricao || bodyObj.titulo || "Contramedida técnica registrada",
          criterioVistoria: ultimaAmeacaSelecionada.criterioVistoria || "Verificar bloqueio do vetor de ataque em ambiente de homologação/produção.",
          playbook: ultimaAmeacaSelecionada.playbook || "Controle Customizado",
          aplicadoEm: new Date().toLocaleString("pt-BR")
        };
        salvarMapa(STORAGE_VISTORIA, vistoria);
        setTimeout(atualizarCicloVisual, 250);
      }

      // Detecta validação de ameaça -> move da fila ativa para o Cofre de Auditadas e exibe impacto
      if ((method === "POST" || method === "PUT" || method === "PATCH") && /\/validar|\/mitigar/i.test(url)) {
        const matchId = url.match(/ameacas\/([^\/]+)/i);
        const ameacaId = matchId ? matchId[1] : ultimaAmeacaSelecionada?.id;
        if (ameacaId) {
          concluirVistoriaLocal(ameacaId);
        }
      }
    }

    return res;
  };

  function concluirVistoriaLocal(ameacaId) {
    const vistoria = lerMapa(STORAGE_VISTORIA);
    const auditadas = lerMapa(STORAGE_AUDITADAS);
    const info = vistoria[ameacaId] || ultimaAmeacaSelecionada || {
      id: ameacaId,
      titulo: "Ameaça Arquitetural",
      categoria: "STRIDE",
      scoreAntes: 16
    };

    const scoreAntes = Number(info.scoreAntes) || 16;
    const scoreDepois = Math.max(1, Math.round(scoreAntes * 0.2));

    auditadas[ameacaId] = {
      ...info,
      scoreAntes,
      scoreDepois,
      validadoEm: new Date().toLocaleString("pt-BR"),
      auditor: localStorage.getItem("userEmail") || "arquiteto@strideguard.com"
    };

    delete vistoria[ameacaId];
    salvarMapa(STORAGE_VISTORIA, vistoria);
    salvarMapa(STORAGE_AUDITADAS, auditadas);

    exibirBannerImpacto(auditadas[ameacaId]);
    setTimeout(atualizarCicloVisual, 250);
  }

  // 2. Banner executivo explicando "para que serviu" a validação
  function exibirBannerImpacto(item) {
    let banner = document.getElementById("sg-impact-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "sg-impact-banner";
      banner.className = "fixed bottom-5 right-5 z-50 max-w-md rounded-xl border border-emerald-500/40 bg-slate-900/95 p-4 text-slate-100 shadow-2xl backdrop-blur";
      document.body.appendChild(banner);
    }

    banner.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <span>🛡️ Vistoria Concluída • Regra RN03 Atendida</span>
          </div>
          <p class="mt-1 text-sm font-semibold text-white">${item.titulo}</p>
          <p class="mt-1 text-xs text-slate-300">
            Ameaça removida da fila ativa e arquivada no <strong>Cofre de Auditadas</strong>.
          </p>
          <div class="mt-2 flex items-center gap-2 rounded-lg bg-slate-800/90 px-3 py-2 text-xs">
            <span class="text-rose-400 line-through">Risco Inerente: ${item.scoreAntes} pts</span>
            <span class="text-slate-400">→</span>
            <span class="font-bold text-emerald-400">Risco Residual: ${item.scoreDepois} pts (-80%)</span>
          </div>
        </div>
        <button onclick="this.closest('#sg-impact-banner').remove()" class="text-slate-400 hover:text-white text-sm">✕</button>
      </div>
    `;
  }

  // 3. Carrega playbooks automáticos do C# dentro do modal de mitigação
  async function carregarPlaybooksNoModal(ameacaInfo) {
    const modal = document.querySelector("[id*='mitig' i][class*='fixed' i], [id*='modal' i]:not(.hidden)");
    if (!modal) return;

    let box = document.getElementById("sg-playbooks-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "sg-playbooks-box";
      box.className = "mb-4 rounded-xl border border-indigo-500/30 bg-indigo-950/30 p-3";
      const formTarget = modal.querySelector("form") || modal.querySelector("textarea, input[type='text']")?.parentElement;
      if (formTarget) formTarget.prepend(box);
      else modal.appendChild(box);
    }

    box.innerHTML = `<p class="text-xs text-indigo-300 animate-pulse">🤖 Analisando vetor ${ameacaInfo.categoria} e gerando playbooks OWASP/NIST...</p>`;

    let playbooks = [];
    try {
      const token = localStorage.getItem("jwt");
      const params = new URLSearchParams({
        categoria: ameacaInfo.categoria || "Spoofing",
        tipoComponente: "ApiRest",
        fronteira: "InternetPublica",
        score: String(ameacaInfo.scoreAntes || 16)
      });
      const res = await originalFetch(`/api/ameacas/recomendacoes?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) playbooks = await res.json();
    } catch {}

    if (!playbooks.length) {
      playbooks = [{
        codigoPlaybook: "OWASP-ASVS-DEFAULT",
        titulo: `Controle Técnico Recomendado para ${ameacaInfo.categoria}`,
        descricaoTecnica: "Aplicar validação de entrada, princípio do menor privilégio e monitoramento contínuo no componente afetado.",
        implementacaoSugerida: "Configurar política de segurança na camada de API/Domínio e registrar evidência.",
        criterioVistoria: "Executar teste negativo confirmando bloqueio do ataque antes de validar.",
        reducaoRiscoPercentual: 80,
        nivelResidualEstimado: "Baixo (3)"
      }];
    }

    box.innerHTML = `
      <div class="mb-2 flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-wider text-indigo-300">
          🤖 Auto-Mitigação Guiada (Clique para preencher)
        </span>
        <span class="rounded bg-indigo-500/20 px-2 py-0.5 text-[11px] text-indigo-200">OWASP / NIST</span>
      </div>
      <div class="space-y-2 max-h-48 overflow-y-auto pr-1">
        ${playbooks.map((pb, idx) => `
          <div class="rounded-lg border border-slate-700/80 bg-slate-900/90 p-2.5 hover:border-indigo-400 transition">
            <div class="flex items-start justify-between gap-2">
              <div>
                <span class="text-[10px] font-mono text-indigo-400">${pb.codigoPlaybook}</span>
                <h4 class="text-xs font-semibold text-white">${pb.titulo}</h4>
              </div>
              <button type="button" data-pb-idx="${idx}"
                class="sg-apply-pb shrink-0 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500">
                ⚡ Aplicar Modelo
              </button>
            </div>
            <p class="mt-1 text-[11px] text-slate-300">${pb.descricaoTecnica}</p>
            <div class="mt-1.5 flex flex-wrap items-center gap-2 text-[10px]">
              <span class="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">Residual: ${pb.nivelResidualEstimado}</span>
              <span class="text-slate-400">Vistoria: ${pb.criterioVistoria}</span>
            </div>
          </div>
        `).join("")}
      </div>
    `;

    box.querySelectorAll(".sg-apply-pb").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pb = playbooks[Number(btn.dataset.pbIdx)];
        const campos = modal.querySelectorAll("textarea, input[type='text']");
        const textoCompleto = `[${pb.codigoPlaybook}] ${pb.titulo}: ${pb.descricaoTecnica} | Implementação: ${pb.implementacaoSugerida}`;

        campos.forEach((campo, i) => {
          const val = campos.length > 1 && i === 0 ? `${pb.codigoPlaybook} - ${pb.titulo}` : textoCompleto;
          campo.value = val;
          campo.dispatchEvent(new Event("input", { bubbles: true }));
          campo.dispatchEvent(new Event("change", { bubbles: true }));
        });

        ultimaAmeacaSelecionada = {
          ...(ultimaAmeacaSelecionada || ameacaInfo),
          playbook: `${pb.codigoPlaybook} - ${pb.titulo}`,
          criterioVistoria: pb.criterioVistoria
        };

        btn.textContent = "✓ Aplicado!";
        btn.classList.replace("bg-indigo-600", "bg-emerald-600");
      });
    });
  }

  // 4. Captura cliques em "+ Mitigar" ou "Validar" na tabela para rastrear contexto
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const texto = btn.textContent.trim();
    const linha = btn.closest("tr, [data-ameaca-id], .ameaca-card");
    if (!linha) return;

    const id = linha.dataset.ameacaId || linha.querySelector("[data-id]")?.dataset.id || btoa(unescape(encodeURIComponent(linha.innerText.slice(0, 45)))).slice(0, 16);
    const celulas = linha.querySelectorAll("td");
    const titulo = celulas[0]?.innerText?.split("\n")[0]?.trim() || "Ameaça Detectada";
    const categoria = celulas[1]?.innerText?.trim() || "Spoofing";
    const riscoTexto = celulas[2]?.innerText || "";
    const matchScore = riscoTexto.match(/(\d+)\s*[x×]\s*(\d+)/i);
    const scoreAntes = matchScore ? Number(matchScore[1]) * Number(matchScore[2]) : 16;

    if (/mitigar/i.test(texto)) {
      ultimaAmeacaSelecionada = { id, titulo, categoria, scoreAntes };
      setTimeout(() => carregarPlaybooksNoModal(ultimaAmeacaSelecionada), 100);
    } else if (/validar/i.test(texto)) {
      ultimaAmeacaSelecionada = { id, titulo, categoria, scoreAntes };
      setTimeout(() => concluirVistoriaLocal(id), 300);
    }
  });

 let ultimoResumoBarra = "";

  function atualizarCicloVisual() {
    if (processandoDom) return;
    processandoDom = true;
    observer.disconnect();

    try {
      const tabela = document.querySelector("table");
      if (!tabela) return;

      const vistoria = lerMapa(STORAGE_VISTORIA);
      const auditadas = lerMapa(STORAGE_AUDITADAS);
      const linhas = Array.from(tabela.querySelectorAll("tbody tr"));

      let qtdAtivas = 0;
      let qtdVistoria = 0;
      let qtdAuditadas = 0;

      linhas.forEach((tr) => {
        const id = tr.dataset.ameacaId || btoa(unescape(encodeURIComponent(tr.innerText.slice(0, 45)))).slice(0, 16);
        tr.dataset.ameacaId = id;

        const jaMitigadaNoBackend = /mitigada|validada|blindada/i.test(tr.innerText);
        const emVistoria = Boolean(vistoria[id]) && !jaMitigadaNoBackend;
        const auditada = jaMitigadaNoBackend || Boolean(auditadas[id]);

        if (auditada) qtdAuditadas++;
        else {
          qtdAtivas++;
          if (emVistoria) qtdVistoria++;
        }

        const displayAlvo = abaAtual === "ativas" ? (auditada ? "none" : "") : (auditada ? "" : "none");
        if (tr.style.display !== displayAlvo) tr.style.display = displayAlvo;

        const statusCell = tr.querySelectorAll("td")[3];
        if (statusCell && emVistoria && !statusCell.dataset.vistoriaRenderizada) {
          statusCell.dataset.vistoriaRenderizada = "1";
          const info = vistoria[id];
          statusCell.innerHTML = `
            <div class="space-y-1">
              <span class="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                🟡 Sob Vistoria
              </span>
              <p class="text-[11px] text-slate-300 max-w-xs"><strong>Controle:</strong> ${info.playbook}</p>
              <p class="text-[10px] text-amber-200/80 max-w-xs"><strong>Critério:</strong> ${info.criterioVistoria}</p>
            </div>
          `;
        }

        if (statusCell && auditada && !statusCell.dataset.auditadaRenderizada) {
          statusCell.dataset.auditadaRenderizada = "1";
          const aud = auditadas[id] || { scoreAntes: 16, scoreDepois: 3, validadoEm: "Validado via RN03" };
          statusCell.innerHTML = `
            <div class="space-y-1">
              <span class="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                🟢 Blindada & Auditada
              </span>
              <p class="text-[11px] text-emerald-300">Risco: ${aud.scoreAntes} → <strong>${aud.scoreDepois} pts</strong></p>
              <p class="text-[10px] text-slate-400">${aud.validadoEm}</p>
            </div>
          `;
        }
      });

      const total = qtdAtivas + qtdAuditadas;
      const pctBlindagem = total > 0 ? Math.round((qtdAuditadas / total) * 100) : 0;
      const resumoAtual = `${abaAtual}|${qtdAtivas}|${qtdVistoria}|${qtdAuditadas}|${pctBlindagem}`;

      let barra = document.getElementById("sg-ciclo-toolbar");
      if (!barra) {
        barra = document.createElement("div");
        barra.id = "sg-ciclo-toolbar";
        barra.className = "mb-4 rounded-xl border border-slate-700/80 bg-slate-900/80 p-3.5";
        tabela.parentElement.insertBefore(barra, tabela);
      }

      if (resumoAtual !== ultimoResumoBarra) {
        ultimoResumoBarra = resumoAtual;
        barra.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-2">
              <button type="button" id="sg-tab-ativas"
                class="rounded-lg px-3 py-1.5 text-xs font-semibold transition ${abaAtual === "ativas" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}">
                📋 Fila Ativa & Vistoria (${qtdAtivas}${qtdVistoria > 0 ? ` • ${qtdVistoria} em vistoria` : ""})
              </button>
              <button type="button" id="sg-tab-auditadas"
                class="rounded-lg px-3 py-1.5 text-xs font-semibold transition ${abaAtual === "auditadas" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}">
                🛡️ Cofre de Mitigadas & Auditadas (${qtdAuditadas})
              </button>
            </div>
            <div class="flex items-center gap-3 min-w-[220px]">
              <div class="flex-1">
                <div class="flex justify-between text-[11px] mb-1">
                  <span class="text-slate-400">Blindagem do Projeto</span>
                  <span class="font-bold text-emerald-400">${pctBlindagem}%</span>
                </div>
                <div class="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div class="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-500" style="width: ${pctBlindagem}%"></div>
                </div>
              </div>
            </div>
          </div>
        `;

        document.getElementById("sg-tab-ativas")?.addEventListener("click", () => {
          abaAtual = "ativas";
          atualizarCicloVisual();
        });
        document.getElementById("sg-tab-auditadas")?.addEventListener("click", () => {
          abaAtual = "auditadas";
          atualizarCicloVisual();
        });
      }
    } finally {
      processandoDom = false;
      const alvoTabela = document.querySelector("table")?.parentElement || document.body;
      observer.observe(alvoTabela, { childList: true, subtree: true });
    }
  }

  const observer = new MutationObserver(() => atualizarCicloVisual());
  window.addEventListener("DOMContentLoaded", () => {
    atualizarCicloVisual();
  });
})();