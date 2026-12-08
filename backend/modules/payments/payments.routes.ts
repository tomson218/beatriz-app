import express from 'express';
import { createCheckoutSession } from './payments.controller.ts';
import { protect } from '../../shared/middleware/authMiddleware.ts';

const router = express.Router({ caseSensitive: true, strict: true });

router
	.route('/')

	.post(protect, createCheckoutSession);

export default router;
