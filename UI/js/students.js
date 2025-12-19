// students.html JavaScript logic

UIUtils.checkAuth();

let students = [];
let editingStudentId = null;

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

// Load students
async function loadStudents() {
    try {
        students = await StudentService.getAllStudents();
        renderStudents(students);
    } catch (error) {
        console.error('Failed to load students:', error);
        document.getElementById('studentsTableBody').innerHTML = `
            <tr>
                <td colspan="6" class="px-6 py-12 text-center text-red-600">
                    Failed to load students. ${error.message}
                </td>
            </tr>
        `;
    }
}

// Render students table
function renderStudents(studentsToRender) {
    const tbody = document.getElementById('studentsTableBody');

    if (studentsToRender.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="px-6 py-12 text-center text-gray-500">
                    No students found
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = studentsToRender.map(student => `
        <tr class="table-row smooth-transition">
            <td class="px-6 py-4">
                <div class="flex items-center">
                    <div class="w-10 h-10 rounded-full gradient-bg flex items-center justify-center text-white font-semibold mr-3">
                        ${student.prenom?.charAt(0) || 'S'}
                    </div>
                    <div>
                        <p class="font-semibold text-gray-800">${student.nom} ${student.prenom}</p>
                    </div>
                </div>
            </td>
            <td class="px-6 py-4 text-gray-600">${student.contacts?.email || 'N/A'}</td>
            <td class="px-6 py-4 text-gray-600">${student.promotion || 'N/A'}</td>
            <td class="px-6 py-4 text-gray-600">${student.specialite || 'N/A'}</td>
            <td class="px-6 py-4 text-gray-600">${student.contacts?.phone || 'N/A'}</td>
            <td class="px-6 py-4 text-right">
                <button onclick="editStudent('${student._id}')" class="text-blue-600 hover:text-blue-800 mr-3">
                    <svg class="w-5 h-5 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                    </svg>
                </button>
                <button onclick="deleteStudent('${student._id}')" class="text-red-600 hover:text-red-800">
                    <svg class="w-5 h-5 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </td>
        </tr>
    `).join('');
}

// Search students
document.getElementById('searchInput').addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    const filtered = students.filter(s =>
        s.nom?.toLowerCase().includes(query) ||
        s.prenom?.toLowerCase().includes(query) ||
        s.contacts?.email?.toLowerCase().includes(query) ||
        s.specialite?.toLowerCase().includes(query)
    );
    renderStudents(filtered);
});

// Add student button
document.getElementById('addStudentBtn').addEventListener('click', () => {
    editingStudentId = null;
    document.getElementById('modalTitle').textContent = 'Add Student';
    document.getElementById('studentForm').reset();
    // Show password field for new students
    document.getElementById('passwordField').style.display = 'block';
    document.getElementById('password').required = true;
    document.getElementById('studentModal').classList.remove('hidden');
});

// Close modal
document.getElementById('closeModal').addEventListener('click', () => {
    document.getElementById('studentModal').classList.add('hidden');
});

document.getElementById('cancelBtn').addEventListener('click', () => {
    document.getElementById('studentModal').classList.add('hidden');
});

// Submit form
document.getElementById('studentForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const formError = document.getElementById('formError');
    formError.classList.add('hidden');

    const studentData = {
        nom: document.getElementById('nom').value,
        prenom: document.getElementById('prenom').value,
        promotion: document.getElementById('promotion').value,
        specialite: document.getElementById('specialite').value,
        contacts: {
            email: document.getElementById('studentEmail').value,
            phone: document.getElementById('phone').value
        }
    };

    // Add password only when creating new student
    if (!editingStudentId) {
        studentData.password = document.getElementById('password').value;
    }

    try {
        if (editingStudentId) {
            await StudentService.updateStudent(editingStudentId, studentData);
            UIUtils.showNotification('Student updated successfully', 'success');
        } else {
            await StudentService.createStudent(studentData);
            UIUtils.showNotification('Student created successfully', 'success');
        }

        document.getElementById('studentModal').classList.add('hidden');
        loadStudents();
    } catch (error) {
        formError.textContent = error.message || 'Failed to save student';
        formError.classList.remove('hidden');
    }
});

// Edit student
window.editStudent = async (id) => {
    editingStudentId = id;
    const student = students.find(s => s._id === id);

    if (student) {
        document.getElementById('modalTitle').textContent = 'Edit Student';
        document.getElementById('nom').value = student.nom;
        document.getElementById('prenom').value = student.prenom;
        document.getElementById('promotion').value = student.promotion;
        document.getElementById('specialite').value = student.specialite;
        document.getElementById('studentEmail').value = student.contacts?.email || '';
        document.getElementById('phone').value = student.contacts?.phone || '';
        // Hide password field when editing (we don't change passwords here)
        document.getElementById('passwordField').style.display = 'none';
        document.getElementById('password').required = false;
        document.getElementById('studentModal').classList.remove('hidden');
    }
};

// Delete student
window.deleteStudent = async (id) => {
    if (confirm('Are you sure you want to delete this student?')) {
        try {
            await StudentService.deleteStudent(id);
            UIUtils.showNotification('Student deleted successfully', 'success');
            loadStudents();
        } catch (error) {
            UIUtils.showNotification('Failed to delete student: ' + error.message, 'error');
        }
    }
};

// Logout
document.getElementById('logoutBtn').addEventListener('click', async () => {
    await AuthService.logout();
});

// Initialize
loadUserInfo();
loadStudents();
