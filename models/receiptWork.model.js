import { DataTypes } from "sequelize";
import sequelize from "../db/db.js";

const ReceiptWork = sequelize.define('ReceiptWork', {
  receipt_work_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  receipt_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  work_id: {
    type: DataTypes.INTEGER,
    allowNull: true          // stays null if the work is deleted from the catalog later
  },
  work_name: {               // copy of the name at sale time
    type: DataTypes.STRING,
    allowNull: false
  },
  unit_price: {              // copy of the price at sale time
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    validate: { min: 1 }
  },
  line_total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  // Each line is one income, added from the Income pages.
  // Nullable only so sync can add them to lines that already exist. The income controller requires both.
  patient_name: {
    type: DataTypes.STRING,
    allowNull: true
  },
  issued_date: {             // the day the income counts on in the summary
    type: DataTypes.DATEONLY,
    allowNull: true
  }
});

export default ReceiptWork;
