/* ==========================================================================
   Thiago Sobral — Advocacia Previdenciária
   Comportamento sob medida:
   1. Sincronização do Dossiê Jurídico e Régua Dourada com --progresso / data-etapa
   2. Movimento-Assinatura: Mesa de Triagem Previdenciária (t-tabs + t-text-swap + t-success-check + WhatsApp)
   3. Acordeão de dúvidas (t-acc), menu móvel acessível e barra móvel contextual
   ========================================================================== */
(function () {
  "use strict";

  var WA_NUMBER = "5579998968675";
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Ano atual ---------- */
  var yearEl = document.getElementById("ano-atual");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Menu Móvel Acessível ---------- */
  var header = document.querySelector(".site-header");
  var menuToggle = document.querySelector(".menu-toggle");
  var mobileNav = document.getElementById("menu-mobile");

  function setMenu(open, restoreFocus) {
    if (!header || !menuToggle || !mobileNav) return;
    header.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Fechar menu de navegação" : "Abrir menu de navegação");
    mobileNav.hidden = !open;
    if (open) {
      var firstLink = mobileNav.querySelector("a");
      if (firstLink) firstLink.focus();
    } else if (restoreFocus) {
      menuToggle.focus();
    }
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", function () {
      var isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      setMenu(!isOpen, false);
    });
  }

  if (mobileNav) {
    mobileNav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false, false);
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && header && header.classList.contains("is-open")) {
      setMenu(false, true);
    }
  });

  window.matchMedia("(min-width: 1081px)").addEventListener("change", function (e) {
    if (e.matches) setMenu(false, false);
  });

  /* ---------- Barra de ação móvel (após a primeira dobra) ---------- */
  var mobileBar = document.getElementById("mobile-bar");
  var heroSection = document.getElementById("inicio");

  function updateMobileBar() {
    if (!mobileBar || !heroSection) return;
    var bottom = heroSection.getBoundingClientRect().bottom;
    mobileBar.classList.toggle("is-visible", bottom < 140);
  }

  window.addEventListener("scroll", updateMobileBar, { passive: true });
  window.addEventListener("resize", updateMobileBar, { passive: true });
  updateMobileBar();

  /* ---------- Cena 4 (Pico): Sincronização do Dossiê com data-etapa e --progresso ---------- */
  var picoSection = document.getElementById("metodo");
  var dossieRows = picoSection ? Array.prototype.slice.call(picoSection.querySelectorAll(".dossie-row")) : [];
  var dossiePhaseLabel = document.getElementById("dossie-phase-label");
  var dossiePct = document.getElementById("dossie-pct");
  var phaseTitles = {
    1: "Fase 01 · CNIS",
    2: "Fase 02 · Provas",
    3: "Fase 03 · Protocolo",
    4: "Fase 04 · Concessão"
  };

  function syncDossie() {
    if (!picoSection) return;
    var step = parseInt(picoSection.getAttribute("data-etapa") || "1", 10);
    var rawProg = parseFloat(getComputedStyle(picoSection).getPropertyValue("--progresso")) || 0;
    var pct = reducedMotion.matches ? 100 : Math.max(25, Math.min(100, Math.round(25 + rawProg * 75)));

    if (dossiePhaseLabel) dossiePhaseLabel.textContent = phaseTitles[step] || phaseTitles[1];
    if (dossiePct) dossiePct.textContent = pct + "%";

    dossieRows.forEach(function (row) {
      var rStep = parseInt(row.getAttribute("data-dossie-step") || "1", 10);
      row.classList.toggle("is-current", rStep === step);
      row.classList.toggle("is-done", rStep < step);
    });
  }

  if (picoSection) {
    window.addEventListener("scroll", function () {
      window.requestAnimationFrame(syncDossie);
    }, { passive: true });

    // Clique nos botões 01..04 da Régua Dourada leva ao ponto exato do palco fixo
    var stopButtons = picoSection.querySelectorAll("[data-goto-step]");
    stopButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var targetStep = parseInt(btn.getAttribute("data-goto-step") || "1", 10);
        if (reducedMotion.matches || document.documentElement.classList.contains("fx-reduzido")) {
          picoSection.setAttribute("data-etapa", String(targetStep));
          syncDossie();
          return;
        }
        var rect = picoSection.getBoundingClientRect();
        var sectionTop = window.scrollY + rect.top;
        var travel = Math.max(1, picoSection.offsetHeight - window.innerHeight);
        var ratio = (targetStep - 0.82) / 4;
        var clamped = Math.max(0, Math.min(0.98, ratio));
        window.scrollTo({
          top: sectionTop + clamped * travel,
          behavior: "smooth"
        });
      });
    });

    syncDossie();
  }

  /* ---------- Cena 5 (Movimento-Assinatura): Mesa de Triagem Previdenciária ---------- */
  var CASES = {
    aposentadoria: {
      title: "Planejar ou pedir aposentadoria",
      foco: "Histórico completo no CNIS, tempo urbano ou rural, carência exigida e qual regra de aposentadoria protege melhor o valor do seu benefício.",
      docs: [
        "Extrato CNIS (PDF baixado no aplicativo Meu INSS)",
        "Carteiras de trabalho antigas ou carnês de contribuição",
        "Documentos rurais ou laudos médicos (caso seja rural ou PcD)"
      ]
    },
    incapacidade: {
      title: "Benefício ou perícia negada no INSS",
      foco: "Motivo exato do indeferimento na perícia, qualidade de segurado, eventual isenção de carência em lei e viabilidade de ação judicial com perito especialista.",
      docs: [
        "Comunicado de Decisão (carta de indeferimento do Meu INSS)",
        "Laudos, exames e receitas médicas recentes com CID e data",
        "Documento de identificação e extrato CNIS"
      ]
    },
    bpc: {
      title: "BPC / LOAS (Idoso, Deficiência ou TEA)",
      foco: "Impedimento de longo prazo (incluindo autismo/TEA e doenças graves) ou idade 65+, composição da renda familiar, gastos médicos dedutíveis e regularidade do CadÚnico.",
      docs: [
        "Folha resumo ou comprovante atualizado do CadÚnico",
        "Laudos médicos e relatórios terapêuticos (nos casos de PcD / TEA)",
        "Comprovantes de gastos recorrentes com saúde, remédios ou terapias"
      ]
    },
    maternidade: {
      title: "Salário-maternidade",
      foco: "Manutenção da qualidade de segurada (mesmo estando desempregada no período de graça), contribuições como MEI/autônoma ou prova de atividade rural.",
      docs: [
        "Certidão de nascimento da criança ou atestado/exame da gestação",
        "Carteira de trabalho (data da última saída) ou extrato CNIS",
        "Guias DAS-MEI ou documentos rurais, conforme a categoria"
      ]
    },
    pensao: {
      title: "Pensão por morte ou auxílio-reclusão",
      foco: "Qualidade de segurado do familiar na data do óbito (ou recolhimento) e comprovação sólida de casamento, união estável ou dependência de filhos.",
      docs: [
        "Certidão de óbito (ou certidão de recolhimento prisional)",
        "Certidão de casamento ou provas de união estável (contas, fotos, registros)",
        "Documentos do familiar e dos dependentes (RG/CPF/certidão de nascimento)"
      ]
    },
    atraso: {
      title: "Pedido parado há meses no INSS",
      foco: "Tempo de espera acumulado além do prazo legal sem exigência pendente e cabimento de Mandado de Segurança na Justiça Federal para obrigar a decisão.",
      docs: [
        "Comprovante de protocolo do pedido no Meu INSS (com a data de entrada)",
        "Cópia integral do processo administrativo ou tela de 'Em análise'",
        "Histórico de exigências já cumpridas pelo segurado"
      ]
    }
  };

  var currentMode = "online";
  var currentCase = "aposentadoria";

  /* Tabs sliding (transitions-dev #16) */
  var tabBar = document.querySelector(".t-tabs");
  var tabPill = tabBar ? tabBar.querySelector(".t-tabs-pill") : null;
  var tabs = tabBar ? Array.prototype.slice.call(tabBar.querySelectorAll(".t-tab")) : [];

  function moveTabPill(tab, animate) {
    if (!tabPill || !tab) return;
    if (!animate || reducedMotion.matches) {
      var prev = tabPill.style.transition;
      tabPill.style.transition = "none";
      tabPill.style.transform = "translateX(" + tab.offsetLeft + "px)";
      tabPill.style.width = tab.offsetWidth + "px";
      void tabPill.offsetWidth;
      tabPill.style.transition = prev;
    } else {
      tabPill.style.transform = "translateX(" + tab.offsetLeft + "px)";
      tabPill.style.width = tab.offsetWidth + "px";
    }
  }

  function getActiveTab() {
    return tabs.find(function (t) { return t.getAttribute("aria-selected") === "true"; }) || tabs[0];
  }

  /* Text states swap (transitions-dev #04) + Success check (#10) */
  var titleEl = document.getElementById("triagem-titulo");
  var focoEl = document.getElementById("triagem-foco");
  var docsEl = document.getElementById("triagem-docs");
  var modeBadgeEl = document.getElementById("triagem-modo-badge");
  var previewEl = document.getElementById("triagem-msg-preview");
  var triagemWaBtn = document.getElementById("triagem-wa-btn");
  var checkEl = document.getElementById("triagem-check");
  var activeWaLinks = document.querySelectorAll(".js-wa-active");
  var swapTimer = null;

  // Calibrate stroke-dasharray dynamically on mount (transitions-dev #10)
  if (checkEl) {
    var checkPath = checkEl.querySelector("svg path");
    if (checkPath && checkPath.getTotalLength) {
      var len = Math.ceil(checkPath.getTotalLength()) + 1;
      checkPath.style.strokeDasharray = String(len);
      checkPath.style.strokeDashoffset = "0";
    }
  }

  function replayCheck() {
    if (!checkEl || reducedMotion.matches) return;
    var path = checkEl.querySelector("svg path");
    if (path && path.getTotalLength) {
      var len = Math.ceil(path.getTotalLength()) + 1;
      path.style.strokeDasharray = String(len);
      path.style.strokeDashoffset = String(len);
    }
    checkEl.setAttribute("data-state", "out");
    void checkEl.offsetWidth;
    checkEl.setAttribute("data-state", "in");
  }

  function swapTitle(nextText) {
    if (!titleEl) return;
    if (reducedMotion.matches) {
      titleEl.textContent = nextText;
      return;
    }
    if (swapTimer) window.clearTimeout(swapTimer);
    titleEl.classList.add("is-exit");
    swapTimer = window.setTimeout(function () {
      titleEl.textContent = nextText;
      titleEl.classList.remove("is-exit");
      titleEl.classList.add("is-enter-start");
      void titleEl.offsetHeight;
      titleEl.classList.remove("is-enter-start");
    }, 150);
  }

  function renderTriagem(animate) {
    var info = CASES[currentCase] || CASES.aposentadoria;
    var modeLabel = currentMode === "presencial"
      ? "Atendimento Presencial (Capela–SE e região)"
      : "Atendimento Online (Todo o Brasil)";
    var modePhrase = currentMode === "presencial"
      ? "atendimento presencial em Capela–SE"
      : "atendimento online";

    var message = "Olá, Dr. Thiago Sobral. Vim pelo site. Gostaria de " + modePhrase + " sobre: " + info.title + ".";
    var waUrl = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(message);

    if (animate) {
      swapTitle(info.title);
      replayCheck();
    } else if (titleEl) {
      titleEl.textContent = info.title;
    }

    if (modeBadgeEl) modeBadgeEl.textContent = "Modalidade: " + modeLabel;
    if (focoEl) focoEl.textContent = info.foco;
    if (docsEl) {
      docsEl.innerHTML = "";
      info.docs.forEach(function (docText) {
        var li = document.createElement("li");
        li.textContent = docText;
        docsEl.appendChild(li);
      });
    }
    if (previewEl) previewEl.textContent = "“" + message + "”";
    if (triagemWaBtn) triagemWaBtn.setAttribute("href", waUrl);
    activeWaLinks.forEach(function (a) {
      a.setAttribute("href", waUrl);
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) {
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      });
      currentMode = tab.getAttribute("data-mode") || "online";
      moveTabPill(tab, true);
      renderTriagem(true);
    });
  });

  window.requestAnimationFrame(function () {
    moveTabPill(getActiveTab(), false);
  });
  window.addEventListener("resize", function () {
    moveTabPill(getActiveTab(), false);
  });

  var caseButtons = Array.prototype.slice.call(document.querySelectorAll(".case-btn"));

  function selectCase(caseKey, animate) {
    if (!CASES[caseKey]) return;
    currentCase = caseKey;
    caseButtons.forEach(function (btn) {
      var active = btn.getAttribute("data-case-key") === caseKey;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    renderTriagem(animate);
  }

  caseButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-case-key");
      if (key && key !== currentCase) {
        selectCase(key, true);
      }
    });
  });

  // Links das cartas de Áreas (#atuacao) já selecionam o caso na Mesa de Triagem!
  document.querySelectorAll(".js-pick-case").forEach(function (link) {
    link.addEventListener("click", function () {
      var key = link.getAttribute("data-case");
      if (key) selectCase(key, true);
    });
  });

  renderTriagem(false);

  /* ---------- Cena 6: Acordeão (transitions-dev #21) ---------- */
  var accordions = document.querySelectorAll(".t-acc");
  accordions.forEach(function (acc) {
    var head = acc.querySelector(".t-acc-head");
    if (!head) return;
    head.addEventListener("click", function () {
      var isOpen = acc.getAttribute("data-open") === "true";
      acc.setAttribute("data-open", String(!isOpen));
      head.setAttribute("aria-expanded", String(!isOpen));
    });
  });
})();
