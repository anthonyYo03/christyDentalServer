import express from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { requireAdmin } from '../middlewares/roles.js';
import { shareController } from '../controllers/share.controller.js';

const router = express.Router();

// GET /getShares - Get every split (admin and observer)
router.get('/getShares', verifyToken, shareController.getShares);

// POST /createShare - Add a new split from a month onwards (admin only)
router.post('/createShare', verifyToken, requireAdmin, shareController.createShare);

// DELETE /deleteShare/:id - Delete a split that has not started yet (admin only)
router.delete('/deleteShare/:id', verifyToken, requireAdmin, shareController.deleteShare);

export default router;
