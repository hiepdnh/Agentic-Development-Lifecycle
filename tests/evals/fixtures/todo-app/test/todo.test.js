'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { addTodo, listTodos, reset } = require('../src/todo');

test.beforeEach(() => reset());

test('addTodo adds a trimmed todo', () => {
  const t = addTodo('  buy milk ');
  assert.strictEqual(t.title, 'buy milk');
  assert.strictEqual(listTodos().length, 1);
});

test('addTodo rejects empty title', () => {
  assert.throws(() => addTodo('  '), /title is required/);
});
