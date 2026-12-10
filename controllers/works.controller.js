import Work from '../models/works.model.js';

const createWork = async (req, res) => {
  const { work_name, unit_price } = req.body;

  try {
    if (!work_name || unit_price === undefined) {
      return res.status(400).send({ message: 'Work name and unit price are required' });
    }

    if (isNaN(unit_price) || Number(unit_price) < 0) {
      return res.status(400).send({ message: 'Unit price must be a positive number' });
    }

    const newWork = await Work.create({
      user_id: req.user_id,
      work_name,
      unit_price
    });

    res.status(201).json(newWork);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).send({ message: 'A work with this name already exists' });
    }
    console.log(error);
    res.status(500).send({ message: `An error occurred while creating the work ${error}` });
  }
};

const getWorks = async (req, res) => {
  try {
    const works = await Work.findAll({ where: { user_id: req.read_user_ids }, order: [['work_name', 'ASC']] });
    res.status(200).json(works);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while fetching work ${error}` });
  }
};

const getOneWork = async (req, res) => {
  try {
    const work = await Work.findOne({ where: { work_id: req.params.id, user_id: req.read_user_ids } });

    if (!work) {
      return res.status(404).send({ message: 'Work not found' });
    }

    res.status(200).json(work);
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while fetching the work ${error}` });
  }
};

const updateWork = async (req, res) => {
  const { work_name, unit_price } = req.body;

  try {
    const work = await Work.findOne({ where: { work_id: req.params.id, user_id: req.user_id } });

    if (!work) {
      return res.status(404).send({ message: 'Work not found' });
    }

    if (unit_price !== undefined && (unit_price === null || isNaN(unit_price) || Number(unit_price) < 0)) {
      return res.status(400).send({ message: 'Unit price must be a positive number' });
    }

    // Only change the fields that were sent. Old receipts keep their own copy of the name and price.
    await work.update({
      ...(work_name !== undefined && { work_name }),
      ...(unit_price !== undefined && { unit_price })
    });

    res.status(200).json(work);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).send({ message: 'A work with this name already exists' });
    }
    console.log(error);
    res.status(500).send({ message: `An error occurred while updating the work ${error}` });
  }
};

const deleteWork = async (req, res) => {
  try {
    const work = await Work.findOne({ where: { work_id: req.params.id, user_id: req.user_id } });

    if (!work) {
      return res.status(404).send({ message: 'Work not found' });
    }

    // Safe for old receipts: their lines keep the saved name and price (work_id becomes null)
    await work.destroy();
    res.status(200).send({ message: 'Work deleted successfully' });
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: `An error occurred while deleting the work ${error}` });
  }
};

export const workController = {
  createWork,
  getWorks,
  getOneWork,
  updateWork,
  deleteWork
};
