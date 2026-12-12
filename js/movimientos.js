// js/movimientos.js — Módulo de Compras, Gastos, Ingresos y Medios de Pago
window.LukaMovimientos = {
  init() {
    document.getElementById("btnAddMovimiento").addEventListener("click", () => this.openForm());
    document.getElementById("btnQuickAddDesktop").addEventListener("click", () => this.openForm());
    document.getElementById("btnQuickAddMobile").addEventListener("click", () => this.openForm());
    document.getElementById("formMovimiento").addEventListener("submit", (e) => this.handleMovSubmit(e));

    document.querySelectorAll('input[name="movTipo"]').forEach(r => {
      r.addEventListener("change", () => this.populateCategorias());
    });

    ["filterMes", "filterTipo", "filterMedio"].forEach(id => {
      document.getElementById(id).addEventListener("change", () => this.renderMovimientos());
    });

    document.getElementById("btnAddMedio").addEventListener("click", () => this.openMedioForm());
    document.getElementById("formMedio").addEventListener("submit", (e) => this.handleMedioSubmit(e));
  },

  populateCategorias(selected = "") {
    const tipo = document.querySelector('input[name="movTipo"]:checked')?.value || "Gasto";
    const cats = LukaAPI.state.Categorias.filter(c => c.Tipo === tipo);
    const sel = document.getElementById("movCategoria");
    sel.innerHTML = cats.map(c => `<option value="${c.Nombre}">${c.Icono || "•"} ${c.Nombre}</option>`).join("");
    if (selected) sel.value = selected;
  },

  populateMediosDropdowns() {
    const medios = LukaAPI.state.Medios_Pago.filter(m => String(m.Activo || "Sí").trim().toLowerCase() !== "no");
    const tarjetas = LukaAPI.state.Tarjetas_Credito.filter(t => String(t.Activa || "Sí").trim().toLowerCase() !== "no");

    const options = [
      ...medios.map(m => ({ label: `👛 ${m.Nombre} (${m.Tipo})`, value: m.Nombre })),
      ...tarjetas.map(t => ({ label: `💳 TC: ${t.Nombre} (${t.Banco})`, value: `TC:${t.Nombre}` }))
    ];

    const movMedio = document.getElementById("movMedio");
    const filterMedio = document.getElementById("filterMedio");
    const prevFilter = filterMedio.value;

    movMedio.innerHTML = options.map(o => `<option value="${o.value}">${o.label}</option>`).join("");
    filterMedio.innerHTML = `<option value="">Todos los medios</option>` +
      options.map(o => `<option value="${o.value}">${o.label}</option>`).join("");
    filterMedio.value = prevFilter;
  },

  openForm(mov = null) {
    document.getElementById("formMovimiento").reset();
    document.getElementById("movId").value = mov ? mov.ID : "";
    document.getElementById("modalMovTitle").textContent = mov ? "Editar Movimiento" : "Nuevo Movimiento";
    this.populateMediosDropdowns();

    const tipo = mov ? mov.Tipo : "Gasto";
    document.querySelector(`input[name="movTipo"][value="${tipo}"]`).checked = true;
    this.populateCategorias(mov ? mov.Categoria : "");

    if (mov) {
      LukaConfig.setMoneyValue("movMonto", mov.Monto || 0);
      document.getElementById("movFecha").value = mov.Fecha || LukaConfig.todayISO();
      document.getElementById("movMedio").value = mov.Medio_Pago || "";
      document.getElementById("movDescripcion").value = mov.Descripcion || "";
      document.getElementById("movCuotas").value = mov.Cuotas || 1;
      document.getElementById("movNotas").value = mov.Notas || "";
    } else {
      document.getElementById("movFecha").value = LukaConfig.todayISO();
      document.getElementById("movCuotas").value = 1;
    }

    LukaApp.openModal("modalMovimiento");
  },

  async handleMovSubmit(e) {
    e.preventDefault();
    const isNew = !document.getElementById("movId").value;
    const tipo = document.querySelector('input[name="movTipo"]:checked').value;
    const medio = document.getElementById("movMedio").value;
    const monto = LukaConfig.getMoneyValue("movMonto");
    const cuotas = Math.max(1, Number(document.getElementById("movCuotas").value) || 1);
    const fecha = document.getElementById("movFecha").value || LukaConfig.todayISO();
    const desc = document.getElementById("movDescripcion").value.trim();

    if (monto <= 0) {
      LukaApp.toast("Ingresa un monto mayor a 0");
      return;
    }

    const item = {
      ID: document.getElementById("movId").value || LukaConfig.genId("MOV"),
      Fecha: fecha,
      Tipo: tipo,
      Categoria: document.getElementById("movCategoria").value,
      Descripcion: desc,
      Medio_Pago: medio,
      Monto: monto,
      Cuotas: cuotas,
      Notas: document.getElementById("movNotas").value.trim()
    };

    await LukaAPI.upsert("Movimientos", item);

    // Si es un gasto nuevo pagado con Tarjeta de Crédito registrada
    if (isNew && tipo === "Gasto" && medio.startsWith("TC:")) {
      const tcNombre = medio.replace("TC:", "");
      const tc = LukaAPI.state.Tarjetas_Credito.find(t => t.Nombre === tcNombre);
      if (tc) {
        if (cuotas > 1 || LukaTarjetas.getComprasActivas(tc.ID).length > 0) {
          // Registrar como compra en cuotas dentro de la tarjeta
          await LukaAPI.upsert("Compras_TC", {
            ID: LukaConfig.genId("CTC"),
            Tarjeta_ID: tc.ID,
            Tarjeta_Nombre: tc.Nombre,
            Descripcion: desc,
            Valor_Total: monto,
            Cantidad_Cuotas: cuotas,
            Cuotas_Pagadas: 0,
            Cuota_Mensual: Math.round(monto / cuotas),
            Saldo_Pendiente: monto,
            Fecha_Compra: fecha,
            Estado: "Activo",
            Notas: "Desde Movimientos"
          });
          await LukaTarjetas.syncCardSaldoFromCompras(tc.ID);
        } else {
          await LukaAPI.upsert("Tarjetas_Credito", {
            ...tc,
            Saldo_Usado: (Number(tc.Saldo_Usado) || 0) + monto
          });
        }
      }
    }

    LukaApp.closeModal("modalMovimiento");
    LukaApp.renderAll();
    LukaApp.toast("Movimiento registrado");
  },

  async eliminarMov(id) {
    if (!confirm("¿Eliminar este movimiento?")) return;
    await LukaAPI.remove("Movimientos", id);
    LukaApp.renderAll();
    LukaApp.toast("Movimiento eliminado");
  },

  getCatIcon(catName) {
    const found = LukaAPI.state.Categorias.find(c => c.Nombre === catName);
    return found ? found.Icono : "💸";
  },

  renderRow(m) {
    const isIngreso = m.Tipo === "Ingreso";
    return `
      <div class="mov-item">
        <div class="mov-left">
          <div class="mov-icon">${this.getCatIcon(m.Categoria)}</div>
          <div class="mov-info">
            <div class="mov-title">${m.Descripcion}</div>
            <div class="mov-meta">${m.Fecha} • ${m.Categoria} • ${m.Medio_Pago}${m.Cuotas > 1 ? ` (${m.Cuotas} cuotas)` : ""}</div>
          </div>
        </div>
        <div class="mov-right">
          <div class="mov-amount ${isIngreso ? "text-green" : "text-red"}">
            ${isIngreso ? "+" : "-"}${LukaConfig.formatCOP(m.Monto)}
          </div>
          <div class="mov-actions">
            <button class="btn btn-outline btn-xs" onclick='LukaMovimientos.openForm(${JSON.stringify(m).replace(/'/g, "&#39;")})'>✏️</button>
            <button class="btn btn-danger btn-xs" onclick="LukaMovimientos.eliminarMov('${m.ID}')">🗑️</button>
          </div>
        </div>
      </div>
    `;
  },

  renderMovimientos() {
    this.populateMediosDropdowns();
    const mes = document.getElementById("filterMes").value;
    const tipo = document.getElementById("filterTipo").value;
    const medio = document.getElementById("filterMedio").value;

    const filtered = LukaAPI.state.Movimientos.filter(m => {
      if (mes && !(m.Fecha || "").startsWith(mes)) return false;
      if (tipo && m.Tipo !== tipo) return false;
      if (medio && m.Medio_Pago !== medio) return false;
      return true;
    }).sort((a, b) => (b.Fecha || "").localeCompare(a.Fecha || ""));

    const container = document.getElementById("movimientosList");
    if (!filtered.length) {
      container.innerHTML = `<p class="empty-msg">No hay movimientos para este filtro.</p>`;
      return;
    }
    container.innerHTML = filtered.map(m => this.renderRow(m)).join("");
  },

  openMedioForm(mp = null) {
    document.getElementById("formMedio").reset();
    document.getElementById("mpId").value = mp ? mp.ID : "";
    if (mp) {
      document.getElementById("mpNombre").value = mp.Nombre || "";
      document.getElementById("mpTipo").value = mp.Tipo || "Efectivo";
      LukaConfig.setMoneyValue("mpSaldo", mp.Saldo_Inicial || 0);
      document.getElementById("mpNotas").value = mp.Notas || "";
    }
    LukaApp.openModal("modalMedio");
  },

  async handleMedioSubmit(e) {
    e.preventDefault();
    const item = {
      ID: document.getElementById("mpId").value || LukaConfig.genId("MP"),
      Nombre: document.getElementById("mpNombre").value.trim(),
      Tipo: document.getElementById("mpTipo").value,
      Saldo_Inicial: LukaConfig.getMoneyValue("mpSaldo"),
      Activo: "Sí",
      Notas: document.getElementById("mpNotas").value.trim()
    };
    await LukaAPI.upsert("Medios_Pago", item);
    LukaApp.closeModal("modalMedio");
    LukaApp.renderAll();
    LukaApp.toast("Medio de pago guardado");
  },

  async eliminarMedio(id) {
    if (!confirm("¿Quitar este medio de pago?")) return;
    await LukaAPI.remove("Medios_Pago", id);
    LukaApp.renderAll();
    LukaApp.toast("Medio de pago eliminado");
  },

  renderMedios() {
    const container = document.getElementById("mediosList");
    const medios = LukaAPI.state.Medios_Pago;
    if (!medios.length) {
      container.innerHTML = `<p class="empty-msg card">No hay medios de pago configurados.</p>`;
      return;
    }

    container.innerHTML = medios.map(m => {
      const movs = LukaAPI.state.Movimientos.filter(x => x.Medio_Pago === m.Nombre);
      const delta = movs.reduce((acc, x) => acc + (x.Tipo === "Ingreso" ? Number(x.Monto) : -Number(x.Monto)), 0);
      const saldoActual = (Number(m.Saldo_Inicial) || 0) + delta;

      return `
        <div class="item-card">
          <div class="item-card-top">
            <div>
              <strong>👛 ${m.Nombre}</strong>
              <div class="muted">${m.Tipo} ${m.Notas ? `• ${m.Notas}` : ""}</div>
            </div>
            <span class="badge badge-blue">${m.Tipo}</span>
          </div>
          <div class="item-card-stats">
            <div><span>Saldo Inicial</span><strong>${LukaConfig.formatCOP(m.Saldo_Inicial)}</strong></div>
            <div><span>Saldo Estimado</span><strong class="${saldoActual >= 0 ? "text-green" : "text-red"}">${LukaConfig.formatCOP(saldoActual)}</strong></div>
          </div>
          <div class="item-card-actions">
            <button class="btn btn-outline btn-sm" onclick='LukaMovimientos.openMedioForm(${JSON.stringify(m).replace(/'/g, "&#39;")})'>✏️ Editar</button>
            <button class="btn btn-danger btn-sm" onclick="LukaMovimientos.eliminarMedio('${m.ID}')">🗑️ Quitar</button>
          </div>
        </div>
      `;
    }).join("");
  }
};
