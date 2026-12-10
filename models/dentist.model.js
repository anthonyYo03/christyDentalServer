import { DataTypes } from "sequelize";

import sequelize from "../db/db.js";




const User = sequelize.define('Dentist', {

  dentist_id: {

    type: DataTypes.INTEGER,

    primaryKey: true,

    autoIncrement: true

  },

  user_id: {                 // the user who added this dentist (empty on old rows from before this existed)

    type: DataTypes.INTEGER,
    allowNull: true

  },

  dentist_name: {

    type: DataTypes.STRING,
    allowNull: false

  },

  owner: {                   // who the dentist belongs to: Christy or Patrick
    // Nullable only so sync can add it to dentists that already exist.
    // The controller requires it for new dentists.
    type: DataTypes.ENUM('Christy', 'Patrick'),
    allowNull: true

  },

}, {
  // Unique per user: two users can each have the same dentist without seeing each other's
  indexes: [
    { unique: true, fields: ['user_id', 'dentist_name'] }
  ]
});



export default User;