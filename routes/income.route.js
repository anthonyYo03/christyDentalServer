import express from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { requireAdmin, readScope } from '../middlewares/roles.js';
import { incomeController } from '../controllers/income.controller.js';

const router = express.Router();

// POST /createIncome - Create a new income
router.post('/createIncome', verifyToken, requireAdmin, incomeController.createIncome);

// GET /getIncomes - Get all incomes
router.get('/getIncomes', verifyToken, readScope, incomeController.getIncomes);

// GET /getOneIncome/:id - Get one income
router.get('/getOneIncome/:id', verifyToken, readScope, incomeController.getOneIncome);

// PUT /updateIncome/:id - Update an income
router.put('/updateIncome/:id', verifyToken, requireAdmin, incomeController.updateIncome);

// DELETE /deleteIncome/:id - Delete an income
router.delete('/deleteIncome/:id', verifyToken, requireAdmin, incomeController.deleteIncome);

export default router;
