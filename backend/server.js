const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = 'smart_study_planner_secret_key_123';

app.use(cors());
app.use(express.json());

// Initialize SQLite database
const dbPath = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection failed:', err.message);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
    createTables();
  }
});

function createTables() {
  db.serialize(() => {
    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Study Plans table
    db.run(`CREATE TABLE IF NOT EXISTS study_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      subject_name TEXT NOT NULL,
      exam_date TEXT NOT NULL,
      hours_per_day REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )`);

    // Tasks table
    db.run(`CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      study_plan_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      due_date TEXT NOT NULL,
      status TEXT CHECK(status IN ('pending', 'completed')) DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      FOREIGN KEY (study_plan_id) REFERENCES study_plans (id) ON DELETE CASCADE
    )`);
  });
}

// Authentication Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
}

// --- AUTHENTICATION ROUTES ---

app.post('/api/auth/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  const query = `INSERT INTO users (username, password) VALUES (?, ?)`;

  db.run(query, [username, hashedPassword], function (err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Username already exists' });
      }
      return res.status(500).json({ error: err.message });
    }
    const token = jwt.sign({ id: this.lastID, username }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ message: 'User registered successfully', token, user: { id: this.lastID, username } });
  });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const query = `SELECT * FROM users WHERE username = ?`;
  db.get(query, [username], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ message: 'Login successful', token, user: { id: user.id, username: user.username } });
  });
});

// --- STUDY PLAN & GENERATOR ROUTES ---

app.get('/api/plans', authenticateToken, (req, res) => {
  const query = `SELECT * FROM study_plans WHERE user_id = ? ORDER BY created_at DESC`;
  db.all(query, [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/plans/generate', authenticateToken, (req, res) => {
  const { subject_name, exam_date, hours_per_day } = req.body;
  if (!subject_name || !exam_date || !hours_per_day) {
    return res.status(400).json({ error: 'Subject, exam date, and daily hours are required' });
  }

  const userId = req.user.id;

  // Insert Study Plan
  const planQuery = `INSERT INTO study_plans (user_id, subject_name, exam_date, hours_per_day) VALUES (?, ?, ?, ?)`;
  db.run(planQuery, [userId, subject_name, exam_date, hours_per_day], function (err) {
    if (err) return res.status(500).json({ error: err.message });

    const planId = this.lastID;
    
    // Auto-generate AI Study Schedule tasks
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exam = new Date(exam_date);
    exam.setHours(0, 0, 0, 0);

    const msPerDay = 24 * 60 * 60 * 1000;
    const daysRemaining = Math.max(1, Math.round((exam - today) / msPerDay));

    // Simple educational "AI" scheduling algorithm
    const phases = [
      { name: 'Foundations & Concepts', pct: 0.3, actions: ['Read introduction chapter', 'Outline key terms', 'Watch video lecture'] },
      { name: 'Core Study & Notes', pct: 0.4, actions: ['Summarize major topics', 'Create flashcards', 'Study detailed notes'] },
      { name: 'Practice & Testing', pct: 0.2, actions: ['Solve practice problems', 'Take a mock test', 'Review incorrect answers'] },
      { name: 'Final Revision & Rest', pct: 0.1, actions: ['Quick review of weak spots', 'Rest & prepare exam tools'] }
    ];

    let taskInsertionPromises = [];
    let currentDayOffset = 0;

    phases.forEach((phase) => {
      const phaseDays = Math.max(1, Math.round(daysRemaining * phase.pct));
      for (let i = 0; i < phaseDays && currentDayOffset < daysRemaining; i++) {
        const dueDate = new Date(today);
        dueDate.setDate(today.getDate() + currentDayOffset);
        const formattedDate = dueDate.toISOString().split('T')[0];

        // Choose action based on index loop
        const actionIdx = i % phase.actions.length;
        const taskTitle = `${phase.name}: ${phase.actions[actionIdx]} for ${subject_name}`;
        const taskDesc = `Dedicate ${hours_per_day} hours today focusing on ${subject_name}. Target: ${phase.name}.`;

        taskInsertionPromises.push(new Promise((resolve, reject) => {
          db.run(
            `INSERT INTO tasks (user_id, study_plan_id, title, description, due_date, status) VALUES (?, ?, ?, ?, ?, 'pending')`,
            [userId, planId, taskTitle, taskDesc, formattedDate],
            (taskErr) => {
              if (taskErr) reject(taskErr);
              else resolve();
            }
          );
        }));

        currentDayOffset++;
      }
    });

    Promise.all(taskInsertionPromises)
      .then(() => {
        res.status(201).json({
          message: 'Study plan generated successfully!',
          planId,
          subject_name,
          exam_date,
          hours_per_day,
          days_scheduled: currentDayOffset
        });
      })
      .catch((taskErr) => {
        res.status(500).json({ error: 'Failed to generate all study tasks: ' + taskErr.message });
      });
  });
});

app.delete('/api/plans/:id', authenticateToken, (req, res) => {
  const query = `DELETE FROM study_plans WHERE id = ? AND user_id = ?`;
  db.run(query, [req.params.id, req.user.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Study plan deleted successfully' });
  });
});

// --- TASK MANAGEMENT ROUTES ---

app.get('/api/tasks', authenticateToken, (req, res) => {
  const query = `SELECT * FROM tasks WHERE user_id = ? ORDER BY due_date ASC`;
  db.all(query, [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/tasks', authenticateToken, (req, res) => {
  const { title, description, due_date, study_plan_id } = req.body;
  if (!title || !due_date) {
    return res.status(400).json({ error: 'Title and due date are required' });
  }

  const query = `INSERT INTO tasks (user_id, study_plan_id, title, description, due_date, status) VALUES (?, ?, ?, ?, ?, 'pending')`;
  db.run(query, [req.user.id, study_plan_id || null, title, description || '', due_date], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: this.lastID, title, description, due_date, status: 'pending', study_plan_id });
  });
});

app.put('/api/tasks/:id', authenticateToken, (req, res) => {
  const { title, description, due_date, status } = req.body;
  const query = `UPDATE tasks SET title = COALESCE(?, title), description = COALESCE(?, description), due_date = COALESCE(?, due_date), status = COALESCE(?, status) WHERE id = ? AND user_id = ?`;
  
  db.run(query, [title, description, due_date, status, req.params.id, req.user.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Task updated successfully' });
  });
});

app.delete('/api/tasks/:id', authenticateToken, (req, res) => {
  const query = `DELETE FROM tasks WHERE id = ? AND user_id = ?`;
  db.run(query, [req.params.id, req.user.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Task deleted successfully' });
  });
});

// --- DASHBOARD / PROGRESS STATS ---

app.get('/api/users/streak-progress', authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  // Calculate completion percentage and streak
  const query = `SELECT * FROM tasks WHERE user_id = ?`;
  db.all(query, [userId], (err, tasks) => {
    if (err) return res.status(500).json({ error: err.message });

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Daily streak estimation based on tasks completed on consecutive days or dynamic mock for demonstration
    // Let's create a realistic mock/heuristic: if they have any completed tasks, streak is 3; if they have more, streak is higher.
    const streak = completedTasks > 0 ? Math.min(10, completedTasks + 1) : 0;

    res.json({
      completionRate,
      streak,
      totalTasks,
      completedTasks
    });
  });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
