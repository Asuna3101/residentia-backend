// services/auth/AuthService.js
// Responsabilidad única: lógica de autenticación (SRP)
// Depende de UserRepository e inyecciones (DIP)
const bcrypt = require("bcrypt");

class AuthService {
  constructor(userRepository, jwtService) {
    this.userRepository = userRepository;
    this.jwtService = jwtService;
  }

  async login(email, password) {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new Error("Usuario no encontrado");
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new Error("Contraseña incorrecta");
    }

    const token = this.jwtService.generateToken({
      id: user.id,
      correo: user.correo,
      rol: user.rol || 'usuario'
    });

    return { token, user: this.formatUser(user) };
  }

  async register(userData) {
    const existingUser = await this.userRepository.findByEmail(userData.correo);
    if (existingUser) {
      throw new Error("El correo ya está registrado");
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(userData.password, salt);

    const newUser = await this.userRepository.create({
      ...userData,
      password: hashedPassword,
    });
    
    const token = this.jwtService.generateToken({
      id: newUser.id,
      correo: newUser.correo,
      rol: newUser.rol || 'usuario'
    });

    return { token, user: this.formatUser(newUser) };
  }

  async updateProfile(userId, profileData) {
    const currentUser = await this.userRepository.findById(userId);
    if (!currentUser) {
      throw new Error("Usuario no encontrado");
    }

    if (profileData.correo && profileData.correo !== currentUser.correo) {
      const existingUser = await this.userRepository.findByEmail(profileData.correo);
      if (existingUser && existingUser.id !== currentUser.id) {
        throw new Error("El correo ya está registrado");
      }
    }

    await this.userRepository.update(userId, {
      nombre: profileData.nombre ?? currentUser.nombre,
      apellido: profileData.apellido ?? currentUser.apellido,
      correo: profileData.correo ?? currentUser.correo,
    });

    const updatedUser = await this.userRepository.findById(userId);
    return { user: this.formatUser(updatedUser) };
  }

  async changePassword(userId, oldPassword, newPassword) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error("Usuario no encontrado");
    }

    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      throw new Error("La contraseña actual es incorrecta");
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    await this.userRepository.updatePassword(userId, hashedPassword);

    const updatedUser = await this.userRepository.findById(userId);
    return { user: this.formatUser(updatedUser) };
  }

  async validateToken(token) {
    const decoded = this.jwtService.verifyToken(token);
    const user = await this.userRepository.findById(decoded.id);
    if (!user) {
      throw new Error("Usuario no encontrado");
    }
    return user;
  }

  formatUser(user) {
    const { password, ...sanitized } = user.dataValues;
    return sanitized;
  }
}

module.exports = AuthService;
