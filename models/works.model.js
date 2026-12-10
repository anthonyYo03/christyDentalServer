import { DataTypes } from "sequelize";

import sequelize from "../db/db.js";




const Work = sequelize.define('Work', {

  work_id: {

    type: DataTypes.INTEGER,

    primaryKey: true,

    autoIncrement: true

  },

  user_id: {                 // the user who added this work (empty on old rows from before this existed)

    type: DataTypes.INTEGER,
    allowNull: true

  },

  work_name: {

    type: DataTypes.STRING,

    allowNull: false

  },

  unit_price: {             // what the dentist pays
    // Nullable only so sync can add it to works that already exist.
    // The controller requires it for new works, and a receipt refuses a work without one.
    type: DataTypes.DECIMAL(10, 2),

    allowNull: true
  }

}, {
  // Unique per user: two users can each have a work with the same name without seeing each other's
  indexes: [
    { unique: true, fields: ['user_id', 'work_name'] }
  ]
});




export default Work;