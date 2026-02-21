const { fixToolUseIds } = require('./fixToolUseIds');

// Minimal helper to build a tool_use block.
function toolUse(id, name = 'my_tool') {
  return { type: 'tool_use', id, name, input: {} };
}

// Minimal helper to build a tool_result block.
function toolResult(tool_use_id, content = 'ok') {
  return { type: 'tool_result', tool_use_id, content };
}

// ---------------------------------------------------------------------------

test('passes through messages that already have unique ids', () => {
  const messages = [
    { role: 'assistant', content: [toolUse('toolu_aaa')] },
    { role: 'user',      content: [toolResult('toolu_aaa')] },
    { role: 'assistant', content: [toolUse('toolu_bbb')] },
    { role: 'user',      content: [toolResult('toolu_bbb')] },
  ];

  const fixed = fixToolUseIds(messages);

  expect(fixed[0].content[0].id).toBe('toolu_aaa');
  expect(fixed[1].content[0].tool_use_id).toBe('toolu_aaa');
  expect(fixed[2].content[0].id).toBe('toolu_bbb');
  expect(fixed[3].content[0].tool_use_id).toBe('toolu_bbb');
});

test('remaps a duplicate tool_use id and updates the paired tool_result', () => {
  const messages = [
    { role: 'assistant', content: [toolUse('toolu_DUPE')] },
    { role: 'user',      content: [toolResult('toolu_DUPE')] },
    // Second occurrence of the same id (the problematic case).
    { role: 'assistant', content: [toolUse('toolu_DUPE')] },
    { role: 'user',      content: [toolResult('toolu_DUPE')] },
  ];

  const fixed = fixToolUseIds(messages);

  const firstId  = fixed[0].content[0].id;
  const secondId = fixed[2].content[0].id;

  // Both tool_use ids must now be unique.
  expect(firstId).not.toBe(secondId);

  // Each tool_result must still reference its own tool_use.
  expect(fixed[1].content[0].tool_use_id).toBe(firstId);
  expect(fixed[3].content[0].tool_use_id).toBe(secondId);
});

test('handles a message with a plain-string content without throwing', () => {
  const messages = [
    { role: 'user', content: 'hello' },
    { role: 'assistant', content: [toolUse('toolu_001')] },
  ];

  expect(() => fixToolUseIds(messages)).not.toThrow();
});

test('does not mutate the original messages array', () => {
  const messages = [
    { role: 'assistant', content: [toolUse('toolu_DUPE')] },
    { role: 'assistant', content: [toolUse('toolu_DUPE')] },
  ];
  const snapshot = JSON.stringify(messages);

  fixToolUseIds(messages);

  expect(JSON.stringify(messages)).toBe(snapshot);
});

test('handles multiple tools per message turn', () => {
  const messages = [
    {
      role: 'assistant',
      content: [toolUse('toolu_A'), toolUse('toolu_B'), toolUse('toolu_A')],
    },
    {
      role: 'user',
      content: [
        toolResult('toolu_A'),
        toolResult('toolu_B'),
        toolResult('toolu_A'),
      ],
    },
  ];

  const fixed = fixToolUseIds(messages);
  const assistantIds = fixed[0].content.map((b) => b.id);

  // All three tool_use ids must be distinct.
  expect(new Set(assistantIds).size).toBe(3);

  // tool_result ids must follow the same remapping.
  const resultIds = fixed[1].content.map((b) => b.tool_use_id);
  expect(resultIds[0]).toBe(assistantIds[0]);
  expect(resultIds[1]).toBe(assistantIds[1]);
  expect(resultIds[2]).toBe(assistantIds[2]);
});
