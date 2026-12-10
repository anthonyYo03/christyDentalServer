import Receipt from "../models/receipt.model.js";
import ReceiptWork from "../models/receiptWork.model.js";
import Outcome from "../models/outcome.model.js";
import Dentist from "../models/dentist.model.js";
import { loadShares, shareForMonth } from "./share.controller.js";

// Income (receipt lines) adds to the balance, outcomes take away from it.
// Every month starts again at 0: its balance is only that month's income minus its outcomes.

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const toCents = value => Math.round(Number(value || 0) * 100);
const money = cents => cents / 100;

// YYYY-MM-DD of a timestamp, for old lines saved before they had an issued date
const dayOf = timestamp => new Date(timestamp).toISOString().slice(0, 10);

// Every income and outcome of this user, oldest first.
// Each entry counts on its issued date; entries of the same day keep the order they were added in.
const loadEntries = async (userId) => {
  const [lines, outcomes] = await Promise.all([
    ReceiptWork.findAll({
      include: [{
        model: Receipt,
        where: { user_id: userId },
        attributes: ['dentist_name'],
        include: [{ model: Dentist, attributes: ['owner'] }]
      }]
    }),
    Outcome.findAll({ where: { user_id: userId } })
  ]);

  const entries = [
    ...lines.map(line => ({
      type: 'income',
      id: line.receipt_work_id,
      day: line.issued_date || dayOf(line.createdAt),
      createdAt: new Date(line.createdAt).getTime(),
      patient_name: line.patient_name,
      dentist_name: line.Receipt.dentist_name,
      owner: line.Receipt.Dentist?.owner ?? null,   // who the dentist belongs to, null when not set yet
      work_name: line.work_name,
      quantity: line.quantity,
      unit_price: line.unit_price,
      cents: toCents(line.line_total)
    })),
    ...outcomes.map(outcome => ({
      type: 'outcome',
      id: outcome.outcome_id,
      day: outcome.issued_date,
      createdAt: new Date(outcome.createdAt).getTime(),
      title: outcome.title,
      cents: toCents(outcome.price)
    }))
  ];

  return entries.sort((a, b) => a.day.localeCompare(b.day) || a.createdAt - b.createdAt);
};

// Adds this entry to a balance: + for income, - for an outcome
const signed = entry => (entry.type === 'income' ? entry.cents : -entry.cents);

// GET /api/summary/months
// Every month that has income or outcomes, newest first, with its totals and its own balance (income - outcomes).
export const getSummaryMonths = async (req, res) => {
  try {
    const entries = await loadEntries(req.read_user_ids);

    const months = [];
    for (const entry of entries) {
      const month = entry.day.slice(0, 7);
      let row = months[months.length - 1];
      if (!row || row.month !== month) {
        row = { month, income: 0, outcome: 0, closing_balance: 0 };
        months.push(row);
      }
      if (entry.type === 'income') row.income += entry.cents;
      else row.outcome += entry.cents;
      row.closing_balance += signed(entry);
    }

    return res.json(months.reverse().map(row => ({
      month: row.month,
      income: money(row.income),
      outcome: money(row.outcome),
      closing_balance: money(row.closing_balance)
    })));
  } catch (err) {
    console.log(err);
    return res.status(500).json({ message: `An error occurred while building the summary ${err}` });
  }
};

// How the month's money is split between the owners, with the split that counts for that month:
// - Christy's dentists: all the month's outcomes are taken from their income, then what is left is split (e.g. 80/20)
// - Patrick's dentists: their income is split as it is (e.g. 0/100)
// - dentists with no owner yet: their income is shown on its own, not split
// What is left can be negative (e.g. a month with big outcomes): then the owners' parts are negative too.
const splitIncome = (rows, share) => {
  const christyPercent = Number(share.christy_dentists_christy_percent);
  const patrickPercent = Number(share.patrick_dentists_patrick_percent);
  const groups = [
    { owner: 'Christy', christy_percent: christyPercent, patrick_percent: 100 - christyPercent },
    { owner: 'Patrick', christy_percent: 100 - patrickPercent, patrick_percent: patrickPercent },
    { owner: null, christy_percent: null, patrick_percent: null }
  ];

  const totalOutcome = rows
    .filter(row => row.type === 'outcome')
    .reduce((sum, row) => sum + row.cents, 0);

  const result = groups.map(group => {
    const income = rows
      .filter(row => row.type === 'income' && row.owner === group.owner)
      .reduce((sum, row) => sum + row.cents, 0);
    const outcome = group.owner === 'Christy' ? totalOutcome : 0;
    const net = income - outcome;
    // Christy's part is rounded to the cent and Patrick gets the rest, so the two always add up to what is left.
    // "|| 0" turns a rounded -0 into 0.
    const christy = group.owner ? Math.round(net * group.christy_percent / 100) || 0 : 0;
    const patrick = group.owner ? net - christy : 0;
    return { ...group, income, outcome, net, christy, patrick };
  });

  const total = result.reduce((sum, group) => ({
    income: sum.income + group.income,
    outcome: sum.outcome + group.outcome,
    net: sum.net + group.net,
    christy: sum.christy + group.christy,
    patrick: sum.patrick + group.patrick
  }), { income: 0, outcome: 0, net: 0, christy: 0, patrick: 0 });

  const toMoney = amounts => ({
    income: money(amounts.income),
    outcome: money(amounts.outcome),
    net: money(amounts.net),
    christy: money(amounts.christy),
    patrick: money(amounts.patrick)
  });

  return {
    start_month: share.start_month,
    // Always both owners; "no owner" only when it has income
    groups: result
      .filter(group => group.owner || group.income > 0)
      .map(group => ({ ...group, ...toMoney(group) })),
    total: toMoney(total)
  };
};

// GET /api/summary/month/2026-12
// The month's entries, oldest first, each with the balance after it.
// The balance starts at 0 on the first day of the month.
// shares: how the month's money is split between Christy and Patrick (see splitIncome).
export const getMonthSummary = async (req, res) => {
  const { month } = req.params;

  if (!MONTH.test(month || '')) {
    return res.status(400).json({ message: "month is required as YYYY-MM" });
  }

  try {
    const [entries, shares] = await Promise.all([loadEntries(req.read_user_ids), loadShares()]);

    let totalIncome = 0;
    let totalOutcome = 0;
    const rows = [];

    for (const entry of entries) {
      if (entry.day.slice(0, 7) === month) {
        if (entry.type === 'income') totalIncome += entry.cents;
        else totalOutcome += entry.cents;
        rows.push(entry);
      }
    }

    let balance = 0;
    return res.json({
      month,
      rows: rows.map(({ cents, createdAt, owner, ...entry }) => {
        balance += signed({ ...entry, cents });
        return { ...entry, amount: money(cents), balance: money(balance) };
      }),
      total_income: money(totalIncome),
      total_outcome: money(totalOutcome),
      closing_balance: money(balance),
      shares: splitIncome(rows, shareForMonth(shares, month))
    });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ message: `An error occurred while building the summary ${err}` });
  }
};
