/**
 * Natural Speech Formatter for Fynn TTS
 * Converts AI text and transaction responses into calm, human-friendly natural speech.
 */

// Common robotic patterns to replace with short confirmations
const CONFIRMATION_REPLACEMENTS = [
  {
    pattern: /I have successfully added your expense of ₹?\s*(\d+(?:\.\d{1,2})?)\s*(?:rupees)?\s*(?:for|under|in)?\s*([a-zA-Z]+)?/i,
    replacement: (_, amount, cat) => (cat ? `Added ${amount} rupees for ${cat}.` : `Added ${amount} rupees.`),
  },
  {
    pattern: /I have successfully added your income of ₹?\s*(\d+(?:\.\d{1,2})?)\s*(?:rupees)?/i,
    replacement: (_, amount) => `Income of ${amount} rupees added.`,
  },
  {
    pattern: /successfully (?:added|logged|created) (?:your )?(expense|income|transaction)/i,
    replacement: 'Transaction added.',
  },
  {
    pattern: /transaction has been categorized.*/i,
    replacement: 'Transaction added.',
  },
  {
    pattern: /your request has been processed.*/i,
    replacement: 'Done.',
  },
];

export const formatTextForSpeech = (rawText) => {
  if (!rawText || typeof rawText !== 'string') return '';

  let text = rawText.trim();

  // 1. Apply short confirmation replacements for robotic phrases
  for (const { pattern, replacement } of CONFIRMATION_REPLACEMENTS) {
    if (pattern.test(text)) {
      if (typeof replacement === 'function') {
        text = text.replace(pattern, replacement);
      } else {
        text = replacement;
      }
      break;
    }
  }

  // 2. Remove markdown syntax
  text = text.replace(/[*#_~`>-]/g, ' ');

  // 3. Remove emojis
  text = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F6D0}-\u{1F6FF}]/gu, '');

  // 4a. Remove commas inside formatted numbers so TTS engine reads full numbers (e.g., 17,233 -> 17233, 4,020 -> 4020)
  text = text.replace(/(\d{1,3}(?:,\d{3})+)/g, (match) => match.replace(/,/g, ''));
  text = text.replace(/(\d+),(?=\d{2}(?:,|$|\s))/g, '$1');

  // 4b. Natural currency conversion: handle suffix currency words (4020rs, 17233rs, 500 rs -> 4020 rupees)
  text = text.replace(/(\d+(?:\.\d{1,2})?)\s*(?:rs\.?|inr|rupees)\b/gi, '$1 rupees');

  // 4c. Natural currency conversion: handle prefix currency symbols (₹4020, Rs 17233 -> 4020 rupees)
  text = text.replace(/(?:₹|INR|Rs\.?)\s*(\d+(?:\.\d{1,2})?)/gi, '$1 rupees');
  text = text.replace(/\$\s*(\d+(?:\.\d{1,2})?)/g, '$1 dollars');

  // 4d. Cleanup duplicate currency words
  text = text.replace(/\brupees\s+rupees\b/gi, 'rupees');

  // 5. Clean up extra line breaks & whitespace into natural pauses
  text = text.replace(/[\r\n]+/g, '. ');
  text = text.replace(/\s+/g, ' ').trim();

  // 6. Long AI Replies: If longer than 2-3 sentences (~130 chars), extract first 1-2 sentences for ~12 sec audio
  const sentences = text.split(/(?<=[.!?])\s+/);
  if (sentences.length > 2 || text.length > 130) {
    let summary = sentences.slice(0, 2).join(' ');
    if (summary.length > 140) {
      summary = sentences[0];
    }
    text = summary;
  }

  // Ensure trailing punctuation for natural pause at end
  if (text && !/[.!?]$/.test(text)) {
    text += '.';
  }

  return text;
};

export default formatTextForSpeech;
