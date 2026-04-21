-- Schema for Role-Based Learning Management System (RB-LMS)

-- 1. Roles Table (Normalization & RBAC foundation)
CREATE TABLE IF NOT EXISTS Roles (
    RoleID INTEGER PRIMARY KEY AUTOINCREMENT,
    RoleName TEXT NOT NULL UNIQUE
);

-- 2. Users Table
CREATE TABLE IF NOT EXISTS Users (
    UserID INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Email TEXT NOT NULL UNIQUE,
    Password TEXT NOT NULL, -- Storing hashed externally/simulated
    RoleID INTEGER NOT NULL,
    FOREIGN KEY (RoleID) REFERENCES Roles(RoleID) ON DELETE RESTRICT
);

-- Indexing on frequently queried columns (user roles)
CREATE INDEX IF NOT EXISTS idx_users_role on Users(RoleID);
CREATE INDEX IF NOT EXISTS idx_users_email on Users(Email);

-- 3. Courses Table
CREATE TABLE IF NOT EXISTS Courses (
    CourseID INTEGER PRIMARY KEY AUTOINCREMENT,
    Title TEXT NOT NULL,
    Description TEXT,
    Category TEXT NOT NULL,
    InstructorID INTEGER NOT NULL,
    Status TEXT DEFAULT 'Pending', -- 'Pending', 'Approved', 'Rejected'
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (InstructorID) REFERENCES Users(UserID) ON DELETE CASCADE
);

-- Indexing for fast course search and status checks
CREATE INDEX IF NOT EXISTS idx_courses_category on Courses(Category);
CREATE INDEX IF NOT EXISTS idx_courses_status on Courses(Status);
CREATE INDEX IF NOT EXISTS idx_courses_instructor on Courses(InstructorID);

-- 4. Enrollments Table (Many-to-Many mapping for Students and Courses)
CREATE TABLE IF NOT EXISTS Enrollments (
    EnrollmentID INTEGER PRIMARY KEY AUTOINCREMENT,
    StudentID INTEGER NOT NULL,
    CourseID INTEGER NOT NULL,
    EnrollmentDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (StudentID) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (CourseID) REFERENCES Courses(CourseID) ON DELETE CASCADE,
    UNIQUE(StudentID, CourseID) -- Ensure student only enrolls once
);

-- 5. Assessments Table (Instructor creates assessments for courses)
CREATE TABLE IF NOT EXISTS Assessments (
    AssessmentID INTEGER PRIMARY KEY AUTOINCREMENT,
    CourseID INTEGER NOT NULL,
    Title TEXT NOT NULL,
    MaxScore INTEGER NOT NULL,
    FOREIGN KEY (CourseID) REFERENCES Courses(CourseID) ON DELETE CASCADE
);

-- 6. Assessment Results Table
CREATE TABLE IF NOT EXISTS Assessment_Results (
    ResultID INTEGER PRIMARY KEY AUTOINCREMENT,
    AssessmentID INTEGER NOT NULL,
    StudentID INTEGER NOT NULL,
    Score INTEGER NOT NULL,
    TakenAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (AssessmentID) REFERENCES Assessments(AssessmentID) ON DELETE CASCADE,
    FOREIGN KEY (StudentID) REFERENCES Users(UserID) ON DELETE CASCADE,
    UNIQUE(AssessmentID, StudentID) -- Only one result per assessment per student
);

-- 7. Course Interactions (For Learning Progress Tracking and Recommendations)
-- InteractionType e.g., 'Viewed', 'Completed_Module', 'Commented'
CREATE TABLE IF NOT EXISTS Course_Interactions (
    InteractionID INTEGER PRIMARY KEY AUTOINCREMENT,
    StudentID INTEGER NOT NULL,
    CourseID INTEGER NOT NULL,
    InteractionType TEXT NOT NULL,
    Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (StudentID) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (CourseID) REFERENCES Courses(CourseID) ON DELETE CASCADE
);

-- 8. Learner Interests (Explicitly track what categories learners like for Recommendation)
CREATE TABLE IF NOT EXISTS Learner_Interests (
    InterestID INTEGER PRIMARY KEY AUTOINCREMENT,
    StudentID INTEGER NOT NULL,
    Category TEXT NOT NULL,
    FOREIGN KEY (StudentID) REFERENCES Users(UserID) ON DELETE CASCADE,
    UNIQUE(StudentID, Category)
);

-- 9. Course Modules (Lessons with actual content for each course)
CREATE TABLE IF NOT EXISTS Course_Modules (
    ModuleID INTEGER PRIMARY KEY AUTOINCREMENT,
    CourseID INTEGER NOT NULL,
    ModuleOrder INTEGER NOT NULL DEFAULT 1,
    Title TEXT NOT NULL,
    Content TEXT NOT NULL,       -- Lesson text content
    Duration TEXT DEFAULT '15 min',
    FOREIGN KEY (CourseID) REFERENCES Courses(CourseID) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_modules_course on Course_Modules(CourseID);

-- 10. Global System Logs (For Staff and Administrator Observability)
CREATE TABLE IF NOT EXISTS User_Activities (
    LogID INTEGER PRIMARY KEY AUTOINCREMENT,
    UserID INTEGER NOT NULL,
    Action TEXT NOT NULL, -- e.g., 'Searched for React', 'Enrolled in Database Design', 'Accessed Course...'
    Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_activities_user on User_Activities(UserID);
