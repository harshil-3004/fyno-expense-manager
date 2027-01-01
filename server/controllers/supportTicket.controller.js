const SupportTicket = require('../models/SupportTicket');

// Helper to generate unique ticket ID (e.g. FY-382910)
const generateTicketId = () => {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `FY-${num}`;
};

// Create a new support ticket
exports.createTicket = async (req, res) => {
  try {
    const { category, subject, description } = req.body;

    if (!subject || !description) {
      return res.status(400).json({ error: 'Subject and description are required' });
    }

    let ticketId = generateTicketId();
    let isDuplicate = await SupportTicket.findOne({ ticketId });
    while (isDuplicate) {
      ticketId = generateTicketId();
      isDuplicate = await SupportTicket.findOne({ ticketId });
    }

    const userName = req.user.name || req.user.email || 'Fyno User';
    const userEmail = req.user.email || '';

    const newTicket = new SupportTicket({
      ticketId,
      userId: req.user._id,
      userName,
      userEmail,
      category: category || 'General Feedback',
      subject,
      description,
      status: 'Open',
      priority: 'Medium',
      messages: [
        {
          sender: 'user',
          senderName: userName,
          message: description,
          createdAt: new Date(),
        },
      ],
    });

    await newTicket.save();

    res.status(201).json({
      message: 'Support ticket submitted successfully',
      ticket: newTicket,
    });
  } catch (err) {
    console.error('Error creating support ticket:', err);
    res.status(500).json({ error: 'Server error creating support ticket' });
  }
};

// Get all support tickets submitted by current user
exports.getUserTickets = async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id })
      .select('-internalNotes')
      .sort({ updatedAt: -1 });

    res.json({ tickets });
  } catch (err) {
    console.error('Error fetching user support tickets:', err);
    res.status(500).json({ error: 'Server error fetching tickets' });
  }
};

// Get single support ticket details
exports.getTicketDetails = async (req, res) => {
  try {
    const ticket = await SupportTicket.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).select('-internalNotes');

    if (!ticket) {
      return res.status(404).json({ error: 'Support ticket not found' });
    }

    res.json({ ticket });
  } catch (err) {
    console.error('Error fetching ticket details:', err);
    res.status(500).json({ error: 'Server error fetching ticket details' });
  }
};

// User reply to support ticket
exports.replyToTicket = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Reply message cannot be empty' });
    }

    const ticket = await SupportTicket.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Support ticket not found' });
    }

    if (ticket.status === 'Closed') {
      return res.status(400).json({ error: 'This support request has been closed' });
    }

    const userName = req.user.name || req.user.email || 'User';

    ticket.messages.push({
      sender: 'user',
      senderName: userName,
      message: message.trim(),
      createdAt: new Date(),
    });

    ticket.status = 'Waiting for Admin';
    await ticket.save();

    const sanitizedTicket = ticket.toObject();
    delete sanitizedTicket.internalNotes;

    res.json({
      message: 'Reply sent successfully',
      ticket: sanitizedTicket,
    });
  } catch (err) {
    console.error('Error replying to support ticket:', err);
    res.status(500).json({ error: 'Server error posting reply' });
  }
};
