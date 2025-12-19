// dashboard.html JavaScript logic

// Check authentication
UIUtils.checkAuth();

// Load user info
async function loadUserInfo() {
    try {
        const user = await AuthService.getMe();
        document.getElementById('userEmail').textContent = user.email;
        document.getElementById('userRole').textContent = user.roles?.join(', ') || 'Student';
        document.getElementById('userInitial').textContent = user.email.charAt(0).toUpperCase();
    } catch (error) {
        console.error('Failed to load user info:', error);
    }
}

// Load dashboard stats
async function loadStats() {
    try {
        // Load students count
        const students = await StudentService.getAllStudents();
        document.getElementById('totalStudents').textContent = students.length || 0;
    } catch (error) {
        console.error('Failed to load students:', error);
        document.getElementById('totalStudents').textContent = '0';
    }

    try {
        // Load courses count
        const courses = await CourseService.getAllCourses();
        document.getElementById('totalCourses').textContent = courses.length || 0;
    } catch (error) {
        console.error('Failed to load courses:', error);
        document.getElementById('totalCourses').textContent = '0';
    }
}

// Logout handler
document.getElementById('logoutBtn').addEventListener('click', async () => {
    await AuthService.logout();
});

// Initialize
loadUserInfo();
loadStats();
