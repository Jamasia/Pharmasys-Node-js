// Sample drug data
//PRODUCT LOOKUP DATABASE====
let products = [];
async function loadDrugData() {
    products = await parseDrugDatabaseCSV();
    console.log(products);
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
            return {
                id: columns[0]?.trim() || '',
                manufacturer: columns[1]?.trim() || '',
                quantity: parseInt(columns[2]) || 0,
                drugName: columns[3]?.trim() || '',
                genericName: columns[4]?.trim() || '',
                dosageForm: columns[5]?.trim() || '',
                size: columns[6]?.trim() || '',
                unit: columns[7]?.trim() || '',
                purchasePrice: columns[8]?.trim() || '',
                sellingPrice: columns[9]?.trim() || '',
                expiry: columns[10]?.trim() || '',
                batchNumber: columns[11]?.trim() || '',
                lastUpdated: columns[12]?.trim() || ''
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
let editingRow = null;
let recentActivities = [];

// Initialize the page
document.addEventListener('DOMContentLoaded', function () {
    loadProducts();
    loadUserProfile();
});

function loadUserProfile() {
    document.getElementById('employeeName').textContent = currentUser.fullName;
    document.getElementById('employeeUsername').textContent = "@" + currentUser.username;
}

function updateDashboardSummary() {
    const totalProducts = products.length;
    const lowStock = products.filter(drug => drug.quantity > 0 && drug.quantity < 20).length;
    const outOfStock = products.filter(drug => drug.quantity === 0).length;
    const wellStocked = products.filter(drug => drug.quantity >= 20).length;

    document.getElementById('totalProducts').textContent = totalProducts;
    document.getElementById('lowStockCount').textContent = lowStock;
    document.getElementById('outOfStockCount').textContent = outOfStock;
    document.getElementById('wellStockedCount').textContent = wellStocked;
}

function showSection(section) {
    // Update nav buttons
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.classList.add('active');

    // Hide all sections
    document.querySelectorAll('.section').forEach(sec => {
        sec.classList.remove('active');
    });

    // Show selected section
    document.getElementById(section).classList.add('active');

    // Show/hide add button and initialize products table if needed
    const addBtn = document.getElementById('addBtn');
    if (section === 'products') {
        addBtn.style.display = 'block';
        loadProducts(); // Initialize table when switching to products section
    } else {
        addBtn.style.display = 'none';
    }
    updateDashboardSummary();
}

function loadProducts() {
    const tbody = document.getElementById('productTableBody');

    tbody.innerHTML = filteredProducts.map(drug => `
                <tr class="product-row" data-id="${drug.id}">
                    <td>${drug.id}</td>
                    <td>${drug.manufacturer}</td>
                    <td class="drug-name">${drug.drugName}</td>
                    <td>${drug.genericName}</td>
                    <td>${drug.dosageForm}</td>
                    <td>${drug.size}</td>
                    <td>${drug.unit}</td>
                    <td>${drug.purchasePrice}</td>
                    <td>${drug.sellingPrice}</td>
                    <td>${formatDate(drug.expiry)}</td>
                    <td>${formatDate(drug.lastUpdated)}</td>
                    <td>${drug.batchNumber}</td>
                    <td class="quantity-cell">
                        <span class="quantity-display ${getStockClass(drug.quantity)}">${drug.quantity}</span>
                        <input type="number" class="quantity-input" value="${drug.quantity}" min="0" style="display: none;">
                    </td>
                    <td>
                        <button class="edit-btn" onclick="editQuantity('${drug.id}')">Edit</button>
                        <button class="save-btn" onclick="saveQuantity('${drug.id}')" style="display: none;">Save</button>
                        <button class="cancel-btn" onclick="cancelEdit('${drug.id}')" style="display: none;">Cancel</button>
                    </td>
                </tr>
            `).join('');
}

function getStockClass(quantity) {
    if (quantity === 0) return 'stock-out';
    if (quantity < 20) return 'stock-low';
    return 'stock-high';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function editQuantity(drugId) {
    if (editingRow) {
        showNotification('Please save or cancel the current edit first.', 'warning');
        return;
    }

    editingRow = drugId;
    const row = document.querySelector(`[data-id="${drugId}"]`);
    const quantityCell = row.querySelector('.quantity-cell');
    const display = quantityCell.querySelector('.quantity-display');
    const input = quantityCell.querySelector('.quantity-input');
    const editBtn = row.querySelector('.edit-btn');
    const saveBtn = row.querySelector('.save-btn');
    const cancelBtn = row.querySelector('.cancel-btn');

    display.style.display = 'none';
    input.style.display = 'inline-block';
    input.focus();
    input.select();

    editBtn.style.display = 'none';
    saveBtn.style.display = 'inline-block';
    cancelBtn.style.display = 'inline-block';
}

function saveQuantity(drugId) {
    const row = document.querySelector(`[data-id="${drugId}"]`);
    const input = row.querySelector('.quantity-input');
    const newQuantity = parseInt(input.value);

    if (isNaN(newQuantity) || newQuantity < 0) {
        showNotification('Please enter a valid quantity (0 or greater).', 'warning');
        return;
    }

    // Update the drug quantity
    const drug = products.find(d => d.id === drugId);
    if (drug) {
        const oldQuantity = drug.quantity;
        drug.quantity = newQuantity;

        // Add to recent activities
        addRecentActivity(`Updated ${drug.drugName} quantity from ${oldQuantity} to ${newQuantity}`);

        // Update filtered products as well
        const filteredDrug = filteredProducts.find(d => d.id === drugId);
        if (filteredDrug) {
            filteredDrug.quantity = newQuantity;
        }
    }

    cancelEdit(drugId);
    updateDashboardSummary();
    loadProducts();
    showNotification('Quantity updated successfully!', 'success');
}

function cancelEdit(drugId) {
    editingRow = null;
    const row = document.querySelector(`[data-id="${drugId}"]`);
    const quantityCell = row.querySelector('.quantity-cell');
    const display = quantityCell.querySelector('.quantity-display');
    const input = quantityCell.querySelector('.quantity-input');
    const editBtn = row.querySelector('.edit-btn');
    const saveBtn = row.querySelector('.save-btn');
    const cancelBtn = row.querySelector('.cancel-btn');

    // Reset input to original value
    const drug = products.find(d => d.id === drugId);
    if (drug) {
        input.value = drug.quantity;
    }

    display.style.display = 'inline-block';
    input.style.display = 'none';

    editBtn.style.display = 'inline-block';
    saveBtn.style.display = 'none';
    cancelBtn.style.display = 'none';
}

function searchProducts(event) {
    if (event.key === 'Enter') {
        performSearch();
    }
}

function performSearch() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();

    if (searchTerm === '') {
        filteredProducts = [...products];
    } else {
        filteredProducts = products.filter(drug =>
            drug.drugName.toLowerCase().includes(searchTerm) ||
            drug.genericName.toLowerCase().includes(searchTerm) ||
            drug.manufacturer.toLowerCase().includes(searchTerm) ||
            drug.batchNumber.toLowerCase().includes(searchTerm) ||
            drug.id.toLowerCase().includes(searchTerm)
        );
    }

    loadProducts();

    if (searchTerm !== '') {
        addRecentActivity(`Searched for "${searchTerm}" - ${filteredProducts.length} results found`);
    }
}

function clearSearch() {
    document.getElementById('searchInput').value = '';
    document.getElementById('sortBy').value = '';
    filteredProducts = [...products];
    loadProducts();
    addRecentActivity('Cleared search filters');
}

function sortProducts() {
    const sortBy = document.getElementById('sortBy').value;

    if (sortBy === '') {
        filteredProducts.sort((a, b) => a.id.localeCompare(b.id));
    } else if (sortBy === 'name') {
        filteredProducts.sort((a, b) => a.drugName.localeCompare(b.drugName));
    } else if (sortBy === 'manufacturer') {
        filteredProducts.sort((a, b) => a.manufacturer.localeCompare(b.manufacturer));
    } else if (sortBy === 'quantity') {
        filteredProducts.sort((a, b) => b.quantity - a.quantity);
    } else if (sortBy === 'expiration') {
        filteredProducts.sort((a, b) => new Date(a.expiry) - new Date(b.expiry));
    }

    loadProducts();
    addRecentActivity(`Sorted products by ${sortBy || 'ID'}`);
}

function openAddModal() {
    document.getElementById('addModal').style.display = 'block';
}

function closeAddModal() {
    document.getElementById('addModal').style.display = 'none';
    document.getElementById('addDrugForm').reset();
}

function submitNewDrug() {
    const manufacturer = document.getElementById('newManufacturer').value.trim();
    const drugName = document.getElementById('newDrugName').value.trim();
    const genericName = document.getElementById('newGenericName').value.trim();
    const dosageForm = document.getElementById('newDosageForm').value;
    const expiration = document.getElementById('newExpiration').value;
    const batch = document.getElementById('newBatch').value.trim();
    const quantity = document.getElementById('newQuantity').value;

    if (!manufacturer || !drugName || !genericName || !dosageForm || !expiration || !batch || !quantity) {
        showNotification('Please fill in all required fields.', 'warning');
        return;
    }

    // Check if expiration date is in the future
    const expirationDate = new Date(expiration);
    const today = new Date();
    if (expirationDate <= today) {
        showNotification('Expiration date must be in the future.', 'warning');
        return;
    }

    // Simulate sending request to admin
    addRecentActivity(`Requested addition of new drug: ${drugName} (${genericName})`);

    closeAddModal();
    showNotification('New drug request sent to administrator for approval!', 'info');
}

function addRecentActivity(activity) {
    const timestamp = new Date().toLocaleString();
    recentActivities.unshift({
        text: activity,
        timestamp: timestamp
    });

    // Keep only last 5 activities
    if (recentActivities.length > 5) {
        recentActivities = recentActivities.slice(0, 5);
    }

    updateRecentActivities();
}

function updateRecentActivities() {
    const container = document.getElementById('recentActivity');

    if (recentActivities.length === 0) {
        container.innerHTML = '<p style="color: #6c757d;">Welcome! Use the Product Lookup section to search and manage inventory.</p>';
    } else {
        container.innerHTML = recentActivities.map(activity => `
                    <div style="padding: 10px 0; border-bottom: 1px solid #f0f0f0;">
                        <div style="font-weight: 500; color: #2c3e50;">${activity.text}</div>
                        <div style="font-size: 12px; color: #6c757d; margin-top: 5px;">${activity.timestamp}</div>
                    </div>
                `).join('');
    }
}

function showNotification(message, type) {
    // Remove existing notifications
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    // Remove notification after 4 seconds
    setTimeout(() => {
        notification.remove();
    }, 4000);
}

function logout() {
    if (confirm('Are you sure you want to log out?')) {
        showNotification('Logging out...', 'info');
        setTimeout(() => {
            alert('You have been logged out.');

            window.location.href = "index.html";
        }, 1000);
    }
}

// Click outside modal to close
window.onclick = function (event) {
    const modal = document.getElementById('addModal');
    if (event.target === modal) {
        closeAddModal();
    }
}

// Handle Enter key in search
document.getElementById('searchInput').addEventListener('keypress', function (event) {
    if (event.key === 'Enter') {
        performSearch();
    }
});

// Handle ESC key to close modal
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
        const modal = document.getElementById('addModal');
        if (modal.style.display === 'block') {
            closeAddModal();
        }
    }
});

// Add initial activity for demonstration
setTimeout(() => {
    addRecentActivity('System initialized successfully');
}, 1000);