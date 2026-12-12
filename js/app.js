// js/app.js — Controlador principal, Temas con íconos, Editor de Categorías y Dashboard
window.LukaApp = {
  async init() {
    LukaAPI.loadLocal();
    LukaConfig.initMoneyInputs();

    const savedTheme = localStorage.getItem(LukaConfig.THEME_KEY) || "verde";
    this.applyTheme(savedTheme, false);

    document.querySelectorAll("[data-view]").forEach(btn => {
      btn.addEventListener("click", () => this.switchView(btn.dataset.view));
    });

    ["btnSyncDesktop", "btnSyncMobile"].forEach(id => {
      document.getElementById(id).addEventListener("click", () => this.syncNow());
    });
    ["btnConfigDesktop", "btnConfigMobile"].forEach(id => {
      document.getElementById(id).addEventListener("click", () => this.openConfigModal());
    });

    document.querySelectorAll("[data-config-tab]").forEach(btn => {
      btn.addEventListener("click", () => this.switchConfigTab(btn.dataset.configTab));
    });

    document.getElementById("formConfig").addEventListener("submit", async (e) => {
      e.preventDefault();
      LukaAPI.setApiUrl(document.getElementById("configApiUrl").value);
      await this.syncNow();
    });

    document.getElementById("formCategoria").addEventListener("submit", (e) => this.handleCategoriaSubmit(e));

    LukaMovimientos.init();
    LukaPrestamos.init();
    LukaTarjetas.init();
    LukaFijos.init();

    const now = new Date();
    const mesLabel = now.toLocaleDateString("es-CO", { month: "long", year: "numeric" });
    document.getElementById("currentMonthLabel").textContent = mesLabel.charAt(0).toUpperCase() + mesLabel.slice(1);

    this.renderAll();

    // Activar auto-refresco cada 15s y al volver a la pestaña
    LukaAPI.startAutoSync(() => {
      this.renderAll();
    });

    if (LukaAPI.getApiUrl()) {
      await this.syncNow(true);
    }
  },

  applyTheme(themeId, notify = true) {
    const theme = LukaConfig.THEMES[themeId] || LukaConfig.THEMES.verde;
    document.documentElement.setAttribute("data-theme", theme.id);
    localStorage.setItem(LukaConfig.THEME_KEY, theme.id);

    document.querySelectorAll("[data-icon]").forEach(el => {
      const key = el.dataset.icon;
      if (theme.icons[key]) el.innerHTML = theme.icons[key];
    });

    this.renderThemesGrid();
    if (notify) this.toast(`Tema "${theme.name}" aplicado ✓`);
  },

  renderThemesGrid() {
    const box = document.getElementById("themesGrid");
    if (!box) return;
    const current = localStorage.getItem(LukaConfig.THEME_KEY) || "verde";
    box.innerHTML = Object.values(LukaConfig.THEMES).map(t => `
      <button type="button" class="theme-card ${current === t.id ? "active" : ""}" onclick="LukaApp.applyTheme('${t.id}')">
        <div class="theme-swatch" style="background:${t.swatch}"></div>
        <strong>${t.name}</strong>
        <span class="muted">${t.desc}</span>
        <div class="theme-icons-preview">
          <span class="nav-icon nav-icon-sm">${t.icons.dashboard}</span>
          <span class="nav-icon nav-icon-sm">${t.icons.fijos}</span>
          <span class="nav-icon nav-icon-sm">${t.icons.prestamos}</span>
          <span class="nav-icon nav-icon-sm">${t.icons.tarjetas}</span>
        </div>
      </button>
    `).join("");
  },

  openConfigModal(tab = "categorias") {
    document.getElementById("configApiUrl").value = LukaAPI.getApiUrl();
    this.resetCategoriaForm();
    this.renderCategoriasList();
    this.renderThemesGrid();
    this.switchConfigTab(tab);
    this.openModal("modalConfig");
  },

  switchConfigTab(tabName) {
    document.querySelectorAll("[data-config-tab]").forEach(b => {
      b.classList.toggle("active", b.dataset.configTab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach(p => {
      p.classList.toggle("active", p.id === `tab-${tabName}`);
    });
  },

  resetCategoriaForm() {
    document.getElementById("formCategoria").reset();
    document.getElementById("catId").value = "";
    document.getElementById("btnSaveCat").textContent = "+ Agregar";
  },

  editCategoria(cat) {
    document.getElementById("catId").value = cat.ID;
    document.getElementById("catNombre").value = cat.Nombre || "";
    document.getElementById("catTipo").value = cat.Tipo || "Gasto";
    document.getElementById("catIcono").value = cat.Icono || "📦";
    document.getElementById("btnSaveCat").textContent = "Guardar";
  },

  async handleCategoriaSubmit(e) {
    e.preventDefault();
    const item = {
      ID: document.getElementById("catId").value || LukaConfig.genId("CAT"),
      Nombre: document.getElementById("catNombre").value.trim(),
      Tipo: document.getElementById("catTipo").value,
      Icono: document.getElementById("catIcono").value.trim() || "🏷️"
    };
    if (!item.Nombre) return;
    await LukaAPI.upsert("Categorias", item);
    this.resetCategoriaForm();
    this.renderCategoriasList();
    this.renderAll();
    this.toast("Categoría guardada ✓");
  },

  async deleteCategoria(id) {
    if (!confirm("¿Eliminar esta categoría?")) return;
    await LukaAPI.remove("Categorias", id);
    this.renderCategoriasList();
    this.renderAll();
    this.toast("Categoría eliminada");
  },

  renderCategoriasList() {
    const box = document.getElementById("categoriasConfigList");
    if (!box) return;
    const list = LukaAPI.state.Categorias;
    if (!list.length) {
      box.innerHTML = `<p class="empty-msg">Sin categorías.</p>`;
      return;
    }
    box.innerHTML = list.map(c => `
      <div class="mov-item">
        <div class="mov-left">
          <div class="mov-icon">${c.Icono || "🏷️"}</div>
          <div class="mov-info">
            <div class="mov-title">${c.Nombre}</div>
            <div class="mov-meta"><span class="badge ${c.Tipo === "Ingreso" ? "badge-green" : "badge-amber"}">${c.Tipo}</span></div>
          </div>
        </div>
        <div class="mov-right">
          <div class="mov-actions">
            <button type="button" class="btn btn-outline btn-xs" onclick='LukaApp.editCategoria(${JSON.stringify(c).replace(/'/g, "&#39;")})'>✏️</button>
            <button type="button" class="btn btn-danger btn-xs" onclick="LukaApp.deleteCategoria('${c.ID}')">🗑️</button>
          </div>
        </div>
      </div>
    `).join("");
  },

  switchView(viewName) {
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    document.getElementById(`view-${viewName}`)?.classList.add("active");

    document.querySelectorAll("[data-view]").forEach(b => {
      b.classList.toggle("active", b.dataset.view === viewName);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  openModal(id) {
    document.getElementById(id)?.classList.remove("hidden");
    LukaConfig.initMoneyInputs();
  },
  closeModal(id) { document.getElementById(id)?.classList.add("hidden"); },

  toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
  },

  async syncNow(silent = false) {
    if (!LukaAPI.getApiUrl()) {
      if (!silent) this.toast("Configura primero la URL de Apps Script (⚙️)");
      return;
    }
    const ok = await LukaAPI.syncFromSheets(false);
    this.renderAll();
    if (!silent) this.toast(ok ? "Sincronizado con Google Sheets ✓" : "Error al conectar con Google Sheets");
  },

  renderDashboard() {
    const movs = LukaAPI.state.Movimientos;
    const ingresos = movs.filter(m => m.Tipo === "Ingreso").reduce((s, m) => s + (Number(m.Monto) || 0), 0);
    const gastos = movs.filter(m => m.Tipo === "Gasto").reduce((s, m) => s + (Number(m.Monto) || 0), 0);

    // Sumar saldos iniciales de todos los medios de pago activos
    const saldoInicialMedios = (LukaAPI.state.Medios_Pago || [])
      .filter(m => String(m.Activo || "Sí").trim().toLowerCase() !== "no")
      .reduce((s, m) => s + (Number(m.Saldo_Inicial) || 0), 0);

    const balance = saldoInicialMedios + ingresos - gastos;

    const presActivos = LukaAPI.state.Prestamos.filter(p => LukaPrestamos.isActivo(p));
    const deudaPres = presActivos.reduce((s, p) => s + (Number(p.Saldo_Pendiente) || 0), 0);
    const cuotaPres = presActivos.reduce((s, p) => s + (Number(p.Cuota_Mensual) || 0), 0);

    const tcs = LukaAPI.state.Tarjetas_Credito;
    const deudaTC = tcs.reduce((s, t) => s + LukaTarjetas.getTotalAPagar(t), 0);
    const cuotaMesTC = tcs.reduce((s, t) => s + LukaTarjetas.getPagoMensual(t), 0);

    const fijosSummary = LukaFijos.getCurrentSummary();

    document.getElementById("kpiBalance").textContent = LukaConfig.formatCOP(balance);
    const balSub = document.querySelector(".kpi-balance .kpi-sub");
    if (balSub) {
      balSub.textContent = saldoInicialMedios > 0
        ? `Base medios (${LukaConfig.formatCOP(saldoInicialMedios)}) + Ingresos - Gastos`
        : "Ingresos - Gastos";
    }

    document.getElementById("kpiIngresos").textContent = LukaConfig.formatCOP(ingresos);
    document.getElementById("kpiGastos").textContent = LukaConfig.formatCOP(gastos);
    document.getElementById("kpiFijosPendientes").textContent = LukaConfig.formatCOP(fijosSummary.falta);
    document.getElementById("kpiFijosPeriodoSub").textContent = fijosSummary.activePeriodo
      ? `${fijosSummary.activePeriodo} →`
      : "Crear lista del mes →";

    document.getElementById("kpiDeudaPrestamos").textContent = LukaConfig.formatCOP(deudaPres);
    document.getElementById("kpiDeudaTC").textContent = LukaConfig.formatCOP(deudaTC);
    document.getElementById("kpiCuotaPrestamos").textContent = LukaConfig.formatCOP(cuotaPres);
    document.getElementById("kpiCuotaMesTC").textContent = LukaConfig.formatCOP(cuotaMesTC);

    const catTotals = {};
    movs.filter(m => m.Tipo === "Gasto").forEach(m => {
      catTotals[m.Categoria] = (catTotals[m.Categoria] || 0) + (Number(m.Monto) || 0);
    });
    const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const catBox = document.getElementById("categoryBreakdown");

    if (!sortedCats.length) {
      catBox.innerHTML = `<p class="empty-msg">Aún no hay gastos registrados.</p>`;
    } else {
      catBox.innerHTML = sortedCats.map(([cat, total]) => {
        const pct = gastos > 0 ? Math.round((total / gastos) * 100) : 0;
        return `
          <div class="breakdown-row">
            <div class="breakdown-head">
              <span>${LukaMovimientos.getCatIcon(cat)} ${cat}</span>
              <strong>${LukaConfig.formatCOP(total)} (${pct}%)</strong>
            </div>
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join("");
    }

    const recent = [...movs].sort((a, b) => (b.Fecha || "").localeCompare(a.Fecha || "")).slice(0, 5);
    const recBox = document.getElementById("recentMovimientos");
    recBox.innerHTML = recent.length
      ? recent.map(m => LukaMovimientos.renderRow(m)).join("")
      : `<p class="empty-msg">Sin movimientos todavía. Usa el botón + para registrar tu primer gasto o ingreso.</p>`;
  },

  renderAll() {
    this.renderDashboard();
    LukaFijos.render();
    LukaMovimientos.renderMovimientos();
    LukaMovimientos.renderMedios();
    LukaPrestamos.render();
    LukaTarjetas.render();
  }
};

document.addEventListener("DOMContentLoaded", () => LukaApp.init());
