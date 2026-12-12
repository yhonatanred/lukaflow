// js/api.js — Capa de datos híbrida rápida (Optimistic UI + Cola en segundo plano + Auto-sync con Google Sheets)
window.LukaAPI = {
  state: {
    Movimientos: [],
    Medios_Pago: [],
    Prestamos: [],
    Tarjetas_Credito: [],
    Compras_TC: [],
    Categorias: [],
    Fijos_Plantilla: [],
    Pagos_Mes: []
  },

  _writeQueue: [],
  _isFlushing: false,
  _lastSyncHash: "",
  _autoSyncTimer: null,
  _onRemoteChange: null,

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
          Compras_TC: parsed.Compras_TC || [],
          Categorias: parsed.Categorias?.length ? parsed.Categorias : [...LukaConfig.DEFAULT_CATEGORIAS],
          Fijos_Plantilla: parsed.Fijos_Plantilla || [],
          Pagos_Mes: parsed.Pagos_Mes || []
        };
        this._lastSyncHash = JSON.stringify(this.state);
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
      Compras_TC: [],
      Categorias: [...LukaConfig.DEFAULT_CATEGORIAS],
      Fijos_Plantilla: [],
      Pagos_Mes: []
    };
    this.saveLocal();
  },

  saveLocal() {
    const serialized = JSON.stringify(this.state);
    this._lastSyncHash = serialized;
    localStorage.setItem(LukaConfig.STORAGE_KEY, serialized);
  },

  async syncFromSheets(onlyIfChanged = false) {
    const url = this.getApiUrl();
    if (!url) {
      this.updateSyncBadge("offline");
      return false;
    }
    // No sobrescribir mientras hay cambios locales enviándose al servidor
    if (this._isFlushing || this._writeQueue.length > 0) {
      return false;
    }
    try {
      const res = await fetch(`${url}?action=getAll&_t=${Date.now()}`, { method: "GET" });
      const data = await res.json();
      if (data && data.ok) {
        const nextState = {
          Movimientos: Array.isArray(data.Movimientos) ? data.Movimientos : this.state.Movimientos,
          Medios_Pago: (Array.isArray(data.Medios_Pago) && data.Medios_Pago.length) ? data.Medios_Pago : this.state.Medios_Pago,
          Prestamos: Array.isArray(data.Prestamos) ? data.Prestamos : this.state.Prestamos,
          Tarjetas_Credito: Array.isArray(data.Tarjetas_Credito) ? data.Tarjetas_Credito : this.state.Tarjetas_Credito,
          Compras_TC: Array.isArray(data.Compras_TC) ? data.Compras_TC : this.state.Compras_TC,
          Categorias: (Array.isArray(data.Categorias) && data.Categorias.length) ? data.Categorias : this.state.Categorias,
          Fijos_Plantilla: Array.isArray(data.Fijos_Plantilla) ? data.Fijos_Plantilla : this.state.Fijos_Plantilla,
          Pagos_Mes: Array.isArray(data.Pagos_Mes) ? data.Pagos_Mes : this.state.Pagos_Mes
        };

        const nextHash = JSON.stringify(nextState);
        const changed = nextHash !== this._lastSyncHash;

        this.updateSyncBadge("online");

        if (changed || !onlyIfChanged) {
          this.state = nextState;
          this._lastSyncHash = nextHash;
          localStorage.setItem(LukaConfig.STORAGE_KEY, nextHash);
          if (changed && typeof this._onRemoteChange === "function") {
            this._onRemoteChange();
          }
        }
        return true;
      }
    } catch (err) {
      console.error("Error sincronizando con Google Sheets:", err);
      this.updateSyncBadge("offline");
    }
    return false;
  },

  // Activa auto-refresco cada 15s y al volver a la pestaña/app
  startAutoSync(onRemoteChange) {
    this._onRemoteChange = onRemoteChange;
    if (this._autoSyncTimer) clearInterval(this._autoSyncTimer);

    this._autoSyncTimer = setInterval(() => {
      if (!document.hidden && this.getApiUrl()) {
        this.syncFromSheets(true);
      }
    }, 15000);

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && this.getApiUrl()) {
        this.syncFromSheets(true);
      }
    });
  },

  enqueueWrite(action, sheet, payload) {
    const url = this.getApiUrl();
    if (!url) return;
    this._writeQueue.push({ action, sheet, data: payload });
    this.flushQueue();
  },

  async flushQueue() {
    if (this._isFlushing || this._writeQueue.length === 0) return;
    const url = this.getApiUrl();
    if (!url) return;

    this._isFlushing = true;
    this.updateSyncBadge("syncing");

    while (this._writeQueue.length > 0) {
      const job = this._writeQueue[0];
      try {
        await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(job)
        });
        this._writeQueue.shift();
      } catch (err) {
        console.error("Error enviando cambio a Google Sheets:", err);
        this.updateSyncBadge("offline");
        this._isFlushing = false;
        return;
      }
    }

    this._isFlushing = false;
    this.updateSyncBadge("online");
  },

  // Actualización instantánea en pantalla (0ms) + envío en segundo plano
  async upsert(sheet, item) {
    const list = this.state[sheet];
    const idx = list.findIndex(x => String(x.ID) === String(item.ID));
    const action = idx >= 0 ? "update" : "create";
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
    this.saveLocal();
    this.enqueueWrite(action, sheet, item);
  },

  async upsertMany(sheet, items) {
    const list = this.state[sheet];
    items.forEach(item => {
      const idx = list.findIndex(x => String(x.ID) === String(item.ID));
      const action = idx >= 0 ? "update" : "create";
      if (idx >= 0) list[idx] = item;
      else list.unshift(item);
      this.enqueueWrite(action, sheet, item);
    });
    this.saveLocal();
  },

  async remove(sheet, id) {
    this.state[sheet] = this.state[sheet].filter(x => String(x.ID) !== String(id));
    this.saveLocal();
    this.enqueueWrite("delete", sheet, { ID: id });
  },

  updateSyncBadge(status) {
    // status: "online" | "syncing" | "offline"
    const d = document.getElementById("syncStatusDesktop");
    const m = document.getElementById("syncStatusMobile");
    if (d) {
      if (status === "syncing") {
        d.className = "sync-badge offline";
        d.textContent = "↻ Guardando en Sheets...";
      } else if (status === "online") {
        d.className = "sync-badge online";
        d.textContent = "● Google Sheets Conectado";
      } else {
        d.className = "sync-badge offline";
        d.textContent = "● Modo Local";
      }
    }
    if (m) {
      m.className = `sync-dot ${status === "online" ? "online" : "offline"}`;
    }
  }
};
