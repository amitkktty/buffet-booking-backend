import express from 'express';
import {
  getSecretsByBranchUUID,
  createBranchSecret,
  updateBranchSecret,
  deleteBranchEntry
} from '../controllers/branchSecretController.js';
// import { isAdmin } from '../middleware/auth.js'; 
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from '../middleware/authorize.js';


const router = express.Router();

// GET a branch's secret info (protected)
router.get('/:branchUUID', authenticate, authorize(['admin']), getSecretsByBranchUUID);

// POST a new secret (protected)
router.post('/',authenticate, authorize(['admin']), createBranchSecret);

// PUT update secret (protected)
router.put('/:branchUUID',authenticate, authorize(['admin']), updateBranchSecret);

router.delete('/:branchUUID', authenticate, authorize(['admin']), deleteBranchEntry);

export default router;
