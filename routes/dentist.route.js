import express from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { requireAdmin, readScope } from '../middlewares/roles.js';
import { dentistController } from '../controllers/dentist.controller.js';

const router = express.Router();

// POST /createDentist - Create a new dentist
router.post('/createDentist', verifyToken, requireAdmin, dentistController.createDentist);

// GET /getAllDentists - Get all dentists
router.get('/getAllDentists', verifyToken, readScope, dentistController.getAllDentists);

// GET /getOneDentist/:id - Get one dentist
router.get('/getOneDentist/:id', verifyToken, readScope, dentistController.getOneDentist);

// PUT /updateDentist/:id - Update a dentist
router.put('/updateDentist/:id', verifyToken, requireAdmin, dentistController.updateDentist);

// DELETE /deleteDentist/:id - Delete a dentist
router.delete('/deleteDentist/:id', verifyToken, requireAdmin, dentistController.deleteDentist);

export default router;
