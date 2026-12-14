const express = require('express');
const router = express.Router();
const {
  createDailyPlan,
  getDailyPlans,
  getDailyPlanById,
  updateDailyPlan,
  updateDailyPlanItemStatus,
  deleteDailyPlan
} = require('../controllers/dailyPlanController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.get('/', getDailyPlans);
router.get('/:id', getDailyPlanById);
router.post('/', createDailyPlan);
router.put('/:id', authorize('superior', 'teamlead', 'superadmin'), updateDailyPlan);
router.patch('/:id/item-status', updateDailyPlanItemStatus);
router.delete('/:id', authorize('superior', 'teamlead', 'superadmin'), deleteDailyPlan);

module.exports = router;
