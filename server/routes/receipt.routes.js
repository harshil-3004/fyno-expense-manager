const router = require('express').Router();
const { scanReceipt } = require('../controllers/receipt.controller');
const { protect } = require('../middleware/auth');

// All receipt scanning operations require authentication
router.use(protect);

router.post('/scan', scanReceipt);

module.exports = router;
