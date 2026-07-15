// services/buildings/ImportService.js — Módulo 2: Importación masiva desde Excel
class ImportService {
  constructor(buildingRepository) {
    this.buildingRepository = buildingRepository;
  }

  async processExcel(buildingId, file) {
    // 1. Parsear el archivo Excel con la librería xlsx
    // 2. Validar encabezados: número_unidad, piso, propietario, correo, inquilino
    // 3. Insertar o actualizar unidades en batch (tabla `units`)
    // 4. Retornar resumen: { imported, errors }
    return { imported: 0, errors: [] };
  }
}

module.exports = ImportService;
