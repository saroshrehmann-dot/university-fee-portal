// --- 1. STUDENT: GENERATE CHALLAN & REDIRECT ---
document.getElementById('challanForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const amount = document.getElementById('sAmount').value;
    if (amount <= 0) {
        alert("Amount must be a positive number.");
        return;
    }

    const formData = {
        name: document.getElementById('sName').value,
        dept: document.getElementById('sDept').value,
        fees: Array.from(document.querySelectorAll('input[name="feeType"]:checked')).map(cb => cb.value),
        amount: amount,
        date: document.getElementById('sDate').value
    };

    try {
        const response = await fetch('/api/challans', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const result = await response.json();
        if (result.id) {
            // SAVE ID TO BROWSER MEMORY
            localStorage.setItem('myLastChallanID', result.id);
            
            // Redirect to printable page
            window.location.href = `challan.html?id=${result.id}`;
        }
    } catch (error) {
        alert("Failed to generate challan. Check server connection.");
    }
});


// --- 3. STUDENT: SUBMIT PAYMENT PROOF ---
document.getElementById('paymentForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('challan_id', document.getElementById('pay_challan_id').value);
    formData.append('ref_no', document.getElementById('ref_no').value);
    formData.append('receipt', document.getElementById('receipt').files[0]);

    try {
        const response = await fetch('/api/payments', {
            method: 'POST',
            body: formData 
        });

        if (response.ok) {
            alert("Payment proof submitted successfully!");
            e.target.reset();
        }
    } catch (error) {
        alert("Upload failed.");
    }
});

// --- 4. STUDENT: CHECK PAYMENT STATUS ---
async function checkStatus() {
    const challanId = document.getElementById('check_id').value;
    const resultDiv = document.getElementById('statusResult');

    if (!challanId) {
        alert("Please enter a Challan ID.");
        return;
    }

    try {
        const response = await fetch(`/api/challans/${challanId}`);
        if (!response.ok) {
            resultDiv.innerHTML = `<p style="color:red; font-weight:bold;">Challan ID not found.</p>`;
            return;
        }

        const data = await response.json();

        let statusColor = "#ffc107"; // Yellow
        if (data.status === 'verified') statusColor = "#28a745"; // Green
        if (data.status === 'rejected') statusColor = "#dc3545"; // Red

        resultDiv.innerHTML = `
            <div style="padding: 15px; border-left: 5px solid ${statusColor}; background: #f9f9f9; margin-top:10px;">
                <p><strong>Student:</strong> ${data.student_name}</p>
                <p><strong>Status:</strong> <span style="color:${statusColor}; font-weight:bold; text-transform:uppercase;">${data.status}</span></p>
            </div>
        `;
    } catch (error) {
        resultDiv.innerHTML = `<p style="color:red;">Error fetching status.</p>`;
    }
}

// --- 5. ADMIN DASHBOARD LOGIC ---
async function loadAdminDashboard() {
    try {
        const res = await fetch('/api/admin/all');
        const data = await res.json();
        const tableBody = document.getElementById('adminBody');
        
        if(!tableBody) return;

        tableBody.innerHTML = data.map(item => `
            <tr>
                <td>${item.challan_id}</td>
                <td>${item.student_name}</td>
                <td>${item.fee_type}</td>
                <td>Rs. ${item.amount}</td>
                <td><strong>${item.status.toUpperCase()}</strong></td>
                <td>${item.file_path ? `<a href="/uploads/${item.file_path}" target="_blank">View</a>` : 'No File'}</td>
                <td>
                    <button onclick="updateStatus(${item.challan_id}, 'verified')">Verify</button>
                    <button onclick="updateStatus(${item.challan_id}, 'rejected')" style="background-color:red; color:white;">Reject</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error("Admin Load Error:", err);
    }
}

async function updateStatus(id, newStatus) {
    try {
        const res = await fetch('/api/admin/status', {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ id, status: newStatus })
        });
        
        if(res.ok) {
            loadAdminDashboard(); 
        }
    } catch (err) {
        alert("Update failed.");
    }
}

if(window.location.pathname.includes('admin.html')) {
    loadAdminDashboard();
}