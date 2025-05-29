import express from 'express';
import {
  getSecretsByBranchUUID,
  createBranchSecret,
  updateBranchSecret,
  deleteBranchEntry
} from '../controllers/branchSecretController.js';

import { authenticate } from "../middleware/authenticate.js";
import { authorize } from '../middleware/authorize.js';

const router = express.Router();

// ✅ Static or root-level routes FIRST
router.post('/', authenticate, authorize(['admin']), createBranchSecret);

// ✅ Dynamic routes LAST
router.get('/:branchUUID', authenticate, authorize(['admin']), getSecretsByBranchUUID);
router.put('/:branchUUID', authenticate, authorize(['admin']), updateBranchSecret);
router.delete('/:branchUUID', authenticate, authorize(['admin']), deleteBranchEntry);

export default router;
