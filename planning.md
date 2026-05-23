# 📋 Project Planning — Simple Todo API
> REST API To-Do List | Node.js + Express + Prisma + MySQL + JWT Auth

---

## 🧭 Daftar Isi

1. [Overview Project](#overview-project)
2. [Tech Stack](#tech-stack)
3. [Struktur Folder](#struktur-folder)
4. [Fase Pengerjaan](#fase-pengerjaan)
5. [Database Schema & Tabel](#database-schema--tabel)
6. [API Endpoint Documentation](#api-endpoint-documentation)
7. [Checklist Progres](#checklist-progres)

---

## Overview Project

Simple Todo API adalah proyek REST API backend untuk manajemen tugas (to-do list) per pengguna. Setiap pengguna harus login terlebih dahulu untuk mengakses todo miliknya. Project ini bertujuan untuk me-refresh konsep fundamental Express.js: routing, middleware, autentikasi JWT, ORM Prisma, dan struktur project yang rapi.

**Tujuan Pembelajaran:**
- Membangun REST API dari nol dengan Express
- Implementasi JWT Authentication (register, login, protected route)
- Menggunakan Prisma ORM untuk operasi database MySQL
- Memahami struktur MVC sederhana (Controller + Routes)
- Menulis middleware autentikasi dan error handler global

---

## Tech Stack

| Layer | Teknologi | Versi |
|---|---|---|
| Runtime | Node.js | ^20.x |
| Framework | Express | ^4.x |
| ORM | Prisma | ^5.x |
| Database | MySQL | ^8.x |
| Auth | JWT (jsonwebtoken) | — |
| Password Hash | bcryptjs | — |
| Environment | dotenv | — |
| CORS | cors | — |
| Dev Tool | nodemon | — |

---

## Struktur Folder

```
todo-api/
├── src/
│   ├── controllers/
│   │   ├── authController.js       # Logic register & login
│   │   └── todoController.js       # Logic CRUD todo
│   ├── middleware/
│   │   ├── authMiddleware.js        # Verifikasi JWT token
│   │   └── errorHandler.js         # Global error handler
│   ├── routes/
│   │   ├── authRoutes.js           # Route /api/auth
│   │   └── todoRoutes.js           # Route /api/todos
│   └── app.js                      # Entry point Express
├── prisma/
│   ├── schema.prisma               # Definisi model database
│   └── migrations/                 # Auto-generated oleh Prisma
├── .env                            # Environment variables
├── .gitignore
└── package.json
```

---

## Fase Pengerjaan

---

### 🔵 FASE 1 — Setup Project
> Estimasi: 30 menit

**1.1 Inisialisasi project**
```bash
mkdir todo-api
cd todo-api
npm init -y
```

**1.2 Install semua dependencies**
```bash
# Dependencies utama
npm install express prisma @prisma/client jsonwebtoken bcryptjs dotenv cors

# Dev dependency
npm install -D nodemon
```

**1.3 Konfigurasi `package.json` — tambahkan scripts**
```json
{
  "scripts": {
    "dev": "nodemon src/app.js",
    "start": "node src/app.js"
  }
}
```

**1.4 Buat file `.env`**
```env
DATABASE_URL="mysql://root:password@localhost:3306/todo_db"
JWT_SECRET="rahasia_jwt_kamu_disini"
PORT=5000
```

**1.5 Buat file `.gitignore`**
```
node_modules/
.env
```

**1.6 Buat database MySQL**
```sql
CREATE DATABASE todo_db;
```

---

### 🔵 FASE 2 — Setup Prisma & Database
> Estimasi: 30 menit

**2.1 Inisialisasi Prisma**
```bash
npx prisma init
```
Perintah ini akan membuat folder `prisma/` dan file `prisma/schema.prisma`.

**2.2 Tulis schema di `prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model User {
  id        Int      @id @default(autoincrement())
  username  String   @unique
  email     String   @unique
  password  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  todos Todo[]

  @@map("users")
}

model Todo {
  id          Int      @id @default(autoincrement())
  title       String
  description String?  @db.Text
  isCompleted Boolean  @default(false)
  userId      Int
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("todos")
}
```

**2.3 Jalankan migrasi**
```bash
npx prisma migrate dev --name init
```

**2.4 Generate Prisma Client**
```bash
npx prisma generate
```

**2.5 Verifikasi tabel di Prisma Studio (opsional)**
```bash
npx prisma studio
# Buka browser ke http://localhost:5555
```

---

### 🔵 FASE 3 — Setup Express App
> Estimasi: 20 menit

**3.1 Buat `src/app.js`**

```javascript
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const todoRoutes = require('./routes/todoRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Middleware global
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/todos', todoRoutes);

// Health check
app.get('/', (req, res) => {
  res.json({ message: 'Todo API is running' });
});

// Global error handler — harus paling bawah
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
```

---

### 🔵 FASE 4 — Middleware
> Estimasi: 20 menit

**4.1 Buat `src/middleware/authMiddleware.js`**

Middleware ini dijalankan sebelum setiap route yang membutuhkan autentikasi. Tugasnya mengambil token dari header, memverifikasi JWT, dan menyimpan data user ke `req.user`.

```javascript
const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  // Ambil token dari header Authorization: Bearer <token>
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token tidak ditemukan' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, email, username }
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token tidak valid atau sudah expired' });
  }
};

module.exports = authMiddleware;
```

**4.2 Buat `src/middleware/errorHandler.js`**

Middleware ini menangkap semua error yang di-throw atau di-pass via `next(error)` dari controller manapun.

```javascript
const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({ error: message });
};

module.exports = errorHandler;
```

---

### 🔵 FASE 5 — Auth Controller & Routes
> Estimasi: 45 menit

**5.1 Buat `src/controllers/authController.js`**

```javascript
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();

// Helper: generate JWT
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    // Validasi input
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Semua field wajib diisi' });
    }

    // Cek apakah email atau username sudah ada
    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] }
    });

    if (existingUser) {
      return res.status(409).json({ error: 'Email atau username sudah digunakan' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Simpan user baru
    const user = await prisma.user.create({
      data: { username, email, password: hashedPassword }
    });

    const token = generateToken(user);

    res.status(201).json({
      message: 'Registrasi berhasil',
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan password wajib diisi' });
    }

    // Cari user berdasarkan email
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(401).json({ error: 'Email atau password salah' });
    }

    // Bandingkan password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Email atau password salah' });
    }

    const token = generateToken(user);

    res.status(200).json({
      message: 'Login berhasil',
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login };
```

**5.2 Buat `src/routes/authRoutes.js`**

```javascript
const express = require('express');
const { register, login } = require('../controllers/authController');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);

module.exports = router;
```

---

### 🔵 FASE 6 — Todo Controller & Routes
> Estimasi: 1 jam

**6.1 Buat `src/controllers/todoController.js`**

```javascript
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
```

**6.2 Buat `src/routes/todoRoutes.js`**

```javascript
const express = require('express');
const {
  getAllTodos,
  getTodoById,
  createTodo,
  updateTodo,
  deleteTodo
} = require('../controllers/todoController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Semua route todo wajib melewati authMiddleware
router.use(authMiddleware);

router.get('/', getAllTodos);
router.get('/:id', getTodoById);
router.post('/', createTodo);
router.put('/:id', updateTodo);
router.delete('/:id', deleteTodo);

module.exports = router;
```

---

### 🔵 FASE 7 — Testing dengan Postman / Thunder Client
> Estimasi: 30 menit

Jalankan server:
```bash
npm run dev
```

Urutan testing yang disarankan:

**Step 1 — Register user baru**
```
POST http://localhost:5000/api/auth/register
Body: { "username": "john", "email": "john@mail.com", "password": "pass123" }
```
Salin `token` dari response.

**Step 2 — Login**
```
POST http://localhost:5000/api/auth/login
Body: { "email": "john@mail.com", "password": "pass123" }
```

**Step 3 — Buat beberapa todo**
```
POST http://localhost:5000/api/todos
Header: Authorization: Bearer <token>
Body: { "title": "Belajar Golang", "description": "Mulai dari go.dev/tour" }
```

**Step 4 — Ambil semua todo**
```
GET http://localhost:5000/api/todos
Header: Authorization: Bearer <token>
```

**Step 5 — Filter berdasarkan status**
```
GET http://localhost:5000/api/todos?status=pending
GET http://localhost:5000/api/todos?status=completed
```

**Step 6 — Update todo (tandai selesai)**
```
PUT http://localhost:5000/api/todos/1
Header: Authorization: Bearer <token>
Body: { "isCompleted": true }
```

**Step 7 — Hapus todo**
```
DELETE http://localhost:5000/api/todos/1
Header: Authorization: Bearer <token>
```

**Step 8 — Uji proteksi (tanpa token)**
```
GET http://localhost:5000/api/todos
// Harusnya response 401: Token tidak ditemukan
```

---

## Database Schema & Tabel

### Schema Prisma

```prisma
model User {
  id        Int      @id @default(autoincrement())
  username  String   @unique
  email     String   @unique
  password  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  todos Todo[]

  @@map("users")
}

model Todo {
  id          Int      @id @default(autoincrement())
  title       String
  description String?  @db.Text
  isCompleted Boolean  @default(false)
  userId      Int
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("todos")
}
```

### Tabel `users`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | INT | PK, AUTO_INCREMENT | Primary key |
| username | VARCHAR(191) | UNIQUE, NOT NULL | Nama pengguna unik |
| email | VARCHAR(191) | UNIQUE, NOT NULL | Email pengguna |
| password | VARCHAR(191) | NOT NULL | Bcrypt hash |
| createdAt | DATETIME | DEFAULT NOW() | Waktu registrasi |
| updatedAt | DATETIME | AUTO UPDATE | Waktu terakhir update |

### Tabel `todos`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | INT | PK, AUTO_INCREMENT | Primary key |
| title | VARCHAR(191) | NOT NULL | Judul todo |
| description | TEXT | NULLABLE | Deskripsi opsional |
| isCompleted | BOOLEAN | DEFAULT false | Status selesai |
| userId | INT | FK → users.id | Pemilik todo |
| createdAt | DATETIME | DEFAULT NOW() | Waktu dibuat |
| updatedAt | DATETIME | AUTO UPDATE | Waktu terakhir update |

> `onDelete: Cascade` — jika user dihapus, semua todo miliknya ikut terhapus otomatis.

---

## API Endpoint Documentation

### Base URL
```
http://localhost:5000/api
```

### Auth Header (untuk protected routes)
```
Authorization: Bearer <jwt_token>
```

---

### 🔐 Auth — `/api/auth`

#### `POST /api/auth/register`

| | |
|---|---|
| **Method** | POST |
| **Auth** | Tidak diperlukan |
| **Deskripsi** | Daftarkan pengguna baru |

**Request Body:**
```json
{
  "username": "john_doe",
  "email": "john@mail.com",
  "password": "password123"
}
```

**Response `201 Created`:**
```json
{
  "message": "Registrasi berhasil",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@mail.com"
  }
}
```

**Response `400 Bad Request`:**
```json
{ "error": "Semua field wajib diisi" }
```

**Response `409 Conflict`:**
```json
{ "error": "Email atau username sudah digunakan" }
```

---

#### `POST /api/auth/login`

| | |
|---|---|
| **Method** | POST |
| **Auth** | Tidak diperlukan |
| **Deskripsi** | Login dan dapatkan token |

**Request Body:**
```json
{
  "email": "john@mail.com",
  "password": "password123"
}
```

**Response `200 OK`:**
```json
{
  "message": "Login berhasil",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@mail.com"
  }
}
```

**Response `401 Unauthorized`:**
```json
{ "error": "Email atau password salah" }
```

---

### ✅ Todos — `/api/todos` (🔒 Semua Protected)

#### `GET /api/todos`

| | |
|---|---|
| **Method** | GET |
| **Auth** | Bearer Token |
| **Deskripsi** | Ambil semua todo milik user yang login |

**Query Params (opsional):**

| Param | Value | Keterangan |
|---|---|---|
| status | `pending` | Hanya tampilkan yang belum selesai |
| status | `completed` | Hanya tampilkan yang sudah selesai |

**Contoh request:**
```
GET /api/todos
GET /api/todos?status=pending
GET /api/todos?status=completed
```

**Response `200 OK`:**
```json
{
  "todos": [
    {
      "id": 2,
      "title": "Belajar Golang",
      "description": "Mulai dari go.dev/tour",
      "isCompleted": false,
      "userId": 1,
      "createdAt": "2025-05-01T08:00:00.000Z",
      "updatedAt": "2025-05-01T08:00:00.000Z"
    },
    {
      "id": 1,
      "title": "Bikin Todo API",
      "description": null,
      "isCompleted": true,
      "userId": 1,
      "createdAt": "2025-04-30T10:00:00.000Z",
      "updatedAt": "2025-05-01T07:00:00.000Z"
    }
  ]
}
```

---

#### `POST /api/todos`

| | |
|---|---|
| **Method** | POST |
| **Auth** | Bearer Token |
| **Deskripsi** | Buat todo baru |

**Request Body:**
```json
{
  "title": "Belajar Golang",
  "description": "Mulai dari go.dev/tour"
}
```

> `description` bersifat opsional, boleh tidak dikirim.

**Response `201 Created`:**
```json
{
  "message": "Todo berhasil dibuat",
  "todo": {
    "id": 3,
    "title": "Belajar Golang",
    "description": "Mulai dari go.dev/tour",
    "isCompleted": false,
    "userId": 1,
    "createdAt": "2025-05-23T09:00:00.000Z",
    "updatedAt": "2025-05-23T09:00:00.000Z"
  }
}
```

**Response `400 Bad Request`:**
```json
{ "error": "Title wajib diisi" }
```

---

#### `GET /api/todos/:id`

| | |
|---|---|
| **Method** | GET |
| **Auth** | Bearer Token |
| **Deskripsi** | Ambil satu todo berdasarkan ID |

**Response `200 OK`:**
```json
{
  "todo": {
    "id": 3,
    "title": "Belajar Golang",
    "description": "Mulai dari go.dev/tour",
    "isCompleted": false,
    "userId": 1,
    "createdAt": "2025-05-23T09:00:00.000Z",
    "updatedAt": "2025-05-23T09:00:00.000Z"
  }
}
```

**Response `404 Not Found`:**
```json
{ "error": "Todo tidak ditemukan" }
```

> Jika todo ada tapi bukan milik user yang login, tetap return 404 (bukan 403) — untuk keamanan, jangan bocorkan bahwa data tersebut eksis.

---

#### `PUT /api/todos/:id`

| | |
|---|---|
| **Method** | PUT |
| **Auth** | Bearer Token |
| **Deskripsi** | Update todo (partial update — kirim field yang mau diubah saja) |

**Request Body (semua field opsional):**
```json
{
  "title": "Belajar Golang (Updated)",
  "description": "Sudah sampai goroutines",
  "isCompleted": true
}
```

**Contoh hanya tandai selesai:**
```json
{ "isCompleted": true }
```

**Response `200 OK`:**
```json
{
  "message": "Todo berhasil diupdate",
  "todo": {
    "id": 3,
    "title": "Belajar Golang (Updated)",
    "description": "Sudah sampai goroutines",
    "isCompleted": true,
    "userId": 1,
    "createdAt": "2025-05-23T09:00:00.000Z",
    "updatedAt": "2025-05-23T10:00:00.000Z"
  }
}
```

**Response `404 Not Found`:**
```json
{ "error": "Todo tidak ditemukan" }
```

---

#### `DELETE /api/todos/:id`

| | |
|---|---|
| **Method** | DELETE |
| **Auth** | Bearer Token |
| **Deskripsi** | Hapus todo berdasarkan ID |

**Response `200 OK`:**
```json
{ "message": "Todo berhasil dihapus" }
```

**Response `404 Not Found`:**
```json
{ "error": "Todo tidak ditemukan" }
```

---

### ⚠️ Error Response Global

| HTTP Status | Keterangan |
|---|---|
| 200 | OK — request berhasil |
| 201 | Created — data berhasil dibuat |
| 400 | Bad Request — input tidak valid / field kosong |
| 401 | Unauthorized — token tidak ada atau tidak valid |
| 404 | Not Found — data tidak ditemukan / bukan milik user |
| 409 | Conflict — data duplikat (email/username sudah ada) |
| 500 | Internal Server Error — error tak terduga di server |

---

## Checklist Progres

### Setup
- [ ] `npm init` dan install semua dependencies
- [ ] Konfigurasi `.env` dengan DATABASE_URL dan JWT_SECRET
- [ ] Buat database `todo_db` di MySQL
- [ ] Buat `.gitignore`

### Database
- [ ] Tulis schema Prisma (model User dan Todo)
- [ ] Jalankan `npx prisma migrate dev --name init`
- [ ] Jalankan `npx prisma generate`
- [ ] Verifikasi tabel terbuat di MySQL / Prisma Studio

### Backend — Core
- [ ] Buat `src/app.js` dengan setup Express + CORS + routes
- [ ] Buat `authMiddleware.js` — verifikasi JWT
- [ ] Buat `errorHandler.js` — global error handler

### Backend — Auth
- [ ] Controller: `register` — validasi, hash password, simpan user, return token
- [ ] Controller: `login` — cari user, compare password, return token
- [ ] Route: `POST /api/auth/register`
- [ ] Route: `POST /api/auth/login`

### Backend — Todo
- [ ] Controller: `getAllTodos` — filter by status opsional
- [ ] Controller: `getTodoById` — cek kepemilikan
- [ ] Controller: `createTodo` — validasi title
- [ ] Controller: `updateTodo` — partial update, cek kepemilikan
- [ ] Controller: `deleteTodo` — cek kepemilikan
- [ ] Route: semua CRUD todo dengan `authMiddleware`

### Testing
- [ ] Test register user baru
- [ ] Test login
- [ ] Test buat todo
- [ ] Test ambil semua todo
- [ ] Test filter `?status=pending` dan `?status=completed`
- [ ] Test update todo
- [ ] Test delete todo
- [ ] Test akses tanpa token (harus 401)
- [ ] Test akses todo milik user lain (harus 404)

---

*Project ini adalah fondasi untuk memahami Express.js sebelum beralih ke Golang. Konsep routing, middleware, dan auth yang sama akan kamu temui kembali di framework Go seperti Gin atau Echo.*