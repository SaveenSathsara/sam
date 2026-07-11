// js/schools.js

document.addEventListener('DOMContentLoaded', () => {
    if (typeof database === 'undefined' || typeof storage === 'undefined') {
        const errorMsg = '<div class="text-red-400 p-4 bg-red-900/20 rounded-lg border border-red-500/50 col-span-2">Firebase is not configured. Please add your config in js/firebase-config.js</div>';
        document.getElementById('schoolsList').innerHTML = errorMsg;
        document.getElementById('teachersList').innerHTML = errorMsg;
        return;
    }

    const schoolsRef = database.ref('schools');
    const teachersRef = database.ref('teachers');
    const userRole = sessionStorage.getItem('userRole');

    // Make global data available for editing
    window.schoolsData = {};
    window.teachersData = {};

    /* ==========================
       SCHOOLS LOGIC
       ========================== */
    const addSchoolForm = document.getElementById('addSchoolForm');
    
    addSchoolForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (userRole === 'viewer') {
            alert('Viewers cannot add or edit schools.');
            return;
        }
        
        const btn = document.getElementById('submitSchoolBtn');
        const originalText = btn.innerText;
        btn.disabled = true;
        btn.innerText = 'Saving...';

        const editId = document.getElementById('editSchoolId').value;
        
        const data = {
            name: document.getElementById('schoolName').value.trim(),
            schoolNo: document.getElementById('schoolNo').value.trim(),
            schoolType: document.getElementById('schoolType').value,
            address: document.getElementById('schoolAddress').value.trim(),
            from: document.getElementById('schoolFrom').value.trim(),
            to: document.getElementById('schoolTo').value.trim(),
            details: document.getElementById('schoolDetails').value.trim()
        };

        try {
            if (editId) {
                await schoolsRef.child(editId).update(data);
                alert('School updated successfully!');
                cancelSchoolEdit();
            } else {
                data.createdAt = firebase.database.ServerValue.TIMESTAMP;
                await schoolsRef.push(data);
                addSchoolForm.reset();
                alert('School added successfully!');
            }
        } catch (error) {
            console.error("Error saving school:", error);
            alert('Failed to save school.');
        } finally {
            btn.disabled = false;
            btn.innerText = originalText;
        }
    });

    schoolsRef.on('value', (snapshot) => {
        const listDiv = document.getElementById('schoolsList');
        const schoolSelect = document.getElementById('teacherSchool');
        
        listDiv.innerHTML = '';
        schoolSelect.innerHTML = '<option value="">Select a School</option>';
        
        const data = snapshot.val();
        
        if (!data) {
            listDiv.innerHTML = '<div class="text-slate-400 text-center py-10">No schools found.</div>';
            return;
        }

        window.schoolsData = data;
        const schools = Object.keys(data).map(key => ({ id: key, ...data[key] })).reverse();

        schools.forEach(school => {
            // Populate select dropdown
            const option = document.createElement('option');
            option.value = school.id;
            option.textContent = school.name;
            schoolSelect.appendChild(option);

            // Populate list UI
            const editBtn = userRole !== 'viewer' ? `<button onclick="editSchool('${school.id}')" class="text-indigo-400 hover:text-indigo-300 p-2" title="Edit"><svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg></button>` : '';
            const delBtn = userRole !== 'viewer' ? `<button onclick="deleteSchool('${school.id}')" class="text-red-400 hover:text-red-300 p-2" title="Delete"><svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" /></svg></button>` : '';

            listDiv.innerHTML += `
                <div class="bg-slate-800 rounded-2xl border border-slate-700 p-6 shadow-lg relative overflow-hidden group hover:border-purple-500 transition-colors">
                    <div class="absolute top-4 right-4 flex gap-2 z-10">
                        ${editBtn}
                        ${delBtn}
                    </div>
                    <div class="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-20 w-20 text-purple-400" viewBox="0 0 20 20" fill="currentColor"><path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" /></svg>
                    </div>
                    <h3 class="text-xl font-bold text-purple-400 mb-1 pr-16">${school.name}</h3>
                    
                    <div class="flex flex-wrap gap-2 mb-3">
                        <div class="text-sm font-medium text-slate-300 bg-purple-500/20 px-3 py-1 rounded-full border border-purple-500/30">
                            ${school.from} - ${school.to}
                        </div>
                        ${school.schoolType ? `<div class="text-sm font-medium text-slate-300 bg-slate-700/50 px-3 py-1 rounded-full border border-slate-600">${school.schoolType}</div>` : ''}
                        ${school.schoolNo ? `<div class="text-sm font-medium text-slate-300 bg-slate-700/50 px-3 py-1 rounded-full border border-slate-600">No: ${school.schoolNo}</div>` : ''}
                    </div>
                    
                    ${school.address ? `<div class="text-slate-400 text-sm flex items-start gap-1 mb-2"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mt-0.5 text-slate-500" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" /></svg> ${school.address}</div>` : ''}
                    
                    <p class="text-slate-400 text-sm mt-3">${school.details || ''}</p>
                </div>
            `;
        });
    });

    // Global Functions for Schools
    window.editSchool = function(id) {
        const school = window.schoolsData[id];
        if (!school) return;

        document.getElementById('editSchoolId').value = id;
        document.getElementById('schoolName').value = school.name;
        document.getElementById('schoolNo').value = school.schoolNo || '';
        document.getElementById('schoolType').value = school.schoolType || '1AB';
        document.getElementById('schoolAddress').value = school.address || '';
        document.getElementById('schoolFrom').value = school.from;
        document.getElementById('schoolTo').value = school.to;
        document.getElementById('schoolDetails').value = school.details || '';
        
        document.getElementById('submitSchoolBtn').innerText = 'Update School';
        document.getElementById('schoolFormTitle').innerText = 'Edit School';
        document.getElementById('cancelEditSchoolBtn').classList.remove('hidden');
        window.scrollTo(0, 0);
    };

    window.cancelSchoolEdit = function() {
        document.getElementById('editSchoolId').value = '';
        addSchoolForm.reset();
        document.getElementById('submitSchoolBtn').innerText = 'Add School';
        document.getElementById('schoolFormTitle').innerText = 'Add School';
        document.getElementById('cancelEditSchoolBtn').classList.add('hidden');
    };

    document.getElementById('cancelEditSchoolBtn').addEventListener('click', cancelSchoolEdit);

    window.deleteSchool = async function(id) {
        if (confirm('Are you sure you want to delete this school?')) {
            try {
                await schoolsRef.child(id).remove();
            } catch (error) {
                alert('Error deleting school');
            }
        }
    };


    /* ==========================
       TEACHERS LOGIC
       ========================== */
    const addTeacherForm = document.getElementById('addTeacherForm');
    const submitTeacherBtn = document.getElementById('submitTeacherBtn');
    const teacherSpinner = document.getElementById('teacherLoadingSpinner');

    addTeacherForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (userRole === 'viewer') {
            alert('Viewers cannot add or edit teachers.');
            return;
        }
        
        submitTeacherBtn.disabled = true;
        teacherSpinner.classList.remove('hidden');

        const editId = document.getElementById('editTeacherId').value;
        const existingImage = document.getElementById('existingTeacherImage').value;
        const imageFile = document.getElementById('teacherImage').files[0];

        const data = {
            schoolId: document.getElementById('teacherSchool').value,
            name: document.getElementById('teacherName').value.trim(),
            type: document.getElementById('teacherType').value,
            grade: document.getElementById('teacherGrade').value.trim(),
            year: document.getElementById('teacherYear').value.trim(),
            subject: document.getElementById('teacherSubject').value.trim()
        };

        try {
            let imageUrl = existingImage;
            
            // Upload new image if selected
            if (imageFile) {
                const storageRef = storage.ref(`teachers/${Date.now()}_${imageFile.name}`);
                const snapshot = await storageRef.put(imageFile);
                imageUrl = await snapshot.ref.getDownloadURL();
            }
            
            data.imageUrl = imageUrl;

            if (editId) {
                await teachersRef.child(editId).update(data);
                alert('Teacher updated successfully!');
                cancelTeacherEdit();
            } else {
                data.createdAt = firebase.database.ServerValue.TIMESTAMP;
                await teachersRef.push(data);
                addTeacherForm.reset();
                document.getElementById('existingTeacherImage').value = '';
                alert('Teacher added successfully!');
            }

        } catch (error) {
            console.error("Error saving teacher: ", error);
            alert('Failed to save teacher.');
        } finally {
            submitTeacherBtn.disabled = false;
            teacherSpinner.classList.add('hidden');
        }
    });

    teachersRef.on('value', (snapshot) => {
        const listDiv = document.getElementById('teachersList');
        listDiv.innerHTML = '';
        const data = snapshot.val();
        
        if (!data) {
            listDiv.innerHTML = '<div class="text-slate-400 text-center py-10 col-span-2">No teachers found.</div>';
            return;
        }

        window.teachersData = data;
        const teachers = Object.keys(data).map(key => ({ id: key, ...data[key] })).reverse();

        teachers.forEach(teacher => {
            const imgHtml = teacher.imageUrl 
                ? `<img src="${teacher.imageUrl}" class="w-16 h-16 rounded-full object-cover border-2 border-pink-500 shadow-md flex-shrink-0">`
                : `<div class="w-16 h-16 rounded-full bg-slate-700 flex flex-shrink-0 items-center justify-center border-2 border-slate-600 shadow-md"><span class="text-2xl text-slate-400">${teacher.name.charAt(0)}</span></div>`;
            
            const badgeColor = teacher.type === 'Class Teacher' ? 'bg-pink-500/20 text-pink-300 border-pink-500/30' 
                             : teacher.type === 'Subject Teacher' ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                             : 'bg-green-500/20 text-green-300 border-green-500/30';

            // Get School Name
            let schoolNameText = "Unknown School";
            if (window.schoolsData && window.schoolsData[teacher.schoolId]) {
                schoolNameText = window.schoolsData[teacher.schoolId].name;
            }

            const editBtn = userRole !== 'viewer' ? `<button onclick="editTeacher('${teacher.id}')" class="text-indigo-400 hover:text-indigo-300" title="Edit"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg></button>` : '';
            const delBtn = userRole !== 'viewer' ? `<button onclick="deleteTeacher('${teacher.id}')" class="text-red-400 hover:text-red-300" title="Delete"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" /></svg></button>` : '';

            listDiv.innerHTML += `
                <div class="bg-slate-800 rounded-2xl border border-slate-700 p-5 shadow-lg flex flex-col hover:border-pink-500 transition-colors relative group">
                    <div class="absolute top-3 right-3 flex gap-2">
                        ${editBtn}
                        ${delBtn}
                    </div>
                    
                    <div class="flex items-center gap-4 mb-4 pr-12">
                        ${imgHtml}
                        <div>
                            <h3 class="text-lg font-bold text-white leading-tight">${teacher.name}</h3>
                            <span class="text-xs font-medium px-2 py-0.5 mt-1 inline-block rounded border ${badgeColor}">${teacher.type}</span>
                        </div>
                    </div>
                    
                    <div class="text-sm text-slate-400 mb-3 bg-slate-900/50 p-2 rounded-lg border border-slate-700 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-purple-400" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
                        </svg>
                        ${schoolNameText}
                    </div>

                    <div class="grid grid-cols-2 gap-2 text-sm text-slate-300 mt-auto">
                        <div class="bg-slate-900/50 rounded px-3 py-2 border border-slate-700">
                            <span class="block text-slate-500 text-xs mb-1">Grade</span>
                            ${teacher.grade}
                        </div>
                        <div class="bg-slate-900/50 rounded px-3 py-2 border border-slate-700">
                            <span class="block text-slate-500 text-xs mb-1">Year</span>
                            ${teacher.year}
                        </div>
                        ${teacher.subject ? `
                        <div class="bg-slate-900/50 rounded px-3 py-2 border border-slate-700 col-span-2">
                            <span class="block text-slate-500 text-xs mb-1">Subject</span>
                            ${teacher.subject}
                        </div>` : ''}
                    </div>
                </div>
            `;
        });
    });

    window.editTeacher = function(id) {
        const teacher = window.teachersData[id];
        if (!teacher) return;

        document.getElementById('editTeacherId').value = id;
        document.getElementById('existingTeacherImage').value = teacher.imageUrl || '';
        document.getElementById('teacherSchool').value = teacher.schoolId || '';
        document.getElementById('teacherName').value = teacher.name;
        document.getElementById('teacherType').value = teacher.type;
        document.getElementById('teacherGrade').value = teacher.grade;
        document.getElementById('teacherYear').value = teacher.year;
        document.getElementById('teacherSubject').value = teacher.subject || '';
        
        document.getElementById('submitTeacherText').innerText = 'Update Teacher';
        document.getElementById('teacherFormTitle').innerText = 'Edit Teacher';
        document.getElementById('cancelEditTeacherBtn').classList.remove('hidden');
        window.scrollTo(0, 0);
        switchTab('teachers');
    };

    window.cancelTeacherEdit = function() {
        document.getElementById('editTeacherId').value = '';
        document.getElementById('existingTeacherImage').value = '';
        addTeacherForm.reset();
        document.getElementById('submitTeacherText').innerText = 'Add Teacher';
        document.getElementById('teacherFormTitle').innerText = 'Add Teacher';
        document.getElementById('cancelEditTeacherBtn').classList.add('hidden');
    };

    document.getElementById('cancelEditTeacherBtn').addEventListener('click', cancelTeacherEdit);

    window.deleteTeacher = async function(id) {
        if (confirm('Are you sure you want to delete this teacher?')) {
            try {
                await teachersRef.child(id).remove();
            } catch (error) {
                alert('Error deleting teacher');
            }
        }
    };
});
