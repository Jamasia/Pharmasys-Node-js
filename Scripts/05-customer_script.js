//USER DATA=============================================================
document.addEventListener('DOMContentLoaded', function () {
    // Check if user is logged in
    if (!isLoggedIn()) {
        window.location.href = 'index.html';
        return;
    }

    // Display user info
    const userNameElement = document.getElementById('userName');
    if (userNameElement) {
        userNameElement.textContent = getCurrentUserName();
    }

});

// Example: Logout functionality
function handleLogout() {
    logout(); // This will clear session and redirect to login
}


function updateProfile(newData) {
    updateUserData(newData);
    // User data is now updated in session
}

//PRODUCT LOOKUP DATABASE====

let products = [];

async function loadDrugData() {
    products = await parseDrugDatabaseCSV();
    console.log(products); // Fixed variable name
    filteredProducts = [...products];
}

// Parse CSV
async function parseDrugDatabaseCSV() {
    try {
        const response = await fetch('SQL sheets/DrugDatabase.csv');
        if (!response.ok) throw new Error('Failed to load CSV file');

        const csvData = await response.text();

        // Split into lines and remove empty lines
        const lines = csvData.split('\n').filter(line => line.trim() !== '');

        // Skip header row and parse data
        const dataRows = lines.slice(1);

        const dataArray = dataRows.map(row => {
            const columns = row.split(',');
            const rowArray = [
                columns[1]?.trim(),  // Manufacturer
                columns[3]?.trim(),  // Drug Name
                columns[4]?.trim(),  // Generic Name
                columns[5]?.trim(),  // Dosage Form
                columns[6]?.trim(),  // Size
                columns[7]?.trim(),  // Unit
                columns[9]?.trim(),  // Price (Selling Price)
                columns[2]?.trim()   // Quantity
            ];

            return {
                manufacturer: rowArray[0] || '',
                drugName: rowArray[1] || '',
                genericName: rowArray[2] || '',
                dosageForm: rowArray[3] || '',
                size: rowArray[4] || '',
                unit: rowArray[5] || '',
                price: parseFloat(rowArray[6]) || 0,
                quantity: parseInt(rowArray[7]) || 0
            };

        });

        return dataArray;

    } catch (error) {
        console.error('Error reading or parsing CSV file:', error);
        return [];
    }
}

// Call the function
loadDrugData();

let filteredProducts = [...products];
let recentSearches = [];

// Initialize the page
document.addEventListener('DOMContentLoaded', async function () {
    // Load user information
    document.getElementById('accountName').textContent = currentUser.firstName + " " + currentUser.lastName;
    document.getElementById('accountusername').textContent = "@" + currentUser.username;

    // Load products from CSV
    await loadDrugData();
    loadProducts();
    updateRecentsList();
});

//PRODUCT LOADUP===============================
function loadProducts() {
    const tbody = document.getElementById('productTableBody');

    if (filteredProducts.length === 0) {
        tbody.innerHTML = `
                    <tr>
                        <td colspan="8" class="empty-state">
                            <div class="empty-state-icon">🔍</div>
                            <div>No products found matching your search criteria.</div>
                        </td>
                    </tr>
                `;
        return;
    }

    tbody.innerHTML = filteredProducts.map(product => `
                <tr class="product-row">
                    <td>${product.manufacturer}</td>
                    <td class="drug-name">${product.drugName}</td>
                    <td>${product.genericName}</td>
                    <td>${product.dosageForm}</td>
                    <td>${product.size}</td>
                    <td>${product.unit}</td>
                    <td class="price">₱${product.price.toFixed(2)}</td>
                    <td class="${getStockClass(product.quantity)}">${getStockText(product.quantity)}</td>
                </tr>
            `).join('');
}

function getStockClass(quantity) {
    if (quantity === 0) return 'stock-out';
    if (quantity < 20) return 'stock-low';
    return 'stock-high';
}

function getStockText(quantity) {
    if (quantity === 0) return 'Out of Stock';
    if (quantity < 20) return `Low Stock (${quantity})`;
    return `In Stock (${quantity})`;
}

function searchProducts(event) {
    if (event && event.key !== 'Enter') return;
    performSearch();
}

function performSearch() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();

    if (searchTerm === '') {
        filteredProducts = [...products];
    } else {
        filteredProducts = products.filter(product =>
            product.drugName.toLowerCase().includes(searchTerm) ||
            product.genericName.toLowerCase().includes(searchTerm) ||
            product.manufacturer.toLowerCase().includes(searchTerm) ||
            product.dosageForm.toLowerCase().includes(searchTerm)
        );

        // Add to recent searches if it's a valid search
        if (searchTerm.length > 2) {
            addToRecents(searchTerm);
        }
    }
    loadProducts();
}

function clearSearch() {
    document.getElementById('searchInput').value = '';
    document.getElementById('sortBy').value = '';
    filteredProducts = [...products];
    loadProducts();
}

function quickSearch(term) {
    document.getElementById('searchInput').value = term;
    performSearch();
}

function sortProducts() {
    const sortBy = document.getElementById('sortBy').value;

    switch (sortBy) {
        case 'name':
            filteredProducts.sort((a, b) => a.drugName.localeCompare(b.drugName));
            break;
        case 'manufacturer':
            filteredProducts.sort((a, b) => a.manufacturer.localeCompare(b.manufacturer));
            break;
        case 'price-low':
            filteredProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            filteredProducts.sort((a, b) => b.price - a.price);
            break;
        case 'stock':
            filteredProducts.sort((a, b) => b.quantity - a.quantity);
            break;
    }

    loadProducts();
}

function addToRecents(searchTerm) {
    if (!searchTerm || recentSearches.includes(searchTerm)) return;

    // Add to beginning of array
    recentSearches.unshift(searchTerm);

    // Keep only last 5 searches
    if (recentSearches.length > 5) {
        recentSearches = recentSearches.slice(0, 5);
    }

    updateRecentsList();
}

function updateRecentsList() {
    const recentsList = document.getElementById('recentsList');

    if (recentSearches.length === 0) {
        recentsList.innerHTML = `
                    <li style="text-align: center; color: #999; padding: 20px;">
                        No recent searches yet
                    </li>
                `;
        return;
    }

    recentsList.innerHTML = recentSearches.map(search => {
        // Find a matching product to show details
        const matchingProduct = products.find(p =>
            p.drugName.toLowerCase().includes(search.toLowerCase()) ||
            p.genericName.toLowerCase().includes(search.toLowerCase())
        );

        const details = matchingProduct
            ? `${matchingProduct.dosageForm} • ${matchingProduct.size}`
            : 'Search term';

        return `
                    <li class="recent-item" onclick="quickSearch('${search}')">
                        <div class="recent-item-name">${search}</div>
                        <div class="recent-item-details">${details}</div>
                    </li>
                `;
    }).join('');
}

// Modal functions
function openChangePasswordModal() {
    document.getElementById('changePasswordModal').style.display = 'block';
}

function closeChangePasswordModal() {
    document.getElementById('changePasswordModal').style.display = 'none';
    document.getElementById('changePasswordForm').reset();
}

function changePassword(event) {
    event.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Basic validation
    if (newPassword !== confirmPassword) {
        alert('New passwords do not match. Please try again.');
        return;
    }

    if (newPassword.length < 4) {
        alert('New password must be at least 8 characters long.');
        return;
    }

    if (currentPassword === 'currentpass123') { // Mock current password validation
        alert('Password changed successfully!');
        closeChangePasswordModal();
    } else {
        alert('Current password is incorrect. Please try again.');
    }
}

// Close modal when clicking outside of it
window.onclick = function (event) {
    const modal = document.getElementById('changePasswordModal');
    if (event.target == modal) {
        closeChangePasswordModal();
    }
}

function logout() {
    if (confirm('Are you sure you want to log out?')) {
        alert('Logging out...');

        window.location.href = "index.html";
    }
}

// Initialize the page
document.addEventListener('DOMContentLoaded', function () {
    // Load user information
    document.getElementById('accountName').textContent = currentUser.firstName + " " + currentUser.lastName;
    document.getElementById('accountusername').textContent = "@" + currentUser.username;

    loadProducts();
    updateRecentsList();
});