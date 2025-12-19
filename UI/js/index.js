// index.html JavaScript logic

// Check if already logged in
if (TokenManager.isAuthenticated()) {
    window.location.href = 'dashboard.html';
}

// Login Form Handler
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('errorMessage');
    const buttonText = document.getElementById('loginButtonText');
    const buttonLoader = document.getElementById('loginButtonLoader');

    // Show loading state
    buttonText.classList.add('hidden');
    buttonLoader.classList.remove('hidden');
    errorDiv.classList.add('hidden');

    try {
        await AuthService.login(email, password);
        window.location.href = 'dashboard.html';
    } catch (error) {
        errorDiv.textContent = error.message || 'Login failed. Please check your credentials.';
        errorDiv.classList.remove('hidden');
    } finally {
        buttonText.classList.remove('hidden');
        buttonLoader.classList.add('hidden');
    }
});

// Register Modal Handlers
document.getElementById('registerLink').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('registerModal').classList.remove('hidden');
});

document.getElementById('closeModal').addEventListener('click', () => {
    document.getElementById('registerModal').classList.add('hidden');
});

// Register Form Handler
document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const role = document.getElementById('registerRole').value;
    const errorDiv = document.getElementById('registerError');

    errorDiv.classList.add('hidden');

    try {
        await AuthService.register(email, password, [role]);
        UIUtils.showNotification('Account created successfully! Please login.', 'success');
        document.getElementById('registerModal').classList.add('hidden');
        document.getElementById('email').value = email;
    } catch (error) {
        errorDiv.textContent = error.message || 'Registration failed. Please try again.';
        errorDiv.classList.remove('hidden');
    }
});

// Close modal on backdrop click
document.getElementById('registerModal').addEventListener('click', (e) => {
    if (e.target.id === 'registerModal') {
        document.getElementById('registerModal').classList.add('hidden');
    }
});
