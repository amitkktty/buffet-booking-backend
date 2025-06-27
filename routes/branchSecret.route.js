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

//Static or root-level routes FIRST
router.post('/', authenticate, authorize(['admin','branch']), createBranchSecret);

//  Dynamic routes LAST
router.get('/:branchUUID', authenticate, authorize(['admin','branch']), getSecretsByBranchUUID);
router.put('/:branchUUID', authenticate, authorize(['admin','branch']), updateBranchSecret);
router.delete('/:branchUUID', authenticate, authorize(['admin']), deleteBranchEntry);

export default router;
