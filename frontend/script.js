// DOM Elements
console.log("Script started");

const methodButtons = document.querySelectorAll('.method-button');
const tableSection = document.querySelector('.table-section');
const csvSection = document.querySelector('.csv-section');
const addRowButton = document.querySelector('.add-row-button');
const memberTableBody = document.getElementById('memberTableBody');
const submitButton = document.getElementById('submitButton');
const toast = document.getElementById('toast');
const csvFile = document.getElementById('csvFile');
const adminName = document.getElementById('adminName');
const adminPhone = document.getElementById('adminPhone');
const fileStatus = document.getElementById('fileStatus');

function updateFileStatus(file, status = 'success') {
    console.log("Updating file status:", file ? file.name : "no file");
    if (file) {
        fileStatus.textContent = `Selected file: ${file.name}`;
        fileStatus.className = `file-status ${status}`;
        fileStatus.style.display = 'block';
    } else {
        fileStatus.textContent = '';
        fileStatus.style.display = 'none';
    }
}

// When file is selected manually
csvFile.addEventListener('change', (e) => {
    console.log("File selected via input");
    updateFileStatus(e.target.files[0]);
});

// When file is dropped
function handleDrop(e) {
    console.log("File dropped");
    e.preventDefault();
    e.stopPropagation();
    const dt = e.dataTransfer;
    const files = dt.files;
    console.log("Dropped files:", files);
    csvFile.files = files;
    updateFileStatus(files[0]);
}

// Load saved admin data
document.addEventListener('DOMContentLoaded', () => {
    console.log("DOM content loaded");
    const savedAdminData = localStorage.getItem('adminData');
    if (savedAdminData) {
        console.log("Found saved admin data:", savedAdminData);
        const { name, phone } = JSON.parse(savedAdminData);
        console.log("Parsed admin data:", { name, phone });
        adminName.value = name || '';
        adminPhone.value = phone || '';
    } else {
        console.log("No saved admin data found.");
    }
});

// Save admin data when changed
function saveAdminData() {
    console.log("Saving admin data");
    const adminData = {
        name: adminName.value,
        phone: adminPhone.value
    };
    localStorage.setItem('adminData', JSON.stringify(adminData));
    console.log("Admin data saved:", adminData);
}

// Admin data validation
function validateAdminData() {
    console.log("Validating admin data");
    let isValid = true;
    const phoneRegex = /^\d{10}$/;

    console.log("Admin name value:", adminName.value);
    if (!adminName.value.trim()) {
        console.log("Admin name is invalid");
        adminName.classList.add('error');
        showToast('Admin name is required', 'error');
        isValid = false;
    } else {
        adminName.classList.remove('error');
    }

    console.log("Admin phone value:", adminPhone.value);
    if (!phoneRegex.test(adminPhone.value.trim())) {
        console.log("Admin phone is invalid");
        adminPhone.classList.add('error');
        showToast('Admin phone number must be 10 digits', 'error');
        isValid = false;
    } else {
        adminPhone.classList.remove('error');
    }

    console.log("Admin data validation result:", isValid);
    return isValid;
}

// Add event listeners for admin fields
adminName.addEventListener('input', saveAdminData);
adminPhone.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, '');
    saveAdminData();
});

// Input Method Toggle
methodButtons.forEach(button => {
    button.addEventListener('click', () => {
        console.log("Input method changed to:", button.dataset.method);
        methodButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');

        if (button.dataset.method === 'manual') {
            tableSection.classList.add('active');
            csvSection.classList.remove('active');
        } else {
            tableSection.classList.remove('active');
            csvSection.classList.add('active');
        }
    });
});

// Add Row Function
addRowButton.addEventListener('click', () => {
    console.log("Adding a new row to the table");
    const newRow = document.createElement('tr');
    newRow.innerHTML = `
        <td><input type="text" class="input-field" placeholder="Enter name"></td>
        <td><input type="text" class="input-field" placeholder="Enter phone number"></td>
        <td><button class="delete-button">Delete</button></td>
    `;
    memberTableBody.appendChild(newRow);

    // Add delete functionality to new row
    const deleteButton = newRow.querySelector('.delete-button');
    deleteButton.addEventListener('click', () => {
        console.log("Deleting a row");
        newRow.remove();
    });
});

// Add delete functionality to initial row
const initialDeleteButton = document.querySelector('.delete-button');
if (initialDeleteButton) {
    initialDeleteButton.addEventListener('click', function() {
        console.log("Deleting the initial row");
        this.closest('tr').remove();
    });
}


// Phone Number Validation
document.addEventListener('input', (e) => {
    if (e.target.classList.contains('input-field') && e.target.placeholder === 'Enter phone number') {
        e.target.value = e.target.value.replace(/[^0-9]/g, '');
    }
});

// Toast Notification
function showToast(message, type = 'success') {
    console.log(`Showing toast: "${message}" (${type})`);
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Form Submission
submitButton.addEventListener('click', async (e) => {
    console.log("Submit button clicked");
    e.preventDefault(); // Prevent page reload
    console.log("Prevented default form submission");

    // Validate admin data first
    if (!validateAdminData()) {
        console.log("Admin data validation failed. Aborting submission.");
        return;
    }

    const groupName = document.getElementById('groupName').value;
    console.log("Group name value:", groupName);
    if (!groupName) {
        console.log("Group name is missing. Aborting submission.");
        showToast('Please enter a group name', 'error');
        return;
    }

    const activeMethod = document.querySelector('.method-button.active').dataset.method;
    console.log("Active submission method:", activeMethod);
    let data;

    // Get admin data
    const adminData = {
        name: adminName.value.trim(),
        phone: adminPhone.value.trim()
    };

    if (activeMethod === 'manual') {
        console.log("Processing manual data entry");
        const members = [];
        const rows = memberTableBody.querySelectorAll('tr');
        
        rows.forEach((row, index) => {
            const inputs = row.querySelectorAll('.input-field');
            const name = inputs[0].value;
            const phone = inputs[1].value;
            console.log(`Row ${index + 1}: Name - ${name}, Phone - ${phone}`);
            
            if (name && phone) {
                members.push({ name, phone });
            }
        });

        if (members.length === 0) {
            console.log("No members added. Aborting submission.");
            showToast('Please add at least one member', 'error');
            return;
        }

        data = {
            groupName,
            admin: adminData,
            members
        };
        console.log("Manual data collected:", JSON.stringify(data, null, 2));
    } else {
        console.log("Processing CSV data");
        const file = csvFile.files[0];
        if (!file) {
            console.log("No CSV file selected. Aborting submission.");
            showToast('Please select a CSV file', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('groupName', groupName);
        formData.append('adminName', adminData.name);
        formData.append('adminPhone', adminData.phone);
        formData.append('csvFile', file);
        data = formData;
        console.log("CSV FormData created. Appended data:", { groupName, adminName: adminData.name, adminPhone: adminData.phone, csvFile: file.name });
    }

    try {
        console.log("Sending data to server...");
        const response = await fetch('https://ez-groups-back.onrender.com/groups', {
            method: 'POST',
            body: activeMethod === 'csv' ? data : JSON.stringify(data),
            headers: activeMethod === 'csv' ? {} : {
                'Content-Type': 'application/json'
            }
        });

        console.log("Received response from server:", response);
        if (response.ok) {
            const responseData = await response.json();
            console.log("Group saved successfully! Server response data:", responseData);
            showToast('Group saved successfully!');
            // Reset form
            document.getElementById('groupName').value = '';
            if (activeMethod === 'manual') {
                memberTableBody.innerHTML = `
                    <tr>
                        <td><input type="text" class="input-field" placeholder="Enter name"></td>
                        <td><input type="text" class="input-field" placeholder="Enter phone number"></td>
                        <td><button class="delete-button">Delete</button></td>
                    </tr>
                `;
            } else {
                csvFile.value = '';
                updateFileStatus(null);
            }
        } else {
            const errorText = await response.text();
            console.error("Failed to save group. Server response:", errorText);
            throw new Error('Failed to save group');
        }
    } catch (error) {
        console.error("An error occurred during submission:", error);
        showToast(error.message, 'error');
    }
});

// CSV File Drag and Drop
const fileUpload = document.querySelector('.file-upload label');

['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    fileUpload.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
    fileUpload.addEventListener(eventName, () => {
        // console.log("Drag enter/over"); // This can be very noisy
        highlight();
    }, false);
});

['dragleave', 'drop'].forEach(eventName => {
    fileUpload.addEventListener(eventName, () => {
        // console.log("Drag leave/drop"); // This can be very noisy
        unhighlight();
    }, false);
});

function highlight() {
    fileUpload.classList.add('highlight');
}

function unhighlight() {
    fileUpload.classList.remove('highlight');
}

fileUpload.addEventListener('drop', handleDrop, false);