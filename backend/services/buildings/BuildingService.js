// services/buildings/BuildingService.js — Módulo 2: Mis Edificios
const RUC_REGEX = /^\d{11}$/;

class BuildingService {
  constructor(buildingRepository, auditLogRepository, unitRepository) {
    this.buildingRepository = buildingRepository;
    this.auditLogRepository = auditLogRepository;
    this.unitRepository = unitRepository;
  }

  async getAllByAdmin(user) {
    if (user.rol === "super_admin") {
      return this.buildingRepository.findAllForSuperAdmin();
    }
    return this.buildingRepository.findByAdmin(user.id);
  }

  _validate(data, { partial = false } = {}) {
    if (!partial || data.nombre !== undefined) {
      if (!data.nombre || !data.nombre.trim()) {
        throw Object.assign(new Error("El nombre del edificio es obligatorio"), { statusCode: 400 });
      }
    }
    if (!partial || data.direccion !== undefined) {
      if (!data.direccion || !data.direccion.trim()) {
        throw Object.assign(new Error("La dirección es obligatoria"), { statusCode: 400 });
      }
    }
    if (!partial || data.distrito !== undefined) {
      if (!data.distrito || !data.distrito.trim()) {
        throw Object.assign(new Error("El distrito es obligatorio"), { statusCode: 400 });
      }
    }
    if (data.ruc && !RUC_REGEX.test(data.ruc)) {
      throw Object.assign(new Error("El RUC debe tener 11 dígitos numéricos"), { statusCode: 400 });
    }
  }

  async create(adminId, data) {
    this._validate(data);

    const duplicate = await this.buildingRepository.findByNameForAdmin(adminId, data.nombre.trim());
    if (duplicate) {
      throw Object.assign(new Error("Ya tienes un edificio registrado con ese nombre"), { statusCode: 400 });
    }

    const building = await this.buildingRepository.create({ ...data, adminId });
    await this.auditLogRepository.record({
      userId: adminId,
      buildingId: building.id,
      modulo: "mis_edificios",
      accion: "edificio_creado",
      detalle: { nombre: building.nombre },
    });
    return building;
  }

  async getById(buildingId, user) {
    const building = await this.buildingRepository.findById(buildingId);
    if (!building) throw Object.assign(new Error("Edificio no encontrado"), { statusCode: 404 });
    if (user.rol !== "super_admin" && building.admin_id !== user.id) {
      throw Object.assign(new Error("Acceso denegado"), { statusCode: 403 });
    }
    return building;
  }

  async update(buildingId, user, data) {
    const building = await this.getById(buildingId, user);
    this._validate(data, { partial: true });

    if (data.nombre) {
      const duplicate = await this.buildingRepository.findByNameForAdmin(building.admin_id, data.nombre.trim(), buildingId);
      if (duplicate) {
        throw Object.assign(new Error("Ya tienes otro edificio registrado con ese nombre"), { statusCode: 400 });
      }
    }

    const updated = await this.buildingRepository.update(buildingId, data);
    await this.auditLogRepository.record({
      userId: user.id,
      buildingId,
      modulo: "mis_edificios",
      accion: "edificio_actualizado",
      detalle: data,
    });
    return updated;
  }

  async deactivate(buildingId, user) {
    await this.getById(buildingId, user);
    const building = await this.buildingRepository.deactivate(buildingId);
    await this.auditLogRepository.record({
      userId: user.id,
      buildingId,
      modulo: "mis_edificios",
      accion: "edificio_desactivado",
    });
    return building;
  }

  async setActive(buildingId, user) {
    const building = await this.getById(buildingId, user);
    if (!building.is_active) {
      throw Object.assign(new Error("Este edificio está inactivo"), { statusCode: 400 });
    }
    return building;
  }

  async getUnits(buildingId, user) {
    await this.getById(buildingId, user);
    return this.unitRepository.findByBuilding(buildingId);
  }
}

module.exports = BuildingService;
