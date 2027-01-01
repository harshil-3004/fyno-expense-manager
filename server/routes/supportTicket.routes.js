const express = require('express');
const router = express.Router();
const supportController = require('../controllers/supportTicket.controller');
const { protect: auth } = require('../middleware/auth');

router.post('/', auth, supportController.createTicket);
router.post('/tickets', auth, supportController.createTicket);

router.get('/', auth, supportController.getUserTickets);
router.get('/tickets', auth, supportController.getUserTickets);

router.get('/:id', auth, supportController.getTicketDetails);
router.get('/tickets/:id', auth, supportController.getTicketDetails);

router.post('/:id/reply', auth, supportController.replyToTicket);
router.post('/tickets/:id/reply', auth, supportController.replyToTicket);

module.exports = router;
