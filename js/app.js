// js/app.js — Controlador principal, Dashboard y Navegación de LukaFlow
window.LukaApp = {
  async init() {
    LukaAPI.loadLocal();

    document.querySelectorAll("[data-view]").forEach(btn => {
      btn.addEventListener("click", () => this.switchView(btn.dataset.view));
    });

    ["btnSyncDesktop", "btnSyncMobile"].forEach(id => {
      document.getElementById(id).addEventListener("click", () => this.syncNow());
    });
    ["btnConfigDesktop", "btnConfigMobile"].forEach(id => {
      document.getElementById(id).addEventListener("click", () => {
        document.getElementById("configApiUrl").value = LukaAPI.getApiUrl();
        this.openModal("modalConfig");
      });
    });

    document.getElementById("formConfig").addEventListener("submit", async (e) => {
      e.preventDefault();
      LukaAPI.setApiUrl(document.getElementById("configApiUrl").value);
      this.closeModal("modalConfig");
      await this.syncNow();
    });

    LukaMovimientos.init();
    LukaPrestamos.init();
    LukaTarjetas.init();
    LukaFijos.init();

    const now = new Date();
    const mesLabel = now.toLocaleDateString("es-CO", { month: "long", year: "numeric" });
    document.getElementById("currentMonthLabel").textContent = mesLabel.charAt(0).toUpperCase() + mesLabel.slice(1);

    this.renderAll();

    if (LukaAPI.getApiUrl()) {
      await this.syncNow(true);
    }
  },

  switchView(viewName) {
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    document.getElementById(`view-${viewName}`)?.classList.add("active");

    document.querySelectorAll("[data-view]").forEach(b => {
      b.classList.toggle("active", b.dataset.view === viewName);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  openModal(id) { document.getElementById(id)?.classList.remove("hidden"); },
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
    const ok = await LukaAPI.syncFromSheets();
    this.renderAll();
    if (!silent) this.toast(ok ? "Sincronizado con Google Sheets ✓" : "Error al conectar con Google Sheets");
  },

  renderDashboard() {
    const movs = LukaAPI.state.Movimientos;
    const ingresos = movs.filter(m => m.Tipo === "Ingreso").reduce((s, m) => s + (Number(m.Monto) || 0), 0);
    const gastos = movs.filter(m => m.Tipo === "Gasto").reduce((s, m) => s + (Number(m.Monto) || 0), 0);
    const balance = ingresos - gastos;

    const presActivos = LukaAPI.state.Prestamos.filter(p => LukaPrestamos.isActivo(p));
    const deudaPres = presActivos.reduce((s, p) => s + (Number(p.Saldo_Pendiente) || 0), 0);
    const cuotaPres = presActivos.reduce((s, p) => s + (Number(p.Cuota_Mensual) || 0), 0);

    const tcs = LukaAPI.state.Tarjetas_Credito;
    const deudaTC = tcs.reduce((s, t) => s + LukaTarjetas.getTotalAPagar(t), 0);
    const compromisoMensual = cuotaPres + deudaTC;

    const fijosSummary = LukaFijos.getCurrentSummary();

    document.getElementById("kpiBalance").textContent = LukaConfig.formatCOP(balance);
    document.getElementById("kpiIngresos").textContent = LukaConfig.formatCOP(ingresos);
    document.getElementById("kpiGastos").textContent = LukaConfig.formatCOP(gastos);
    document.getElementById("kpiCompromiso").textContent = LukaConfig.formatCOP(compromisoMensual);
    document.getElementById("kpiFijosPendientes").textContent = LukaConfig.formatCOP(fijosSummary.falta);
    document.getElementById("kpiFijosPeriodoSub").textContent = fijosSummary.activePeriodo
      ? `${fijosSummary.activePeriodo} →`
      : "Crear lista del mes →";

    document.getElementById("kpiDeudaPrestamos").textContent = LukaConfig.formatCOP(deudaPres);
    document.getElementById("kpiDeudaTC").textContent = LukaConfig.formatCOP(deudaTC);
    document.getElementById("kpiCuotaPrestamos").textContent = LukaConfig.formatCOP(cuotaPres);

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
