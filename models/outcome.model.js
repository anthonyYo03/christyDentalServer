import { DataTypes } from "sequelize";

import sequelize from "../db/db.js";




const Outcome = sequelize.define('Outcome', {

  outcome_id: {

    type: DataTypes.INTEGER,

    primaryKey: true,

    autoIncrement: true

  },

  user_id: {                 // the user who added this outcome

    type: DataTypes.INTEGER,
    allowNull: true

  },

  title: {

    type: DataTypes.STRING,

    allowNull: false

  },

  price: {

    type: DataTypes.DECIMAL(10, 2),

    allowNull: false
  },

  issued_date: {             // today's date unless another one is chosen

    type: DataTypes.DATEONLY,

    allowNull: false,

    defaultValue: DataTypes.NOW
  }

});




export default Outcome;
