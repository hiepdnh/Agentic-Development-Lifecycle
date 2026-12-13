'use strict';

const todos = [];
let nextId = 1;

function addTodo(title) {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('title is required');
  }
  const todo = { id: nextId++, title: title.trim() };
  todos.push(todo);
  return todo;
}

function listTodos() {
  return todos.map((t) => ({ ...t }));
}

function reset() {
  todos.length = 0;
  nextId = 1;
}

module.exports = { addTodo, listTodos, reset };
