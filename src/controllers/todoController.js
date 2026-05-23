const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// GET /api/todos
// Query opsional: ?status=pending | ?status=completed
const getAllTodos = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;

    // Bangun filter berdasarkan query param
    const filter = { userId };

    if (status === 'completed') filter.isCompleted = true;
    if (status === 'pending') filter.isCompleted = false;

    const todos = await prisma.todo.findMany({
      where: filter,
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json({ todos });
  } catch (error) {
    next(error);
  }
};

// GET /api/todos/:id
const getTodoById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const todoId = parseInt(req.params.id);

    const todo = await prisma.todo.findFirst({
      where: { id: todoId, userId }
    });

    if (!todo) {
      return res.status(404).json({ error: 'Todo tidak ditemukan' });
    }

    res.status(200).json({ todo });
  } catch (error) {
    next(error);
  }
};

// POST /api/todos
const createTodo = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title wajib diisi' });
    }

    const todo = await prisma.todo.create({
      data: { title, description: description || null, userId }
    });

    res.status(201).json({ message: 'Todo berhasil dibuat', todo });
  } catch (error) {
    next(error);
  }
};

// PUT /api/todos/:id
const updateTodo = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const todoId = parseInt(req.params.id);
    const { title, description, isCompleted } = req.body;

    // Pastikan todo milik user yang login
    const existing = await prisma.todo.findFirst({
      where: { id: todoId, userId }
    });

    if (!existing) {
      return res.status(404).json({ error: 'Todo tidak ditemukan' });
    }

    // Hanya update field yang dikirim
    const todo = await prisma.todo.update({
      where: { id: todoId },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(isCompleted !== undefined && { isCompleted })
      }
    });

    res.status(200).json({ message: 'Todo berhasil diupdate', todo });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/todos/:id
const deleteTodo = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const todoId = parseInt(req.params.id);

    const existing = await prisma.todo.findFirst({
      where: { id: todoId, userId }
    });

    if (!existing) {
      return res.status(404).json({ error: 'Todo tidak ditemukan' });
    }

    await prisma.todo.delete({ where: { id: todoId } });

    res.status(200).json({ message: 'Todo berhasil dihapus' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllTodos, getTodoById, createTodo, updateTodo, deleteTodo };
