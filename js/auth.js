// auth.js
// Handles route protection and RBAC (Role-Based Access Control)

document.addEventListener('DOMContentLoaded', () => {
    const isAuthenticated = sessionStorage.getItem('authenticated');
    const userRole = sessionStorage.getItem('userRole'); // 'super_admin', 'admin', 'editor', 'viewer'
    const currentPath = window.location.pathname;
    const isLoginPage = currentPath.endsWith('login.html') || currentPath.endsWith('index.html') || currentPath === '/';

    // 1. Redirect if not authenticated (and not on a public page)
    if (isAuthenticated !== 'true' && !isLoginPage) {
        window.location.href = 'login.html';
        return;
    }

    // 2. Redirect away from login if already authenticated
    if (isAuthenticated === 'true' && isLoginPage) {
        window.location.href = 'dashboard.html';
        return;
    }

    // 3. Apply Role-Based UI Constraints
    if (!isLoginPage) {
        applyRoleConstraints(userRole);
    }
});

function applyRoleConstraints(role) {
    const currentPath = window.location.pathname;

    // Viewers cannot see add forms
    if (role === 'viewer') {
        const forms = document.querySelectorAll('form');
        forms.forEach(f => {
            const container = f.closest('.lg\\:col-span-1');
            if (container) {
                container.style.display = 'none'; // Hide the form container
            }
        });
        
        // Expand the list view to take full width if forms are hidden
        const listContainers = document.querySelectorAll('.lg\\:col-span-2');
        listContainers.forEach(l => {
            l.classList.remove('lg:col-span-2');
            l.classList.add('lg:col-span-3'); // Take full width (3 cols)
        });
    }

    // Admin/Super Admin only pages
    if (currentPath.endsWith('users.html')) {
        if (role !== 'admin' && role !== 'super_admin') {
            alert('You do not have permission to access User Management.');
            window.location.href = 'dashboard.html';
        }
    }
}

// Global logout function
window.logout = function() {
    sessionStorage.removeItem('authenticated');
    sessionStorage.removeItem('userRole');
    sessionStorage.removeItem('username');
    sessionStorage.removeItem('fullName');
    sessionStorage.removeItem('profilePictureUrl');
    window.location.href = 'index.html';
};
