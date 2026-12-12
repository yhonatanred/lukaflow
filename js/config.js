// js/config.js — Configuración global, separador de miles COP y Temas con íconos de LukaFlow
window.LukaConfig = {
  APP_NAME: "LukaFlow",
  CURRENCY: "COP",
  LOCALE: "es-CO",

  DEFAULT_API_URL: "https://script.google.com/macros/s/AKfycbzbpS7xt_8Rf8cUuQbEkE7SqVk6NvnvxAxt5yfBDTiencCNsJp3O8dn_9QyXVM9iVUo/exec",

  STORAGE_KEY: "lukaflow_data_v1",
  API_URL_KEY: "lukaflow_api_url",
  THEME_KEY: "lukaflow_theme",
  _idCounter: 0,

  THEMES: {
    verde: {
      id: "verde",
      name: "Verde Esmeralda",
      desc: "Fresco y financiero",
      swatch: "linear-gradient(135deg, #10b981, #0ea5e9)",
      icons: {
        dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>`,
        fijos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
        movimientos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
        prestamos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/></svg>`,
        tarjetas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
        medios: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M16 14h.01"/><path d="M2 9l2-4h16l2 4"/></svg>`,
        sync: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>`,
        config: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`
      }
    },
    azul: {
      id: "azul",
      name: "Azul Océano",
      desc: "Corporativo y limpio",
      swatch: "linear-gradient(135deg, #3b82f6, #06b6d4)",
      icons: {
        dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg>`,
        fijos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/></svg>`,
        movimientos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
        prestamos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2.5 0 0 0-5 0c0 2 5 2 5 4a2.5 2.5 0 0 1-5 0M12 6v2m0 8v2"/></svg>`,
        tarjetas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/></svg>`,
        medios: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>`,
        sync: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
        config: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>`
      }
    },
    rojo: {
      id: "rojo",
      name: "Rojo Rubí",
      desc: "Energético y de alto contraste",
      swatch: "linear-gradient(135deg, #f43f5e, #fb923c)",
      icons: {
        dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 12l4-4"/><path d="M12 3v2M21 12h-2M3 12h2"/></svg>`,
        fijos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7z"/></svg>`,
        movimientos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17L17 7M17 7H8M17 7v9"/><path d="M17 17L7 7" opacity="0.35"/></svg>`,
        prestamos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
        tarjetas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M16 14h2"/></svg>`,
        medios: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>`,
        sync: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/></svg>`,
        config: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>`
      }
    },
    morado: {
      id: "morado",
      name: "Morado Neón",
      desc: "Moderno y elegante",
      swatch: "linear-gradient(135deg, #a855f7, #ec4899)",
      icons: {
        dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`,
        fijos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15l2 2 4-4"/></svg>`,
        movimientos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg>`,
        prestamos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12l4 6-10 13L2 9z"/></svg>`,
        tarjetas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="14" r="1.5"/><circle cx="11" cy="14" r="1.5"/><line x1="2" y1="9" x2="22" y2="9"/></svg>`,
        medios: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4h-4z"/></svg>`,
        sync: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
        config: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v6m0 10v6M4.22 4.22l4.24 4.24m7.08 7.08l4.24 4.24M1 12h6m10 0h6M4.22 19.78l4.24-4.24m7.08-7.08l4.24-4.24"/></svg>`
      }
    }
  },

  DEFAULT_MEDIOS_PAGO: [
    { ID: "MP-1", Nombre: "Efectivo", Tipo: "Efectivo", Saldo_Inicial: 0, Activo: "Sí", Notas: "Dinero en efectivo" },
    { ID: "MP-2", Nombre: "Nequi", Tipo: "Billetera Digital", Saldo_Inicial: 0, Activo: "Sí", Notas: "Cuenta Nequi" },
    { ID: "MP-3", Nombre: "Daviplata", Tipo: "Billetera Digital", Saldo_Inicial: 0, Activo: "Sí", Notas: "Cuenta Daviplata" },
    { ID: "MP-4", Nombre: "Bancolombia Ahorros", Tipo: "Cuenta Bancaria", Saldo_Inicial: 0, Activo: "Sí", Notas: "Cuenta principal" },
    { ID: "MP-5", Nombre: "Tarjeta Débito", Tipo: "Tarjeta Débito", Saldo_Inicial: 0, Activo: "Sí", Notas: "Débito bancaria" }
  ],

  DEFAULT_CATEGORIAS: [
    { ID: "CAT-1", Nombre: "Alimentación", Tipo: "Gasto", Icono: "🍔" },
    { ID: "CAT-2", Nombre: "Transporte y Gasolina", Tipo: "Gasto", Icono: "⛽" },
    { ID: "CAT-3", Nombre: "Mercado / Hogar", Tipo: "Gasto", Icono: "🛒" },
    { ID: "CAT-4", Nombre: "Servicios Públicos", Tipo: "Gasto", Icono: "💡" },
    { ID: "CAT-5", Nombre: "Salud y Deporte", Tipo: "Gasto", Icono: "💪" },
    { ID: "CAT-6", Nombre: "Entretenimiento", Tipo: "Gasto", Icono: "🎬" },
    { ID: "CAT-7", Nombre: "Ropa y Compras", Tipo: "Gasto", Icono: "🛍️" },
    { ID: "CAT-8", Nombre: "Cuota Préstamo", Tipo: "Gasto", Icono: "🏦" },
    { ID: "CAT-9", Nombre: "Pago Tarjeta Crédito", Tipo: "Gasto", Icono: "💳" },
    { ID: "CAT-10", Nombre: "Otros Gastos", Tipo: "Gasto", Icono: "📦" },
    { ID: "CAT-11", Nombre: "Salario / Honorarios", Tipo: "Ingreso", Icono: "💼" },
    { ID: "CAT-12", Nombre: "Negocio / Ventas", Tipo: "Ingreso", Icono: "🚀" },
    { ID: "CAT-13", Nombre: "Ingresos Extra", Tipo: "Ingreso", Icono: "💵" }
  ],

  formatCOP(valor) {
    const num = Number(valor) || 0;
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0
    }).format(num);
  },

  // Convierte "120.000" o "$ 120.000" a número 120000
  parseCOP(val) {
    if (typeof val === "number") return isNaN(val) ? 0 : val;
    const str = String(val || "").trim();
    if (!str) return 0;
    const isNeg = str.startsWith("-");
    const digits = str.replace(/[^0-9]/g, "");
    if (!digits) return 0;
    return (isNeg ? -1 : 1) * Number(digits);
  },

  // Formatea número a "120.000" para mostrar dentro de inputs
  formatInputCOP(val) {
    if (val === "" || val === null || val === undefined) return "";
    const num = this.parseCOP(val);
    if (num === 0 && String(val).replace(/[^0-9]/g, "") === "") return "";
    return new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(num);
  },

  getMoneyValue(id) {
    const el = document.getElementById(id);
    return el ? this.parseCOP(el.value) : 0;
  },

  setMoneyValue(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    if (val === "" || val === null || val === undefined) {
      el.value = "";
    } else {
      el.value = this.formatInputCOP(val);
    }
  },

  // Activa separador de miles automático en todos los inputs con clase .money-input
  initMoneyInputs() {
    document.querySelectorAll(".money-input").forEach(input => {
      if (input.dataset.moneyBound) return;
      input.dataset.moneyBound = "1";
      input.addEventListener("input", () => {
        const raw = input.value;
        const digits = raw.replace(/[^0-9]/g, "");
        if (!digits) {
          input.value = "";
          return;
        }
        input.value = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(Number(digits));
      });
    });
  },

  todayISO() {
    const d = new Date();
    return d.toISOString().split("T")[0];
  },

  genId(prefix) {
    this._idCounter = (this._idCounter + 1) % 10000;
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `${prefix}-${Date.now().toString(36).toUpperCase()}-${this._idCounter}${rand}`;
  }
};
