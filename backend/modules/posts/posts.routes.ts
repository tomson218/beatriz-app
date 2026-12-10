import express from 'express';
import { getAllForumPosts } from './posts.controller.ts';
import { protect } from '../../shared/middleware/authMiddleware.ts';

const router = express.Router({ caseSensitive: true, strict: true });

router.get('/', protect, getAllForumPosts);

export default router;
