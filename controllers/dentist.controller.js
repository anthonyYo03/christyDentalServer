import Dentist from '../models/dentist.model.js';
import Receipt from '../models/receipt.model.js';

// Must match the owners in the dentist model
const OWNERS = ['Christy', 'Patrick'];

const createDentist = async (req, res) => {
  const { dentist_name, owner } = req.body;

  try {
    if (!dentist_name) {
      return res.status(400).send({ message: 'Name is required' });
    }

    if (!OWNERS.includes(owner)) {
      return res.status(400).send({ message: 'Please choose who the dentist belongs to' });
    }

    const newDentist = await Dentist.create({
      user_id: req.user_id,
      dentist_name,
      owner
    });

    res.status(201).json(newDentist);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).send({ message: 'A dentist with this name already exists' });
    }
    console.log(error);
    res.status(500).send({ message: `An error occurred while creating the dentist ${error}` });
  }
};

const getAllDentists = async (req, res) => {
  try {
    const dentists = await Dentist.findAll({ where: { user_id: req.read_user_ids }, order: [['dentist_name', 'ASC']] });
    res.status(200).json(dentists);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while fetching dentists ${error}` });
  }
};

const getOneDentist = async (req, res) => {
  try {
    const dentist = await Dentist.findOne({ where: { dentist_id: req.params.id, user_id: req.read_user_ids } });

    if (!dentist) {
      return res.status(404).send({ message: 'Dentist not found' });
    }

    res.status(200).json(dentist);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while fetching the dentist ${error}` });
  }
};

const updateDentist = async (req, res) => {
  const { dentist_name, owner } = req.body;

  try {
    const dentist = await Dentist.findOne({ where: { dentist_id: req.params.id, user_id: req.user_id } });

    if (!dentist) {
      return res.status(404).send({ message: 'Dentist not found' });
    }

    if (owner !== undefined && !OWNERS.includes(owner)) {
      return res.status(400).send({ message: 'Please choose who the dentist belongs to' });
    }

    // Only change the fields that were sent. Old receipts keep their own copy of the name.
    await dentist.update({
      ...(dentist_name !== undefined && { dentist_name }),
      ...(owner !== undefined && { owner })
    });

    res.status(200).json(dentist);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).send({ message: 'A dentist with this name already exists' });
    }
    console.log(error);
    res.status(500).send({ message: `An error occurred while updating the dentist ${error}` });
  }
};

const deleteDentist = async (req, res) => {
  try {
    const dentist = await Dentist.findOne({ where: { dentist_id: req.params.id, user_id: req.user_id } });

    if (!dentist) {
      return res.status(404).send({ message: 'Dentist not found' });
    }

    // Don't delete a dentist that has receipts, or their receipts would be lost
    const receiptCount = await Receipt.count({ where: { dentist_id: dentist.dentist_id } });
    if (receiptCount > 0) {
      return res.status(409).send({ message: `Cannot delete: this dentist has ${receiptCount} receipt(s)` });
    }

    await dentist.destroy();
    res.status(200).send({ message: 'Dentist deleted successfully' });
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while deleting the dentist ${error}` });
  }
};

export const dentistController = {
  createDentist,
  getAllDentists,
  getOneDentist,
  updateDentist,
  deleteDentist
};
