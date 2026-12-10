import express from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { requireAdmin, readScope } from '../middlewares/roles.js';
import { workController } from '../controllers/works.controller.js';

const router = express.Router();

// POST /createWork - Create a new work
router.post('/createWork', verifyToken, requireAdmin, workController.createWork);

// GET /getWorks - Get all works
router.get('/getWorks', verifyToken, readScope, workController.getWorks);

// GET /getOneWork/:id - Get one work
router.get('/getOneWork/:id', verifyToken, readScope, workController.getOneWork);

// PUT /updateWork/:id - Update a work
router.put('/updateWork/:id', verifyToken, requireAdmin, workController.updateWork);

// DELETE /deleteWork/:id - Delete a work
router.delete('/deleteWork/:id', verifyToken, requireAdmin, workController.deleteWork);

export default router;
