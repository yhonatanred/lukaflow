// js/fijos.js — Módulo de Pagos Fijos / Compromisos del Mes (estilo Keep + Historial)
window.LukaFijos = {
  selectedPeriodo: "",

  init() {
    document.getElementById("btnGenerarPeriodo").addEventListener("click", () => this.openNuevoPeriodoModal());
    document.getElementById("formNuevoPeriodo").addEventListener("submit", (e) => this.handleGenerarPeriodo(e));

    document.getElementById("btnAddPagoPuntual").addEventListener("click", () => this.openPagoMesForm());
    document.getElementById("formPagoMesItem").addEventListener("submit", (e) => this.handlePagoMesSubmit(e));

    document.getElementById("formPagarFijo").addEventListener("submit", (e) => this.handleConfirmarPago(e));

    document.getElementById("btnOpenPlantilla").addEventListener("click", () => this.openPlantillaModal());
    document.getElementById("formPlantillaItem").addEventListener("submit", (e) => this.handlePlantillaSubmit(e));

    document.getElementById("fijosPeriodoSelect").addEventListener("change", (e) => {
      this.selectedPeriodo = e.target.value;
      this.render();
    });
  },

  getPeriodosUnicos() {
    const seen = [];
    LukaAPI.state.Pagos_Mes.forEach(p => {
      if (p.Periodo && !seen.includes(p.Periodo)) seen.push(p.Periodo);
    });
    return seen;
  },

  populateGastoCategorias(selectId, selected = "") {
    const cats = LukaAPI.state.Categorias.filter(c => c.Tipo === "Gasto");
    const sel = document.getElementById(selectId);
    sel.innerHTML = cats.map(c => `<option value="${c.Nombre}">${c.Icono || "•"} ${c.Nombre}</option>`).join("");
    if (selected) sel.value = selected;
  },

  openNuevoPeriodoModal() {
    const now = new Date();
    const mesActual = now.toLocaleDateString("es-CO", { month: "long", year: "numeric" });
    const sugerido = mesActual.charAt(0).toUpperCase() + mesActual.slice(1);
    document.getElementById("npNombre").value = sugerido;

    // Mostrar conteo en vivo de qué se va a importar
    const cPlantilla = LukaAPI.state.Fijos_Plantilla.filter(x => String(x.Activo || "Sí").trim().toLowerCase() !== "no").length;
    const cPrestamos = LukaAPI.state.Prestamos.filter(p => LukaPrestamos.isActivo(p)).length;
    const cTarjetas = LukaAPI.state.Tarjetas_Credito.filter(t => String(t.Activa || "Sí").trim().toLowerCase() !== "no" && LukaTarjetas.getTotalAPagar(t) > 0).length;

    const info = document.getElementById("npResumenImport");
    if (info) {
      info.textContent = `Se encontraron: ${cPlantilla} en Plantilla, ${cPrestamos} préstamo(s) activo(s) y ${cTarjetas} tarjeta(s) con saldo a pagar.`;
    }
    LukaApp.openModal("modalNuevoPeriodo");
  },

  async handleGenerarPeriodo(e) {
    e.preventDefault();
    const periodo = document.getElementById("npNombre").value.trim();
    if (!periodo) return;

    const incPlantilla = document.getElementById("npIncluirPlantilla").checked;
    const incPrestamos = document.getElementById("npIncluirPrestamos").checked;
    const agruparEntidad = document.getElementById("npAgruparPrestamos")?.checked;
    const incTC = document.getElementById("npIncluirTC").checked;

    const nuevos = [];

    // 1. Plantilla de gastos fijos
    if (incPlantilla) {
      LukaAPI.state.Fijos_Plantilla
        .filter(x => String(x.Activo || "Sí").trim().toLowerCase() !== "no")
        .forEach(f => {
          nuevos.push({
            ID: LukaConfig.genId("PM"),
            Periodo: periodo,
            Nombre: f.Nombre,
            Origen: "Plantilla",
            Categoria: f.Categoria || "Servicios Públicos",
            Valor_Estimado: Number(f.Valor_Estimado) || 0,
            Valor_Pagado: 0,
            Dia_Limite: f.Dia_Limite || "",
            Estado: "Pendiente",
            Fecha_Pago: "",
            Medio_Pago: "",
            Notas: f.Notas || ""
          });
        });
    }

    // 2. Préstamos activos (agrupados por entidad o individuales)
    if (incPrestamos) {
      if (agruparEntidad) {
        const grupos = LukaPrestamos.getGroupedByEntity();
        grupos.forEach(g => {
          if (g.items.length === 1) {
            const p = g.items[0];
            const cuotaSig = (Number(p.Cuotas_Pagadas) || 0) + 1;
            nuevos.push({
              ID: LukaConfig.genId("PM"),
              Periodo: periodo,
              Nombre: `Cuota ${cuotaSig}/${p.Cantidad_Cuotas} - ${p.Nombre}`,
              Origen: "Préstamo",
              Categoria: "Cuota Préstamo",
              Valor_Estimado: Math.round(Number(p.Cuota_Mensual) || 0),
              Valor_Pagado: 0,
              Dia_Limite: p.Dia_Pago || "",
              Estado: "Pendiente",
              Fecha_Pago: "",
              Medio_Pago: "",
              Notas: `${p.Modalidad} ${p.Entidad_Persona ? "• " + p.Entidad_Persona : ""}`.trim()
            });
          } else {
            nuevos.push({
              ID: LukaConfig.genId("PM"),
              Periodo: periodo,
              Nombre: `Cuotas ${g.entidad} (${g.items.length} créditos)`,
              Origen: "Préstamo",
              Categoria: "Cuota Préstamo",
              Valor_Estimado: Math.round(g.cuotaTotal),
              Valor_Pagado: 0,
              Dia_Limite: g.diaPago || "",
              Estado: "Pendiente",
              Fecha_Pago: "",
              Medio_Pago: "",
              Notas: `Agrupado: ${g.items.map(i => i.Nombre).join(", ")}`
            });
          }
        });
      } else {
        LukaAPI.state.Prestamos.filter(p => LukaPrestamos.isActivo(p)).forEach(p => {
          const cuotaSig = (Number(p.Cuotas_Pagadas) || 0) + 1;
          nuevos.push({
            ID: LukaConfig.genId("PM"),
            Periodo: periodo,
            Nombre: `Cuota ${cuotaSig}/${p.Cantidad_Cuotas} - ${p.Nombre}`,
            Origen: "Préstamo",
            Categoria: "Cuota Préstamo",
            Valor_Estimado: Math.round(Number(p.Cuota_Mensual) || 0),
            Valor_Pagado: 0,
            Dia_Limite: p.Dia_Pago || "",
            Estado: "Pendiente",
            Fecha_Pago: "",
            Medio_Pago: "",
            Notas: `${p.Modalidad} ${p.Entidad_Persona ? "• " + p.Entidad_Persona : ""}`.trim()
          });
        });
      }
    }

    // 3. Tarjetas de Crédito con saldo a pagar (ya incluye cuota de manejo si hubo uso)
    if (incTC) {
      LukaAPI.state.Tarjetas_Credito
        .filter(t => String(t.Activa || "Sí").trim().toLowerCase() !== "no")
        .forEach(t => {
          const totalTC = LukaTarjetas.getTotalAPagar(t);
          if (totalTC > 0) {
            const manejo = LukaTarjetas.getCuotaManejoAplicable(t);
            nuevos.push({
              ID: LukaConfig.genId("PM"),
              Periodo: periodo,
              Nombre: `Pago Tarjeta ${t.Nombre}`,
              Origen: "Tarjeta",
              Categoria: "Pago Tarjeta Crédito",
              Valor_Estimado: Math.round(totalTC),
              Valor_Pagado: 0,
              Dia_Limite: t.Dia_Pago || "",
              Estado: "Pendiente",
              Fecha_Pago: "",
              Medio_Pago: "",
              Notas: manejo > 0 ? `${t.Banco} (incluye manejo ${LukaConfig.formatCOP(manejo)})` : (t.Banco || "")
            });
          }
        });
    }

    this.selectedPeriodo = periodo;
    LukaApp.closeModal("modalNuevoPeriodo");

    if (!nuevos.length) {
      LukaApp.toast("No había ítems en plantilla/préstamos/tarjetas. Agrega tu primer gasto puntual.");
      this.openPagoMesForm(null, periodo);
      return;
    }

    // Renderizar de inmediato y sincronizar en lote
    LukaAPI.upsertMany("Pagos_Mes", nuevos).then(() => LukaApp.renderAll());
    LukaApp.renderAll();
    LukaApp.toast(`Período "${periodo}" generado (${nuevos.length} pagos) ✓`);
  },

  openPagoMesForm(item = null, forcedPeriodo = "") {
    const periodo = forcedPeriodo || this.selectedPeriodo || document.getElementById("fijosPeriodoSelect").value;
    if (!periodo) {
      this.openNuevoPeriodoModal();
      return;
    }
    this.selectedPeriodo = periodo;
    document.getElementById("formPagoMesItem").reset();
    document.getElementById("pmId").value = item ? item.ID : "";
    document.getElementById("modalPagoMesTitle").textContent = item ? "Editar Pago del Mes" : `Agregar Gasto a "${periodo}"`;
    this.populateGastoCategorias("pmCategoria", item ? item.Categoria : "Otros Gastos");

    if (item) {
      document.getElementById("pmNombre").value = item.Nombre || "";
      document.getElementById("pmValor").value = item.Valor_Estimado || 0;
      document.getElementById("pmDia").value = item.Dia_Limite || "";
      document.getElementById("pmNotas").value = item.Notas || "";
    }
    LukaApp.openModal("modalPagoMesItem");
  },

  async handlePagoMesSubmit(e) {
    e.preventDefault();
    const id = document.getElementById("pmId").value;
    const existing = id ? LukaAPI.state.Pagos_Mes.find(x => x.ID === id) : null;

    const item = {
      ID: id || LukaConfig.genId("PM"),
      Periodo: existing ? existing.Periodo : this.selectedPeriodo,
      Nombre: document.getElementById("pmNombre").value.trim(),
      Origen: existing ? existing.Origen : "Puntual",
      Categoria: document.getElementById("pmCategoria").value,
      Valor_Estimado: Number(document.getElementById("pmValor").value) || 0,
      Valor_Pagado: existing ? existing.Valor_Pagado : 0,
      Dia_Limite: Number(document.getElementById("pmDia").value) || "",
      Estado: existing ? existing.Estado : "Pendiente",
      Fecha_Pago: existing ? existing.Fecha_Pago : "",
      Medio_Pago: existing ? existing.Medio_Pago : "",
      Notas: document.getElementById("pmNotas").value.trim()
    };

    await LukaAPI.upsert("Pagos_Mes", item);
    LukaApp.closeModal("modalPagoMesItem");
    LukaApp.renderAll();
    LukaApp.toast(existing ? "Pago actualizado" : "Gasto agregado al período");
  },

  openPagarModal(id) {
    const item = LukaAPI.state.Pagos_Mes.find(x => x.ID === id);
    if (!item) return;

    document.getElementById("pfId").value = item.ID;
    document.getElementById("pfConceptoLabel").textContent = `${item.Nombre} (${item.Periodo})`;
    document.getElementById("pfValorReal").value = item.Valor_Estimado || 0;
    document.getElementById("pfFecha").value = LukaConfig.todayISO();
    // Para tarjetas, desmarcar por defecto si ya se registraron compras una por una (el usuario puede marcarlo si desea)
    document.getElementById("pfCrearMovimiento").checked = item.Origen !== "Tarjeta";

    const medios = LukaAPI.state.Medios_Pago.filter(m => String(m.Activo || "Sí").trim().toLowerCase() !== "no");
    const tarjetas = LukaAPI.state.Tarjetas_Credito.filter(t => String(t.Activa || "Sí").trim().toLowerCase() !== "no");
    const opts = [
      ...medios.map(m => ({ label: `👛 ${m.Nombre}`, value: m.Nombre })),
      ...tarjetas.map(t => ({ label: `💳 TC: ${t.Nombre}`, value: `TC:${t.Nombre}` }))
    ];
    document.getElementById("pfMedio").innerHTML = opts.map(o => `<option value="${o.value}">${o.label}</option>`).join("");

    LukaApp.openModal("modalPagarFijo");
  },

  async handleConfirmarPago(e) {
    e.preventDefault();
    const id = document.getElementById("pfId").value;
    const item = LukaAPI.state.Pagos_Mes.find(x => x.ID === id);
    if (!item) return;

    const valorReal = Number(document.getElementById("pfValorReal").value) || 0;
    const fecha = document.getElementById("pfFecha").value || LukaConfig.todayISO();
    const medio = document.getElementById("pfMedio").value;
    const crearMov = document.getElementById("pfCrearMovimiento").checked;

    await LukaAPI.upsert("Pagos_Mes", {
      ...item,
      Valor_Pagado: valorReal,
      Estado: "Pagado",
      Fecha_Pago: fecha,
      Medio_Pago: medio
    });

    // Si es un pago de Tarjeta de Crédito, descontar automáticamente del saldo usado de esa tarjeta
    if (item.Origen === "Tarjeta" && item.Nombre.startsWith("Pago Tarjeta ")) {
      const tcNombre = item.Nombre.replace("Pago Tarjeta ", "").trim();
      const tc = LukaAPI.state.Tarjetas_Credito.find(t => t.Nombre === tcNombre);
      if (tc) {
        const totalTC = LukaTarjetas.getTotalAPagar(tc);
        const manejo = LukaTarjetas.getCuotaManejoAplicable(tc);
        const nuevoSaldo = valorReal >= totalTC
          ? 0
          : Math.max(0, (Number(tc.Saldo_Usado) || 0) - Math.max(0, valorReal - manejo));
        await LukaAPI.upsert("Tarjetas_Credito", { ...tc, Saldo_Usado: Math.round(nuevoSaldo) });
      }
    }

    if (crearMov) {
      await LukaAPI.upsert("Movimientos", {
        ID: LukaConfig.genId("MOV"),
        Fecha: fecha,
        Tipo: "Gasto",
        Categoria: item.Categoria || "Otros Gastos",
        Descripcion: `${item.Nombre} (${item.Periodo})`,
        Medio_Pago: medio,
        Monto: valorReal,
        Cuotas: 1,
        Notas: `Pago fijo • ${item.Origen}`
      });

      if (medio.startsWith("TC:")) {
        const tcNombre = medio.replace("TC:", "");
        const tc = LukaAPI.state.Tarjetas_Credito.find(t => t.Nombre === tcNombre);
        if (tc) {
          await LukaAPI.upsert("Tarjetas_Credito", {
            ...tc,
            Saldo_Usado: (Number(tc.Saldo_Usado) || 0) + valorReal
          });
        }
      }
    }

    LukaApp.closeModal("modalPagarFijo");
    LukaApp.renderAll();
    LukaApp.toast("Pago marcado como Pagado ✓");
  },

  async reabrirPago(id) {
    const item = LukaAPI.state.Pagos_Mes.find(x => x.ID === id);
    if (!item) return;
    await LukaAPI.upsert("Pagos_Mes", {
      ...item,
      Valor_Pagado: 0,
      Estado: "Pendiente",
      Fecha_Pago: "",
      Medio_Pago: ""
    });
    LukaApp.renderAll();
    LukaApp.toast("Pago devuelto a Pendiente");
  },

  async eliminarPagoMes(id) {
    if (!confirm("¿Quitar este pago de la lista del período?")) return;
    await LukaAPI.remove("Pagos_Mes", id);
    LukaApp.renderAll();
    LukaApp.toast("Pago quitado");
  },

  openPlantillaModal() {
    document.getElementById("formPlantillaItem").reset();
    document.getElementById("plId").value = "";
    this.populateGastoCategorias("plCategoria", "Servicios Públicos");
    this.renderPlantillaList();
    LukaApp.openModal("modalPlantillaFijos");
  },

  async handlePlantillaSubmit(e) {
    e.preventDefault();
    const item = {
      ID: document.getElementById("plId").value || LukaConfig.genId("FIJ"),
      Nombre: document.getElementById("plNombre").value.trim(),
      Categoria: document.getElementById("plCategoria").value,
      Valor_Estimado: Number(document.getElementById("plValor").value) || 0,
      Dia_Limite: Number(document.getElementById("plDia").value) || "",
      Activo: "Sí",
      Notas: ""
    };
    await LukaAPI.upsert("Fijos_Plantilla", item);
    document.getElementById("formPlantillaItem").reset();
    document.getElementById("plId").value = "";
    this.renderPlantillaList();
    LukaApp.toast("Gasto fijo guardado en plantilla");
  },

  async eliminarPlantilla(id) {
    if (!confirm("¿Eliminar este gasto de tu plantilla fija?")) return;
    await LukaAPI.remove("Fijos_Plantilla", id);
    this.renderPlantillaList();
    LukaApp.toast("Eliminado de la plantilla");
  },

  renderPlantillaList() {
    const box = document.getElementById("plantillaList");
    const list = LukaAPI.state.Fijos_Plantilla;
    if (!list.length) {
      box.innerHTML = `<p class="empty-msg">Tu plantilla está vacía. Agrega arriba tus gastos fijos mensuales.</p>`;
      return;
    }
    const total = list.reduce((s, x) => s + (Number(x.Valor_Estimado) || 0), 0);
    box.innerHTML = `<div class="muted" style="margin-bottom:6px;">Total base en plantilla: <strong style="color:var(--text)">${LukaConfig.formatCOP(total)}</strong></div>` +
      list.map(f => `
        <div class="mov-item">
          <div class="mov-left">
            <div class="mov-icon">${LukaMovimientos.getCatIcon(f.Categoria)}</div>
            <div class="mov-info">
              <div class="mov-title">${f.Nombre}</div>
              <div class="mov-meta">${f.Categoria}${f.Dia_Limite ? ` • Límite día ${f.Dia_Limite}` : ""}</div>
            </div>
          </div>
          <div class="mov-right">
            <div class="mov-amount">${LukaConfig.formatCOP(f.Valor_Estimado)}</div>
            <div class="mov-actions">
              <button class="btn btn-danger btn-xs" onclick="LukaFijos.eliminarPlantilla('${f.ID}')">🗑️</button>
            </div>
          </div>
        </div>
      `).join("");
  },

  getCurrentSummary() {
    const periodos = this.getPeriodosUnicos();
    const activePeriodo = this.selectedPeriodo && periodos.includes(this.selectedPeriodo)
      ? this.selectedPeriodo
      : (periodos[0] || "");
    const items = activePeriodo
      ? LukaAPI.state.Pagos_Mes.filter(x => x.Periodo === activePeriodo)
      : [];
    const falta = items
      .filter(x => String(x.Estado || "").trim().toLowerCase() !== "pagado")
      .reduce((s, x) => s + (Number(x.Valor_Estimado) || 0), 0);
    return { activePeriodo, falta };
  },

  render() {
    const periodos = this.getPeriodosUnicos();
    const sel = document.getElementById("fijosPeriodoSelect");

    if (!periodos.length) {
      sel.innerHTML = `<option value="">Sin períodos aún</option>`;
      this.selectedPeriodo = "";
    } else {
      if (!this.selectedPeriodo || !periodos.includes(this.selectedPeriodo)) {
        this.selectedPeriodo = periodos[0];
      }
      sel.innerHTML = periodos.map(p => `<option value="${p}">${p}</option>`).join("");
      sel.value = this.selectedPeriodo;
    }

    const items = this.selectedPeriodo
      ? LukaAPI.state.Pagos_Mes.filter(x => x.Periodo === this.selectedPeriodo)
      : [];

    const pagados = items.filter(x => String(x.Estado || "").trim().toLowerCase() === "pagado");
    const pendientes = items.filter(x => String(x.Estado || "").trim().toLowerCase() !== "pagado");

    const totalPagado = pagados.reduce((s, x) => s + (Number(x.Valor_Pagado) || Number(x.Valor_Estimado) || 0), 0);
    const totalFalta = pendientes.reduce((s, x) => s + (Number(x.Valor_Estimado) || 0), 0);
    const totalObligatorio = totalPagado + totalFalta;
    const pct = items.length ? Math.round((pagados.length / items.length) * 100) : 0;

    document.getElementById("fijosTotalMes").textContent = LukaConfig.formatCOP(totalObligatorio);
    document.getElementById("fijosPagadoMes").textContent = LukaConfig.formatCOP(totalPagado);
    document.getElementById("fijosFaltaMes").textContent = LukaConfig.formatCOP(totalFalta);
    document.getElementById("fijosProgressLabel").textContent = `Progreso: ${pagados.length} / ${items.length} pagados`;
    document.getElementById("fijosProgressPct").textContent = `${pct}%`;
    document.getElementById("fijosProgressFill").style.width = `${pct}%`;
    document.getElementById("fijosListTitle").textContent = this.selectedPeriodo ? `Lista de Pagos — ${this.selectedPeriodo}` : "Lista de Pagos";

    const ordered = [
      ...pendientes.sort((a, b) => (Number(a.Dia_Limite) || 99) - (Number(b.Dia_Limite) || 99)),
      ...pagados
    ];

    const box = document.getElementById("fijosChecklist");
    if (!ordered.length) {
      box.innerHTML = `<p class="empty-msg">Aún no hay pagos en este período. Configura tu <strong>📋 Mi Plantilla Fija</strong> o toca <strong>✨ Nuevo Mes</strong>.</p>`;
    } else {
      box.innerHTML = ordered.map(x => {
        const isPaid = String(x.Estado || "").trim().toLowerCase() === "pagado";
        const val = isPaid ? (Number(x.Valor_Pagado) || Number(x.Valor_Estimado)) : Number(x.Valor_Estimado);
        return `
          <div class="mov-item fijo-item ${isPaid ? "paid" : "pending"}">
            <div class="mov-left">
              <div class="mov-icon">${isPaid ? "✅" : LukaMovimientos.getCatIcon(x.Categoria)}</div>
              <div class="mov-info">
                <div class="mov-title">${x.Nombre}</div>
                <div class="mov-meta">
                  <span class="badge">${x.Origen}</span>
                  ${x.Dia_Limite ? `• Límite día ${x.Dia_Limite}` : ""}
                  ${isPaid ? `• Pagado el ${x.Fecha_Pago} (${x.Medio_Pago})` : "• Pendiente"}
                </div>
              </div>
            </div>
            <div class="mov-right">
              <div class="mov-amount ${isPaid ? "text-green" : "text-amber"}">${LukaConfig.formatCOP(val)}</div>
              <div class="mov-actions">
                ${!isPaid
                  ? `<button class="btn btn-primary btn-xs" onclick="LukaFijos.openPagarModal('${x.ID}')">✓ Pagar</button>`
                  : `<button class="btn btn-outline btn-xs" onclick="LukaFijos.reabrirPago('${x.ID}')">↩️</button>`}
                <button class="btn btn-outline btn-xs" onclick='LukaFijos.openPagoMesForm(${JSON.stringify(x).replace(/'/g, "&#39;")})'>✏️</button>
                <button class="btn btn-danger btn-xs" onclick="LukaFijos.eliminarPagoMes('${x.ID}')">🗑️</button>
              </div>
            </div>
          </div>
        `;
      }).join("");
    }

    const histBox = document.getElementById("fijosHistorialList");
    if (!periodos.length) {
      histBox.innerHTML = `<p class="empty-msg">Aquí aparecerá el resumen de cada mes que vayas creando.</p>`;
    } else {
      histBox.innerHTML = periodos.map(per => {
        const pItems = LukaAPI.state.Pagos_Mes.filter(x => x.Periodo === per);
        const pPaid = pItems.filter(x => String(x.Estado || "").trim().toLowerCase() === "pagado");
        const sumPaid = pPaid.reduce((s, x) => s + (Number(x.Valor_Pagado) || Number(x.Valor_Estimado) || 0), 0);
        const sumPend = pItems.filter(x => String(x.Estado || "").trim().toLowerCase() !== "pagado").reduce((s, x) => s + (Number(x.Valor_Estimado) || 0), 0);
        const done = sumPend === 0 && pItems.length > 0;
        return `
          <div class="mov-item" style="cursor:pointer" onclick="LukaFijos.selectedPeriodo='${per.replace(/'/g, "\\'")}'; LukaFijos.render();">
            <div class="mov-left">
              <div class="mov-icon">${done ? "🏁" : "📌"}</div>
              <div class="mov-info">
                <div class="mov-title">${per}</div>
                <div class="mov-meta">${pPaid.length}/${pItems.length} pagados • Total: ${LukaConfig.formatCOP(sumPaid + sumPend)}</div>
              </div>
            </div>
            <div class="mov-right">
              <span class="badge ${done ? "badge-green" : "badge-amber"}">${done ? "Completado" : `Falta ${LukaConfig.formatCOP(sumPend)}`}</span>
            </div>
          </div>
        `;
      }).join("");
    }
  }
};
