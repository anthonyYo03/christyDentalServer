import { DataTypes } from "sequelize";

import sequelize from "../db/db.js";

// How the owners split the income of their dentists, from a month onwards.
// A change never overwrites: it is a new row with its own start month, so earlier months keep their split.
// Shared by the whole app (not per user): Christy and Patrick own the whole business.
const Share = sequelize.define('Share', {

  share_id: {

    type: DataTypes.INTEGER,

    primaryKey: true,

    autoIncrement: true

  },

  start_month: {             // YYYY-MM: this split counts from this month until the next one starts

    type: DataTypes.STRING(7),

    allowNull: false,

    unique: true

  },

  christy_dentists_christy_percent: {    // Christy's dentists: Christy takes this %, Patrick the rest

    type: DataTypes.DECIMAL(5, 2),

    allowNull: false

  },

  patrick_dentists_patrick_percent: {    // Patrick's dentists: Patrick takes this %, Christy the rest

    type: DataTypes.DECIMAL(5, 2),

    allowNull: false

  }

});

export default Share;
