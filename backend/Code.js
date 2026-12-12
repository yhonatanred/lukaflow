/**
 * LukaFlow — Backend Google Apps Script para conectar con LukaFlow_BD
 * Hojas soportadas: Movimientos, Medios_Pago, Prestamos, Tarjetas_Credito,
 * Compras_TC, Categorias, Fijos_Plantilla y Pagos_Mes.
 */

const SHEETS = [
  "Movimientos",
  "Medios_Pago",
  "Prestamos",
  "Tarjetas_Credito",
  "Compras_TC",
  "Categorias",
  "Fijos_Plantilla",
  "Pagos_Mes"
];

function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const result = { ok: true };

  SHEETS.forEach(name => {
    const sh = ss.getSheetByName(name);
    result[name] = sh ? sheetToObjects(sh) : [];
  });

  return jsonResponse(result);
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const { action, sheet, data } = body;

    if (!SHEETS.includes(sheet)) {
      return jsonResponse({ ok: false, error: "Hoja no permitida: " + sheet });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(sheet);
    const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];

    if (action === "create") {
      const row = headers.map(h => data[h] !== undefined ? data[h] : "");
      sh.appendRow(row);
      return jsonResponse({ ok: true, action: "created", id: data.ID });
    }

    if (action === "update" || action === "delete") {
      const idColIndex = headers.indexOf("ID") + 1;
      const lastRow = sh.getLastRow();
      if (lastRow < 2) return jsonResponse({ ok: false, error: "Sin registros" });

      const ids = sh.getRange(2, idColIndex, lastRow - 1, 1).getValues().flat();
      const rowIndex = ids.findIndex(v => String(v) === String(data.ID));

      if (rowIndex === -1) {
        if (action === "update") {
          const row = headers.map(h => data[h] !== undefined ? data[h] : "");
          sh.appendRow(row);
          return jsonResponse({ ok: true, action: "created_on_update", id: data.ID });
        }
        return jsonResponse({ ok: false, error: "ID no encontrado" });
      }

      const sheetRow = rowIndex + 2;
      if (action === "delete") {
        sh.deleteRow(sheetRow);
        return jsonResponse({ ok: true, action: "deleted", id: data.ID });
      } else {
        const row = headers.map(h => data[h] !== undefined ? data[h] : "");
        sh.getRange(sheetRow, 1, 1, headers.length).setValues([row]);
        return jsonResponse({ ok: true, action: "updated", id: data.ID });
      }
    }

    return jsonResponse({ ok: false, error: "Acción no soportada" });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function sheetToObjects(sh) {
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1)
    .filter(r => r.some(cell => cell !== "" && cell !== null))
    .map(r => {
      const obj = {};
      headers.forEach((h, i) => {
        let val = r[i];
        if (val instanceof Date) {
          val = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
        }
        obj[h] = val;
      });
      return obj;
    });
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
