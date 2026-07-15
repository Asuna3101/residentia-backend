const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");



const usuario = sequelize.define("usuarios",{
  id: {
    primaryKey: true,
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4, // Corrected default value for UUID
    allowNull: false
  },
  nombre : {
      type : DataTypes.STRING(100),
      allowNull : true
  },
  apellido : {
      type : DataTypes.STRING(100),
      allowNull : true
  },
  correo : {
      type : DataTypes.STRING(255),
      allowNull : false
  },
  rol: {
    type: DataTypes.ENUM('super_admin', 'administrador_edificio', 'propietario', 'residente'),
    allowNull: false,
    defaultValue: 'residente'
  },
  password : {
      type : DataTypes.STRING(255),
      allowNull : false
  },
  recovery_password : {
    type : DataTypes.STRING(255),
    allowNull : true
  }
  
},{
  timestamps : false,
  freezeTableName : true
})

module.exports = {
  usuario, sequelize
}