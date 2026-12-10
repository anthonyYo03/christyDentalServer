import Outcome from '../models/outcome.model.js';

// A real calendar date written as YYYY-MM-DD
const isValidDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

const createOutcome = async (req, res) => {
  const { title, price, issued_date } = req.body;

  try {
    if (!title || price === undefined) {
      return res.status(400).send({ message: 'Title and price are required' });
    }

    if (isNaN(price) || Number(price) < 0) {
      return res.status(400).send({ message: 'Price must be a positive number' });
    }

    if (issued_date && !isValidDate(issued_date)) {
      return res.status(400).send({ message: 'Issued date is not a valid date' });
    }

    const newOutcome = await Outcome.create({
      user_id: req.user_id,
      title,
      price,
      ...(issued_date && { issued_date }) // Optional: otherwise uses model default (today)
    });

    res.status(201).json(newOutcome);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while creating the outcome ${error}` });
  }
};

const getOutcomes = async (req, res) => {
  try {
    const outcomes = await Outcome.findAll({ where: { user_id: req.read_user_ids }, order: [['createdAt', 'DESC']] });
    res.status(200).json(outcomes);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while fetching outcomes ${error}` });
  }
};

const getOneOutcome = async (req, res) => {
  try {
    const outcome = await Outcome.findOne({ where: { outcome_id: req.params.id, user_id: req.read_user_ids } });

    if (!outcome) {
      return res.status(404).send({ message: 'Outcome not found' });
    }

    res.status(200).json(outcome);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while fetching the outcome ${error}` });
  }
};

const updateOutcome = async (req, res) => {
  const { title, price, issued_date } = req.body;

  try {
    const outcome = await Outcome.findOne({ where: { outcome_id: req.params.id, user_id: req.user_id } });

    if (!outcome) {
      return res.status(404).send({ message: 'Outcome not found' });
    }

    if (title !== undefined && !title) {
      return res.status(400).send({ message: 'Title is required' });
    }

    if (price !== undefined && (price === null || isNaN(price) || Number(price) < 0)) {
      return res.status(400).send({ message: 'Price must be a positive number' });
    }

    if (issued_date !== undefined && !isValidDate(issued_date)) {
      return res.status(400).send({ message: 'Issued date is not a valid date' });
    }

    // Only change the fields that were sent
    await outcome.update({
      ...(title !== undefined && { title }),
      ...(price !== undefined && { price }),
      ...(issued_date !== undefined && { issued_date })
    });

    res.status(200).json(outcome);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while updating the outcome ${error}` });
  }
};

const deleteOutcome = async (req, res) => {
  try {
    const outcome = await Outcome.findOne({ where: { outcome_id: req.params.id, user_id: req.user_id } });

    if (!outcome) {
      return res.status(404).send({ message: 'Outcome not found' });
    }

    await outcome.destroy();
    res.status(200).send({ message: 'Outcome deleted successfully' });
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while deleting the outcome ${error}` });
  }
};

export const outcomeController = {
  createOutcome,
  getOutcomes,
  getOneOutcome,
  updateOutcome,
  deleteOutcome
};
