import Receipt from "./receipt.model.js";
import ReceiptWork from "./receiptWork.model.js";
import Work from "./works.model.js";
import Dentist from "./dentist.model.js";
import User from "./user.model.js";
import Outcome from "./outcome.model.js";
import "./share.model.js";

// Each dentist, work and receipt belongs to the user who created it
User.hasMany(Dentist, { foreignKey: 'user_id', onDelete: 'RESTRICT' });
Dentist.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(Work, { foreignKey: 'user_id', onDelete: 'RESTRICT' });
Work.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(Receipt, { foreignKey: 'user_id', onDelete: 'RESTRICT' });
Receipt.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(Outcome, { foreignKey: 'user_id', onDelete: 'RESTRICT' });
Outcome.belongsTo(User, { foreignKey: 'user_id' });

Receipt.hasMany(ReceiptWork, { foreignKey: 'receipt_id', onDelete: 'CASCADE' });
ReceiptWork.belongsTo(Receipt, { foreignKey: 'receipt_id' });

Work.hasMany(ReceiptWork, { foreignKey: 'work_id', onDelete: 'SET NULL' });
ReceiptWork.belongsTo(Work, { foreignKey: 'work_id' });

Dentist.hasMany(Receipt, { foreignKey: 'dentist_id', onDelete: 'RESTRICT' });
Receipt.belongsTo(Dentist, { foreignKey: 'dentist_id' });


