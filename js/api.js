// js/api.js — Capa de datos híbrida (Google Sheets vía Apps Script + caché localStorage)
window.LukaAPI = {
  state: {
    Movimientos: [],
    Medios_Pago: [],
    Prestamos: [],
    Tarjetas_Credito: [],
    Categorias: [],
    Fijos_Plantilla: [],
    Pagos_Mes: []
  },

  getApiUrl() {
    return localStorage.getItem(LukaConfig.API_URL_KEY) || LukaConfig.DEFAULT_API_URL || "";
  },

  setApiUrl(url) {
    localStorage.setItem(LukaConfig.API_URL_KEY, (url || "").trim());
  },

  loadLocal() {
    const raw = localStorage.getItem(LukaConfig.STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        this.state = {
          Movimientos: parsed.Movimientos || [],
          Medios_Pago: parsed.Medios_Pago?.length ? parsed.Medios_Pago : [...LukaConfig.DEFAULT_MEDIOS_PAGO],
          Prestamos: parsed.Prestamos || [],
          Tarjetas_Credito: parsed.Tarjetas_Credito || [],
          Categorias: parsed.Categorias?.length ? parsed.Categorias : [...LukaConfig.DEFAULT_CATEGORIAS],
          Fijos_Plantilla: parsed.Fijos_Plantilla || [],
          Pagos_Mes: parsed.Pagos_Mes || []
        };
        return;
      } catch (e) {
        console.warn("Error leyendo caché local:", e);
      }
    }
    this.state = {
      Movimientos: [],
      Medios_Pago: [...LukaConfig.DEFAULT_MEDIOS_PAGO],
      Prestamos: [],
      Tarjetas_Credito: [],
      Categorias: [...LukaConfig.DEFAULT_CATEGORIAS],
      Fijos_Plantilla: [],
      Pagos_Mes: []
    };
    this.saveLocal();
  },

  saveLocal() {
    localStorage.setItem(LukaConfig.STORAGE_KEY, JSON.stringify(this.state));
  },

  async syncFromSheets() {
    const url = this.getApiUrl();
    if (!url) {
      this.updateSyncBadge(false);
      return false;
    }
    try {
      const res = await fetch(`${url}?action=getAll`, { method: "GET" });
      const data = await res.json();
      if (data && data.ok) {
        if (Array.isArray(data.Movimientos)) this.state.Movimientos = data.Movimientos;
        if (Array.isArray(data.Medios_Pago) && data.Medios_Pago.length) this.state.Medios_Pago = data.Medios_Pago;
        if (Array.isArray(data.Prestamos)) this.state.Prestamos = data.Prestamos;
        if (Array.isArray(data.Tarjetas_Credito)) this.state.Tarjetas_Credito = data.Tarjetas_Credito;
        if (Array.isArray(data.Categorias) && data.Categorias.length) this.state.Categorias = data.Categorias;
        // Solo sobrescribir Fijos_Plantilla y Pagos_Mes si el Apps Script ya devuelve esas hojas
        if (Array.isArray(data.Fijos_Plantilla)) this.state.Fijos_Plantilla = data.Fijos_Plantilla;
        if (Array.isArray(data.Pagos_Mes)) this.state.Pagos_Mes = data.Pagos_Mes;

        this.saveLocal();
        this.updateSyncBadge(true);
        return true;
      }
    } catch (err) {
      console.error("Error sincronizando con Google Sheets:", err);
      this.updateSyncBadge(false);
    }
    return false;
  },

  async pushAction(action, sheet, payload) {
    const url = this.getApiUrl();
    if (!url) return { ok: true, localOnly: true };
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action, sheet, data: payload })
      });
      const json = await res.json();
      this.updateSyncBadge(true);
      return json;
    } catch (err) {
      console.error("Error enviando a Google Sheets:", err);
      this.updateSyncBadge(false);
      return { ok: false, error: err.message };
    }
  },

  async upsert(sheet, item) {
    const list = this.state[sheet];
    const idx = list.findIndex(x => String(x.ID) === String(item.ID));
    const action = idx >= 0 ? "update" : "create";
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
    this.saveLocal();
    await this.pushAction(action, sheet, item);
  },

  // Inserción rápida en lote: actualiza la app al instante y sincroniza con Sheets en segundo plano
  async upsertMany(sheet, items) {
    const list = this.state[sheet];
    const actions = [];
    items.forEach(item => {
      const idx = list.findIndex(x => String(x.ID) === String(item.ID));
      const action = idx >= 0 ? "update" : "create";
      if (idx >= 0) list[idx] = item;
      else list.unshift(item);
      actions.push({ action, item });
    });
    this.saveLocal();

    // Sincronizar en paralelo suave sin bloquear la interfaz
    for (const { action, item } of actions) {
      await this.pushAction(action, sheet, item);
    }
  },

  async remove(sheet, id) {
    this.state[sheet] = this.state[sheet].filter(x => String(x.ID) !== String(id));
    this.saveLocal();
    await this.pushAction("delete", sheet, { ID: id });
  },

  updateSyncBadge(online) {
    const d = document.getElementById("syncStatusDesktop");
    const m = document.getElementById("syncStatusMobile");
    if (d) {
      d.className = `sync-badge ${online ? "online" : "offline"}`;
      d.textContent = online ? "● Google Sheets Conectado" : "● Modo Local";
    }
    if (m) {
      m.className = `sync-dot ${online ? "online" : "offline"}`;
    }
  }
};
