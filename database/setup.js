const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, 'rblms.db');
const schemaPath = path.resolve(__dirname, 'schema.sql');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('Connected to SQLite database.');
        initializeDatabase();
    }
});

function initializeDatabase() {
    console.log('Checking database schema...');
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    db.exec(schemaSql, (err) => {
        if (err) { console.error('Error executing schema:', err); }
        else {
            console.log('Database schema initialized/verified.');
            seedInitialData();
        }
    });
}

function seedInitialData() {
    console.log('Seeding base data...');
    const base = `
        INSERT OR IGNORE INTO Roles (RoleID, RoleName) VALUES (1, 'Administrator');
        INSERT OR IGNORE INTO Roles (RoleID, RoleName) VALUES (2, 'Instructor');
        INSERT OR IGNORE INTO Roles (RoleID, RoleName) VALUES (3, 'Student');
        INSERT OR IGNORE INTO Users (UserID, Name, Email, Password, RoleID) VALUES (1, 'System Admin', 'admin@rblms.com', 'admin123', 1);
        INSERT OR IGNORE INTO Users (UserID, Name, Email, Password, RoleID) VALUES (2, 'Prof. Smith', 'smith@rblms.com', 'ins123', 2);
        INSERT OR IGNORE INTO Users (UserID, Name, Email, Password, RoleID) VALUES (3, 'John Doe', 'john@rblms.com', 'stu123', 3);
        INSERT OR IGNORE INTO Users (UserID, Name, Email, Password, RoleID) VALUES (4, 'Dr. Patel', 'patel@rblms.com', 'ins456', 2);
        INSERT OR IGNORE INTO Users (UserID, Name, Email, Password, RoleID) VALUES (5, 'Alice Johnson', 'alice@rblms.com', 'stu456', 3);
        INSERT OR IGNORE INTO Users (UserID, Name, Email, Password, RoleID) VALUES (6, 'Mohammed Ali', 'ali@rblms.com', 'stu789', 3);
        INSERT OR IGNORE INTO Users (UserID, Name, Email, Password, RoleID) VALUES (7, 'Priya Sharma', 'priya@rblms.com', 'stu321', 3);
        INSERT OR IGNORE INTO Users (UserID, Name, Email, Password, RoleID) VALUES (8, 'Carlos Rivera', 'carlos@rblms.com', 'stu654', 3);
        INSERT OR IGNORE INTO Users (UserID, Name, Email, Password, RoleID) VALUES (9, 'Emily Chen', 'emily@rblms.com', 'stu987', 3);
        INSERT OR IGNORE INTO Users (UserID, Name, Email, Password, RoleID) VALUES (10, 'Aiden Patel', 'aiden@rblms.com', 'stu111', 3);
        INSERT OR IGNORE INTO Courses (CourseID, Title, Description, Category, InstructorID, Status) VALUES (1, 'Introduction to SQL', 'Master the fundamentals of SQL and relational databases. Learn to design schemas, write queries, and manage data efficiently.', 'Database', 2, 'Approved');
        INSERT OR IGNORE INTO Courses (CourseID, Title, Description, Category, InstructorID, Status) VALUES (2, 'Advanced Node.js', 'Deep dive into server-side JavaScript with Express, APIs, authentication, and deployment strategies.', 'Programming', 2, 'Approved');
        INSERT OR IGNORE INTO Courses (CourseID, Title, Description, Category, InstructorID, Status) VALUES (3, 'Python for Data Science', 'Learn Python, Pandas, NumPy, and Matplotlib to analyze and visualize real-world datasets.', 'Programming', 4, 'Approved');
        INSERT OR IGNORE INTO Courses (CourseID, Title, Description, Category, InstructorID, Status) VALUES (4, 'UI/UX Design Fundamentals', 'Understand user-centered design principles, wireframing, prototyping, and usability testing using modern tools.', 'Design', 4, 'Approved');
        INSERT OR IGNORE INTO Courses (CourseID, Title, Description, Category, InstructorID, Status) VALUES (5, 'Machine Learning Basics', 'Introduction to supervised and unsupervised learning, model training, evaluation, and scikit-learn workflows.', 'Database', 4, 'Approved');
        INSERT OR IGNORE INTO Courses (CourseID, Title, Description, Category, InstructorID, Status) VALUES (6, 'Web Development Bootcamp', 'Full-stack web development covering HTML, CSS, JavaScript, React, Node.js, and MongoDB for beginners.', 'Programming', 2, 'Approved');
        INSERT OR IGNORE INTO Courses (CourseID, Title, Description, Category, InstructorID, Status) VALUES (7, 'Database Systems & DBMS', 'Complete guide to DBMS concepts: ER modeling, normalization, transactions, indexing, and query optimization.', 'Database', 2, 'Approved');
    `;
    db.exec(base, (err) => {
        if (err) { console.error('Base seed error:', err); }
        else {
            console.log('Base data seeded.');
            seedModules();
        }
    });
}

function seedModules() {
    const modules = [
        // Course 1: Intro to SQL
        [1, 1, 'What is a Database?', 'A database is an organized collection of structured information stored electronically.\n\nKey Concepts:\n- Tables store data in rows and columns\n- Records are individual rows of data\n- Fields are columns that define attributes\n\nDatabases manage millions of records efficiently and support multiple concurrent users. A DBMS (Database Management System) is the software that manages these databases — examples include MySQL, PostgreSQL, and SQLite (used in this very LMS!)', '20 min'],
        [1, 2, 'SQL SELECT Queries', 'The SELECT statement is the foundation of SQL. Use it to retrieve data from tables.\n\nSyntax:\n  SELECT column1, column2 FROM table_name WHERE condition;\n\nExamples:\n  -- Get all students\n  SELECT * FROM Users WHERE RoleID = 3;\n\n  -- Count records\n  SELECT COUNT(*) AS TotalCourses FROM Courses;\n\n  -- Filter approved courses\n  SELECT Title, Category FROM Courses WHERE Status = "Approved";\n\nPractice: Try retrieving only the Name and Email from the Users table where the role is Student.', '25 min'],
        [1, 3, 'JOINs & Relationships', 'JOINs combine rows from two or more tables based on related columns — implementing your ER diagram relationships in live queries.\n\nTypes:\n- INNER JOIN: Returns only matching rows\n- LEFT JOIN: All left table rows + matches\n\nExample:\n  SELECT u.Name, c.Title\n  FROM Enrollments e\n  INNER JOIN Users u ON e.StudentID = u.UserID\n  INNER JOIN Courses c ON e.CourseID = c.CourseID;\n\nThis query demonstrates exactly how this LMS tracks which students are enrolled in which courses!', '30 min'],
        [1, 4, 'Normalization & Keys', 'Normalization reduces data redundancy and improves integrity through structured forms.\n\nNormal Forms:\n- 1NF: Atomic values, no repeating groups\n- 2NF: No partial dependencies\n- 3NF: No transitive dependencies\n\nPrimary Keys uniquely identify each row. Foreign Keys link tables together.\n\nThe RB-LMS database uses:\n- Users.UserID as Primary Key\n- Enrollments.StudentID as Foreign Key referencing Users\n- Enrollments.CourseID as Foreign Key referencing Courses\n\nThis enforces referential integrity — you cannot enroll in a course that does not exist!', '35 min'],

        // Course 2: Advanced Node.js
        [2, 1, 'Node.js Architecture', 'Node.js is a JavaScript runtime built on Chrome\'s V8 engine using an event-driven, non-blocking I/O model.\n\nKey Features:\n- Single-threaded event loop handles thousands of connections\n- Asynchronous callbacks avoid blocking\n- NPM ecosystem with 1M+ packages\n\nCore Modules:\n- fs: Read/write files\n- http: Create web servers\n- path: Handle file paths\n- events: Event-driven patterns\n\nNode.js powers this entire RB-LMS backend — every API call you make goes through Node and Express!', '20 min'],
        [2, 2, 'Building REST APIs with Express', 'Express.js is the most popular Node.js web framework. It simplifies routing, middleware, and request handling.\n\nBasic Structure:\n  const express = require("express");\n  const app = express();\n  app.use(express.json());\n\n  // GET route\n  app.get("/api/courses", (req, res) => {\n    res.json({ courses: [] });\n  });\n\n  // POST route\n  app.post("/api/enroll", (req, res) => {\n    const { studentId, courseId } = req.body;\n    // Insert into DB...\n    res.json({ success: true });\n  });\n\n  app.listen(4000);\n\nEvery endpoint in this LMS follows this exact pattern!', '30 min'],
        [2, 3, 'Authentication & JWT', 'Authentication verifies who a user is. JWT (JSON Web Token) is a compact, self-contained token for secure data transmission.\n\nJWT Flow:\n1. User submits credentials\n2. Server validates and signs a JWT\n3. Client stores JWT\n4. JWT sent in every protected request header\n5. Server verifies JWT signature\n\nJWT Structure: header.payload.signature\n\nExample payload:\n  {\n    "userId": 3,\n    "role": "Student",\n    "exp": 1710000000\n  }\n\nThe RB-LMS login system checks credentials against the database and routes users to their role-appropriate dashboard.', '35 min'],

        // Course 3: Python for Data Science
        [3, 1, 'Python Basics for Data Science', 'Python is the leading language for data science due to its readability and powerful ecosystem.\n\nKey Libraries:\n- NumPy: Fast numerical arrays and math\n- Pandas: Data manipulation and analysis\n- Matplotlib/Seaborn: Visualization\n- Scikit-learn: Machine learning\n\nBasic Example:\n  import pandas as pd\n\n  df = pd.read_csv("students.csv")\n  print(df.head())       # First 5 rows\n  print(df.describe())   # Summary stats\n  print(df["Score"].mean())  # Average score\n\nPython reads almost like English — you focus on the data problem, not the syntax!', '25 min'],
        [3, 2, 'Data Cleaning with Pandas', 'Real-world data is dirty. Pandas provides powerful tools to clean and transform it before analysis.\n\nCommon Issues:\n- Missing values (NaN)\n- Duplicate rows\n- Wrong data types\n- Inconsistent formatting\n\nSolutions:\n  df.dropna()                      # Remove missing rows\n  df["Score"].fillna(df["Score"].mean())  # Fill with mean\n  df.drop_duplicates()             # Remove duplicates\n  df["Date"] = pd.to_datetime(df["Date"])  # Fix types\n\nRule: Spend 80% of your time on data cleaning. Better data = better insights, no matter the algorithm.', '30 min'],
        [3, 3, 'Data Visualization', 'Turning numbers into visuals helps communicate insights effectively.\n\nWith Matplotlib:\n  import matplotlib.pyplot as plt\n\n  # Bar chart\n  df.groupby("Category")["Score"].mean().plot(kind="bar")\n  plt.title("Average Score by Category")\n  plt.show()\n\n  # Histogram\n  df["Score"].hist(bins=20)\n  plt.title("Score Distribution")\n  plt.show()\n\nVisualization Types:\n- Bar/Column: Compare categories\n- Line: Show trends over time\n- Scatter: Show correlations\n- Histogram: Show distributions\n- Pie: Show proportions\n\nAlways label your axes and title your charts!', '30 min'],

        // Course 4: UI/UX Design
        [4, 1, 'Principles of UX Design', 'User Experience design creates products that are useful, usable, and enjoyable.\n\nCore Principles:\n- Usability: Easy to learn and complete tasks\n- Consistency: Predictable, familiar patterns\n- Feedback: Always tell users what happened\n- Accessibility: Usable by everyone including disabled users\n- Simplicity: Remove everything unnecessary\n\nThe Design Thinking Process:\n1. Empathize — Understand your users\n2. Define — State the problem\n3. Ideate — Brainstorm solutions\n4. Prototype — Build mockups\n5. Test — Validate with real users\n\nGreat UX is invisible — users accomplish goals without friction.', '20 min'],
        [4, 2, 'Wireframing & Prototyping', 'Wireframes are low-fidelity sketches of your interface focusing on layout, not aesthetics.\n\nFidelity Levels:\n- Low-fi: Paper sketches — fastest to make\n- Mid-fi: Grayscale digital mockups\n- High-fi: Interactive pixel-perfect prototypes\n\nPopular Tools:\n- Figma (industry standard, free tier available)\n- Adobe XD\n- Balsamiq (great for wireframes)\n- InVision\n\nBest Practices:\n- Focus on structure, not color\n- Use placeholder text\n- Annotate design decisions\n- Test early with real users\n\nA wireframe reviewed early saves weeks of expensive development time!', '25 min'],
        [4, 3, 'Color Theory & Typography', 'Color and typography are the foundation of visual communication.\n\nColor Concepts:\n- Hue: The pure color\n- Saturation: Color intensity (vivid vs dull)\n- Value: Lightness or darkness\n- Complementary: Opposite on the wheel — high contrast\n- Analogous: Adjacent colors — harmonious\n\nTypography Rules:\n- Max 2-3 fonts per design\n- Clear hierarchy: heading > subheading > body\n- Line height = 1.5x font size\n- Minimum 4.5:1 contrast ratio for accessibility\n\nThis RB-LMS uses the Inter font — a modern typeface specifically designed for screen readability. The dark color palette uses carefully chosen HSL colors for premium aesthetics.', '25 min'],

        // Course 5: Machine Learning
        [5, 1, 'What is Machine Learning?', 'Machine Learning is a subset of AI where systems learn patterns from data without being explicitly programmed.\n\nTypes of ML:\n- Supervised Learning: Learn from labeled data\n  - Classification: Predict category (spam/not spam)\n  - Regression: Predict number (house price)\n- Unsupervised Learning: Find hidden patterns\n  - Clustering: Group similar items\n  - Dimensionality Reduction: Compress data\n- Reinforcement Learning: Learn through trial and reward\n\nReal Applications:\n- Spam detection (email)\n- Course recommendations (this LMS!)\n- Medical diagnosis\n- Fraud detection\n- Autonomous vehicles', '20 min'],
        [5, 2, 'Linear Regression', 'Linear Regression predicts a continuous value from input features.\n\nFormula: y = mx + b\n- y = predicted output\n- x = input feature\n- m = slope (weight)\n- b = intercept (bias)\n\nPython Example:\n  from sklearn.linear_model import LinearRegression\n  import numpy as np\n\n  X = [[1], [2], [3], [4], [5]]\n  y = [2, 4, 5, 4, 5]\n\n  model = LinearRegression()\n  model.fit(X, y)\n\n  # Predict\n  print(model.predict([[6]]))\n\nEvaluation Metrics:\n- R² Score: Closer to 1 = better fit\n- MAE: Mean Absolute Error\n- MSE: Mean Squared Error', '35 min'],
        [5, 3, 'Decision Trees', 'Decision Trees split data based on feature values to classify or predict outcomes.\n\n  from sklearn.tree import DecisionTreeClassifier\n  from sklearn.model_selection import train_test_split\n  from sklearn.metrics import accuracy_score\n\n  X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)\n\n  clf = DecisionTreeClassifier(max_depth=3)\n  clf.fit(X_train, y_train)\n\n  y_pred = clf.predict(X_test)\n  print(f"Accuracy: {accuracy_score(y_test, y_pred):.2%}")\n\nKey Concepts:\n- max_depth: Limit tree size to prevent overfitting\n- Gini Impurity: Measures how mixed a split is\n- Feature Importance: Which features matter most?\n\nDecision trees are interpretable — you can explain exactly why a prediction was made.', '30 min'],

        // Course 6: Web Dev Bootcamp
        [6, 1, 'HTML Foundations', 'HTML (HyperText Markup Language) provides the structure and meaning of web pages.\n\nBasic Structure:\n  <!DOCTYPE html>\n  <html lang="en">\n  <head>\n    <meta charset="UTF-8">\n    <title>My Page</title>\n  </head>\n  <body>\n    <header><h1>Welcome!</h1></header>\n    <main>\n      <section>\n        <h2>About</h2>\n        <p>Learning web development.</p>\n      </section>\n    </main>\n    <footer><p>2025</p></footer>\n  </body>\n  </html>\n\nSemantic HTML uses meaningful tags like header, nav, main, article, footer. This improves SEO and accessibility for screen readers.', '20 min'],
        [6, 2, 'CSS Styling & Flexbox', 'CSS (Cascading Style Sheets) controls appearance and layout of HTML elements.\n\nFundamentals:\n  /* Selectors */\n  h1 { color: blue; }\n  .card { background: white; }\n  #header { padding: 1rem; }\n\n  /* Flexbox layout */\n  .container {\n    display: flex;\n    gap: 1rem;\n    justify-content: center;\n    align-items: center;\n  }\n\n  /* CSS Variables */\n  :root { --primary: #3b82f6; }\n  button { background: var(--primary); }\n\nThis entire RB-LMS website uses Flexbox for navigation, CSS Grid for dashboard cards, and CSS Custom Properties for the dark theme color system!', '30 min'],
        [6, 3, 'JavaScript Essentials', 'JavaScript makes web pages dynamic and interactive.\n\nCore Concepts:\n  // Variables\n  const name = "Alice";\n  let score = 100;\n\n  // Functions\n  function greet(user) {\n    return `Hello, ${user}!`;\n  }\n\n  // Array methods\n  const courses = [1, 2, 3];\n  const filtered = courses.filter(id => id > 1);\n  const names = courses.map(id => `Course ${id}`);\n\n  // Async/Await (Fetch API)\n  async function loadCourses() {\n    const res = await fetch("/api/student/courses/browse");\n    const data = await res.json();\n    console.log(data);\n  }\n\nEvery feature in this LMS — login, search, enrollment, recommendations — uses async JavaScript to call our Node.js API!', '35 min'],

        // Course 7: DBMS
        [7, 1, 'ER Diagrams & Data Modeling', 'An Entity-Relationship (ER) diagram visually blueprints your database before building it.\n\nKey Elements:\n- Entities: Things to store data about (Users, Courses, Enrollments)\n- Attributes: Properties of entities (Name, Email, Title)\n- Relationships: How entities connect\n- Cardinality: One-to-one, One-to-many, Many-to-many\n\nThis LMS ER structure:\n- User --enrolls-in--> Course (many-to-many via Enrollments table)\n- Course --has--> Assessment (one-to-many)\n- Assessment --has--> Assessment_Results (one-to-many)\n- User --has--> Role (many-to-one)\n\nSteps: Identify entities -> Define attributes -> Map relationships -> Determine cardinality -> Resolve M:N with junction tables', '25 min'],
        [7, 2, 'Transactions & ACID', 'A database transaction is a sequence of operations treated as one atomic unit.\n\nACID Properties:\n- Atomicity: All steps succeed or ALL are rolled back\n- Consistency: DB always moves between valid states\n- Isolation: Concurrent transactions do not interfere\n- Durability: Committed data survives crashes\n\nSQL Transaction:\n  BEGIN TRANSACTION;\n\n    UPDATE Accounts SET Balance = Balance - 500 WHERE ID = 1;\n    UPDATE Accounts SET Balance = Balance + 500 WHERE ID = 2;\n\n  COMMIT;  -- or ROLLBACK if error\n\nACID ensures: Your bank balance stays correct even if the server crashes mid-transfer. Your enrollment is not partially saved. The data is always consistent.', '30 min'],
        [7, 3, 'Indexing & Performance', 'Indexes speed up data retrieval by creating a sorted pointer structure on specific columns.\n\nWhen to Index:\n- Columns used in WHERE clauses\n- Columns used in JOIN conditions\n- Columns used in ORDER BY\n\nSQLite Index Examples (used in this LMS):\n  -- Email lookups are fast thanks to this index\n  CREATE INDEX idx_users_email ON Users(Email);\n\n  -- Course searches by category are optimized\n  CREATE INDEX idx_courses_category ON Courses(Category);\n\n  -- Activity log queries by user\n  CREATE INDEX idx_activities_user ON User_Activities(UserID);\n\nTrade-off: Indexes speed up reads but slow down writes (INSERT, UPDATE). Index only what you actually query frequently!\n\nQuery Plan Analysis:\n  EXPLAIN QUERY PLAN SELECT * FROM Users WHERE Email = "john@rblms.com";', '35 min']
    ];

    let done = 0;
    modules.forEach(([courseId, order, title, content, duration]) => {
        db.run(
            `INSERT OR IGNORE INTO Course_Modules (CourseID, ModuleOrder, Title, Content, Duration) VALUES (?, ?, ?, ?, ?)`,
            [courseId, order, title, content, duration],
            (err) => {
                if (err) console.error('Module seed error:', err.message);
                done++;
                if (done === modules.length) {
                    console.log(`${modules.length} modules seeded across 7 courses.`);
                }
            }
        );
    });
}

module.exports = db;
