import sequelize from '../db/db.js';
import Receipt from '../models/receipt.model.js';
import ReceiptWork from '../models/receiptWork.model.js';
import Work from '../models/works.model.js';
import Dentist from '../models/dentist.model.js';
import { nextReceiptNumber } from './receipt.controller.js';

// An income is one line on a dentist's receipt (a ReceiptWork row).
// Adding, changing or deleting an income changes that receipt and its total.

// A real calendar date written as YYYY-MM-DD
const isValidDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

// From and To of a new receipt are optional: an empty one is saved as null
const optionalDate = value => value || null;

// Worked out in cents so decimals do not drift
const toCents = value => Math.round(Number(value) * 100);

// What the Income pages receive
const toIncome = line => ({
  income_id: line.receipt_work_id,
  patient_name: line.patient_name,
  receipt_id: line.receipt_id,
  receipt_number: line.Receipt.receipt_number,
  dentist_id: line.Receipt.dentist_id,
  dentist_name: line.Receipt.dentist_name,
  work_id: line.work_id,
  work_name: line.work_name,
  quantity: line.quantity,
  unit_price: line.unit_price,
  line_total: line.line_total,
  issued_date: line.issued_date,
  createdAt: line.createdAt,
  updatedAt: line.updatedAt
});

// Only this user's lines: a line belongs to the user who owns its receipt
const userReceipt = userId => ({ model: Receipt, where: { user_id: userId } });

const findIncome = (id, userId, transaction) =>
  ReceiptWork.findOne({ where: { receipt_work_id: id }, include: userReceipt(userId), transaction });

// A receipt's total is always the sum of its lines
const refreshReceiptTotal = async (receiptId, transaction) => {
  const lines = await ReceiptWork.findAll({ where: { receipt_id: receiptId }, attributes: ['line_total'], transaction });
  const totalCents = lines.reduce((sum, line) => sum + toCents(line.line_total), 0);
  await Receipt.update({ receipt_total_amount: totalCents / 100 }, { where: { receipt_id: receiptId }, transaction });
};

// Checks the fields shared by create and update. Returns an error message, or null when all is fine.
const checkFields = ({ patient_name, dentist_id, receipt_id, work_id, quantity, unit_price, issued_date }, workRequired) => {
  if (!patient_name || !String(patient_name).trim()) return 'Patient name is required';
  if (!dentist_id) return 'Dentist is required';
  if (!receipt_id) return 'Please choose a receipt or a new one';
  if (workRequired && !work_id) return 'Type of work is required';
  if (!/^[1-9]\d{0,5}$/.test(String(quantity))) return 'Units must be a whole number, 1 or more';
  if (unit_price === undefined || unit_price === null || unit_price === '' || isNaN(unit_price) || Number(unit_price) < 0) {
    return 'Unit cost must be a positive number';
  }
  if (!isValidDate(issued_date)) return 'Issued date is not a valid date';
  return null;
};

// The receipt the income goes on: an existing receipt of this dentist, or a new one when receipt_id is 'new'
const pickReceipt = async (body, userId, transaction) => {
  const { dentist_id, receipt_id, receipt_from_date, receipt_to_date } = body;

  const dentist = await Dentist.findByPk(dentist_id, { transaction });
  if (!dentist || dentist.user_id !== userId) throw new Error('Dentist not found');

  if (receipt_id === 'new') {
    const from = optionalDate(receipt_from_date);
    const to = optionalDate(receipt_to_date);
    if ((from && !isValidDate(from)) || (to && !isValidDate(to))) throw new Error('The new receipt has an invalid date');
    if (from && to && from > to) throw new Error('From must be before To');

    return Receipt.create({
      user_id: userId,
      receipt_number: await nextReceiptNumber(userId, transaction),
      dentist_id: dentist.dentist_id,
      dentist_name: dentist.dentist_name,
      receipt_from_date: from,
      receipt_to_date: to,
      receipt_total_amount: 0
    }, { transaction });
  }

  const receipt = await Receipt.findOne({ where: { receipt_id, user_id: userId }, transaction });
  if (!receipt) throw new Error('Receipt not found');
  if (receipt.dentist_id !== dentist.dentist_id) throw new Error('This receipt belongs to another dentist');
  return receipt;
};

const findWork = async (workId, userId, transaction) => {
  const work = await Work.findOne({ where: { work_id: workId, user_id: userId }, transaction });
  if (!work) throw new Error('Work not found');
  return work;
};

// body: { patient_name, dentist_id, receipt_id (a receipt id or 'new'), receipt_from_date?, receipt_to_date?,
//         work_id, quantity, unit_price, issued_date }
const createIncome = async (req, res) => {
  const message = checkFields(req.body, true);
  if (message) return res.status(400).send({ message });

  const { patient_name, work_id, quantity, unit_price, issued_date } = req.body;

  const t = await sequelize.transaction();
  try {
    const receipt = await pickReceipt(req.body, req.user_id, t);
    const work = await findWork(work_id, req.user_id, t);

    const qty = Number(quantity);
    const line = await ReceiptWork.create({
      receipt_id: receipt.receipt_id,
      work_id: work.work_id,
      work_name: work.work_name,
      unit_price,
      quantity: qty,
      line_total: (toCents(unit_price) * qty) / 100,
      patient_name: String(patient_name).trim(),
      issued_date
    }, { transaction: t });

    await refreshReceiptTotal(receipt.receipt_id, t);
    await t.commit();

    const income = await findIncome(line.receipt_work_id, req.user_id);
    res.status(201).json(toIncome(income));
  } catch (error) {
    await t.rollback();
    console.log(error);
    res.status(400).send({ message: error.message });
  }
};

const getIncomes = async (req, res) => {
  try {
    const lines = await ReceiptWork.findAll({ include: userReceipt(req.read_user_ids), order: [['createdAt', 'DESC']] });
    res.status(200).json(lines.map(toIncome));
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while fetching income ${error}` });
  }
};

const getOneIncome = async (req, res) => {
  try {
    const income = await findIncome(req.params.id, req.read_user_ids);

    if (!income) {
      return res.status(404).send({ message: 'Income not found' });
    }

    res.status(200).json(toIncome(income));
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while fetching the income ${error}` });
  }
};

// Same body as create. work_id can be null to keep the line's current work (e.g. one deleted from the catalog).
// Moving the income to another receipt updates the totals of both receipts.
const updateIncome = async (req, res) => {
  const message = checkFields(req.body, false);
  if (message) return res.status(400).send({ message });

  const { patient_name, work_id, quantity, unit_price, issued_date } = req.body;

  const t = await sequelize.transaction();
  try {
    const line = await findIncome(req.params.id, req.user_id, t);

    if (!line) {
      await t.rollback();
      return res.status(404).send({ message: 'Income not found' });
    }

    const oldReceiptId = line.receipt_id;
    const receipt = await pickReceipt(req.body, req.user_id, t);

    // A new work copies its current name. The same work, or none sent, keeps the saved name.
    if (work_id && work_id !== line.work_id) {
      const work = await findWork(work_id, req.user_id, t);
      line.work_id = work.work_id;
      line.work_name = work.work_name;
    }

    const qty = Number(quantity);
    line.receipt_id = receipt.receipt_id;
    line.patient_name = String(patient_name).trim();
    line.quantity = qty;
    line.unit_price = unit_price;
    line.line_total = (toCents(unit_price) * qty) / 100;
    line.issued_date = issued_date;
    await line.save({ transaction: t });

    await refreshReceiptTotal(receipt.receipt_id, t);
    if (oldReceiptId !== receipt.receipt_id) await refreshReceiptTotal(oldReceiptId, t);
    await t.commit();

    const income = await findIncome(line.receipt_work_id, req.user_id);
    res.status(200).json(toIncome(income));
  } catch (error) {
    await t.rollback();
    console.log(error);
    res.status(400).send({ message: error.message });
  }
};

// The line leaves its receipt and the receipt's total goes down. The receipt itself stays.
const deleteIncome = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const line = await findIncome(req.params.id, req.user_id, t);

    if (!line) {
      await t.rollback();
      return res.status(404).send({ message: 'Income not found' });
    }

    const receiptId = line.receipt_id;
    await line.destroy({ transaction: t });
    await refreshReceiptTotal(receiptId, t);
    await t.commit();

    res.status(200).send({ message: 'Income deleted successfully' });
  } catch (error) {
    await t.rollback();
    console.log(error);
    res.status(500).send({ message: `An error occurred while deleting the income ${error}` });
  }
};

export const incomeController = {
  createIncome,
  getIncomes,
  getOneIncome,
  updateIncome,
  deleteIncome
};
