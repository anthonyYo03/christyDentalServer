import Share from '../models/share.model.js';

// The split used until it is first changed: Christy's dentists 80/20, Patrick's dentists 100% Patrick
const FIRST_SHARE = { start_month: '2026-12', christy_dentists_christy_percent: 80, patrick_dentists_patrick_percent: 100 };

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

// 0 to 100, with up to 2 decimals
const isValidPercent = value =>
  value !== undefined && value !== null && /^\d{1,3}(\.\d{1,2})?$/.test(String(value)) && Number(value) <= 100;

// This month as YYYY-MM
const thisMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

// Every split, oldest first. Adds the first one when there is none yet.
export const loadShares = async () => {
  const shares = await Share.findAll({ order: [['start_month', 'ASC']] });
  if (shares.length > 0) return shares;
  return [await Share.create(FIRST_SHARE)];
};

// The split that counts for a month (YYYY-MM): the newest one that started on or before it.
// Months before the first split use the first split.
export const shareForMonth = (shares, month) =>
  [...shares].reverse().find(share => share.start_month <= month) ?? shares[0];

// GET /getShares - every split, newest first
const getShares = async (req, res) => {
  try {
    const shares = await loadShares();
    res.status(200).json({ this_month: thisMonth(), shares: shares.reverse() });
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while fetching the shares ${error}` });
  }
};

// POST /createShare - admin only
// body: { start_month: 'YYYY-MM', christy_dentists_christy_percent, patrick_dentists_patrick_percent }
// Starts this month or later, so the months before keep their split.
// Saving again for the same start month replaces that month's split.
const createShare = async (req, res) => {
  const { start_month, christy_dentists_christy_percent, patrick_dentists_patrick_percent } = req.body;

  try {
    if (!MONTH.test(start_month || '')) {
      return res.status(400).send({ message: 'Start month is required' });
    }

    if (start_month < thisMonth()) {
      return res.status(400).send({ message: 'The start month cannot be in the past, so earlier months keep their split' });
    }

    if (!isValidPercent(christy_dentists_christy_percent) || !isValidPercent(patrick_dentists_patrick_percent)) {
      return res.status(400).send({ message: 'Each % must be a number from 0 to 100' });
    }

    await loadShares();
    const existing = await Share.findOne({ where: { start_month } });
    const values = { start_month, christy_dentists_christy_percent, patrick_dentists_patrick_percent };
    const share = existing ? await existing.update(values) : await Share.create(values);

    res.status(existing ? 200 : 201).json(share);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while saving the share ${error}` });
  }
};

// DELETE /deleteShare/:id - admin only
// Only a split that has not started yet, or starts this month, can be deleted. The first split always stays.
const deleteShare = async (req, res) => {
  try {
    const share = await Share.findOne({ where: { share_id: req.params.id } });

    if (!share) {
      return res.status(404).send({ message: 'Share not found' });
    }

    const shares = await loadShares();
    if (shares[0].share_id === share.share_id) {
      return res.status(400).send({ message: 'The first split cannot be deleted' });
    }

    if (share.start_month < thisMonth()) {
      return res.status(400).send({ message: 'A split from a past month cannot be deleted' });
    }

    await share.destroy();
    res.status(200).send({ message: 'Share deleted successfully' });
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while deleting the share ${error}` });
  }
};

export const shareController = {
  getShares,
  createShare,
  deleteShare
};
