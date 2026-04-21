const express = require('express');
const cors = require('cors');
const path = require('path');
const natural = require('natural'); // TF-IDF NLP model
const TfIdf = natural.TfIdf;
const db = require('./database/setup');

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------
// AUTHENTICATION MODULE
// ---------------------------------------------------------
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    db.get('SELECT * FROM Users WHERE Email = ? AND Password = ?', [email, password], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (row) return res.json({ success: true, user: row });
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
    });
});

// ---------------------------------------------------------
// ADMINISTRATOR MODULE
// ---------------------------------------------------------
// View all users
app.get('/api/admin/users', (req, res) => {
    db.all(`SELECT u.UserID, u.Name, u.Email, r.RoleName 
            FROM Users u JOIN Roles r ON u.RoleID = r.RoleID`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// View Global System Logs
app.get('/api/admin/logs', (req, res) => {
    const query = `
        SELECT l.LogID, u.Name as UserName, r.RoleName, l.Action, l.Timestamp 
        FROM User_Activities l
        JOIN Users u ON l.UserID = u.UserID
        JOIN Roles r ON u.RoleID = r.RoleID
        ORDER BY l.Timestamp DESC LIMIT 50
    `;
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// View system usage reports (Courses & Enrollments stats)
app.get('/api/admin/reports', (req, res) => {
    const query = `
        SELECT c.Title, count(e.StudentID) as TotalEnrolled
        FROM Courses c
        LEFT JOIN Enrollments e ON c.CourseID = e.CourseID
        GROUP BY c.CourseID
    `;
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Approve/Reject Course
app.put('/api/admin/courses/:id/status', (req, res) => {
    const courseId = req.params.id;
    const { status } = req.body; // 'Approved' or 'Rejected'
    
    db.run(`UPDATE Courses SET Status = ? WHERE CourseID = ?`, [status, courseId], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, changes: this.changes });
    });
});

// Get all courses with instructor mapping
app.get('/api/admin/courses', (req, res) => {
    db.all(`SELECT c.*, u.Name as InstructorName FROM Courses c JOIN Users u ON c.InstructorID = u.UserID`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});


// ---------------------------------------------------------
// INSTRUCTOR MODULE
// ---------------------------------------------------------
// Get Instructor's courses
app.get('/api/instructor/:id/courses', (req, res) => {
    db.all('SELECT * FROM Courses WHERE InstructorID = ?', [req.params.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Create Course
app.post('/api/instructor/courses', (req, res) => {
    const { title, description, category, instructorId } = req.body;
    db.run(`INSERT INTO Courses (Title, Description, Category, InstructorID) VALUES (?, ?, ?, ?)`,
        [title, description, category, instructorId], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, courseId: this.lastID });
    });
});

// View Students in Course & Performance
app.get('/api/instructor/courses/:id/performance', (req, res) => {
    const courseId = req.params.id;
    const query = `
        SELECT u.Name, a.Title AS Assessment, ar.Score, a.MaxScore
        FROM Assessment_Results ar
        JOIN Users u ON ar.StudentID = u.UserID
        JOIN Assessments a ON ar.AssessmentID = a.AssessmentID
        WHERE a.CourseID = ?
    `;
    db.all(query, [courseId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// View Activity Logs of students taking their courses
app.get('/api/instructor/:id/logs', (req, res) => {
    // Show logs where Action mentions their courses, or logs by students in their courses
    const query = `
        SELECT DISTINCT l.LogID, u.Name as UserName, l.Action, l.Timestamp 
        FROM User_Activities l
        JOIN Users u ON l.UserID = u.UserID
        WHERE u.RoleID = 3 AND l.UserID IN (
            SELECT StudentID FROM Enrollments e JOIN Courses c ON e.CourseID = c.CourseID WHERE c.InstructorID = ?
        )
        ORDER BY l.Timestamp DESC LIMIT 30
    `;
    db.all(query, [req.params.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});


// ---------------------------------------------------------
// STUDENT MODULE
// ---------------------------------------------------------
// View all Approved Courses for Browsing
app.get('/api/student/courses/browse', (req, res) => {
    db.all(`SELECT c.*, u.Name as InstructorName FROM Courses c JOIN Users u ON c.InstructorID = u.UserID WHERE Status = 'Approved'`, [], (err, rows) => {
         if (err) return res.status(500).json({ error: err.message });
         res.json(rows);
    });
});

// View Enrolled Courses + Progess
app.get('/api/student/:id/courses', (req, res) => {
    const studentId = req.params.id;
    const query = `
        SELECT c.CourseID, c.Title, c.Category, e.EnrollmentDate
        FROM Enrollments e
        JOIN Courses c ON e.CourseID = c.CourseID
        WHERE e.StudentID = ?
    `;
    db.all(query, [studentId], (err, rows) => {
         if (err) return res.status(500).json({ error: err.message });
         res.json(rows);
    });
});

// Enroll in a Course
app.post('/api/student/enroll', (req, res) => {
    const { studentId, courseId } = req.body;
    db.run(`INSERT INTO Enrollments (StudentID, CourseID) VALUES (?, ?)`, [studentId, courseId], function(err) {
         if (err) return res.status(500).json({ error: err.message });
         res.json({ success: true });
    });
});

// Submit Assessment Result
app.post('/api/student/assessments/:id/submit', (req, res) => {
    const assessmentId = req.params.id;
    const { studentId, score } = req.body;
    db.run(`INSERT INTO Assessment_Results (AssessmentID, StudentID, Score) VALUES (?, ?, ?)`,
    [assessmentId, studentId, score], function(err) {
         if (err) return res.status(500).json({ error: err.message });
         res.json({ success: true, resultId: this.lastID });
    });
});

// Track interesting interaction (For recommendations)
app.post('/api/student/interactions', (req, res) => {
    const { studentId, courseId, interactionType } = req.body;
    db.run(`INSERT INTO Course_Interactions (StudentID, CourseID, InteractionType) VALUES (?, ?, ?)`,
    [studentId, courseId, interactionType], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// Get Course Modules (lessons) for a specific course
app.get('/api/courses/:id/modules', (req, res) => {
    const courseId = req.params.id;
    db.all(
        `SELECT m.*, c.Title as CourseTitle, c.Description as CourseDescription, c.Category
         FROM Course_Modules m
         JOIN Courses c ON m.CourseID = c.CourseID
         WHERE m.CourseID = ? ORDER BY m.ModuleOrder`,
        [courseId],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        }
    );
});

// Track a global activity log
app.post('/api/log_activity', (req, res) => {
    const { userId, action } = req.body;
    db.run(`INSERT INTO User_Activities (UserID, Action) VALUES (?, ?)`, [userId, action], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ---------------------------------------------------------
// RECOMMENDATION MODULE (Complex DBMS Queries + NLP Model)
// ---------------------------------------------------------

// TF-IDF AI Course Search
app.get('/api/search/courses', (req, res) => {
    const queryStr = req.query.q;
    if (!queryStr) return res.json([]);

    db.all(`SELECT * FROM Courses WHERE Status = 'Approved'`, [], (err, courses) => {
        if (err) return res.status(500).json({ error: err.message });
        
        const tfidf = new TfIdf();
        
        // Train model with course docs
        courses.forEach(c => {
            const document = `${c.Title} ${c.Description} ${c.Category}`;
            tfidf.addDocument(document);
        });

        // Score courses against query
        const scored = [];
        tfidf.tfidfs(queryStr, function(i, measure) {
            if (measure > 0) {
                scored.push({ course: courses[i], score: measure });
            }
        });

        // Fallback SQL wildcard if NLP yields nothing
        if (scored.length === 0) {
             const fallbackQ = `%${queryStr}%`;
             db.all(`SELECT * FROM Courses WHERE Status = 'Approved' AND (Title LIKE ? OR Category LIKE ? OR Description LIKE ?)`, 
                [fallbackQ, fallbackQ, fallbackQ], (err, sqlFallback) => {
                 return res.json(sqlFallback);
             });
        } else {
             scored.sort((a, b) => b.score - a.score);
             res.json(scored.map(s => s.course));
        }
    });
});

// Dynamic Recommendations based on user's specific text features
app.get('/api/student/:id/ai_recommendations', (req, res) => {
    const studentId = req.params.id;
    
    // 1. Gather text profile of the user based on their enrolled courses
    db.all(`
        SELECT c.Title, c.Description, c.Category 
        FROM Enrollments e JOIN Courses c ON e.CourseID = c.CourseID 
        WHERE e.StudentID = ?`, [studentId], (err, enrolled) => {
        
        let userProfileText = enrolled.map(c => `${c.Title} ${c.Description} ${c.Category} ${c.Category}`).join(' '); // Weight category double
        
        // If they have no enrollments, check what they have 'Viewed' or 'Searched' recently from Interaction logs
        db.all(`
             SELECT c.Title, c.Category FROM Course_Interactions ci 
             JOIN Courses c ON ci.CourseID = c.CourseID WHERE ci.StudentID = ?
        `, [studentId], (err, interactions) => {
            userProfileText += " " + interactions.map(i => `${i.Title} ${i.Category}`).join(' ');
            
            // 2. Fetch all un-enrolled courses
            db.all(`SELECT * FROM Courses WHERE Status = 'Approved' AND CourseID NOT IN (SELECT CourseID FROM Enrollments WHERE StudentID = ?)`, [studentId], (err, candidates) => {
                if (err) return res.status(500).json({ error: err.message });
                if (candidates.length === 0) return res.json([]);
                
                // If brand new user with no profile string, return totally random/latest DB fallback
                if (!userProfileText.trim()) {
                    return res.json(candidates.slice(0, 4));
                }

                // 3. AI TF-IDF Content Based Filtering Predictor
                const tfidf = new TfIdf();
                candidates.forEach(c => {
                    tfidf.addDocument(`${c.Title} ${c.Description} ${c.Category}`);
                });

                const scored = [];
                tfidf.tfidfs(userProfileText, function(i, measure) {
                    scored.push({ course: candidates[i], score: measure });
                });

                scored.sort((a, b) => b.score - a.score);
                // Return top 4 AI suggestions
                res.json(scored.slice(0, 4).map(s => s.course));
            });
        });
    });
});
 app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
