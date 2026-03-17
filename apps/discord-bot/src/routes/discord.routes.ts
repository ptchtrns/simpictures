import { Router } from 'express';
import { apiKeyMiddleware } from '../middleware/api-key.middleware';
import { postFeed } from '../controllers/feed.controller';
import { postLog } from '../controllers/logs.controller';
import {
  postQueue,
  patchQueue,
  deleteQueue,
} from '../controllers/queue.controller';

const router = Router();

router.use(apiKeyMiddleware);

router.post('/feed', postFeed);
router.post('/log', postLog);
router.post('/queue', postQueue);
router.patch('/queue', patchQueue);
router.delete('/queue', deleteQueue);

export default router;
