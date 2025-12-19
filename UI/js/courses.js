// courses.html JavaScript logic

UIUtils.checkAuth();

let courses = [];

// Load user info
async function loadUserInfo() {
    try {
        const user = await AuthService.getMe();
        document.getElementById('userEmail').textContent = user.email;
        document.getElementById('userRole').textContent = user.roles?.join(', ') || 'Student';
        document.getElementById('userInitial').textContent = user.email.charAt(0).toUpperCase();

        // Hide add button if not admin
        if (!UIUtils.hasRole(['admin'])) {
            document.getElementById('addCourseBtn').style.display = 'none';
        }
    } catch (error) {
        console.error('Failed to load user info:', error);
    }
}

// Load courses using SOAP
async function loadCourses() {
    try {
        courses = await CourseService.getAllCourses();
        renderCourses(courses);
    } catch (error) {
        console.error('Failed to load courses:', error);
        document.getElementById('coursesGrid').innerHTML = `
            <div class="col-span-full bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg">
                <p class="font-semibold">Failed to load courses</p>
                <p class="text-sm mt-1">${error.message}</p>
            </div>
        `;
    }
}

// Render courses
function renderCourses(coursesToRender) {
    const grid = document.getElementById('coursesGrid');

    if (coursesToRender.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full text-center py-12">
                <svg class="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
                </svg>
                <p class="text-gray-500 text-lg">No courses found</p>
            </div>
        `;
        return;
    }

    const isAdmin = UIUtils.hasRole(['admin']);

    grid.innerHTML = coursesToRender.map(course => `
        <div class="bg-white rounded-xl shadow-lg p-6 hover-lift smooth-transition card">
            <div class="flex items-start justify-between mb-4">
                <div class="w-12 h-12 rounded-lg gradient-bg-2 flex items-center justify-center text-white font-bold text-lg">
                    ${course.title?.charAt(0) || 'C'}
                </div>
                ${isAdmin ? `
                    <button onclick="deleteCourse('${course.id}')" class="text-red-600 hover:text-red-800">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                ` : ''}
            </div>
            
            <h3 class="text-xl font-bold text-gray-800 mb-2">${course.title || 'Untitled'}</h3>
            <p class="text-gray-600 text-sm mb-4 line-clamp-3">${course.description || 'No description'}</p>
            
            <div class="flex items-center justify-between pt-4 border-t border-gray-200">
                <div class="flex items-center space-x-2">
                    <svg class="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    <span class="text-sm font-semibold text-gray-700">${course.credits || 0} Credits</span>
                </div>
                <span class="text-xs text-gray-500">ID: ${course.id}</span>
            </div>
        </div>
    `).join('');
}

// Add course button
document.getElementById('addCourseBtn').addEventListener('click', () => {
    document.getElementById('courseForm').reset();
    document.getElementById('courseModal').classList.remove('hidden');
});

// Close modal
document.getElementById('closeModal').addEventListener('click', () => {
    document.getElementById('courseModal').classList.add('hidden');
});

document.getElementById('cancelBtn').addEventListener('click', () => {
    document.getElementById('courseModal').classList.add('hidden');
});

// Submit form - SOAP Request
document.getElementById('courseForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const formError = document.getElementById('formError');
    formError.classList.add('hidden');

    const title = document.getElementById('title').value;
    const description = document.getElementById('description').value;
    const credits = parseInt(document.getElementById('credits').value);

    try {
        await CourseService.addCourse(title, description, credits);
        UIUtils.showNotification('Course created successfully', 'success');
        document.getElementById('courseModal').classList.add('hidden');
        loadCourses();
    } catch (error) {
        formError.textContent = error.message || 'Failed to create course';
        formError.classList.remove('hidden');
    }
});

// Delete course - SOAP Request
window.deleteCourse = async (id) => {
    if (confirm('Are you sure you want to delete this course?')) {
        try {
            await CourseService.deleteCourse(id);
            UIUtils.showNotification('Course deleted successfully', 'success');
            loadCourses();
        } catch (error) {
            UIUtils.showNotification('Failed to delete course: ' + error.message, 'error');
        }
    }
};

// Logout
document.getElementById('logoutBtn').addEventListener('click', async () => {
    await AuthService.logout();
});

// Initialize
loadUserInfo();
loadCourses();
