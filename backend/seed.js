const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  }
  console.log('Connected to SQLite for seeding.');
  seedData();
});

function seedData() {
  db.serialize(() => {
    // 1. Create tables if they do not exist
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS study_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      subject_name TEXT NOT NULL,
      exam_date TEXT NOT NULL,
      hours_per_day REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )`);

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

    // 2. Insert mock user if not exists
    const username = 'student';
    const password = 'password123';
    const hashedPassword = bcrypt.hashSync(password, 10);

    db.get('SELECT id FROM users WHERE username = ?', [username], (err, user) => {
      if (err) {
        console.error(err);
        return;
      }

      if (user) {
        console.log(`Mock user "${username}" already exists.`);
        db.close();
        return;
      }

      db.run('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashedPassword], function(err) {
        if (err) {
          console.error('Error inserting user:', err.message);
          db.close();
          return;
        }

        const userId = this.lastID;
        console.log(`Mock user "${username}" created with ID: ${userId}`);

        // Insert Study Plan
        const examDate = new Date();
        examDate.setDate(examDate.getDate() + 10); // 10 days from now
        const examDateString = examDate.toISOString().split('T')[0];

        db.run(
          'INSERT INTO study_plans (user_id, subject_name, exam_date, hours_per_day) VALUES (?, ?, ?, ?)',
          [userId, 'Web Development Final', examDateString, 3],
          function(err) {
            if (err) {
              console.error('Error inserting study plan:', err.message);
              db.close();
              return;
            }

            const planId = this.lastID;
            console.log(`Mock study plan "Web Development Final" created with ID: ${planId}`);

            // Insert mock tasks
            const tasksList = [
              { title: 'Read Node.js & Express guide', desc: 'Focus on request routing and middleware.', offset: 1, status: 'completed' },
              { title: 'Understand relational databases & SQLite', desc: 'Create schemas and insert queries.', offset: 3, status: 'completed' },
              { title: 'Build React UI views', desc: 'Implement components, forms, and fetch logic.', offset: 5, status: 'pending' },
              { title: 'API Integration & state sync', desc: 'Connect frontend dashboard with backend database endpoint.', offset: 7, status: 'pending' },
              { title: 'Final system walkthrough & test run', desc: 'Simulate end-to-end user operations.', offset: 9, status: 'pending' },
            ];

            let count = 0;
            tasksList.forEach((t) => {
              const taskDate = new Date();
              taskDate.setDate(taskDate.getDate() + t.offset);
              const taskDateString = taskDate.toISOString().split('T')[0];

              db.run(
                'INSERT INTO tasks (user_id, study_plan_id, title, description, due_date, status) VALUES (?, ?, ?, ?, ?, ?)',
                [userId, planId, t.title, t.desc, taskDateString, t.status],
                (err) => {
                  if (err) console.error('Error seeding task:', err.message);
                  count++;
                  if (count === tasksList.length) {
                    console.log('Seeded mock study tasks successfully!');
                    db.close();
                  }
                }
              );
            });
          }
        );
      });
    });
  });
}
