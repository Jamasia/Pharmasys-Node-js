// Complete Signup Script with CSV Database Functions
// This script handles both frontend validation and CSV database operations

// Global variables
let existingUsers = [];
const CSV_FILE_PATH = 'SQL sheets/LoginData.csv';

// Validation rules
const validation = {
    fullName: {
        minLength: 2,
        maxLength: 50,
        pattern: /^[a-zA-Z\s'-]+$/
    },
    username: {
        minLength: 3,
        maxLength: 20,
        pattern: /^[a-zA-Z0-9_-]+$/
    },
    password: {
        minLength: 4,
        maxLength: 50,
        requireNumbers: true,
        requireLetters: true
    }
};

// Initialize the signup system
document.addEventListener('DOMContentLoaded', function() {
    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', handleSignup);
    }
    loadCSVData();
    setupRealTimeValidation();
});

// Load CSV data from file
async function loadCSVData() {
    try {
        // For Node.js environment or when running on a server
        if (typeof require !== 'undefined') {
            const fs = require('fs').promises;
            const csvText = await fs.readFile(CSV_FILE_PATH, 'utf8');
            parseCSVData(csvText);
        } 
        // For browser environment with fetch API
        else {
            const response = await fetch(CSV_FILE_PATH);
            if (response.ok) {
                const csvText = await response.text();
                parseCSVData(csvText);
            } else {
                throw new Error('Failed to load CSV file');
            }
        }
    } catch (error) {
        console.warn('Could not load CSV file, using sample data:', error.message);
        // Fallback to sample data if file cannot be loaded
        const sampleData = `ID,role,Username,Password,Status,FirstName,LastName
1,Admin,admin,admin123,Active,John,Smith
2,Employee,emp1,emp123,Active,Jane,Doe  
3,Customer,cust1,cust123,Active,Bob,Johnson
4,Customer,user1,pass123,Active,Alice,Brown`;
        parseCSVData(sampleData);
    }
}

// Parse CSV data into JavaScript objects
function parseCSVData(csvText) {
    try {
        const lines = csvText.trim().split('\n');
        const headers = lines[0].split(',').map(h => h.trim());
        
        existingUsers = [];
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim());
            const user = {};
            headers.forEach((header, index) => {
                user[header] = values[index] || '';
            });
            existingUsers.push(user);
        }
        console.log('CSV database loaded:', existingUsers.length, 'users');
    } catch (error) {
        console.error('Error parsing CSV data:', error);
        showError('Error loading user database.');
    }
}

// Save updated data back to CSV file
async function saveCSVData() {
    try {
        const csvContent = convertToCSV(existingUsers);
        
        // For Node.js environment
        if (typeof require !== 'undefined') {
            const fs = require('fs').promises;
            await fs.writeFile(CSV_FILE_PATH, csvContent, 'utf8');
            console.log('CSV file updated successfully');
            return true;
        }
        // For browser environment, send to server endpoint
        else {
            const response = await fetch('/api/update-csv', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ csvContent: csvContent })
            });
            
            if (response.ok) {
                console.log('CSV file updated successfully via API');
                return true;
            } else {
                throw new Error('Failed to update CSV via API');
            }
        }
    } catch (error) {
        console.error('Error saving CSV file:', error);
        showError('Failed to save user data. Please try again.');
        return false;
    }
}

// Convert JavaScript objects back to CSV format
function convertToCSV(users) {
    if (users.length === 0) return '';
    
    const headers = Object.keys(users[0]);
    const csvRows = [headers.join(',')];
    
    users.forEach(user => {
        const values = headers.map(header => {
            const value = user[header] || '';
            // Escape commas and quotes in CSV values
            if (value.includes(',') || value.includes('"')) {
                return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
        });
        csvRows.push(values.join(','));
    });
    
    return csvRows.join('\n');
}

// Setup real-time validation for better UX
function setupRealTimeValidation() {
    const fullNameInput = document.getElementById('fullName');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');

    // Full name validation
    if (fullNameInput) {
        fullNameInput.addEventListener('blur', () => validateFullName());
        fullNameInput.addEventListener('input', () => clearFieldError('fullName'));
    }

    // Username validation
    if (usernameInput) {
        usernameInput.addEventListener('blur', () => validateUsername());
        usernameInput.addEventListener('input', () => clearFieldError('username'));
    }

    // Password validation with strength indicator
    if (passwordInput) {
        passwordInput.addEventListener('input', () => {
            clearFieldError('password');
            updatePasswordStrength();
        });
        passwordInput.addEventListener('blur', () => validatePassword());
    }

    // Confirm password validation
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', () => {
            clearFieldError('confirmPassword');
            if (confirmPasswordInput.value.length > 0) {
                validateConfirmPassword();
            }
        });
        confirmPasswordInput.addEventListener('blur', () => validateConfirmPassword());
    }
}

// Handle signup form submission
async function handleSignup(event) {
    event.preventDefault();
    
    // Clear previous messages
    clearMessages();
    
    // Get form values
    const fullName = document.getElementById('fullName').value.trim();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    // Validate all fields
    const isValid = validateAllFields(fullName, username, password, confirmPassword);
    
    if (!isValid) {
        showError('Please correct the errors above and try again.');
        return;
    }
    
    // Show loading state
    setLoadingState(true);
    
    try {
        // Create user account and save to CSV
        await createUserAccount(fullName, username, password);
    } catch (error) {
        console.error('Error creating account:', error);
        showError('Failed to create account. Please try again.');
    } finally {
        setLoadingState(false);
    }
}

// Validate all form fields
function validateAllFields(fullName, username, password, confirmPassword) {
    let isValid = true;
    
    if (!validateFullName(fullName)) isValid = false;
    if (!validateUsername(username)) isValid = false;
    if (!validatePassword(password)) isValid = false;
    if (!validateConfirmPassword(confirmPassword, password)) isValid = false;
    
    return isValid;
}

// Validate full name
function validateFullName(value = null) {
    const fullName = value || document.getElementById('fullName').value.trim();
    const field = document.getElementById('fullName');
    
    if (!fullName) {
        showFieldError('fullName', 'Full name is required.');
        setFieldState(field, 'error');
        return false;
    }
    
    if (fullName.length < validation.fullName.minLength) {
        showFieldError('fullName', `Full name must be at least ${validation.fullName.minLength} characters.`);
        setFieldState(field, 'error');
        return false;
    }
    
    if (fullName.length > validation.fullName.maxLength) {
        showFieldError('fullName', `Full name must be less than ${validation.fullName.maxLength} characters.`);
        setFieldState(field, 'error');
        return false;
    }
    
    if (!validation.fullName.pattern.test(fullName)) {
        showFieldError('fullName', 'Full name can only contain letters, spaces, hyphens, and apostrophes.');
        setFieldState(field, 'error');
        return false;
    }
    
    // Check if it contains both first and last name
    const nameParts = fullName.split(' ').filter(part => part.length > 0);
    if (nameParts.length < 2) {
        showFieldError('fullName', 'Please enter both first and last name.');
        setFieldState(field, 'error');
        return false;
    }
    
    setFieldState(field, 'success');
    return true;
}

// Validate username
function validateUsername(value = null) {
    const username = value || document.getElementById('username').value.trim();
    const field = document.getElementById('username');
    
    if (!username) {
        showFieldError('username', 'Username is required.');
        setFieldState(field, 'error');
        return false;
    }
    
    if (username.length < validation.username.minLength) {
        showFieldError('username', `Username must be at least ${validation.username.minLength} characters.`);
        setFieldState(field, 'error');
        return false;
    }
    
    if (username.length > validation.username.maxLength) {
        showFieldError('username', `Username must be less than ${validation.username.maxLength} characters.`);
        setFieldState(field, 'error');
        return false;
    }
    
    if (!validation.username.pattern.test(username)) {
        showFieldError('username', 'Username can only contain letters, numbers, underscores, and hyphens.');
        setFieldState(field, 'error');
        return false;
    }
    
    // Check if username already exists
    if (isUsernameExists(username)) {
        showFieldError('username', 'This username is already taken. Please choose a different one.');
        setFieldState(field, 'error');
        return false;
    }
    
    setFieldState(field, 'success');
    return true;
}

// Validate password
function validatePassword(value = null) {
    const password = value || document.getElementById('password').value;
    const field = document.getElementById('password');
    
    if (!password) {
        showFieldError('password', 'Password is required.');
        setFieldState(field, 'error');
        return false;
    }
    
    if (password.length < validation.password.minLength) {
        showFieldError('password', `Password must be at least ${validation.password.minLength} characters.`);
        setFieldState(field, 'error');
        return false;
    }
    
    if (password.length > validation.password.maxLength) {
        showFieldError('password', `Password must be less than ${validation.password.maxLength} characters.`);
        setFieldState(field, 'error');
        return false;
    }
    
    // Check password strength requirements
    const hasNumbers = /\d/.test(password);
    const hasLetters = /[a-zA-Z]/.test(password);
    
    if (validation.password.requireNumbers && !hasNumbers) {
        showFieldError('password', 'Password must contain at least one number.');
        setFieldState(field, 'error');
        return false;
    }
    
    if (validation.password.requireLetters && !hasLetters) {
        showFieldError('password', 'Password must contain at least one letter.');
        setFieldState(field, 'error');
        return false;
    }
    
    setFieldState(field, 'success');
    return true;
}

// Validate confirm password
function validateConfirmPassword(confirmValue = null, passwordValue = null) {
    const confirmPassword = confirmValue || document.getElementById('confirmPassword').value;
    const password = passwordValue || document.getElementById('password').value;
    const field = document.getElementById('confirmPassword');
    
    if (!confirmPassword) {
        showFieldError('confirmPassword', 'Please confirm your password.');
        setFieldState(field, 'error');
        return false;
    }
    
    if (confirmPassword !== password) {
        showFieldError('confirmPassword', 'Passwords do not match.');
        setFieldState(field, 'error');
        return false;
    }
    
    setFieldState(field, 'success');
    return true;
}

// Update password strength indicator
function updatePasswordStrength() {
    const password = document.getElementById('password').value;
    const strengthDiv = document.getElementById('passwordStrength');

    if (!password) {
        strengthDiv.textContent = '';
        strengthDiv.className = 'password-strength';
        return;
    }

    // Count letters, numbers, and special characters
    const letters = (password.match(/[a-zA-Z]/g) || []).length;
    const numbers = (password.match(/[0-9]/g) || []).length;
    const specials = (password.match(/[!@#$%^&*(),.?":{}|<>]/g) || []).length;

    const total = password.length;
    let strengthText = "";
    let strengthClass = "";

    // Weak: 1–2 characters
    if (total <= 2) {
        strengthText = "Weak password";
        strengthClass = "strength-weak";
    }
    // Medium: 2–3 characters AND contains at least 1 letter or 1 number/special
    else if (total <= 3 && (letters > 0 || numbers > 0 || specials > 0)) {
        strengthText = "Medium strength password";
        strengthClass = "strength-medium";
    }
    // Strong: ≥4 characters AND (≥2 letters AND ≥2 numbers/specials)
    else if (total >= 4 && letters >= 2 && (numbers + specials) >= 2) {
        strengthText = "Strong password";
        strengthClass = "strength-strong";
    }
    // Otherwise, it's medium
    else {
        strengthText = "Medium strength password";
        strengthClass = "strength-medium";
    }

    strengthDiv.textContent = strengthText;
    strengthDiv.className = `password-strength ${strengthClass}`;
}

// Check if username already exists
function isUsernameExists(username) {
    return existingUsers.some(user => 
        user.Username && user.Username.toLowerCase() === username.toLowerCase()
    );
}

// Create new user account and save to CSV
async function createUserAccount(fullName, username, password) {
    try {
        // Parse full name into first and last name
        const nameParts = fullName.trim().split(' ');
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(' ') || '';
        
        // Generate new ID
        const newId = Math.max(...existingUsers.map(u => parseInt(u.ID) || 0)) + 1;
        
        // Create new user object
        const newUser = {
            ID: newId.toString(),
            role: 'Customer', // Automatically set to Customer
            Username: username,
            Password: password,
            Status: 'Active', // Automatically set to Active
            FirstName: firstName,
            LastName: lastName
        };
        
        // Add to existing users array
        existingUsers.push(newUser);
        
        // Save to CSV file
        const saveSuccess = await saveCSVData();
        
        if (saveSuccess) {
            console.log('New user created and saved:', newUser);
            showSuccess(`Account created successfully! Welcome, ${firstName}!`);
            
            // Redirect to login page after delay
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
        } else {
            // Remove from array if save failed
            existingUsers.pop();
            showError('Failed to save account. Please try again.');
        }
        
    } catch (error) {
        console.error('Error creating user account:', error);
        showError('An error occurred while creating your account. Please try again.');
        throw error;
    }
}

// Utility functions for UI management
function showFieldError(fieldName, message) {
    const errorDiv = document.getElementById(`${fieldName}Error`);
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
    }
}

function clearFieldError(fieldName) {
    const errorDiv = document.getElementById(`${fieldName}Error`);
    const field = document.getElementById(fieldName);
    
    if (errorDiv) {
        errorDiv.style.display = 'none';
        errorDiv.textContent = '';
    }
    
    if (field) {
        field.classList.remove('error', 'success');
    }
}

function setFieldState(field, state) {
    if (field) {
        field.classList.remove('error', 'success');
        if (state) {
            field.classList.add(state);
        }
    }
}

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.innerHTML = message;
        errorDiv.style.display = 'block';
    }
}

function showSuccess(message) {
    const successDiv = document.getElementById('successMessage');
    if (successDiv) {
        successDiv.innerHTML = message;
        successDiv.style.display = 'block';
    }
}

function clearMessages() {
    const errorDiv = document.getElementById('errorMessage');
    const successDiv = document.getElementById('successMessage');
    
    if (errorDiv) {
        errorDiv.style.display = 'none';
        errorDiv.innerHTML = '';
    }
    
    if (successDiv) {
        successDiv.style.display = 'none';
        successDiv.innerHTML = '';
    }
}

function setLoadingState(isLoading) {
    const button = document.getElementById('signupButton');
    const buttonText = document.querySelector('.button-text');
    const loading = document.querySelector('.loading');
    
    if (button && buttonText) {
        if (isLoading) {
            button.disabled = true;
            button.classList.add('loading');
            buttonText.textContent = 'Creating Account...';
            if (loading) loading.style.display = 'inline-block';
        } else {
            button.disabled = false;
            button.classList.remove('loading');
            buttonText.textContent = 'Sign Up';
            if (loading) loading.style.display = 'none';
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        loadCSVData,
        saveCSVData,
        parseCSVData,
        convertToCSV,
        createUserAccount,
        isUsernameExists,
        validation
    };
}
