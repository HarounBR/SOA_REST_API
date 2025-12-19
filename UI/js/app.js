// API Configuration
const API_BASE_URL = 'http://localhost:8080';

// API Endpoints
const API = {
    AUTH: {
        REGISTER: `${API_BASE_URL}/v1/auth/register`,
        LOGIN: `${API_BASE_URL}/v1/auth/login`,
        REFRESH: `${API_BASE_URL}/v1/auth/refresh`,
        LOGOUT: `${API_BASE_URL}/v1/auth/logout`,
        ME: `${API_BASE_URL}/v1/auth/me`
    },
    STUDENTS: {
        CREATE: `${API_BASE_URL}/v1/students/createStudent`,
        GET_ALL: `${API_BASE_URL}/v1/students/AllStudents`,
        SEARCH: `${API_BASE_URL}/v1/students/SearchStudents`,
        GET_ONE: (id) => `${API_BASE_URL}/v1/students/oneStudent/${id}`,
        UPDATE: (id) => `${API_BASE_URL}/v1/students/updateStudent/${id}`,
        DELETE: (id) => `${API_BASE_URL}/v1/students/deleteStudent/${id}`,
        DELETE_ALL: `${API_BASE_URL}/v1/students/deleteAllStudents`
    },
    COURSES: `${API_BASE_URL}/v1/courses`
};

// Token Management
const TokenManager = {
    getToken() {
        return localStorage.getItem('accessToken');
    },

    setToken(token) {
        localStorage.setItem('accessToken', token);
    },

    getRefreshToken() {
        return localStorage.getItem('refreshToken');
    },

    setRefreshToken(token) {
        localStorage.setItem('refreshToken', token);
    },

    clearTokens() {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
    },

    getUserRole() {
        const token = this.getToken();
        if (!token) return null;

        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.roles || [];
        } catch (e) {
            return null;
        }
    },

    isAuthenticated() {
        return !!this.getToken();
    }
};

// HTTP Request Utility
async function makeRequest(url, options = {}) {
    const token = TokenManager.getToken();

    const defaultHeaders = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
    };

    const config = {
        ...options,
        headers: {
            ...defaultHeaders,
            ...options.headers
        }
    };

    try {
        const response = await fetch(url, config);

        if (response.status === 401) {
            // Token expired, try to refresh
            const refreshed = await refreshAccessToken();
            if (refreshed) {
                // Retry the request with new token
                config.headers['Authorization'] = `Bearer ${TokenManager.getToken()}`;
                const retryResponse = await fetch(url, config);
                return handleResponse(retryResponse);
            } else {
                // Refresh failed, redirect to login
                TokenManager.clearTokens();
                window.location.href = '/UI/index.html';
                throw new Error('Session expired');
            }
        }

        return handleResponse(response);
    } catch (error) {
        console.error('Request failed:', error);
        throw error;
    }
}

async function handleResponse(response) {
    const contentType = response.headers.get('content-type');

    if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Request failed');
        }
        return data;
    } else if (contentType && contentType.includes('text/xml')) {
        const text = await response.text();
        if (!response.ok) {
            throw new Error('SOAP request failed');
        }
        return text;
    } else {
        const text = await response.text();
        if (!response.ok) {
            throw new Error(text || 'Request failed');
        }
        return text;
    }
}

async function refreshAccessToken() {
    const refreshToken = TokenManager.getRefreshToken();
    if (!refreshToken) return false;

    try {
        const response = await fetch(API.AUTH.REFRESH, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken })
        });

        if (response.ok) {
            const data = await response.json();
            TokenManager.setToken(data.accessToken);
            return true;
        }
        return false;
    } catch (error) {
        return false;
    }
}

// Auth Service
const AuthService = {
    async login(email, password) {
        const data = await makeRequest(API.AUTH.LOGIN, {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        TokenManager.setToken(data.accessToken);
        if (data.refreshToken) {
            TokenManager.setRefreshToken(data.refreshToken);
        }

        return data;
    },

    async register(email, password, roles = ['student']) {
        return await makeRequest(API.AUTH.REGISTER, {
            method: 'POST',
            body: JSON.stringify({ email, password, roles })
        });
    },

    async logout() {
        try {
            await makeRequest(API.AUTH.LOGOUT, { method: 'POST' });
        } finally {
            TokenManager.clearTokens();
            window.location.href = '/';
        }
    },

    async getMe() {
        return await makeRequest(API.AUTH.ME);
    }
};

// Student Service
const StudentService = {
    async createStudent(studentData) {
        return await makeRequest(API.STUDENTS.CREATE, {
            method: 'POST',
            body: JSON.stringify(studentData)
        });
    },

    async getAllStudents() {
        return await makeRequest(API.STUDENTS.GET_ALL);
    },

    async searchStudents(query) {
        return await makeRequest(`${API.STUDENTS.SEARCH}?q=${encodeURIComponent(query)}`);
    },

    async getStudentById(id) {
        return await makeRequest(API.STUDENTS.GET_ONE(id));
    },

    async updateStudent(id, studentData) {
        return await makeRequest(API.STUDENTS.UPDATE(id), {
            method: 'PUT',
            body: JSON.stringify(studentData)
        });
    },

    async deleteStudent(id) {
        return await makeRequest(API.STUDENTS.DELETE(id), {
            method: 'DELETE'
        });
    },

    async deleteAllStudents() {
        return await makeRequest(API.STUDENTS.DELETE_ALL, {
            method: 'DELETE'
        });
    }
};

// SOAP Utilities for Course Service
const SOAPService = {
    createEnvelope(body) {
        return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:gs="http://example.com/courseservice">
   <soapenv:Header/>
   <soapenv:Body>
      ${body}
   </soapenv:Body>
</soapenv:Envelope>`;
    },

    parseResponse(xmlString) {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlString, 'text/xml');
        return xmlDoc;
    },

    extractCourses(xmlDoc) {
        const courses = [];
        const courseNodes = xmlDoc.getElementsByTagName('ns2:course');

        for (let node of courseNodes) {
            courses.push({
                id: node.getElementsByTagName('ns2:id')[0]?.textContent,
                title: node.getElementsByTagName('ns2:title')[0]?.textContent,
                description: node.getElementsByTagName('ns2:description')[0]?.textContent,
                credits: parseInt(node.getElementsByTagName('ns2:credits')[0]?.textContent)
            });
        }

        return courses;
    },

    extractCourse(xmlDoc) {
        const courseNode = xmlDoc.getElementsByTagName('ns2:course')[0];
        if (!courseNode) return null;

        return {
            id: courseNode.getElementsByTagName('ns2:id')[0]?.textContent,
            title: courseNode.getElementsByTagName('ns2:title')[0]?.textContent,
            description: courseNode.getElementsByTagName('ns2:description')[0]?.textContent,
            credits: parseInt(courseNode.getElementsByTagName('ns2:credits')[0]?.textContent)
        };
    }
};

// Course Service (SOAP)
const CourseService = {
    async getAllCourses() {
        const soapBody = '<gs:getAllCoursesRequest/>';
        const envelope = SOAPService.createEnvelope(soapBody);

        const xmlResponse = await makeRequest(API.COURSES, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/xml',
                'Authorization': `Bearer ${TokenManager.getToken()}`
            },
            body: envelope
        });

        const xmlDoc = SOAPService.parseResponse(xmlResponse);
        return SOAPService.extractCourses(xmlDoc);
    },

    async getCourse(id) {
        const soapBody = `<gs:getCourseRequest><gs:id>${id}</gs:id></gs:getCourseRequest>`;
        const envelope = SOAPService.createEnvelope(soapBody);

        const xmlResponse = await makeRequest(API.COURSES, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/xml',
                'Authorization': `Bearer ${TokenManager.getToken()}`
            },
            body: envelope
        });

        const xmlDoc = SOAPService.parseResponse(xmlResponse);
        return SOAPService.extractCourse(xmlDoc);
    },

    async addCourse(title, description, credits) {
        const soapBody = `<gs:addCourseRequest>
            <gs:title>${title}</gs:title>
            <gs:description>${description}</gs:description>
            <gs:credits>${credits}</gs:credits>
        </gs:addCourseRequest>`;
        const envelope = SOAPService.createEnvelope(soapBody);

        const xmlResponse = await makeRequest(API.COURSES, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/xml',
                'Authorization': `Bearer ${TokenManager.getToken()}`
            },
            body: envelope
        });

        const xmlDoc = SOAPService.parseResponse(xmlResponse);
        return SOAPService.extractCourse(xmlDoc);
    },

    async deleteCourse(id) {
        const soapBody = `<gs:deleteCourseRequest><gs:id>${id}</gs:id></gs:deleteCourseRequest>`;
        const envelope = SOAPService.createEnvelope(soapBody);

        const xmlResponse = await makeRequest(API.COURSES, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/xml',
                'Authorization': `Bearer ${TokenManager.getToken()}`
            },
            body: envelope
        });

        return xmlResponse;
    }
};

// UI Utilities
const UIUtils = {
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 0.5rem;
            color: white;
            font-weight: 500;
            z-index: 9999;
            animation: slideIn 0.3s ease-out;
            background: ${type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : '#3b82f6'};
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    },

    hasRole(requiredRoles) {
        const userRoles = TokenManager.getUserRole();
        if (!userRoles) return false;

        return requiredRoles.some(role => userRoles.includes(role));
    },

    checkAuth() {
        if (!TokenManager.isAuthenticated()) {
            window.location.href = '/UI/index.html';
            return false;
        }
        return true;
    }
};
