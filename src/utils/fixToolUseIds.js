/**
 * fixToolUseIds
 *
 * Sanitizes a Claude API `messages` array so that every tool_use block has a
 * unique `id`.  When conversation history is rebuilt, retried, or copied the
 * same tool_use id can appear more than once, producing:
 *
 *   400 { "message": "messages.N.content.M: tool_use ids must be unique" }
 *
 * The function:
 *  1. Walks every message content block in order.
 *  2. For each `tool_use` block whose id has already been seen, generates a
 *     fresh unique id and records the old-id → [assigned ids] mapping.
 *  3. For each `tool_result` block, consumes the next available assignment for
 *     its `tool_use_id` so that each result is kept in sync with its paired
 *     tool_use.
 *
 * The original array is not mutated – a deep clone is returned.
 *
 * @param {Array} messages  The messages array you would pass to the API.
 * @returns {Array}         A new messages array with all tool_use ids unique.
 */
function fixToolUseIds(messages) {
  // Deep-clone so the caller's data is not mutated.
  const msgs = JSON.parse(JSON.stringify(messages));

  const seenIds = new Set();

  // assignments[originalId] = ordered list of ids actually used for each
  // occurrence of that original id.
  // e.g. { 'toolu_A': ['toolu_A', 'toolu_XYZ…'] }
  const assignments = {};

  // --- Pass 1: assign unique ids to every tool_use block in order ---
  for (const msg of msgs) {
    const content = normaliseContent(msg.content);
    for (const block of content) {
      if (block.type !== 'tool_use') continue;

      const originalId = block.id;
      if (!assignments[originalId]) assignments[originalId] = [];

      if (seenIds.has(block.id)) {
        // Duplicate – generate a fresh id that is also not already in use.
        let newId;
        do { newId = generateId(); } while (seenIds.has(newId));

        assignments[originalId].push(newId);
        block.id = newId;
        seenIds.add(newId);
      } else {
        // First occurrence – keep the id as-is.
        assignments[originalId].push(originalId);
        seenIds.add(originalId);
      }
    }
  }

  // --- Pass 2: update tool_result blocks using the same order ---
  // usageCounts tracks how many tool_results we have processed for each
  // original id so we can consume assignments[id][0], [1], [2], … in order.
  const usageCounts = {};

  for (const msg of msgs) {
    const content = normaliseContent(msg.content);
    for (const block of content) {
      if (block.type !== 'tool_result') continue;

      const originalId = block.tool_use_id;
      const assigned = assignments[originalId];
      if (!assigned) continue; // tool_use was never seen – leave as-is

      if (!usageCounts[originalId]) usageCounts[originalId] = 0;
      const idx = usageCounts[originalId]++;

      if (idx < assigned.length) {
        block.tool_use_id = assigned[idx];
      }
    }
  }

  return msgs;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Content can be a plain string or an array of blocks.
 * Return a (possibly empty) array of block objects to iterate over.
 */
function normaliseContent(content) {
  if (!content) return [];
  if (typeof content === 'string') return [];
  if (Array.isArray(content)) return content;
  return [];
}

/**
 * Generate a unique tool_use id in the same format Claude uses:
 *   "toolu_" followed by 24 random alphanumeric characters.
 */
function generateId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let id = 'toolu_';
  for (let i = 0; i < 24; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

module.exports = { fixToolUseIds };
