// js/tarjetas.js — Módulo de Tarjetas de Crédito con Compras a Cuotas y Cuota Mensual Real
window.LukaTarjetas = {
  activeCardId: "",

  init() {
    document.getElementById("btnAddTarjeta").addEventListener("click", () => this.openForm());
    document.getElementById("formTarjeta").addEventListener("submit", (e) => this.handleSubmit(e));
    document.getElementById("formCompraTC").addEventListener("submit", (e) => this.handleCompraSubmit(e));

    ["ctcValor", "ctcCuotas", "ctcPagadas", "ctcCuotaMensual"].forEach(id => {
      document.getElementById(id).addEventListener("input", () => this.updateCompraPreview());
    });
  },

  getComprasByCard(tcId) {
    return (LukaAPI.state.Compras_TC || []).filter(c => String(c.Tarjeta_ID) === String(tcId));
  },

  getComprasActivas(tcId) {
    return this.getComprasByCard(tcId).filter(c => String(c.Estado || "Activo").trim().toLowerCase() !== "pagado");
  },

  // Saldo total comprometido en la tarjeta (suma de compras activas en cuotas + saldo directo si lo hay)
  getSaldoBase(tc) {
    const activas = this.getComprasActivas(tc.ID);
    if (activas.length > 0) {
      return activas.reduce((s, c) => s + (Number(c.Saldo_Pendiente) || 0), 0);
    }
    return Number(tc.Saldo_Usado) || 0;
  },

  // Cuota de manejo aplica solo si está en Sí y hay saldo/compras activas
  getCuotaManejoAplicable(tc) {
    const cobra = String(tc.Cobra_Cuota_Uso || "").trim().toLowerCase();
    const tieneGasto = this.getSaldoBase(tc) > 0;
    if ((cobra === "sí" || cobra === "si") && tieneGasto) {
      return Number(tc.Cuota_Manejo_Mensual) || 0;
    }
    return 0;
  },

  // Deuda total usada de la tarjeta (para cupo disponible)
  getTotalAPagar(tc) {
    return this.getSaldoBase(tc) + this.getCuotaManejoAplicable(tc);
  },

  // LO QUE REALMENTE DEBES PAGAR ESTE MES (cuotas del mes de tus compras + manejo si hubo uso)
  getPagoMensual(tc) {
    const activas = this.getComprasActivas(tc.ID);
    const manejo = this.getCuotaManejoAplicable(tc);
    if (activas.length > 0) {
      const sumCuotas = activas.reduce((s, c) => s + (Number(c.Cuota_Mensual) || 0), 0);
      return Math.round(sumCuotas + manejo);
    }
    // Si no tiene compras a cuotas detalladas, asume saldo a 1 cuota
    return Math.round((Number(tc.Saldo_Usado) || 0) + manejo);
  },

  openForm(tc = null) {
    document.getElementById("formTarjeta").reset();
    document.getElementById("tcId").value = tc ? tc.ID : "";
    document.getElementById("modalTarjetaTitle").textContent = tc ? "Editar Tarjeta de Crédito" : "Nueva Tarjeta de Crédito";

    if (tc) {
      document.getElementById("tcNombre").value = tc.Nombre || "";
      document.getElementById("tcBanco").value = tc.Banco || "";
      LukaConfig.setMoneyValue("tcCupo", tc.Cupo_Total || 0);
      LukaConfig.setMoneyValue("tcSaldo", tc.Saldo_Usado || 0);
      LukaConfig.setMoneyValue("tcCuotaManejo", tc.Cuota_Manejo_Mensual || 0);
      document.getElementById("tcCobraUso").value = tc.Cobra_Cuota_Uso || "Sí";
      document.getElementById("tcTasaEA").value = tc.Tasa_EA_Pct || "";
      document.getElementById("tcCorte").value = tc.Dia_Corte || "";
      document.getElementById("tcPago").value = tc.Dia_Pago || "";
      document.getElementById("tcNotas").value = tc.Notas || "";
    }
    LukaApp.openModal("modalTarjeta");
  },

  async handleSubmit(e) {
    e.preventDefault();
    const item = {
      ID: document.getElementById("tcId").value || LukaConfig.genId("TC"),
      Nombre: document.getElementById("tcNombre").value.trim(),
      Banco: document.getElementById("tcBanco").value.trim(),
      Cupo_Total: LukaConfig.getMoneyValue("tcCupo"),
      Saldo_Usado: LukaConfig.getMoneyValue("tcSaldo"),
      Cuota_Manejo_Mensual: LukaConfig.getMoneyValue("tcCuotaManejo"),
      Cobra_Cuota_Uso: document.getElementById("tcCobraUso").value,
      Tasa_EA_Pct: Number(document.getElementById("tcTasaEA").value) || 0,
      Dia_Corte: Number(document.getElementById("tcCorte").value) || "",
      Dia_Pago: Number(document.getElementById("tcPago").value) || "",
      Activa: "Sí",
      Notas: document.getElementById("tcNotas").value.trim()
    };

    await LukaAPI.upsert("Tarjetas_Credito", item);
    LukaApp.closeModal("modalTarjeta");
    LukaApp.renderAll();
    LukaApp.toast("Tarjeta guardada");
  },

  // --- GESTIÓN DE COMPRAS A CUOTAS DENTRO DE LA TARJETA ---
  openComprasModal(tcId) {
    const tc = LukaAPI.state.Tarjetas_Credito.find(x => x.ID === tcId);
    if (!tc) return;
    this.activeCardId = tcId;
    document.getElementById("modalComprasTCTitle").textContent = `Compras en Cuotas — ${tc.Nombre}`;
    this.resetCompraForm();
    this.renderComprasModalList();
    LukaApp.openModal("modalComprasTC");
  },

  resetCompraForm() {
    document.getElementById("formCompraTC").reset();
    document.getElementById("ctcId").value = "";
    document.getElementById("ctcCuotas").value = 1;
    document.getElementById("ctcPagadas").value = 0;
    document.getElementById("ctcFecha").value = LukaConfig.todayISO();
    document.getElementById("btnSubmitCompraTC").textContent = "+ Agregar Compra";
    this.updateCompraPreview();
  },

  editCompra(compra) {
    document.getElementById("ctcId").value = compra.ID;
    document.getElementById("ctcDesc").value = compra.Descripcion || "";
    LukaConfig.setMoneyValue("ctcValor", compra.Valor_Total || 0);
    document.getElementById("ctcCuotas").value = compra.Cantidad_Cuotas || 1;
    document.getElementById("ctcPagadas").value = compra.Cuotas_Pagadas || 0;
    LukaConfig.setMoneyValue("ctcCuotaMensual", compra.Cuota_Mensual || "");
    document.getElementById("ctcFecha").value = compra.Fecha_Compra || LukaConfig.todayISO();
    document.getElementById("btnSubmitCompraTC").textContent = "Guardar Cambios";
    this.updateCompraPreview();
  },

  calcCompra() {
    const valor = LukaConfig.getMoneyValue("ctcValor");
    const cuotas = Math.max(1, Number(document.getElementById("ctcCuotas").value) || 1);
    const pagadas = Math.min(cuotas, Math.max(0, Number(document.getElementById("ctcPagadas").value) || 0));
    const cuotaManual = LukaConfig.getMoneyValue("ctcCuotaMensual");
    const cuotaMensual = cuotaManual > 0 ? cuotaManual : Math.round(valor / cuotas);
    const restantes = Math.max(0, cuotas - pagadas);
    const saldoPendiente = Math.round(cuotaMensual * restantes);
    return { valor, cuotas, pagadas, cuotaMensual, restantes, saldoPendiente };
  },

  updateCompraPreview() {
    const c = this.calcCompra();
    document.getElementById("ctcPrevCuota").textContent = LukaConfig.formatCOP(c.cuotaMensual);
    document.getElementById("ctcPrevRestantes").textContent = `${c.restantes} de ${c.cuotas}`;
    document.getElementById("ctcPrevSaldo").textContent = LukaConfig.formatCOP(c.saldoPendiente);
  },

  async syncCardSaldoFromCompras(tcId) {
    const tc = LukaAPI.state.Tarjetas_Credito.find(x => x.ID === tcId);
    if (!tc) return;
    const activas = this.getComprasActivas(tcId);
    const sumSaldo = activas.reduce((s, c) => s + (Number(c.Saldo_Pendiente) || 0), 0);
    await LukaAPI.upsert("Tarjetas_Credito", { ...tc, Saldo_Usado: Math.round(sumSaldo) });
  },

  async handleCompraSubmit(e) {
    e.preventDefault();
    const tc = LukaAPI.state.Tarjetas_Credito.find(x => x.ID === this.activeCardId);
    if (!tc) return;

    const c = this.calcCompra();
    const item = {
      ID: document.getElementById("ctcId").value || LukaConfig.genId("CTC"),
      Tarjeta_ID: tc.ID,
      Tarjeta_Nombre: tc.Nombre,
      Descripcion: document.getElementById("ctcDesc").value.trim(),
      Valor_Total: c.valor,
      Cantidad_Cuotas: c.cuotas,
      Cuotas_Pagadas: c.pagadas,
      Cuota_Mensual: c.cuotaMensual,
      Saldo_Pendiente: c.restantes === 0 ? 0 : c.saldoPendiente,
      Fecha_Compra: document.getElementById("ctcFecha").value || LukaConfig.todayISO(),
      Estado: c.restantes === 0 ? "Pagado" : "Activo",
      Notas: ""
    };

    await LukaAPI.upsert("Compras_TC", item);
    await this.syncCardSaldoFromCompras(tc.ID);
    this.resetCompraForm();
    this.renderComprasModalList();
    LukaApp.renderAll();
    LukaApp.toast("Compra en tarjeta guardada ✓");
  },

  async pagarUnaCuotaCompra(id) {
    const item = LukaAPI.state.Compras_TC.find(x => x.ID === id);
    if (!item) return;
    const pagadas = Math.min(Number(item.Cantidad_Cuotas), (Number(item.Cuotas_Pagadas) || 0) + 1);
    const restantes = Math.max(0, Number(item.Cantidad_Cuotas) - pagadas);
    const updated = {
      ...item,
      Cuotas_Pagadas: pagadas,
      Saldo_Pendiente: Math.round(restantes * (Number(item.Cuota_Mensual) || 0)),
      Estado: restantes === 0 ? "Pagado" : "Activo"
    };
    await LukaAPI.upsert("Compras_TC", updated);
    await this.syncCardSaldoFromCompras(item.Tarjeta_ID);
    this.renderComprasModalList();
    LukaApp.renderAll();
    LukaApp.toast(`Cuota ${pagadas}/${item.Cantidad_Cuotas} marcada ✓`);
  },

  async eliminarCompra(id) {
    if (!confirm("¿Eliminar esta compra de la tarjeta?")) return;
    const item = LukaAPI.state.Compras_TC.find(x => x.ID === id);
    await LukaAPI.remove("Compras_TC", id);
    if (item) await this.syncCardSaldoFromCompras(item.Tarjeta_ID);
    this.renderComprasModalList();
    LukaApp.renderAll();
    LukaApp.toast("Compra eliminada");
  },

  async pagarMesTarjeta(tcId) {
    const tc = LukaAPI.state.Tarjetas_Credito.find(x => x.ID === tcId);
    if (!tc) return;
    const activas = this.getComprasActivas(tcId);
    const pagoMes = this.getPagoMensual(tc);
    if (pagoMes <= 0) {
      LukaApp.toast("Esta tarjeta no tiene saldo pendiente.");
      return;
    }

    if (!confirm(`¿Registrar el pago mensual de ${tc.Nombre} por ${LukaConfig.formatCOP(pagoMes)}?\n${activas.length ? `Se avanzará +1 cuota en sus ${activas.length} compra(s) activa(s).` : "El saldo usado pasará a $0."}`)) {
      return;
    }

    if (activas.length > 0) {
      const updates = activas.map(c => {
        const pagadas = Math.min(Number(c.Cantidad_Cuotas), (Number(c.Cuotas_Pagadas) || 0) + 1);
        const restantes = Math.max(0, Number(c.Cantidad_Cuotas) - pagadas);
        return {
          ...c,
          Cuotas_Pagadas: pagadas,
          Saldo_Pendiente: Math.round(restantes * (Number(c.Cuota_Mensual) || 0)),
          Estado: restantes === 0 ? "Pagado" : "Activo"
        };
      });
      await LukaAPI.upsertMany("Compras_TC", updates);
      await this.syncCardSaldoFromCompras(tcId);
    } else {
      await LukaAPI.upsert("Tarjetas_Credito", { ...tc, Saldo_Usado: 0 });
    }

    if (confirm(`¿Registrar este pago de ${LukaConfig.formatCOP(pagoMes)} como gasto en tus Movimientos?`)) {
      const medio = LukaAPI.state.Medios_Pago[0]?.Nombre || "Efectivo";
      await LukaAPI.upsert("Movimientos", {
        ID: LukaConfig.genId("MOV"),
        Fecha: LukaConfig.todayISO(),
        Tipo: "Gasto",
        Categoria: "Pago Tarjeta Crédito",
        Descripcion: `Pago mensual tarjeta ${tc.Nombre}`,
        Medio_Pago: medio,
        Monto: pagoMes,
        Cuotas: 1,
        Notas: tc.Banco
      });
    }

    if (this.activeCardId === tcId) this.renderComprasModalList();
    LukaApp.renderAll();
    LukaApp.toast(`Pago mensual de ${tc.Nombre} aplicado ✓`);
  },

  renderComprasModalList() {
    const tc = LukaAPI.state.Tarjetas_Credito.find(x => x.ID === this.activeCardId);
    const box = document.getElementById("comprasTCList");
    const summaryEl = document.getElementById("comprasTCSummary");
    if (!tc) return;

    const list = this.getComprasByCard(tc.ID);
    const pagoMes = this.getPagoMensual(tc);
    const manejo = this.getCuotaManejoAplicable(tc);
    const saldoTotal = this.getSaldoBase(tc);

    summaryEl.innerHTML = `
      <div><span>Cuota este mes (incl. manejo):</span> <strong class="text-amber">${LukaConfig.formatCOP(pagoMes)}</strong></div>
      <div><span>Deuda total en compras:</span> <strong class="text-red">${LukaConfig.formatCOP(saldoTotal)}</strong></div>
      <div><span>Cuota manejo aplicada:</span> <strong>${LukaConfig.formatCOP(manejo)}</strong></div>
    `;

    if (!list.length) {
      box.innerHTML = `<p class="empty-msg">No hay compras a cuotas registradas en esta tarjeta. Agrégalas arriba (puedes poner las que ya llevas pagando).</p>`;
      return;
    }

    box.innerHTML = list.map(c => {
      const isPaid = String(c.Estado || "").trim().toLowerCase() === "pagado";
      return `
        <div class="mov-item fijo-item ${isPaid ? "paid" : "pending"}">
          <div class="mov-left">
            <div class="mov-icon">${isPaid ? "✅" : "🧾"}</div>
            <div class="mov-info">
              <div class="mov-title">${c.Descripcion}</div>
              <div class="mov-meta">Cuotas: ${c.Cuotas_Pagadas}/${c.Cantidad_Cuotas} • Total: ${LukaConfig.formatCOP(c.Valor_Total)} • Falta: ${LukaConfig.formatCOP(c.Saldo_Pendiente)}</div>
            </div>
          </div>
          <div class="mov-right">
            <div class="mov-amount text-amber">${LukaConfig.formatCOP(c.Cuota_Mensual)}/mes</div>
            <div class="mov-actions">
              ${!isPaid ? `<button class="btn btn-primary btn-xs" onclick="LukaTarjetas.pagarUnaCuotaCompra('${c.ID}')">+1 Cuota</button>` : ""}
              <button class="btn btn-outline btn-xs" onclick='LukaTarjetas.editCompra(${JSON.stringify(c).replace(/'/g, "&#39;")})'>✏️</button>
              <button class="btn btn-danger btn-xs" onclick="LukaTarjetas.eliminarCompra('${c.ID}')">🗑️</button>
            </div>
          </div>
        </div>
      `;
    }).join("");
  },

  async registrarAbono(id) {
    const tc = LukaAPI.state.Tarjetas_Credito.find(x => x.ID === id);
    if (!tc) return;
    const activas = this.getComprasActivas(id);
    if (activas.length > 0) {
      // Si tiene compras a cuotas, ofrecer pagar la cuota mensual completa
      return this.pagarMesTarjeta(id);
    }
    const totalPagar = this.getTotalAPagar(tc);
    const montoStr = prompt(
      `¿Cuánto deseas abonar a ${tc.Nombre}?\nTotal a pagar (incl. manejo si aplica): ${LukaConfig.formatCOP(totalPagar)}`,
      totalPagar > 0 ? LukaConfig.formatInputCOP(totalPagar) : ""
    );
    const monto = LukaConfig.parseCOP(montoStr);
    if (!monto || monto <= 0) return;

    const manejo = this.getCuotaManejoAplicable(tc);
    const nuevoSaldo = monto >= totalPagar
      ? 0
      : Math.max(0, (Number(tc.Saldo_Usado) || 0) - Math.max(0, monto - manejo));

    await LukaAPI.upsert("Tarjetas_Credito", { ...tc, Saldo_Usado: Math.round(nuevoSaldo) });

    if (confirm("¿Registrar este abono en tus Movimientos? (Dale Cancelar si ya registraste las compras una por una)")) {
      const medio = LukaAPI.state.Medios_Pago[0]?.Nombre || "Efectivo";
      await LukaAPI.upsert("Movimientos", {
        ID: LukaConfig.genId("MOV"),
        Fecha: LukaConfig.todayISO(),
        Tipo: "Gasto",
        Categoria: "Pago Tarjeta Crédito",
        Descripcion: `Abono tarjeta ${tc.Nombre}`,
        Medio_Pago: medio,
        Monto: monto,
        Cuotas: 1,
        Notas: tc.Banco
      });
    }

    LukaApp.renderAll();
    LukaApp.toast("Abono registrado");
  },

  async eliminar(id) {
    if (!confirm("¿Eliminar esta tarjeta de crédito?")) return;
    await LukaAPI.remove("Tarjetas_Credito", id);
    LukaApp.renderAll();
    LukaApp.toast("Tarjeta eliminada");
  },

  render() {
    const list = LukaAPI.state.Tarjetas_Credito;
    const cupoTotal = list.reduce((s, t) => s + (Number(t.Cupo_Total) || 0), 0);
    const totalSaldoUsado = list.reduce((s, t) => s + this.getTotalAPagar(t), 0);
    const totalPagoMes = list.reduce((s, t) => s + this.getPagoMensual(t), 0);

    document.getElementById("tcCupoTotal").textContent = LukaConfig.formatCOP(cupoTotal);
    document.getElementById("tcSaldoUsado").textContent = LukaConfig.formatCOP(totalSaldoUsado);
    document.getElementById("tcPagoMesTotal").textContent = LukaConfig.formatCOP(totalPagoMes);

    const container = document.getElementById("tarjetasList");
    if (!list.length) {
      container.innerHTML = `<p class="empty-msg card">No tienes tarjetas de crédito registradas.</p>`;
      return;
    }

    container.innerHTML = list.map(t => {
      const cupo = Number(t.Cupo_Total) || 0;
      const saldoBase = this.getSaldoBase(t);
      const manejoAplicado = this.getCuotaManejoAplicable(t);
      const totalUsado = this.getTotalAPagar(t);
      const pagoMes = this.getPagoMensual(t);
      const disp = Math.max(0, cupo - totalUsado);
      const pct = cupo > 0 ? Math.min(100, Math.round((totalUsado / cupo) * 100)) : 0;
      const barClass = pct >= 80 ? "danger" : pct >= 50 ? "warn" : "";
      const numCompras = this.getComprasActivas(t.ID).length;

      let badgeText = "Sin cuota manejo";
      let badgeCls = "badge-green";
      if (String(t.Cobra_Cuota_Uso || "").trim().toLowerCase().startsWith("s") && Number(t.Cuota_Manejo_Mensual) > 0) {
        if (manejoAplicado > 0) {
          badgeText = `Manejo incl.: ${LukaConfig.formatCOP(manejoAplicado)}`;
          badgeCls = "badge-amber";
        } else {
          badgeText = `Manejo ${LukaConfig.formatCOP(t.Cuota_Manejo_Mensual)} (sin uso: $0)`;
          badgeCls = "badge-green";
        }
      }

      return `
        <div class="item-card">
          <div class="item-card-top">
            <div>
              <strong>💳 ${t.Nombre}</strong>
              <div class="muted">${t.Banco} ${t.Dia_Corte ? `• Corte día ${t.Dia_Corte}` : ""} ${t.Dia_Pago ? `• Pago día ${t.Dia_Pago}` : ""}</div>
            </div>
            <span class="badge ${badgeCls}">${badgeText}</span>
          </div>

          <div class="item-card-stats">
            <div><span>Pago Este Mes</span><strong class="text-amber">${LukaConfig.formatCOP(pagoMes)}</strong></div>
            <div><span>Deuda Total TC</span><strong class="text-red">${LukaConfig.formatCOP(totalUsado)}</strong></div>
            <div><span>Cupo Disponible</span><strong class="text-green">${LukaConfig.formatCOP(disp)}</strong></div>
            <div><span>Compras en Cuotas</span><strong>${numCompras > 0 ? `${numCompras} activa(s)` : "Saldo directo"}</strong></div>
          </div>

          <div>
            <div class="breakdown-head muted">
              <span>Uso del cupo (${LukaConfig.formatCOP(saldoBase)} base)</span>
              <span>${pct}%</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill ${barClass}" style="width:${pct}%"></div>
            </div>
          </div>

          <div class="item-card-actions">
            <button class="btn btn-primary btn-sm" onclick="LukaTarjetas.openComprasModal('${t.ID}')">🧾 Compras / Cuotas</button>
            <button class="btn btn-outline btn-sm" onclick="LukaTarjetas.registrarAbono('${t.ID}')">💵 Pagar Mes</button>
            <button class="btn btn-outline btn-sm" onclick='LukaTarjetas.openForm(${JSON.stringify(t).replace(/'/g, "&#39;")})'>✏️</button>
            <button class="btn btn-danger btn-sm" onclick="LukaTarjetas.eliminar('${t.ID}')">🗑️</button>
          </div>
        </div>
      `;
    }).join("");
  }
};
