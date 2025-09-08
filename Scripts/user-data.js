/**
 * Get the current logged-in user data
 * @returns {Object|null} User object or null if not logged in
 */
function getCurrentUser() {
    const userData = sessionStorage.getItem('currentUser');
    if (userData) {
        try {
            return JSON.parse(userData);
        } catch (error) {
            console.error('Error parsing user data:', error);
            return null;
        }
    }
    return null;
}

/**
 * Check if user is logged in
 * @returns {boolean} True if user is logged in
 */
function isLoggedIn() {
    return getCurrentUser() !== null;
}

/**
 * Get current user's role
 * @returns {string} User role or empty string
 */
function getCurrentUserRole() {
    const user = getCurrentUser();
    return user ? user.role : '';
}

/**
 * Get current user's full name
 * @returns {string} User's full name or username
 */
function getCurrentUserName() {
    const user = getCurrentUser();
    if (!user) return '';

    return user.fullName || user.firstName || user.username || '';
}

/**
 * Check if current user has specific role
 * @param {string} requiredRole - Role to check against
 * @returns {boolean} True if user has the required role
 */
function hasRole(requiredRole) {
    const userRole = getCurrentUserRole().toLowerCase();
    return userRole === requiredRole.toLowerCase();
}

/**
 * Redirect to login if not authenticated
 */
function requireAuth() {
    if (!isLoggedIn()) {
        window.location.href = 'index.html';
        return false;
    }
    return true;
}

/**
 * Logout current user
 */
function logout() {
    sessionStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

/**
 * Update user data in session (useful for profile updates)
 * @param {Object} updates - Object with fields to update
 */
function updateUserData(updates) {
    const currentUser = getCurrentUser();
    if (currentUser) {
        const updatedUser = { ...currentUser, ...updates };
        sessionStorage.setItem('currentUser', JSON.stringify(updatedUser));
    }
}

// Auto-redirect to login if not authenticated
document.addEventListener('DOMContentLoaded', function () {
    requireAuth();
});

const currentUser = getCurrentUser() || { name: "Guest User" };

/*
This will contain:
    {
        id: "123",
        username: "johndoe",
        firstName: "John",
        lastName: "Doe",
        role: "customer",
        status: "active",
        fullName: "John Doe",
    }
*/