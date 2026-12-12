// js/config.js — Configuración global de LukaFlow
window.LukaConfig = {
  APP_NAME: "LukaFlow",
  CURRENCY: "COP",
  LOCALE: "es-CO",

  // URL de tu Google Apps Script publicado como Aplicación Web (conectado a LukaFlow_BD)
  DEFAULT_API_URL: "https://script.google.com/macros/s/AKfycbzbpS7xt_8Rf8cUuQbEkE7SqVk6NvnvxAxt5yfBDTiencCNsJp3O8dn_9QyXVM9iVUo/exec",

  STORAGE_KEY: "lukaflow_data_v1",
  API_URL_KEY: "lukaflow_api_url",
  _idCounter: 0,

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
