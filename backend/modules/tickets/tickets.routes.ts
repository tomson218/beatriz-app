import express from 'express';
import { protect, restrictTo } from '../../shared/middleware/authMiddleware.ts';
import { getAllTickets } from './tickets.controller.ts';

const router = express.Router({ caseSensitive: true, strict: true });

router.get('/', protect, restrictTo('admin', 'worker'), getAllTickets);

export default router;
