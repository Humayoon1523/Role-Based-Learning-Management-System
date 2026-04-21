const API_URL = 'http://localhost:4000/api';

let currentUser = null;

// Routing logic
function switchView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
    document.getElementById(viewId).style.display = 'block';
    
    if (viewId !== 'loginView') {
        document.getElementById('mainNav').style.display = 'flex';
        document.getElementById('userNameDisplay').innerText = currentUser.Name;
        document.getElementById('userRoleBadge').innerText = getRoleName(currentUser.RoleID);
    } else {
        document.getElementById('mainNav').style.display = 'none';
    }
}

function getRoleName(id) {
    if (id === 1) return 'Admin';
    if (id === 2) return 'Instructor';
    if (id === 3) return 'Student';
    return 'Unknown';
}

function logout() {
    currentUser = null;
    switchView('loginView');
}

// ==========================================
// Authentication
// ==========================================
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('loginError');
    
    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        
        if (data.success) {
            currentUser = data.user;
            errorDiv.innerText = '';
            
            // Route based on role
            if (currentUser.RoleID === 1) loadAdminDashboard();
            else if (currentUser.RoleID === 2) loadInstructorDashboard();
            else if (currentUser.RoleID === 3) loadStudentDashboard();
        } else {
            errorDiv.innerText = data.message || 'Login failed';
        }
    } catch (err) {
        errorDiv.innerText = 'Server error. Is the Node server running?';
    }
}

// ==========================================
// Admin Module
// ==========================================
async function loadAdminDashboard() {
    switchView('adminView');
    
    // Load Users
    const usersRes = await fetch(`${API_URL}/admin/users`);
    const users = await usersRes.json();
    const utBody = document.getElementById('adminUsersTableBody');
    utBody.innerHTML = users.map(u => `
        <tr>
            <td>${u.UserID}</td>
            <td>${u.Name}</td>
            <td>${u.Email}</td>
            <td><span class="role-badge" style="white-space:nowrap; overflow:visible; max-width:none; font-size:0.7rem;">${u.RoleName}</span></td>
        </tr>
    `).join('');

// Load Courses
    const coursesRes = await fetch(`${API_URL}/admin/courses`);
    const courses = await coursesRes.json();
    const ctBody = document.getElementById('adminCoursesTableBody');
    ctBody.innerHTML = courses.map(c => `
        <tr>
            <td>${c.Title}</td>
            <td>${c.InstructorName}</td>
            <td><span class="badge-${c.Status.toLowerCase()}">${c.Status}</span></td>
            <td style="white-space:nowrap;">
                <button class="btn-sm btn-success" style="margin-right:4px" onclick="updateCourseStatus(${c.CourseID}, 'Approved')">Approve</button><button class="btn-sm btn-danger" onclick="updateCourseStatus(${c.CourseID}, 'Rejected')">Reject</button>
            </td>
        </tr>
    `).join('');

    // Load System Logs
    const logsRes = await fetch(`${API_URL}/admin/logs`);
    const logs = await logsRes.json();
    const lBody = document.getElementById('adminLogsTableBody');
    lBody.innerHTML = logs.map(l => `
        <tr>
            <td><small>${new Date(l.Timestamp).toLocaleString()}</small></td>
            <td>${l.UserName}</td>
            <td><span class="role-badge">${l.RoleName}</span></td>
            <td>${l.Action}</td>
        </tr>
    `).join('');
}

async function updateCourseStatus(id, status) {
    await fetch(`${API_URL}/admin/courses/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
    });
    loadAdminDashboard();
}

// ==========================================
// Instructor Module
// ==========================================
async function loadInstructorDashboard() {
    switchView('instructorView');
    
    const res = await fetch(`${API_URL}/instructor/${currentUser.UserID}/courses`);
    const courses = await res.json();
    
    const list = document.getElementById('instructorCourseList');
    list.innerHTML = courses.map(c => `
        <li>
            <div>
                <h4>${c.Title} <span class="cat">${c.Category}</span></h4>
                <small class="badge-${c.Status.toLowerCase()}">${c.Status}</small>
            </div>
            <button class="btn-sm btn-outline" onclick="loadCoursePerformance(${c.CourseID}, '${c.Title}')">View Perf</button>
        </li>
    `).join('');
}

async function handleCreateCourse(e) {
    e.preventDefault();
    const title = document.getElementById('courseTitle').value;
    const description = document.getElementById('courseDesc').value;
    const category = document.getElementById('courseCategory').value;
    
    await fetch(`${API_URL}/instructor/courses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, category, instructorId: currentUser.UserID })
    });
    
    document.getElementById('courseTitle').value = '';
    document.getElementById('courseDesc').value = '';
    document.getElementById('courseCategory').value = '';
    logActivity(`Created new course: ${title}`);
    loadInstructorDashboard();
}

async function loadCoursePerformance(courseId, title) {
    document.getElementById('perfTitle').innerText = `Performance: ${title}`;
    const res = await fetch(`${API_URL}/instructor/courses/${courseId}/performance`);
    const data = await res.json();
    
    const tbody = document.getElementById('instructorPerfTableBody');
    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4">No assessment data found.</td></tr>';
    } else {
        tbody.innerHTML = data.map(d => `
            <tr>
                <td>${d.Name}</td>
                <td>${d.Assessment}</td>
                <td>${d.Score}</td>
                <td>${d.MaxScore}</td>
            </tr>
        `).join('');
    }

    // Load logs for this instructor's students
    const logsRes = await fetch(`${API_URL}/instructor/${currentUser.UserID}/logs`);
    const logs = await logsRes.json();
    const lBody = document.getElementById('instructorLogsTableBody');
    lBody.innerHTML = logs.map(l => `
        <tr>
            <td><small>${new Date(l.Timestamp).toLocaleString()}</small></td>
            <td>${l.UserName}</td>
            <td>${l.Action}</td>
        </tr>
    `).join('');
}

// ==========================================
// Student Module
// ==========================================
let currentAccessId = null;

async function loadStudentDashboard() {
    switchView('studentView');
    
    // 1. Load AI Recommendations (TF-IDF Content Based Filtering)
    const recRes = await fetch(`${API_URL}/student/${currentUser.UserID}/ai_recommendations`);
    const recData = await recRes.json();
    const recDiv = document.getElementById('studentRecommendations');
    recDiv.innerHTML = recData.map(c => `
        <div class="rec-card">
            <h4>${c.Title}</h4>
            <span class="cat">${c.Category}</span>
            <p>${c.Description}</p>
            <button class="btn-sm btn-outline w-100" onclick="enrollCourse(${c.CourseID}, '${c.Title}')">Enroll Now</button>
        </div>
    `).join('');
    
    if (recData.length === 0) recDiv.innerHTML = '<p>No recommendations available yet.</p>';

    // 2. Load Enrolled
    const enRes = await fetch(`${API_URL}/student/${currentUser.UserID}/courses`);
    const enrolled = await enRes.json();
    const enList = document.getElementById('studentEnrolledList');
    enList.innerHTML = enrolled.map(c => `
        <li>
            <div>
                <h4>${c.Title}</h4>
                <small>Enrolled: ${new Date(c.EnrollmentDate).toLocaleDateString()}</small>
            </div>
            <button class="btn-sm btn-primary" onclick="accessCourse(${c.CourseID}, '${c.Title}', '${c.Category}')">Access Course</button>
        </li>
    `).join('');

    // 3. Browse Catalog
    const bRes = await fetch(`${API_URL}/student/courses/browse`);
    const browse = await bRes.json();
    const bList = document.getElementById('studentBrowseList');
    bList.innerHTML = browse.filter(c => !enrolled.find(e => e.CourseID === c.CourseID)).map(c => `
        <li>
            <div>
                <h4>${c.Title} <span class="cat">${c.Category}</span></h4>
                <small>By: ${c.InstructorName}</small>
            </div>
            <button class="btn-sm btn-success" onclick="enrollCourse(${c.CourseID}, '${c.Title}')">Enroll</button>
        </li>
    `).join('');
}

async function enrollCourse(courseId, title) {
    await fetch(`${API_URL}/student/enroll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: currentUser.UserID, courseId })
    });
    
    // Global tracking
    logActivity(`Registered for Course: ${title}`);
    
    // Recommendation engine interest tracking
    await fetch(`${API_URL}/student/interactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: currentUser.UserID, courseId, interactionType: 'Enrolled' })
    });
    loadStudentDashboard();
}

// ==============================================
// COURSE LESSON VIEWER
// ==============================================
let currentModules = [];
let currentModuleIndex = 0;
let completedModules = new Set();

async function accessCourse(courseId, title, category) {
    currentAccessId = courseId;
    logActivity(`Accessed Course: ${title}`);
    
    // Fetch modules from backend API
    const res = await fetch(`${API_URL}/courses/${courseId}/modules`);
    currentModules = await res.json();
    
    // Hide main grid, show viewer
    document.getElementById('studentMainGrid').style.display = 'none';
    document.getElementById('courseAccessModal').style.display = 'block';
    
    // Build sidebar course header
    document.getElementById('sidebarCourseHeader').innerHTML = `
        <div class="sidebar-course-info">
            <h3>${title}</h3>
            <small><span class="cat">${category}</span></small>
            <br><small style="color: var(--text-muted); margin-top: 0.5rem; display: block;">${currentModules.length} Lessons</small>
        </div>
        <h4>Course Modules</h4>
    `;
    
    // Build module list
    renderModuleList();
    
    // Auto-open first module
    if (currentModules.length > 0) {
        loadLesson(0);
    }
}

function renderModuleList() {
    const list = document.getElementById('moduleList');
    list.innerHTML = currentModules.map((m, i) => `
        <li class="${i === currentModuleIndex ? 'active' : ''} ${completedModules.has(m.ModuleID) ? 'completed' : ''}" 
            onclick="loadLesson(${i})">
            <span class="mod-icon">${completedModules.has(m.ModuleID) ? '✅' : '📖'}</span>
            <span>${m.Title}</span>
            <span class="mod-duration">${m.Duration}</span>
        </li>
    `).join('');
}

function loadLesson(index) {
    currentModuleIndex = index;
    const m = currentModules[index];
    renderModuleList();
    
    // Format content: detect code blocks (lines indented with spaces)
    const formattedContent = m.Content
        .split('\n')
        .map(line => {
            if (line.match(/^\s{2,}/) || line.trim().startsWith('--') || 
                line.trim().startsWith('SELECT') || line.trim().startsWith('INSERT') ||
                line.trim().startsWith('from ') || line.trim().startsWith('import ') ||
                line.trim().startsWith('const ') || line.trim().startsWith('def ') ||
                line.trim().startsWith('<!')) {
                return `<code style="display:block; background: rgba(0,0,0,0.3); padding: 0 0.5rem; border-left: 2px solid var(--primary); font-family: monospace; font-size: 0.85rem; color: #a5f3fc;">${escapeHtml(line)}</code>`;
            }
            return line;
        })
        .join('\n');

    document.getElementById('lessonContent').innerHTML = `
        <div class="lesson-header">
            <p class="meta">Lesson ${index + 1} of ${currentModules.length} &bull; ${m.Duration}</p>
            <h2>${m.Title}</h2>
        </div>
        <div class="lesson-body">${formattedContent}</div>
        <div class="lesson-nav">
            ${index > 0 ? `<button class="btn-outline" onclick="loadLesson(${index - 1})">&#8592; Previous</button>` : '<span></span>'}
            <button class="btn-success btn-sm" onclick="markComplete(${m.ModuleID}, ${index})">Mark Complete ✓</button>
            ${index < currentModules.length - 1 ? `<button class="btn-primary" onclick="loadLesson(${index + 1})">Next &#8594;</button>` : '<span style="color: var(--success); font-weight: 600;">🎉 Course Complete!</span>'}
        </div>
    `;
}

function markComplete(moduleId, index) {
    completedModules.add(moduleId);
    renderModuleList();
    logActivity(`Completed Module: "${currentModules[index].Title}"`);
    // Also record interaction for recommendation engine
    fetch(`${API_URL}/student/interactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: currentUser.UserID, courseId: currentAccessId, interactionType: 'Completed_Module' })
    });
    // Refresh lesson view to show updated button states
    loadLesson(index);
}

function escapeHtml(text) {
    return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function closeCourseAccess() {
    document.getElementById('studentMainGrid').style.display = 'grid';
    document.getElementById('courseAccessModal').style.display = 'none';
    completedModules = new Set();
    currentModules = [];
    currentModuleIndex = 0;
}


// Simulates studying and triggers an interaction for recommendation engine
async function simulateActivity(type, courseId) {
    if(!courseId) return;
    await fetch(`${API_URL}/student/interactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: currentUser.UserID, courseId, interactionType: type })
    });
    logActivity(`Completed Module in Course`);
    alert(`Activity "${type}" logged for Recommendation Engine!`);
}

// NLP AI Search Bar
let searchTimeout;
function handleSearch(e) {
    clearTimeout(searchTimeout);
    const query = e.target.value;
    
    if(query.trim() === '') {
        return clearSearch();
    }
    
    searchTimeout = setTimeout(async () => {
        logActivity(`Searched for: "${query}"`); // Log the search query globally for staff
        
        const res = await fetch(`${API_URL}/search/courses?q=${encodeURIComponent(query)}`);
        const results = await res.json();
        
        document.getElementById('aiRecommendationsContainer').style.display = 'none';
        document.getElementById('searchResultsContainer').style.display = 'block';
        
        const resDiv = document.getElementById('searchResults');
        if(results.length === 0) {
            resDiv.innerHTML = '<p>No results found via AI search.</p>';
        } else {
            resDiv.innerHTML = results.map(c => `
                <div class="rec-card">
                    <h4>${c.Title}</h4>
                    <span class="cat">${c.Category}</span>
                    <button class="btn-sm btn-outline w-100" onclick="enrollCourse(${c.CourseID}, '${c.Title}')">Enroll Now</button>
                </div>
            `).join('');
        }
    }, 800); // debounce 800ms
}

function clearSearch() {
    document.getElementById('searchInput').value = '';
    document.getElementById('searchResultsContainer').style.display = 'none';
    document.getElementById('aiRecommendationsContainer').style.display = 'block';
}

// Global Logger
async function logActivity(action) {
    if(!currentUser) return;
    await fetch(`${API_URL}/log_activity`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.UserID, action })
    });
}
