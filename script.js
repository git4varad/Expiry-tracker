// ============================================
// Smart Grocery Expiry Tracker - Main Script
// ============================================

// Storage key for localStorage
const STORAGE_KEY = 'groceryItems';

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

/**
 * Initialize the application
 */
function initializeApp() {
    setupNavigation();
    setupFormValidation();
    setupCameraFeature();
    loadDashboard();
    
    // Set today's date as default for purchase date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('purchase-date').value = today;
}

/**
 * Setup navigation between pages
 */
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.getAttribute('data-page');
            showPage(page);
        });
    });
}

/**
 * Show a specific page and hide others
 * @param {string} pageId - The ID of the page to show
 */
function showPage(pageId) {
    // Hide all pages
    const pages = document.querySelectorAll('.page-section');
    pages.forEach(page => page.classList.remove('active'));
    
    // Show selected page
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // Update active nav link
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-page') === pageId) {
            link.classList.add('active');
        }
    });
    
    // Reload dashboard if showing dashboard page
    if (pageId === 'dashboard') {
        loadDashboard();
    }
}

/**
 * Setup form validation
 */
function setupFormValidation() {
    const form = document.getElementById('item-form');
    const purchaseDateInput = document.getElementById('purchase-date');
    const expiryDateInput = document.getElementById('expiry-date');
    
    // Validate expiry date cannot be before purchase date
    purchaseDateInput.addEventListener('change', () => {
        validateDateRange();
    });
    
    expiryDateInput.addEventListener('change', () => {
        validateDateRange();
    });
    
    // Handle form submission
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (validateDateRange()) {
            addItem();
        }
    });
}

/**
 * Validate that expiry date is not before purchase date
 * @returns {boolean} - True if valid, false otherwise
 */
function validateDateRange() {
    const purchaseDate = document.getElementById('purchase-date').value;
    const expiryDate = document.getElementById('expiry-date').value;
    const expiryInput = document.getElementById('expiry-date');
    
    if (purchaseDate && expiryDate) {
        const purchase = new Date(purchaseDate);
        const expiry = new Date(expiryDate);
        
        if (expiry < purchase) {
            expiryInput.setCustomValidity('Expiry date cannot be before purchase date');
            expiryInput.reportValidity();
            return false;
        }
    }
    
    expiryInput.setCustomValidity('');
    return true;
}

/**
 * Clear the form
 */
function clearForm() {
    document.getElementById('item-form').reset();
    document.getElementById('scan-result').classList.add('hidden');
    document.getElementById('scan-result').textContent = '';
    
    // Reset purchase date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('purchase-date').value = today;
}

/**
 * Add a new grocery item
 */
function addItem() {
    const form = document.getElementById('item-form');
    const formData = new FormData(form);
    
    const item = {
        id: Date.now().toString(),
        itemName: formData.get('itemName'),
        category: formData.get('category'),
        purchaseDate: formData.get('purchaseDate'),
        expiryDate: formData.get('expiryDate'),
        isUsed: false,
        createdAt: new Date().toISOString()
    };
    
    // Get existing items from localStorage
    const items = getItems();
    items.push(item);
    
    // Save to localStorage
    saveItems(items);
    
    // Show success message
    alert('Item added successfully!');
    
    // Clear form
    clearForm();
    
    // Redirect to dashboard
    showPage('dashboard');
}

/**
 * Get all items from localStorage
 * @returns {Array} - Array of grocery items
 */
function getItems() {
    const itemsJson = localStorage.getItem(STORAGE_KEY);
    return itemsJson ? JSON.parse(itemsJson) : [];
}

/**
 * Save items to localStorage
 * @param {Array} items - Array of grocery items to save
 */
function saveItems(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

/**
 * Load and display dashboard
 */
function loadDashboard() {
    const items = getItems();
    updateStatistics(items);
    displayItems(items);
}

/**
 * Update statistics on dashboard
 * @param {Array} items - Array of grocery items
 */
function updateStatistics(items) {
    const activeItems = items.filter(item => !item.isUsed);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let expiringSoon = 0;
    let expired = 0;
    
    activeItems.forEach(item => {
        const expiryDate = new Date(item.expiryDate);
        expiryDate.setHours(0, 0, 0, 0);
        const daysRemaining = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        
        if (daysRemaining < 0) {
            expired++;
        } else if (daysRemaining <= 2) {
            expiringSoon++;
        }
    });
    
    document.getElementById('total-items').textContent = activeItems.length;
    document.getElementById('expiring-soon').textContent = expiringSoon;
    document.getElementById('expired-count').textContent = expired;
}

/**
 * Display items in the table
 * @param {Array} items - Array of grocery items
 */
function displayItems(items) {
    const tbody = document.getElementById('items-tbody');
    const emptyState = document.getElementById('empty-state');
    
    // Clear existing rows
    tbody.innerHTML = '';
    
    if (items.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');
    
    // Sort items: expired first, then expiring soon, then by expiry date
    const sortedItems = [...items].sort((a, b) => {
        if (a.isUsed !== b.isUsed) {
            return a.isUsed ? 1 : -1;
        }
        
        const dateA = new Date(a.expiryDate);
        const dateB = new Date(b.expiryDate);
        return dateA - dateB;
    });
    
    sortedItems.forEach(item => {
        const row = createItemRow(item);
        tbody.appendChild(row);
    });
}

/**
 * Create a table row for an item
 * @param {Object} item - Grocery item object
 * @returns {HTMLElement} - Table row element
 */
function createItemRow(item) {
    const row = document.createElement('tr');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiryDate = new Date(item.expiryDate);
    expiryDate.setHours(0, 0, 0, 0);
    const daysRemaining = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
    
    // Determine status
    let status, statusClass, rowClass;
    if (item.isUsed) {
        status = 'Used';
        statusClass = 'status-used';
        rowClass = 'used';
    } else if (daysRemaining < 0) {
        status = 'Expired';
        statusClass = 'status-expired';
        rowClass = 'expired';
    } else if (daysRemaining <= 2) {
        status = 'Expiring Soon';
        statusClass = 'status-warning';
        rowClass = 'expiring-soon';
    } else {
        status = 'Good';
        statusClass = 'status-good';
        rowClass = '';
    }
    
    if (rowClass) {
        row.classList.add(rowClass);
    }
    
    // Format dates
    const purchaseDateFormatted = formatDate(item.purchaseDate);
    const expiryDateFormatted = formatDate(item.expiryDate);
    
    row.innerHTML = `
        <td>${escapeHtml(item.itemName)}</td>
        <td>${escapeHtml(item.category)}</td>
        <td>${purchaseDateFormatted}</td>
        <td>${expiryDateFormatted}</td>
        <td>${item.isUsed ? '-' : (daysRemaining < 0 ? 'Expired' : daysRemaining)}</td>
        <td><span class="status-badge ${statusClass}">${status}</span></td>
        <td>
            <div class="table-actions">
                ${!item.isUsed ? `<button class="btn btn-used" onclick="markAsUsed('${item.id}')">Mark as Used</button>` : ''}
                <button class="btn btn-danger" onclick="deleteItem('${item.id}')">Delete</button>
            </div>
        </td>
    `;
    
    return row;
}

/**
 * Format date string to readable format
 * @param {string} dateString - ISO date string
 * @returns {string} - Formatted date string
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} - Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Mark an item as used
 * @param {string} itemId - ID of the item to mark as used
 */
function markAsUsed(itemId) {
    if (confirm('Mark this item as used?')) {
        const items = getItems();
        const item = items.find(i => i.id === itemId);
        if (item) {
            item.isUsed = true;
            saveItems(items);
            loadDashboard();
        }
    }
}

/**
 * Delete an item
 * @param {string} itemId - ID of the item to delete
 */
function deleteItem(itemId) {
    if (confirm('Are you sure you want to delete this item?')) {
        const items = getItems();
        const filteredItems = items.filter(i => i.id !== itemId);
        saveItems(filteredItems);
        loadDashboard();
    }
}

// ============================================
// Camera and OCR Functionality
// ============================================

let stream = null;

/**
 * Setup camera feature
 */
function setupCameraFeature() {
    const scanBtn = document.getElementById('scan-btn');
    const closeCameraBtn = document.getElementById('close-camera');
    const cancelCameraBtn = document.getElementById('cancel-camera');
    const captureBtn = document.getElementById('capture-btn');
    const modal = document.getElementById('camera-modal');
    
    scanBtn.addEventListener('click', openCamera);
    closeCameraBtn.addEventListener('click', closeCamera);
    cancelCameraBtn.addEventListener('click', closeCamera);
    captureBtn.addEventListener('click', capturePhoto);
    
    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeCamera();
        }
    });
}

/**
 * Open camera modal and start video stream
 */
async function openCamera() {
    const modal = document.getElementById('camera-modal');
    const video = document.getElementById('camera-video');
    const processingStatus = document.getElementById('processing-status');
    
    modal.classList.remove('hidden');
    processingStatus.classList.add('hidden');
    
    try {
        // Request camera access
        stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'environment' // Use back camera on mobile
            }
        });
        
        video.srcObject = stream;
        video.play();
    } catch (error) {
        console.error('Error accessing camera:', error);
        alert('Unable to access camera. Please ensure you have granted camera permissions.');
        closeCamera();
    }
}

/**
 * Close camera modal and stop video stream
 */
function closeCamera() {
    const modal = document.getElementById('camera-modal');
    const video = document.getElementById('camera-video');
    const processingStatus = document.getElementById('processing-status');
    
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    
    video.srcObject = null;
    modal.classList.add('hidden');
    processingStatus.classList.add('hidden');
}

/**
 * Capture photo and process with OCR
 */
async function capturePhoto() {
    const video = document.getElementById('camera-video');
    const canvas = document.getElementById('camera-canvas');
    const processingStatus = document.getElementById('processing-status');
    const scanResult = document.getElementById('scan-result');
    
    // Show processing status
    processingStatus.classList.remove('hidden');
    
    // Draw video frame to canvas
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    
    // Close camera
    closeCamera();
    
    try {
        // Convert canvas to image data
        const imageData = canvas.toDataURL('image/png');
        
        // Process with Tesseract.js
        const { data: { text } } = await Tesseract.recognize(imageData, 'eng', {
            logger: m => {
                if (m.status === 'recognizing text') {
                    processingStatus.innerHTML = `<p>Processing image... ${Math.round(m.progress * 100)}%</p>`;
                }
            }
        });
        
        // Extract expiry date from text
        const expiryDate = extractExpiryDate(text);
        
        // Show result
        scanResult.classList.remove('hidden');
        
        if (expiryDate) {
            // Fill expiry date field
            document.getElementById('expiry-date').value = expiryDate;
            scanResult.className = 'scan-result success';
            scanResult.innerHTML = `
                <strong>✓ Expiry date detected!</strong><br>
                Detected text: <code>${escapeHtml(text.substring(0, 200))}</code><br>
                Extracted date: <strong>${formatDate(expiryDate)}</strong>
            `;
        } else {
            scanResult.className = 'scan-result error';
            scanResult.innerHTML = `
                <strong>✗ Expiry date could not be detected.</strong><br>
                Detected text: <code>${escapeHtml(text.substring(0, 200))}</code><br>
                Please enter the expiry date manually.
            `;
        }
        
        processingStatus.classList.add('hidden');
    } catch (error) {
        console.error('OCR Error:', error);
        processingStatus.classList.add('hidden');
        scanResult.classList.remove('hidden');
        scanResult.className = 'scan-result error';
        scanResult.innerHTML = `
            <strong>Error processing image.</strong><br>
            Please try again or enter the expiry date manually.
        `;
    }
}

/**
 * Extract expiry date from OCR text
 * @param {string} text - OCR extracted text
 * @returns {string|null} - Extracted date in YYYY-MM-DD format or null
 */
function extractExpiryDate(text) {
    // Common expiry date patterns
    const patterns = [
        // EXP: DD/MM/YYYY or EXP DD/MM/YYYY
        /(?:EXP|EXPIRY|EXPIRES?)[\s:]*(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/i,
        // Best Before: DD/MM/YYYY
        /(?:BEST\s*BEFORE|BB)[\s:]*(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/i,
        // Use By: DD/MM/YYYY
        /(?:USE\s*BY|USEBY)[\s:]*(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/i,
        // DD/MM/YYYY or DD-MM-YYYY (standalone dates)
        /\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})\b/
    ];
    
    for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
            let day = parseInt(match[1], 10);
            let month = parseInt(match[2], 10);
            let year = parseInt(match[3], 10);
            
            // Handle 2-digit years
            if (year < 100) {
                year += 2000;
            }
            
            // Validate date
            if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 2020 && year <= 2100) {
                // Format as YYYY-MM-DD
                const date = new Date(year, month - 1, day);
                if (date.getDate() === day && date.getMonth() === month - 1) {
                    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                }
            }
        }
    }
    
    return null;
}

