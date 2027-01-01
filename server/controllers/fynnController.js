const asyncHandler = require('../middleware/asyncHandler');
const fynnService = require('../services/fynnService');
const fynnOrchestrator = require('../services/ai/FynnOrchestrator');
const smartInsightsService = require('../services/smartInsightsService');
const FynnConversation = require('../models/FynnConversation');
const FynnSession = require('../models/FynnSession');
const FynnState = require('../models/FynnState');

/**
 * Fynn Companion Controller (Phase 3)
 * Handles HTTP request mapping for all /api/fynn/ endpoints.
 */

// @desc    Get monthly financial summary
// @route   GET /api/fynn/summary
// @access  Private
const getFynnSummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const income = await smartInsightsService.getMonthlyIncome(userId);
  const expenses = await smartInsightsService.getMonthlySpending(userId);
  const savings = await smartInsightsService.getSavings(userId);
  const topCategory = await smartInsightsService.getTopCategory(userId);

  res.json({
    income,
    expenses,
    savings,
    topCategory,
  });
});

// @desc    Get monthly & weekly spending aggregates
// @route   GET /api/fynn/spending
// @access  Private
const getFynnSpending = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const weekly = await smartInsightsService.getWeeklySpending(userId);
  const monthly = await smartInsightsService.getMonthlySpending(userId);

  res.json({
    weekly,
    monthly,
  });
});

// @desc    Get breakdown of spending by category
// @route   GET /api/fynn/categories
// @access  Private
const getFynnCategories = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const categories = await smartInsightsService.getCategorySpending(userId);
  res.json(categories);
});

// @desc    Get tracking streak info
// @route   GET /api/fynn/streak
// @access  Private
const getFynnStreak = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const streak = await smartInsightsService.getCurrentStreak(userId);
  res.json(streak);
});

// @desc    Get reflection summary (mood counts)
// @route   GET /api/fynn/reflections
// @access  Private
const getFynnReflections = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const reflections = await smartInsightsService.getReflectionSummary(userId);
  res.json(reflections);
});

// @desc    Get proactive smart insights
// @route   GET /api/fynn/insights
// @access  Private
const getFynnInsights = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const insights = await smartInsightsService.generateDynamicInsights(userId);
  res.json(insights);
});

// Session Resolution Helper
const resolveSession = async (userId, sessionId) => {
  let fynnState = await FynnState.findOne({ userId });
  if (!fynnState) {
    fynnState = await FynnState.create({ userId });
  }

  // 1. If sessionId is explicitly provided
  if (sessionId) {
    const session = await FynnSession.findOne({ _id: sessionId, userId });
    if (session) {
      if (fynnState.lastActiveSessionId?.toString() !== sessionId.toString()) {
        fynnState.lastActiveSessionId = sessionId;
        await fynnState.save();
      }
      return session;
    }
  }

  // 2. If no sessionId, check lastActiveSessionId (but only if it belongs to today)
  if (fynnState.lastActiveSessionId) {
    const session = await FynnSession.findOne({ _id: fynnState.lastActiveSessionId, userId });
    if (session) {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const sessionDate = new Date(session.updatedAt || session.createdAt);
      if (sessionDate >= startOfToday) {
        return session;
      }
    }
    // If last session doesn't exist or is from a previous day, clear it
    fynnState.lastActiveSessionId = undefined;
    await fynnState.save();
  }

  // 3. Fallback: Check if there's any active session created/updated today
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  let todaySession = await FynnSession.findOne({
    userId,
    updatedAt: { $gte: startOfToday, $lte: endOfToday }
  });

  if (todaySession) {
    fynnState.lastActiveSessionId = todaySession._id;
    await fynnState.save();
    return todaySession;
  }

  // 4. Otherwise, auto-create today's default daily session
  const dateStr = startOfToday.toISOString().split('T')[0];
  todaySession = await FynnSession.create({
    userId,
    title: `Daily Chat - ${dateStr}`,
    isDefault: true,
    dateStr
  });

  fynnState.lastActiveSessionId = todaySession._id;
  await fynnState.save();
  return todaySession;
};

// @desc    Get all user conversation sessions
// @route   GET /api/fynn/sessions
// @access  Private
const getFynnSessions = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Retrieve current active session to avoid deleting it while the user is viewing it
  const fynnState = await FynnState.findOne({ userId });
  const activeSessionId = fynnState?.lastActiveSessionId;

  const sessions = await FynnSession.find({ userId }).sort({ updatedAt: -1 }).lean();

  const populated = [];

  for (const s of sessions) {
    const count = await FynnConversation.countDocuments({ userId, sessionId: s._id });

    if (count === 0 && (!activeSessionId || activeSessionId.toString() !== s._id.toString())) {
      // Delete empty, inactive session from the database
      await FynnSession.deleteOne({ _id: s._id });
      continue;
    }

    const lastMsg = await FynnConversation.findOne({ userId, sessionId: s._id })
      .sort({ createdAt: -1 })
      .lean();

    populated.push({
      ...s,
      lastMessage: lastMsg ? lastMsg.response || lastMsg.message : '',
      messageCount: count,
    });
  }

  res.json(populated);
});

// @desc    Create a new manual conversation session
// @route   POST /api/fynn/sessions
// @access  Private
const createFynnSession = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const session = await FynnSession.create({
    userId,
    title: 'New Conversation'
  });

  // Set as last active session
  await FynnState.findOneAndUpdate(
    { userId },
    { lastActiveSessionId: session._id },
    { upsert: true }
  );

  res.status(201).json({
    ...session.toObject(),
    lastMessage: '',
    messageCount: 0
  });
});

// @desc    Update a conversation session (e.g. rename)
// @route   PUT /api/fynn/sessions/:id
// @access  Private
const updateFynnSession = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;
  const { title } = req.body;

  if (!title || title.trim() === '') {
    return res.status(400).json({ message: 'Title is required' });
  }

  const session = await FynnSession.findOneAndUpdate(
    { _id: id, userId },
    { title: title.trim() },
    { new: true }
  ).lean();

  if (!session) {
    return res.status(404).json({ message: 'Session not found' });
  }

  const lastMsg = await FynnConversation.findOne({ userId, sessionId: id })
    .sort({ createdAt: -1 })
    .lean();
  const count = await FynnConversation.countDocuments({ userId, sessionId: id });

  res.json({
    ...session,
    lastMessage: lastMsg ? lastMsg.response || lastMsg.message : '',
    messageCount: count,
  });
});

// @desc    Delete a conversation session
// @route   DELETE /api/fynn/sessions/:id
// @access  Private
const deleteFynnSession = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;

  const session = await FynnSession.findOneAndDelete({ _id: id, userId });
  if (!session) {
    return res.status(404).json({ message: 'Session not found' });
  }

  // Delete all conversations in this session
  await FynnConversation.deleteMany({ userId, sessionId: id });

  // If this was the last active session, clear lastActiveSessionId in FynnState
  const fynnState = await FynnState.findOne({ userId });
  if (fynnState && fynnState.lastActiveSessionId?.toString() === id) {
    fynnState.lastActiveSessionId = undefined;
    await fynnState.save();
  }

  res.json({ message: 'Session and messages deleted successfully' });
});

// @desc    Get past chat history
// @route   GET /api/fynn/history
// @access  Private
const getFynnHistory = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { sessionId } = req.query;

  // Resolve the active session
  const activeSession = await resolveSession(userId, sessionId);

  // Fetch conversations belonging only to this session
  const history = await FynnConversation.find({ userId, sessionId: activeSession._id })
    .sort({ createdAt: 1 }) // Chronological order
    .limit(100);

  res.json({
    activeSession,
    messages: history
  });
});

// @desc    Post chat message to Fynn AI Companion
// @route   POST /api/fynn/chat
// @access  Private
const chatFynn = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { message, requestId, sessionId } = req.body;

  if (!message || message.trim() === '') {
    return res.status(400).json({ message: 'Message text is required' });
  }

  // Resolve the active session
  const activeSession = await resolveSession(userId, sessionId);

  // Generate response via the single-pass orchestrator
  const result = await fynnOrchestrator.processMessage(userId, message, requestId, activeSession._id);
  
  res.json({
    ...result,
    activeSession
  });
});

// @desc    Post chat message to Fynn AI Companion with SSE streaming output
// @route   POST /api/fynn/chat/stream
// @access  Private
const chatFynnStream = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { message, requestId, sessionId } = req.body;

  if (!message || message.trim() === '') {
    return res.status(400).json({ message: 'Message text is required' });
  }

  // Set SSE Headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');

  const activeSession = await resolveSession(userId, sessionId);

  const result = await fynnOrchestrator.processStreamingMessage(
    userId,
    message,
    requestId,
    activeSession._id,
    (chunk) => {
      res.write(`data: ${JSON.stringify({ chunk, done: false })}\n\n`);
    }
  );

  res.write(`data: ${JSON.stringify({ result: { ...result, activeSession }, done: true })}\n\n`);
  res.end();
});
// @route   GET /api/fynn/review/weekly
// @access  Private
const getWeeklyReview = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const review = await fynnOrchestrator.getWeeklyReview(userId);
  res.json(review);
});

// @desc    Get monthly financial AI review
// @route   GET /api/fynn/review/monthly
// @access  Private
const getMonthlyReview = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const review = await fynnOrchestrator.getMonthlyReview(userId);
  res.json(review);
});

// @desc    Clear chat history and state
// @route   DELETE /api/fynn/history
// @access  Private
const clearFynnHistory = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  await FynnConversation.deleteMany({ userId });
  
  // Clean up FynnState
  const FynnState = require('../models/FynnState');
  await FynnState.deleteOne({ userId });

  res.json({ message: 'Conversation and state deleted successfully' });
});

// @desc    Check if a specific requestId has already been successfully processed
// @route   GET /api/fynn/idempotency/:requestId
// @access  Private
const checkIdempotency = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { requestId } = req.params;

  const FynnIdempotency = require('../models/FynnIdempotency');
  const cached = await FynnIdempotency.findOne({ userId, requestId });

  if (cached && cached.status === 'completed') {
    return res.json({
      completed: true,
      response: cached.response
    });
  }

  res.json({
    completed: false
  });
});

// @desc    Get all user memories
// @route   GET /api/fynn/memory
// @access  Private
const getFynnMemories = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const FynnMemory = require('../models/FynnMemory');
  const memories = await FynnMemory.find({ userId }).sort({ createdAt: -1 });
  res.json(memories);
});

// @desc    Update a specific memory's value
// @route   PUT /api/fynn/memory/:id
// @access  Private
const updateFynnMemory = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;
  const { value } = req.body;

  if (!value || value.trim() === '') {
    return res.status(400).json({ message: 'Value is required' });
  }

  const FynnMemory = require('../models/FynnMemory');
  const memory = await FynnMemory.findOneAndUpdate(
    { _id: id, userId },
    { value: value.trim() },
    { new: true }
  );

  if (!memory) {
    return res.status(404).json({ message: 'Memory not found' });
  }

  res.json(memory);
});

// @desc    Delete a specific memory
// @route   DELETE /api/fynn/memory/:id
// @access  Private
const deleteFynnMemory = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id } = req.params;

  const FynnMemory = require('../models/FynnMemory');
  const memory = await FynnMemory.findOneAndDelete({ _id: id, userId });

  if (!memory) {
    return res.status(404).json({ message: 'Memory not found' });
  }

  res.json({ message: 'Memory deleted successfully' });
});

// @desc    Clear all memories for the user
// @route   DELETE /api/fynn/memory
// @access  Private
const clearFynnMemories = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const FynnMemory = require('../models/FynnMemory');
  await FynnMemory.deleteMany({ userId });
  res.json({ message: 'All memories deleted successfully' });
});

module.exports = {
  getFynnSummary,
  getFynnSpending,
  getFynnCategories,
  getFynnStreak,
  getFynnReflections,
  getFynnInsights,
  getFynnHistory,
  chatFynn,
  chatFynnStream,
  getWeeklyReview,
  getMonthlyReview,
  clearFynnHistory,
  checkIdempotency,
  getFynnMemories,
  updateFynnMemory,
  deleteFynnMemory,
  clearFynnMemories,
  getFynnSessions,
  createFynnSession,
  updateFynnSession,
  deleteFynnSession,
};
