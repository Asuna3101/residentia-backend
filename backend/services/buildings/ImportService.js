// services/buildings/ImportService.js — Módulo 2: Importación masiva desde Excel (HU-10)
const XLSX = require("xlsx");

const LIMITE_UNIDADES = 80;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Encabezados esperados de la plantilla oficial (normalizados: minúsculas, sin acentos)
const ENCABEZADOS_ESPERADOS = ["piso", "numero", "tipo", "propietario", "telefono", "correo"];

function normalizarEncabezado(h) {
  return String(h || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

class ImportService {
  constructor(unitRepository) {
    this.unitRepository = unitRepository;
  }

  async processExcel(buildingId, file) {
    if (!file || !file.buffer) {
      throw Object.assign(new Error("Debes adjuntar un archivo Excel (.xlsx)"), { statusCode: 400 });
    }

    let workbook;
    try {
      workbook = XLSX.read(file.buffer, { type: "buffer" });
    } catch {
      throw Object.assign(
        new Error("El archivo no corresponde a la plantilla oficial. Descarga la plantilla y vuelve a intentarlo"),
        { statusCode: 400 }
      );
    }

    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const raw = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    if (raw.length === 0) {
      throw Object.assign(new Error("El archivo no contiene unidades para importar"), { statusCode: 400 });
    }

    const headerKeys = Object.keys(raw[0]).map(normalizarEncabezado);
    const tieneEncabezadosValidos = ENCABEZADOS_ESPERADOS.every((h) => headerKeys.includes(h));
    if (!tieneEncabezadosValidos) {
      throw Object.assign(
        new Error("El archivo no corresponde a la plantilla oficial. Descarga la plantilla y vuelve a intentarlo"),
        { statusCode: 400 }
      );
    }

    let warning = null;
    let rows = raw;
    if (rows.length > LIMITE_UNIDADES) {
      warning = `Se importaron las primeras ${LIMITE_UNIDADES} unidades. El límite por importación es de ${LIMITE_UNIDADES} unidades`;
      rows = rows.slice(0, LIMITE_UNIDADES);
    }

    const errors = [];
    const validUnits = [];

    rows.forEach((row, index) => {
      const normalized = {};
      Object.entries(row).forEach(([key, value]) => {
        normalized[normalizarEncabezado(key)] = typeof value === "string" ? value.trim() : value;
      });

      const rowErrors = [];
      if (!normalized.numero) rowErrors.push("número de unidad es obligatorio");
      if (normalized.correo && !EMAIL_REGEX.test(normalized.correo)) rowErrors.push("correo con formato inválido");

      if (rowErrors.length > 0) {
        errors.push({ fila: index + 2, errores: rowErrors }); // +2: fila 1 es encabezado
        return;
      }

      validUnits.push({
        piso: normalized.piso || null,
        numero: String(normalized.numero),
        tipo: normalized.tipo || null,
        propietarioNombre: normalized.propietario || null,
        propietarioTelefono: normalized.telefono || null,
        propietarioCorreo: normalized.correo || null,
      });
    });

    const inserted = await this.unitRepository.bulkInsert(buildingId, validUnits);

    return { imported: inserted.length, errors, warning };
  }
}

module.exports = ImportService;
