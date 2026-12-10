import express from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { requireAdmin, readScope } from '../middlewares/roles.js';
import { outcomeController } from '../controllers/outcome.controller.js';

const router = express.Router();

// POST /createOutcome - Create a new outcome
router.post('/createOutcome', verifyToken, requireAdmin, outcomeController.createOutcome);

// GET /getOutcomes - Get all outcomes
router.get('/getOutcomes', verifyToken, readScope, outcomeController.getOutcomes);

// GET /getOneOutcome/:id - Get one outcome
router.get('/getOneOutcome/:id', verifyToken, readScope, outcomeController.getOneOutcome);

// PUT /updateOutcome/:id - Update an outcome
router.put('/updateOutcome/:id', verifyToken, requireAdmin, outcomeController.updateOutcome);

// DELETE /deleteOutcome/:id - Delete an outcome
router.delete('/deleteOutcome/:id', verifyToken, requireAdmin, outcomeController.deleteOutcome);

export default router;
