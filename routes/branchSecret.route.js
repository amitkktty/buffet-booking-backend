import express from 'express';
import {
  getSecretsByBranchUUID,
  createBranchSecret,
  updateBranchSecret,
  deleteBranchEntry
} from '../controllers/branchSecretController.js';
// import { isAdmin } from '../middleware/auth.js'; 
import { authenticate } from "../middleware/authenticate.js";


const router = express.Router();

// GET a branch's secret info (protected)
router.get('/:branchUUID', authenticate, getSecretsByBranchUUID);

// POST a new secret (protected)
router.post('/',authenticate, createBranchSecret);

// PUT update secret (protected)
router.put('/:branchUUID',authenticate, updateBranchSecret);

router.delete('/:branchUUID', authenticate, deleteBranchEntry);

export default router;
