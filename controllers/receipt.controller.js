import sequelize from "../db/db.js";
import Receipt from "../models/receipt.model.js";
import ReceiptWork from "../models/receiptWork.model.js";
import Dentist from "../models/dentist.model.js";

// The lines of a receipt. Each line is an income, added from the Income pages.
const dentistLines = { model: ReceiptWork };

// Oldest line first, the same order as the PDF
const linesOldestFirst = [
  [ReceiptWork, 'issued_date', 'ASC'],
  [ReceiptWork, 'createdAt', 'ASC']
];

// From and To are optional: an empty one is saved as null
const optionalDate = value => value || null;
const datesInOrder = (from, to) => !from || !to || from <= to;

// Next receipt number for this user. Receipt numbers start at 1000.
export const nextReceiptNumber = async (userId, transaction) => {
  const last = await Receipt.max('receipt_number', { where: { user_id: userId }, transaction });
  return Math.max(last || 0, 999) + 1;
};

// POST /api/receipts
// body: { dentist_id, area, receipt_from_date?, receipt_to_date? }
// A new receipt starts empty: its lines are added from the Income pages.
export const createReceipt = async (req, res) => {
  const { dentist_id, area, receipt_from_date, receipt_to_date } = req.body;

  if (!datesInOrder(optionalDate(receipt_from_date), optionalDate(receipt_to_date))) {
    return res.status(400).json({ message: "From must be before To" });
  }

  const t = await sequelize.transaction();
  try {
    const dentist = await Dentist.findByPk(dentist_id, { transaction: t });
    if (!dentist || dentist.user_id !== req.user_id) throw new Error("Dentist not found");

    const receipt = await Receipt.create({
      user_id: req.user_id,
      receipt_number: await nextReceiptNumber(req.user_id, t),
      area, dentist_id,
      dentist_name: dentist.dentist_name,
      receipt_from_date: optionalDate(receipt_from_date),
      receipt_to_date: optionalDate(receipt_to_date),
      receipt_total_amount: 0
    }, { transaction: t });

    await t.commit();

    const full = await Receipt.findByPk(receipt.receipt_id, { include: dentistLines, order: linesOldestFirst });
    return res.status(201).json(full);
  } catch (err) {
    await t.rollback();
    return res.status(400).json({ message: err.message });
  }
};

// PUT /api/receipts/:id
// body (all optional): { dentist_id, receipt_from_date, receipt_to_date }
// The lines are changed from the Income pages, not here.
export const updateReceipt = async (req, res) => {
  const { dentist_id, receipt_from_date, receipt_to_date } = req.body;

  const t = await sequelize.transaction();
  try {
    const receipt = await Receipt.findOne({ where: { receipt_id: req.params.id, user_id: req.user_id }, transaction: t });
    if (!receipt) {
      await t.rollback();
      return res.status(404).json({ message: "Receipt not found" });
    }

    // Dentist changed -> copy the new dentist's name
    if (dentist_id !== undefined && dentist_id !== receipt.dentist_id) {
      const dentist = await Dentist.findByPk(dentist_id, { transaction: t });
      if (!dentist || dentist.user_id !== req.user_id) throw new Error("Dentist not found");
      receipt.dentist_id = dentist_id;
      receipt.dentist_name = dentist.dentist_name;
    }

    if (receipt_from_date !== undefined) {
      receipt.receipt_from_date = optionalDate(receipt_from_date);
    }
    if (receipt_to_date !== undefined) {
      receipt.receipt_to_date = optionalDate(receipt_to_date);
    }
    if (!datesInOrder(receipt.receipt_from_date, receipt.receipt_to_date)) {
      await t.rollback();
      return res.status(400).json({ message: "From must be before To" });
    }

    await receipt.save({ transaction: t });
    await t.commit();

    const full = await Receipt.findByPk(receipt.receipt_id, { include: dentistLines, order: linesOldestFirst });
    return res.json(full);
  } catch (err) {
    await t.rollback();
    return res.status(400).json({ message: err.message });
  }
};

// GET /api/receipts/:id  -> shows the copied prices, not the current ones
export const getReceipt = async (req, res) => {
  const receipt = await Receipt.findOne({
    where: { receipt_id: req.params.id, user_id: req.read_user_ids },
    include: dentistLines,
    order: linesOldestFirst
  });
  if (!receipt) return res.status(404).json({ message: "Receipt not found" });
  return res.json(receipt);
};

// GET /api/receipts
export const getReceipts = async (req, res) => {
  const receipts = await Receipt.findAll({ where: { user_id: req.read_user_ids }, order: [['receipt_number', 'DESC']] });
  return res.json(receipts);
};
