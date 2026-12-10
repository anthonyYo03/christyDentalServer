import { DataTypes } from "sequelize";

import sequelize from "../db/db.js";




const Receipt = sequelize.define('Receipt', {
  receipt_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  user_id: {                  // the user who made this receipt (empty on old rows from before this existed)
    type: DataTypes.INTEGER,
    allowNull: true
  },
  receipt_number: {           // each user has their own 1, 2, 3...
    type: DataTypes.INTEGER,
    allowNull: false
  },
 
     dentist_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  dentist_name: {            // copy of the name at the time of the receipt
    type: DataTypes.STRING,
    allowNull: false
  },

  receipt_from_date: {        // optional
    type: DataTypes.DATEONLY,
    allowNull: true
  },

  receipt_to_date: {          // optional
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  
  receipt_total_amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  }


}, {
  indexes: [{ unique: true, fields: ['user_id', 'receipt_number'] }]
});

export default Receipt;