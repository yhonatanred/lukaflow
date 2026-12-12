// js/prestamos.js — Módulo de Préstamos (Agrupación por Entidad, Cuota variable y Abonos a Capital)
window.LukaPrestamos = {
  init() {
    document.getElementById("btnAddPrestamo").addEventListener("click", () => this.openForm());
    document.getElementById("formPrestamo").addEventListener("submit", (e) => this.handleSubmit(e));

    document.getElementById("formPagarCuota").addEventListener("submit", (e) => this.handleConfirmarPagoCuota(e));
    document.getElementById("formAbonarPrestamo").addEventListener("submit", (e) => this.handleConfirmarAbono(e));
    document.getElementById("formPagarEntidad").addEventListener("submit", (e) => this.handleConfirmarPagoEntidad(e));

    ["abMonto", "abTipo"].forEach(id => {
      document.getElementById(id).addEventListener("input", () => this.updateAbonoPreview());
      document.getElementById(id).addEventListener("change", () => this.updateAbonoPreview());
    });

    const calcIds = ["presModalidad", "presTotal", "presCuotas", "presPagadas", "presCuotaMensual", "presTipoTasa", "presTasaInput"];
    calcIds.forEach(id => {
      document.getElementById(id).addEventListener("input", () => this.updatePreview());
      document.getElementById(id).addEventListener("change", () => this.updatePreview());
    });

    document.getElementById("presPresetColombia").addEventListener("change", (e) => {
      if (!e.target.value) return;
      const [rate, type] = e.target.value.split("|");
      document.getElementById("presTipoTasa").value = type;
      document.getElementById("presTasaInput").value = rate;
      document.getElementById("presCuotaMensual").value = "";
      this.updatePreview();
    });

    document.getElementById("presModalidad").addEventListener("change", (e) => {
      if (e.target.value === "Sin Intereses") {
        document.getElementById("presTasaInput").value = "0";
      }
      this.updatePreview();
    });
  },

  isActivo(p) {
    return String(p.Estado || "Activo").trim().toLowerCase() !== "pagado";
  },

  getEntityKey(p) {
    const ent = String(p.Entidad_Persona || "").trim();
    if (ent) return ent;
    return String(p.Modalidad || "Otro").trim();
  },

  getGroupedByEntity() {
    const activos = LukaAPI.state.Prestamos.filter(p => this.isActivo(p));
    const map = {};
    activos.forEach(p => {
      const key = this.getEntityKey(p);
      if (!map[key]) {
        map[key] = { entidad: key, modalidad: p.Modalidad, items: [], cuotaTotal: 0, saldoTotal: 0, diaPago: p.Dia_Pago || "" };
      }
      map[key].items.push(p);
      map[key].cuotaTotal += Number(p.Cuota_Mensual) || 0;
      map[key].saldoTotal += Number(p.Saldo_Pendiente) || 0;
      if (!map[key].diaPago && p.Dia_Pago) map[key].diaPago = p.Dia_Pago;
    });
    return Object.values(map);
  },

  eaToMv(eaPct) {
    if (eaPct <= 0) return 0;
    return (Math.pow(1 + eaPct / 100, 1 / 12) - 1) * 100;
  },

  mvToEa(mvPct) {
    if (mvPct <= 0) return 0;
    return (Math.pow(1 + mvPct / 100, 12) - 1) * 100;
  },

  solveFrenchRateMV(principal, n, cuota) {
    if (principal <= 0 || n <= 0 || cuota <= principal / n) return 0;
    let low = 0.0000001;
    let high = 5.0;
    for (let i = 0; i < 80; i++) {
      const mid = (low + high) / 2;
      const calcCuota = principal * (mid * Math.pow(1 + mid, n)) / (Math.pow(1 + mid, n) - 1);
      if (calcCuota < cuota) low = mid;
      else high = mid;
    }
    return ((low + high) / 2) * 100;
  },

  calculate() {
    const modalidad = document.getElementById("presModalidad").value;
    const total = Number(document.getElementById("presTotal").value) || 0;
    const cuotas = Math.max(1, Number(document.getElementById("presCuotas").value) || 1);
    const pagadas = Math.min(cuotas, Math.max(0, Number(document.getElementById("presPagadas").value) || 0));
    const cuotaInput = Number(document.getElementById("presCuotaMensual").value) || 0;
    const tipoTasa = document.getElementById("presTipoTasa").value;
    const tasaRaw = document.getElementById("presTasaInput").value;
    const hasTasa = tasaRaw !== "" && !isNaN(Number(tasaRaw));

    let tasaMV = 0;
    let cuotaMensual = 0;

    if (modalidad === "Sin Intereses") {
      tasaMV = 0;
      cuotaMensual = cuotaInput > 0 ? cuotaInput : (total / cuotas);
    } else if (modalidad === "Gota a Gota") {
      if (hasTasa && cuotaInput === 0) {
        tasaMV = tipoTasa === "EA" ? this.eaToMv(Number(tasaRaw)) : Number(tasaRaw);
        const totalPagar = total + (total * (tasaMV / 100) * cuotas);
        cuotaMensual = totalPagar / cuotas;
      } else if (cuotaInput > 0) {
        cuotaMensual = cuotaInput;
        const totalPagar = cuotaMensual * cuotas;
        const interesTotal = Math.max(0, totalPagar - total);
        tasaMV = total > 0 ? ((interesTotal / total) / cuotas) * 100 : 0;
      } else {
        cuotaMensual = total / cuotas;
      }
    } else {
      if (cuotaInput > 0 && !hasTasa) {
        cuotaMensual = cuotaInput;
        tasaMV = this.solveFrenchRateMV(total, cuotas, cuotaMensual);
      } else if (hasTasa) {
        tasaMV = tipoTasa === "EA" ? this.eaToMv(Number(tasaRaw)) : Number(tasaRaw);
        const i = tasaMV / 100;
        if (i === 0) {
          cuotaMensual = total / cuotas;
        } else {
          cuotaMensual = total * (i * Math.pow(1 + i, cuotas)) / (Math.pow(1 + i, cuotas) - 1);
        }
        if (cuotaInput > 0) {
          cuotaMensual = cuotaInput;
          tasaMV = this.solveFrenchRateMV(total, cuotas, cuotaMensual);
        }
      } else {
        cuotaMensual = total / cuotas;
        tasaMV = 0;
      }
    }

    const tasaEA = this.mvToEa(tasaMV);
    const totalAPagar = cuotaMensual * cuotas;
    const interesTotal = Math.max(0, totalAPagar - total);
    const cuotasRestantes = Math.max(0, cuotas - pagadas);
    const saldoPendiente = cuotaMensual * cuotasRestantes;

    return {
      modalidad,
      total,
      cuotas,
      pagadas,
      cuotaMensual: Math.round(cuotaMensual),
      tasaMV: Number(tasaMV.toFixed(2)),
      tasaEA: Number(tasaEA.toFixed(2)),
      totalAPagar: Math.round(totalAPagar),
      interesTotal: Math.round(interesTotal),
      saldoPendiente: Math.round(saldoPendiente)
    };
  },

  updatePreview() {
    const c = this.calculate();
    document.getElementById("prevCuota").textContent = LukaConfig.formatCOP(c.cuotaMensual);
    document.getElementById("prevMV").textContent = `${c.tasaMV}%`;
    document.getElementById("prevEA").textContent = `${c.tasaEA}%`;
    document.getElementById("prevTotalPagar").textContent = LukaConfig.formatCOP(c.totalAPagar);
    document.getElementById("prevInteres").textContent = LukaConfig.formatCOP(c.interesTotal);
    document.getElementById("prevSaldo").textContent = LukaConfig.formatCOP(c.saldoPendiente);
  },

  openForm(prestamo = null) {
    document.getElementById("formPrestamo").reset();
    document.getElementById("presId").value = prestamo ? prestamo.ID : "";
    document.getElementById("modalPrestamoTitle").textContent = prestamo ? "Editar Préstamo / Cambiar Modalidad" : "Registrar Préstamo";

    if (prestamo) {
      document.getElementById("presNombre").value = prestamo.Nombre || "";
      document.getElementById("presModalidad").value = prestamo.Modalidad || "Banco";
      document.getElementById("presEntidad").value = prestamo.Entidad_Persona || "";
      document.getElementById("presTotal").value = prestamo.Total_Prestado || 0;
      document.getElementById("presCuotas").value = prestamo.Cantidad_Cuotas || 1;
      document.getElementById("presPagadas").value = prestamo.Cuotas_Pagadas || 0;
      document.getElementById("presCuotaMensual").value = prestamo.Cuota_Mensual || "";
      document.getElementById("presTipoTasa").value = "MV";
      document.getElementById("presTasaInput").value = prestamo.Tasa_Mensual_Pct ?? "";
      document.getElementById("presFechaInicio").value = prestamo.Fecha_Inicio || LukaConfig.todayISO();
      document.getElementById("presDiaPago").value = prestamo.Dia_Pago || "";
      document.getElementById("presEstado").value = prestamo.Estado || "Activo";
      document.getElementById("presNotas").value = prestamo.Notas || "";
    } else {
      document.getElementById("presFechaInicio").value = LukaConfig.todayISO();
      document.getElementById("presPagadas").value = 0;
    }

    this.updatePreview();
    LukaApp.openModal("modalPrestamo");
  },

  async handleSubmit(e) {
    e.preventDefault();
    const c = this.calculate();
    const estado = c.pagadas >= c.cuotas ? "Pagado" : document.getElementById("presEstado").value;

    const item = {
      ID: document.getElementById("presId").value || LukaConfig.genId("PRE"),
      Nombre: document.getElementById("presNombre").value.trim(),
      Modalidad: c.modalidad,
      Entidad_Persona: document.getElementById("presEntidad").value.trim(),
      Total_Prestado: c.total,
      Tasa_Mensual_Pct: c.tasaMV,
      Tasa_EA_Pct: c.tasaEA,
      Cantidad_Cuotas: c.cuotas,
      Cuotas_Pagadas: c.pagadas,
      Cuota_Mensual: c.cuotaMensual,
      Total_A_Pagar: c.totalAPagar,
      Saldo_Pendiente: estado === "Pagado" ? 0 : c.saldoPendiente,
      Interes_Total: c.interesTotal,
      Fecha_Inicio: document.getElementById("presFechaInicio").value || LukaConfig.todayISO(),
      Dia_Pago: Number(document.getElementById("presDiaPago").value) || "",
      Estado: estado,
      Notas: document.getElementById("presNotas").value.trim()
    };

    await LukaAPI.upsert("Prestamos", item);
    LukaApp.closeModal("modalPrestamo");
    LukaApp.renderAll();
    LukaApp.toast("Préstamo guardado correctamente");
  },

  populateMediosSelect(selectId) {
    const medios = LukaAPI.state.Medios_Pago.filter(m => String(m.Activo || "Sí").trim().toLowerCase() !== "no");
    const tarjetas = LukaAPI.state.Tarjetas_Credito.filter(t => String(t.Activa || "Sí").trim().toLowerCase() !== "no");
    const opts = [
      ...medios.map(m => ({ label: `👛 ${m.Nombre}`, value: m.Nombre })),
      ...tarjetas.map(t => ({ label: `💳 TC: ${t.Nombre}`, value: `TC:${t.Nombre}` }))
    ];
    document.getElementById(selectId).innerHTML = opts.map(o => `<option value="${o.value}">${o.label}</option>`).join("");
  },

  // --- PAGAR MES COMPLETO DE UNA ENTIDAD (ej. todas las compras de Addi en 1 pago) ---
  openPagarEntidadModal(entidad) {
    const group = this.getGroupedByEntity().find(g => g.entidad === entidad);
    if (!group) return;

    document.getElementById("peEntidad").value = group.entidad;
    document.getElementById("peInfoLabel").textContent = `${group.entidad} — ${group.items.length} préstamo(s) activo(s)`;
    document.getElementById("peDetalleList").innerHTML = group.items
      .map(p => `<div class="muted">• ${p.Nombre} (cuota ${(Number(p.Cuotas_Pagadas)||0)+1}/${p.Cantidad_Cuotas}): <strong>${LukaConfig.formatCOP(p.Cuota_Mensual)}</strong></div>`)
      .join("");
    document.getElementById("peValorTotal").value = Math.round(group.cuotaTotal);
    document.getElementById("peFecha").value = LukaConfig.todayISO();
    document.getElementById("peCrearMovimiento").checked = true;
    this.populateMediosSelect("peMedio");

    LukaApp.openModal("modalPagarEntidad");
  },

  async handleConfirmarPagoEntidad(e) {
    e.preventDefault();
    const entidad = document.getElementById("peEntidad").value;
    const group = this.getGroupedByEntity().find(g => g.entidad === entidad);
    if (!group) return;

    const valorTotal = Number(document.getElementById("peValorTotal").value) || 0;
    const fecha = document.getElementById("peFecha").value || LukaConfig.todayISO();
    const medio = document.getElementById("peMedio").value;
    const crearMov = document.getElementById("peCrearMovimiento").checked;

    const updates = group.items.map(p => {
      const pagadas = Math.min(Number(p.Cantidad_Cuotas), (Number(p.Cuotas_Pagadas) || 0) + 1);
      const restantes = Math.max(0, Number(p.Cantidad_Cuotas) - pagadas);
      const nuevoSaldo = restantes === 0
        ? 0
        : Math.max(0, (Number(p.Saldo_Pendiente) || 0) - (Number(p.Cuota_Mensual) || 0));
      return {
        ...p,
        Cuotas_Pagadas: pagadas,
        Saldo_Pendiente: Math.round(nuevoSaldo),
        Estado: (restantes === 0 || nuevoSaldo === 0) ? "Pagado" : "Activo"
      };
    });

    LukaApp.closeModal("modalPagarEntidad");
    await LukaAPI.upsertMany("Prestamos", updates);

    if (crearMov) {
      await LukaAPI.upsert("Movimientos", {
        ID: LukaConfig.genId("MOV"),
        Fecha: fecha,
        Tipo: "Gasto",
        Categoria: "Cuota Préstamo",
        Descripcion: `Pago mensual ${entidad} (${updates.length} créditos)`,
        Medio_Pago: medio,
        Monto: valorTotal,
        Cuotas: 1,
        Notas: `Pago agrupado ${entidad}`
      });

      if (medio.startsWith("TC:")) {
        const tcNombre = medio.replace("TC:", "");
        const tc = LukaAPI.state.Tarjetas_Credito.find(t => t.Nombre === tcNombre);
        if (tc) {
          await LukaAPI.upsert("Tarjetas_Credito", {
            ...tc,
            Saldo_Usado: (Number(tc.Saldo_Usado) || 0) + valorTotal
          });
        }
      }
    }

    LukaApp.renderAll();
    LukaApp.toast(`Pago mensual de ${entidad} aplicado (${updates.length} cuotas) ✓`);
  },

  // --- PAGAR CUOTA INDIVIDUAL ---
  openPagarCuotaModal(id) {
    const p = LukaAPI.state.Prestamos.find(x => x.ID === id);
    if (!p) return;

    const cuotaSig = Math.min(Number(p.Cantidad_Cuotas), (Number(p.Cuotas_Pagadas) || 0) + 1);
    document.getElementById("pcId").value = p.ID;
    document.getElementById("pcInfoLabel").textContent = `${p.Nombre} — Cuota ${cuotaSig} de ${p.Cantidad_Cuotas}`;
    document.getElementById("pcValorReal").value = Number(p.Cuota_Mensual) || 0;
    document.getElementById("pcFecha").value = LukaConfig.todayISO();
    document.getElementById("pcActualizarCuotaBase").checked = false;
    document.getElementById("pcCrearMovimiento").checked = true;
    this.populateMediosSelect("pcMedio");

    LukaApp.openModal("modalPagarCuota");
  },

  async handleConfirmarPagoCuota(e) {
    e.preventDefault();
    const id = document.getElementById("pcId").value;
    const p = LukaAPI.state.Prestamos.find(x => x.ID === id);
    if (!p) return;

    const valorReal = Number(document.getElementById("pcValorReal").value) || 0;
    const fecha = document.getElementById("pcFecha").value || LukaConfig.todayISO();
    const medio = document.getElementById("pcMedio").value;
    const actualizarBase = document.getElementById("pcActualizarCuotaBase").checked;
    const crearMov = document.getElementById("pcCrearMovimiento").checked;

    const pagadas = Math.min(Number(p.Cantidad_Cuotas), (Number(p.Cuotas_Pagadas) || 0) + 1);
    const restantes = Math.max(0, Number(p.Cantidad_Cuotas) - pagadas);
    const nuevaCuotaBase = actualizarBase ? valorReal : (Number(p.Cuota_Mensual) || 0);
    const nuevoSaldo = restantes === 0
      ? 0
      : Math.max(0, (Number(p.Saldo_Pendiente) || (nuevaCuotaBase * (restantes + 1))) - valorReal);

    const updated = {
      ...p,
      Cuotas_Pagadas: pagadas,
      Cuota_Mensual: Math.round(nuevaCuotaBase),
      Saldo_Pendiente: Math.round(nuevoSaldo),
      Estado: (restantes === 0 || nuevoSaldo === 0) ? "Pagado" : "Activo"
    };

    await LukaAPI.upsert("Prestamos", updated);

    if (crearMov) {
      await LukaAPI.upsert("Movimientos", {
        ID: LukaConfig.genId("MOV"),
        Fecha: fecha,
        Tipo: "Gasto",
        Categoria: "Cuota Préstamo",
        Descripcion: `Cuota ${pagadas}/${p.Cantidad_Cuotas} - ${p.Nombre}`,
        Medio_Pago: medio,
        Monto: valorReal,
        Cuotas: 1,
        Notas: p.Modalidad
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

    LukaApp.closeModal("modalPagarCuota");
    LukaApp.renderAll();
    LukaApp.toast(`Cuota ${pagadas}/${p.Cantidad_Cuotas} registrada (${LukaConfig.formatCOP(valorReal)})`);
  },

  // --- ABONO EXTRAORDINARIO A CAPITAL ---
  openAbonarModal(id) {
    const p = LukaAPI.state.Prestamos.find(x => x.ID === id);
    if (!p) return;

    document.getElementById("formAbonarPrestamo").reset();
    document.getElementById("abId").value = p.ID;
    document.getElementById("abInfoLabel").textContent = `${p.Nombre} — Saldo actual: ${LukaConfig.formatCOP(p.Saldo_Pendiente)}`;
    document.getElementById("abFecha").value = LukaConfig.todayISO();
    document.getElementById("abTipo").value = "reducir_plazo";
    document.getElementById("abCrearMovimiento").checked = true;
    this.populateMediosSelect("abMedio");

    this.updateAbonoPreview();
    LukaApp.openModal("modalAbonarPrestamo");
  },

  computeAbono(p, monto, tipo) {
    const saldoActual = Number(p.Saldo_Pendiente) || 0;
    const cuotaActual = Number(p.Cuota_Mensual) || 1;
    const pagadas = Number(p.Cuotas_Pagadas) || 0;
    const totalCuotas = Number(p.Cantidad_Cuotas) || 1;
    const restantesActual = Math.max(1, totalCuotas - pagadas);

    const nuevoSaldo = Math.max(0, saldoActual - monto);
    if (nuevoSaldo === 0) {
      return { nuevoSaldo: 0, nuevaCuota: 0, nuevasCuotasRestantes: 0, nuevaCantidadCuotas: pagadas, estado: "Pagado" };
    }

    if (tipo === "reducir_plazo") {
      const nuevasRestantes = Math.max(1, Math.ceil(nuevoSaldo / cuotaActual));
      return {
        nuevoSaldo: Math.round(nuevoSaldo),
        nuevaCuota: Math.round(cuotaActual),
        nuevasCuotasRestantes: nuevasRestantes,
        nuevaCantidadCuotas: pagadas + nuevasRestantes,
        estado: "Activo"
      };
    } else {
      const nuevaCuota = Math.round(nuevoSaldo / restantesActual);
      return {
        nuevoSaldo: Math.round(nuevoSaldo),
        nuevaCuota: Math.max(1, nuevaCuota),
        nuevasCuotasRestantes: restantesActual,
        nuevaCantidadCuotas: totalCuotas,
        estado: "Activo"
      };
    }
  },

  updateAbonoPreview() {
    const id = document.getElementById("abId").value;
    const p = LukaAPI.state.Prestamos.find(x => x.ID === id);
    if (!p) return;

    const monto = Number(document.getElementById("abMonto").value) || 0;
    const tipo = document.getElementById("abTipo").value;
    const res = this.computeAbono(p, monto, tipo);

    document.getElementById("abPrevSaldo").textContent = LukaConfig.formatCOP(res.nuevoSaldo);
    document.getElementById("abPrevCuota").textContent = LukaConfig.formatCOP(res.nuevaCuota);
    document.getElementById("abPrevCuotas").textContent = res.nuevasCuotasRestantes;
  },

  async handleConfirmarAbono(e) {
    e.preventDefault();
    const id = document.getElementById("abId").value;
    const p = LukaAPI.state.Prestamos.find(x => x.ID === id);
    if (!p) return;

    const monto = Number(document.getElementById("abMonto").value) || 0;
    if (monto <= 0) return;

    const tipo = document.getElementById("abTipo").value;
    const fecha = document.getElementById("abFecha").value || LukaConfig.todayISO();
    const medio = document.getElementById("abMedio").value;
    const crearMov = document.getElementById("abCrearMovimiento").checked;

    const res = this.computeAbono(p, monto, tipo);
    const notaAbono = `Abono ${LukaConfig.formatCOP(monto)} (${tipo === "reducir_plazo" ? "redujo plazo" : "redujo cuota"}) el ${fecha}`;

    const updated = {
      ...p,
      Saldo_Pendiente: res.nuevoSaldo,
      Cuota_Mensual: res.estado === "Pagado" ? p.Cuota_Mensual : res.nuevaCuota,
      Cantidad_Cuotas: res.nuevaCantidadCuotas,
      Estado: res.estado,
      Notas: p.Notas ? `${p.Notas} | ${notaAbono}` : notaAbono
    };

    await LukaAPI.upsert("Prestamos", updated);

    if (crearMov) {
      await LukaAPI.upsert("Movimientos", {
        ID: LukaConfig.genId("MOV"),
        Fecha: fecha,
        Tipo: "Gasto",
        Categoria: "Cuota Préstamo",
        Descripcion: `Abono a capital - ${p.Nombre}`,
        Medio_Pago: medio,
        Monto: monto,
        Cuotas: 1,
        Notas: tipo === "reducir_plazo" ? "Reducción de plazo" : "Reducción de cuota"
      });

      if (medio.startsWith("TC:")) {
        const tcNombre = medio.replace("TC:", "");
        const tc = LukaAPI.state.Tarjetas_Credito.find(t => t.Nombre === tcNombre);
        if (tc) {
          await LukaAPI.upsert("Tarjetas_Credito", {
            ...tc,
            Saldo_Usado: (Number(tc.Saldo_Usado) || 0) + monto
          });
        }
      }
    }

    LukaApp.closeModal("modalAbonarPrestamo");
    LukaApp.renderAll();
    LukaApp.toast(`Abono de ${LukaConfig.formatCOP(monto)} aplicado ✓`);
  },

  async eliminar(id) {
    if (!confirm("¿Eliminar este préstamo?")) return;
    await LukaAPI.remove("Prestamos", id);
    LukaApp.renderAll();
    LukaApp.toast("Préstamo eliminado");
  },

  badgeClass(mod) {
    if (mod === "Sin Intereses") return "badge-green";
    if (mod === "Gota a Gota") return "badge-red";
    if (mod === "Addi" || mod === "Sistecrédito") return "badge-purple";
    if (mod === "Banco") return "badge-blue";
    return "badge-amber";
  },

  render() {
    const list = LukaAPI.state.Prestamos;
    const activos = list.filter(p => this.isActivo(p));
    const totalSaldo = activos.reduce((s, p) => s + (Number(p.Saldo_Pendiente) || 0), 0);
    const totalCuota = activos.reduce((s, p) => s + (Number(p.Cuota_Mensual) || 0), 0);

    document.getElementById("prestamosTotalSaldo").textContent = LukaConfig.formatCOP(totalSaldo);
    document.getElementById("prestamosTotalCuota").textContent = LukaConfig.formatCOP(totalCuota);
    document.getElementById("prestamosActivosCount").textContent = activos.length;

    // Resumen Agrupado por Entidad (ej: Addi con múltiples compras)
    const groups = this.getGroupedByEntity();
    const entSection = document.getElementById("prestamosEntidadesSection");
    const entList = document.getElementById("prestamosEntidadesList");
    const multiGroups = groups.filter(g => g.items.length > 1 || g.entidad.toLowerCase().includes("addi") || g.entidad.toLowerCase().includes("sistecr"));

    if (multiGroups.length) {
      entSection.classList.remove("hidden");
      entList.innerHTML = multiGroups.map(g => `
        <div class="mov-item">
          <div class="mov-left">
            <div class="mov-icon">🏢</div>
            <div class="mov-info">
              <div class="mov-title">${g.entidad} (${g.items.length} compras/créditos)</div>
              <div class="mov-meta">Saldo total: ${LukaConfig.formatCOP(g.saldoTotal)} ${g.diaPago ? `• Día pago ${g.diaPago}` : ""}</div>
            </div>
          </div>
          <div class="mov-right">
            <div class="mov-amount text-amber">${LukaConfig.formatCOP(g.cuotaTotal)}/mes</div>
            <div class="mov-actions">
              <button class="btn btn-primary btn-xs" onclick="LukaPrestamos.openPagarEntidadModal('${g.entidad.replace(/'/g, "\\'")}')">✓ Pagar Mes Completo</button>
            </div>
          </div>
        </div>
      `).join("");
    } else {
      entSection.classList.add("hidden");
    }

    const container = document.getElementById("prestamosList");
    if (!list.length) {
      container.innerHTML = `<p class="empty-msg card">No tienes préstamos registrados. Usa "+ Nuevo Préstamo" para crear uno o registrar uno en curso.</p>`;
      return;
    }

    container.innerHTML = list.map(p => {
      const pct = Math.min(100, Math.round(((Number(p.Cuotas_Pagadas) || 0) / Math.max(1, Number(p.Cantidad_Cuotas))) * 100));
      const isPaid = !this.isActivo(p);
      return `
        <div class="item-card">
          <div class="item-card-top">
            <div>
              <strong>${p.Nombre}</strong>
              <div class="muted">${p.Entidad_Persona || "Sin entidad"} ${p.Dia_Pago ? `• Paga día ${p.Dia_Pago}` : ""}</div>
            </div>
            <span class="badge ${this.badgeClass(p.Modalidad)}">${p.Modalidad}</span>
          </div>

          <div class="item-card-stats">
            <div><span>Cuota Mensual</span><strong>${LukaConfig.formatCOP(p.Cuota_Mensual)}</strong></div>
            <div><span>Saldo Pendiente</span><strong class="${isPaid ? "text-green" : "text-red"}">${LukaConfig.formatCOP(p.Saldo_Pendiente)}</strong></div>
            <div><span>Total Prestado</span><strong>${LukaConfig.formatCOP(p.Total_Prestado)}</strong></div>
            <div><span>Tasa Calculada</span><strong>${p.Tasa_Mensual_Pct}% MV (${p.Tasa_EA_Pct}% EA)</strong></div>
          </div>

          <div>
            <div class="breakdown-head muted">
              <span>Progreso: ${p.Cuotas_Pagadas} / ${p.Cantidad_Cuotas} cuotas</span>
              <span>${pct}%</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill ${isPaid ? "" : "warn"}" style="width:${pct}%"></div>
            </div>
          </div>

          <div class="item-card-actions">
            ${!isPaid ? `
              <button class="btn btn-primary btn-sm" onclick="LukaPrestamos.openPagarCuotaModal('${p.ID}')">✓ Pagar Cuota</button>
              <button class="btn btn-outline btn-sm" onclick="LukaPrestamos.openAbonarModal('${p.ID}')">💰 Abonar</button>
            ` : `<span class="badge badge-green">✓ Pagado</span>`}
            <button class="btn btn-outline btn-sm" onclick='LukaPrestamos.openForm(${JSON.stringify(p).replace(/'/g, "&#39;")})'>✏️ Editar</button>
            <button class="btn btn-danger btn-sm" onclick="LukaPrestamos.eliminar('${p.ID}')">🗑️</button>
          </div>
        </div>
      `;
    }).join("");
  }
};
