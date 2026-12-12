// js/tarjetas.js — Módulo de Tarjetas de Crédito (cuota de manejo integrada automáticamente al saldo usado)
window.LukaTarjetas = {
  init() {
    document.getElementById("btnAddTarjeta").addEventListener("click", () => this.openForm());
    document.getElementById("formTarjeta").addEventListener("submit", (e) => this.handleSubmit(e));
  },

  // La cuota de manejo se cobra en la misma tarjeta solo si tiene gasto/saldo y está marcada en Sí
  getCuotaManejoAplicable(tc) {
    const cobra = String(tc.Cobra_Cuota_Uso || "").trim().toLowerCase();
    const tieneGasto = (Number(tc.Saldo_Usado) || 0) > 0;
    if ((cobra === "sí" || cobra === "si") && tieneGasto) {
      return Number(tc.Cuota_Manejo_Mensual) || 0;
    }
    return 0;
  },

  // Total real a pagar en la tarjeta (saldo en compras + cuota de manejo si hubo uso)
  getTotalAPagar(tc) {
    return (Number(tc.Saldo_Usado) || 0) + this.getCuotaManejoAplicable(tc);
  },

  openForm(tc = null) {
    document.getElementById("formTarjeta").reset();
    document.getElementById("tcId").value = tc ? tc.ID : "";
    document.getElementById("modalTarjetaTitle").textContent = tc ? "Editar Tarjeta de Crédito" : "Nueva Tarjeta de Crédito";

    if (tc) {
      document.getElementById("tcNombre").value = tc.Nombre || "";
      document.getElementById("tcBanco").value = tc.Banco || "";
      document.getElementById("tcCupo").value = tc.Cupo_Total || 0;
      document.getElementById("tcSaldo").value = tc.Saldo_Usado || 0;
      document.getElementById("tcCuotaManejo").value = tc.Cuota_Manejo_Mensual || 0;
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
      Cupo_Total: Number(document.getElementById("tcCupo").value) || 0,
      Saldo_Usado: Number(document.getElementById("tcSaldo").value) || 0,
      Cuota_Manejo_Mensual: Number(document.getElementById("tcCuotaManejo").value) || 0,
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

  async registrarAbono(id) {
    const tc = LukaAPI.state.Tarjetas_Credito.find(x => x.ID === id);
    if (!tc) return;
    const totalPagar = this.getTotalAPagar(tc);
    const montoStr = prompt(
      `¿Cuánto deseas abonar a ${tc.Nombre}?\nTotal a pagar (incl. manejo si aplica): ${LukaConfig.formatCOP(totalPagar)}`,
      totalPagar > 0 ? String(totalPagar) : ""
    );
    const monto = Number(montoStr);
    if (!monto || monto <= 0) return;

    // Si abona el total completo (incluyendo manejo), el saldo queda en 0
    const manejo = this.getCuotaManejoAplicable(tc);
    const nuevoSaldo = monto >= totalPagar
      ? 0
      : Math.max(0, (Number(tc.Saldo_Usado) || 0) - Math.max(0, monto - manejo));

    const updated = {
      ...tc,
      Saldo_Usado: Math.round(nuevoSaldo)
    };
    await LukaAPI.upsert("Tarjetas_Credito", updated);

    if (confirm("¿Registrar este abono en tus Movimientos? (Dale Cancelar si ya registraste las compras de esta tarjeta una por una para no duplicar)")) {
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
    const totalUsadoConManejo = list.reduce((s, t) => s + this.getTotalAPagar(t), 0);
    const cupoDisponible = Math.max(0, cupoTotal - totalUsadoConManejo);

    document.getElementById("tcCupoTotal").textContent = LukaConfig.formatCOP(cupoTotal);
    document.getElementById("tcSaldoUsado").textContent = LukaConfig.formatCOP(totalUsadoConManejo);
    document.getElementById("tcCupoDisponibleTotal").textContent = LukaConfig.formatCOP(cupoDisponible);

    const container = document.getElementById("tarjetasList");
    if (!list.length) {
      container.innerHTML = `<p class="empty-msg card">No tienes tarjetas de crédito registradas.</p>`;
      return;
    }

    container.innerHTML = list.map(t => {
      const cupo = Number(t.Cupo_Total) || 0;
      const saldoCompras = Number(t.Saldo_Usado) || 0;
      const manejoAplicado = this.getCuotaManejoAplicable(t);
      const totalPagar = this.getTotalAPagar(t);
      const disp = Math.max(0, cupo - totalPagar);
      const pct = cupo > 0 ? Math.min(100, Math.round((totalPagar / cupo) * 100)) : 0;
      const barClass = pct >= 80 ? "danger" : pct >= 50 ? "warn" : "";

      let badgeText = "Sin cuota manejo";
      let badgeCls = "badge-green";
      if (String(t.Cobra_Cuota_Uso || "").trim().toLowerCase().startsWith("s") && Number(t.Cuota_Manejo_Mensual) > 0) {
        if (manejoAplicado > 0) {
          badgeText = `Incluye manejo: ${LukaConfig.formatCOP(manejoAplicado)}`;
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
            <div><span>Total a Pagar TC</span><strong class="text-red">${LukaConfig.formatCOP(totalPagar)}</strong></div>
            <div><span>Cupo Disponible</span><strong class="text-green">${LukaConfig.formatCOP(disp)}</strong></div>
            <div><span>Compras / Saldo Base</span><strong>${LukaConfig.formatCOP(saldoCompras)}</strong></div>
            <div><span>Cupo Total</span><strong>${LukaConfig.formatCOP(cupo)}</strong></div>
          </div>

          <div>
            <div class="breakdown-head muted">
              <span>Uso del cupo</span>
              <span>${pct}%</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill ${barClass}" style="width:${pct}%"></div>
            </div>
          </div>

          <div class="item-card-actions">
            <button class="btn btn-primary btn-sm" onclick="LukaTarjetas.registrarAbono('${t.ID}')">💵 Abonar</button>
            <button class="btn btn-outline btn-sm" onclick='LukaTarjetas.openForm(${JSON.stringify(t).replace(/'/g, "&#39;")})'>✏️ Editar</button>
            <button class="btn btn-danger btn-sm" onclick="LukaTarjetas.eliminar('${t.ID}')">🗑️</button>
          </div>
        </div>
      `;
    }).join("");
  }
};
