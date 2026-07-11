document.addEventListener('DOMContentLoaded', () => {
    // Check if Firebase is available
    if (typeof database === 'undefined' || typeof storage === 'undefined') {
        console.error("Firebase not initialized.");
        document.getElementById('certificatesList').innerHTML = '<div class="text-red-400 p-4 bg-red-900/20 rounded-lg border border-red-500/50">Firebase is not configured. Please add your config in js/firebase-config.js</div>';
        return;
    }

    const certRef = database.ref('certificates');
    const userRole = sessionStorage.getItem('userRole');

    // Form elements
    const addForm = document.getElementById('addCertificateForm');
    const submitBtn = document.getElementById('submitBtn');
    const spinner = document.getElementById('loadingSpinner');

    window.certificatesData = {};

    // Cancel edit handler
    document.getElementById('cancelEditCertBtn').addEventListener('click', cancelCertEdit);

    addForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (userRole === 'viewer') {
            alert('Viewers cannot add or edit certificates.');
            return;
        }
        
        submitBtn.disabled = true;
        spinner.classList.remove('hidden');

        const editId = document.getElementById('editCertId').value;
        const existingImage = document.getElementById('existingCertImage').value;
        const title = document.getElementById('certTitle').value.trim();
        const date = document.getElementById('certDate').value;
        const year = document.getElementById('certYear').value;
        const grade = document.getElementById('certGrade').value.trim();
        const reason = document.getElementById('certReason').value.trim();
        const imageFile = document.getElementById('certImage').files[0];

        try {
            let imageUrl = existingImage;
            
            // Upload new image if selected
            if (imageFile) {
                const storageRef = storage.ref(`certificates/${Date.now()}_${imageFile.name}`);
                const snapshot = await storageRef.put(imageFile);
                imageUrl = await snapshot.ref.getDownloadURL();
            }

            const data = { title, date, year, grade, reason, imageUrl };

            if (editId) {
                // Update existing record
                await certRef.child(editId).update(data);
                alert('Certificate updated successfully!');
                cancelCertEdit();
            } else {
                // New record — require an image
                if (!imageFile && !imageUrl) {
                    alert('Please select a certificate image.');
                    return;
                }
                data.createdAt = firebase.database.ServerValue.TIMESTAMP;
                await certRef.push(data);
                addForm.reset();
                document.getElementById('existingCertImage').value = '';
                alert('Certificate added successfully!');
            }

        } catch (error) {
            console.error("Error saving certificate: ", error);
            alert('Error saving certificate. Check console for details.');
        } finally {
            submitBtn.disabled = false;
            spinner.classList.add('hidden');
        }
    });

    // Fetch and display certificates
    certRef.on('value', (snapshot) => {
        const listDiv = document.getElementById('certificatesList');
        listDiv.innerHTML = '';
        const data = snapshot.val();
        
        if (!data) {
            listDiv.innerHTML = '<div class="text-slate-400 text-center py-10">No certificates found.</div>';
            return;
        }

        window.certificatesData = data;
        const certs = Object.keys(data).map(key => ({ id: key, ...data[key] })).reverse();

        certs.forEach(cert => {
            const card = document.createElement('div');
            card.className = 'bg-slate-800 rounded-2xl border border-slate-700 p-6 flex flex-col md:flex-row gap-6 shadow-lg hover:border-indigo-500/50 transition-colors group relative';
            
            const editButtons = userRole !== 'viewer' ? `
                <div class="absolute top-4 right-4 flex gap-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onclick="editCert('${cert.id}')" class="bg-slate-700 hover:bg-indigo-600 text-slate-300 hover:text-white p-2 rounded-lg transition-colors" title="Edit">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg>
                    </button>
                    <button onclick="deleteCert('${cert.id}')" class="bg-slate-700 hover:bg-red-600 text-slate-300 hover:text-white p-2 rounded-lg transition-colors" title="Delete">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" /></svg>
                    </button>
                </div>` : '';
            
            const imgSection = cert.imageUrl 
                ? `<div class="w-full md:w-1/3 flex-shrink-0">
                       <img src="${cert.imageUrl}" alt="${cert.title}" class="w-full h-48 object-cover rounded-xl border border-slate-600 shadow-md">
                   </div>` 
                : `<div class="w-full md:w-1/3 flex-shrink-0 flex items-center justify-center h-48 bg-slate-700/50 rounded-xl border border-slate-600">
                       <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                       </svg>
                   </div>`;

            card.innerHTML = `
                ${editButtons}
                ${imgSection}
                <div class="flex-grow flex flex-col">
                    <div class="flex justify-between items-start mb-2 pr-20">
                        <h3 class="text-xl font-bold text-indigo-400">${cert.title}</h3>
                        <span class="bg-indigo-500/20 text-indigo-300 text-xs px-3 py-1 rounded-full border border-indigo-500/30 flex-shrink-0">${cert.year}</span>
                    </div>
                    <div class="grid grid-cols-2 gap-2 text-sm text-slate-300 mb-4">
                        <div><span class="text-slate-500">Date:</span> ${cert.date}</div>
                        <div><span class="text-slate-500">Grade:</span> ${cert.grade}</div>
                    </div>
                    <div class="text-slate-400 text-sm mb-4 flex-grow">
                        <span class="text-slate-500 block mb-1">Reason:</span>
                        <p class="bg-slate-900/50 p-3 rounded-lg border border-slate-700">${cert.reason}</p>
                    </div>
                    <div class="flex gap-3 mt-auto flex-wrap">
                        ${cert.imageUrl ? `<a href="${cert.imageUrl}" target="_blank" download class="flex-1 min-w-[120px] bg-slate-700 hover:bg-slate-600 text-white text-center py-2 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-1">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Download Image
                        </a>` : ''}
                        <button onclick="downloadReport('${cert.id}')" class="flex-1 min-w-[120px] bg-indigo-600 hover:bg-indigo-500 text-white text-center py-2 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-1">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                            Generate Report
                        </button>
                    </div>
                </div>
            `;
            listDiv.appendChild(card);
        });
    });
});

// Edit Certificate
window.editCert = function(id) {
    const cert = window.certificatesData[id];
    if (!cert) return;

    document.getElementById('editCertId').value = id;
    document.getElementById('existingCertImage').value = cert.imageUrl || '';
    document.getElementById('certTitle').value = cert.title;
    document.getElementById('certDate').value = cert.date;
    document.getElementById('certYear').value = cert.year;
    document.getElementById('certGrade').value = cert.grade;
    document.getElementById('certReason').value = cert.reason;

    document.getElementById('submitCertText').innerText = 'Update Certificate';
    document.getElementById('certFormTitle').innerText = 'Edit Certificate';
    document.getElementById('cancelEditCertBtn').classList.remove('hidden');
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Cancel Edit
window.cancelCertEdit = function() {
    document.getElementById('editCertId').value = '';
    document.getElementById('existingCertImage').value = '';
    document.getElementById('addCertificateForm').reset();
    document.getElementById('submitCertText').innerText = 'Save Certificate';
    document.getElementById('certFormTitle').innerText = 'Add New Certificate';
    document.getElementById('cancelEditCertBtn').classList.add('hidden');
};

// Delete Certificate
window.deleteCert = async function(id) {
    if (!confirm('Are you sure you want to delete this certificate? This cannot be undone.')) return;
    try {
        await database.ref('certificates').child(id).remove();
    } catch (error) {
        console.error("Error deleting certificate: ", error);
        alert('Error deleting certificate.');
    }
};

// Function to generate PDF report
window.downloadReport = async function(id) {
    const cert = window.certificatesData[id];
    if (!cert) return;

    const container = document.getElementById('reportContainer');
    
    container.innerHTML = `
        <div style="font-family: Arial, sans-serif; padding: 40px; border: 4px solid #4f46e5; border-radius: 10px;">
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #4f46e5; font-size: 32px; margin: 0;">Saveen's Personal Record</h1>
                <h2 style="color: #333; font-size: 24px;">Certificate Report</h2>
            </div>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
                <tr><td style="padding: 10px; border-bottom: 1px solid #ddd; width: 30%; font-weight: bold; color: #555;">Title:</td><td style="padding: 10px; border-bottom: 1px solid #ddd; font-size: 18px; color: #000;">${cert.title}</td></tr>
                <tr><td style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: bold; color: #555;">Date Received:</td><td style="padding: 10px; border-bottom: 1px solid #ddd; color: #000;">${cert.date}</td></tr>
                <tr><td style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: bold; color: #555;">Year:</td><td style="padding: 10px; border-bottom: 1px solid #ddd; color: #000;">${cert.year}</td></tr>
                <tr><td style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: bold; color: #555;">Grade / Level:</td><td style="padding: 10px; border-bottom: 1px solid #ddd; color: #000;">${cert.grade}</td></tr>
                <tr><td style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: bold; color: #555;">Reason:</td><td style="padding: 10px; border-bottom: 1px solid #ddd; color: #000;">${cert.reason}</td></tr>
            </table>
            ${cert.imageUrl ? `<div style="text-align: center;"><h3 style="color: #555; margin-bottom: 15px;">Certificate Scan</h3><img src="${cert.imageUrl}" crossorigin="anonymous" style="max-width: 100%; max-height: 400px; border: 1px solid #ccc; border-radius: 8px;"></div>` : ''}
        </div>
    `;
    
    container.classList.remove('hidden');

    try {
        const canvas = await html2canvas(container, { scale: 2, useCORS: true, allowTaint: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jspdf.jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`${cert.title.replace(/\s+/g, '_')}_Report.pdf`);
    } catch (error) {
        console.error("Error generating PDF", error);
        alert("Failed to generate PDF report.");
    } finally {
        container.classList.add('hidden');
        container.innerHTML = '';
    }
};
