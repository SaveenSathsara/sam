// js/downloads.js

document.addEventListener('DOMContentLoaded', () => {
    if (typeof database === 'undefined') {
        document.getElementById('filesList').innerHTML = '<div class="col-span-3 text-red-400 p-4 bg-red-900/20 rounded-lg border border-red-500/50">Firebase not configured.</div>';
        return;
    }

    const userRole = sessionStorage.getItem('userRole');
    const downloadsRef = database.ref('downloads');

    // Role hierarchy for permission checking
    const roleHierarchy = { 'viewer': 1, 'editor': 2, 'admin': 3, 'super_admin': 4 };
    const canAccess = (requiredLevel) => (roleHierarchy[userRole] || 0) >= (roleHierarchy[requiredLevel] || 1);
    const isAdmin = userRole === 'admin' || userRole === 'super_admin';

    // Show upload button for admin/super_admin
    if (isAdmin) {
        document.getElementById('openUploadModal').classList.remove('hidden');
        document.getElementById('openUploadModal').classList.add('flex');
    }

    // Modal controls
    document.getElementById('openUploadModal').addEventListener('click', () => {
        document.getElementById('uploadModal').classList.remove('hidden');
    });
    document.getElementById('closeUploadModal').addEventListener('click', () => {
        document.getElementById('uploadModal').classList.add('hidden');
        document.getElementById('uploadForm').reset();
        resetProgress();
    });
    document.getElementById('uploadModal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('uploadModal')) {
            document.getElementById('uploadModal').classList.add('hidden');
        }
    });

    /* ---- UPLOAD ---- */
    document.getElementById('uploadForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!isAdmin) return;

        const file = document.getElementById('fileInput').files[0];
        if (!file) { alert('Please select a file.'); return; }

        const title = document.getElementById('fileTitle').value.trim();
        const desc = document.getElementById('fileDesc').value.trim();
        const category = document.getElementById('fileCategory').value;
        const permission = document.getElementById('filePermission').value;

        const btn = document.getElementById('uploadBtn');
        const btnText = document.getElementById('uploadBtnText');
        const spinner = document.getElementById('uploadSpinner');
        btn.disabled = true;
        btnText.textContent = 'Uploading...';
        spinner.classList.remove('hidden');
        document.getElementById('uploadProgressWrap').classList.remove('hidden');

        try {
            const ext = file.name.split('.').pop();
            const storageRef = storage.ref(`downloads/${Date.now()}_${file.name}`);
            const uploadTask = storageRef.put(file);

            uploadTask.on('state_changed',
                (snapshot) => {
                    const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
                    document.getElementById('uploadProgressBar').style.width = pct + '%';
                    document.getElementById('uploadPercent').textContent = pct + '%';
                },
                (error) => { throw error; },
                async () => {
                    const url = await uploadTask.snapshot.ref.getDownloadURL();
                    await downloadsRef.push({
                        title, desc, category, permission, url,
                        fileName: file.name,
                        fileType: ext.toLowerCase(),
                        fileSize: file.size,
                        uploadedBy: sessionStorage.getItem('username') || 'saveen',
                        createdAt: firebase.database.ServerValue.TIMESTAMP
                    });
                    document.getElementById('uploadForm').reset();
                    resetProgress();
                    document.getElementById('uploadModal').classList.add('hidden');
                    alert('File uploaded successfully!');
                }
            );
        } catch (error) {
            console.error('Upload error:', error);
            alert('Upload failed: ' + error.message);
        } finally {
            btn.disabled = false;
            btnText.textContent = 'Upload File';
            spinner.classList.add('hidden');
        }
    });

    function resetProgress() {
        document.getElementById('uploadProgressBar').style.width = '0%';
        document.getElementById('uploadPercent').textContent = '0%';
        document.getElementById('uploadProgressWrap').classList.add('hidden');
    }

    /* ---- LOAD FILES ---- */
    window.allFiles = [];

    downloadsRef.on('value', (snapshot) => {
        const data = snapshot.val();
        window.allFiles = data
            ? Object.keys(data).map(k => ({ id: k, ...data[k] })).reverse()
            : [];
        renderFiles();
    });

    // Search & Filter
    document.getElementById('searchInput').addEventListener('input', renderFiles);
    document.getElementById('filterCategory').addEventListener('change', renderFiles);

    function renderFiles() {
        const listDiv = document.getElementById('filesList');
        const query = document.getElementById('searchInput').value.toLowerCase();
        const cat = document.getElementById('filterCategory').value;

        const filtered = window.allFiles.filter(f => {
            const matchRole = canAccess(f.permission || 'viewer');
            const matchSearch = f.title.toLowerCase().includes(query) || (f.desc || '').toLowerCase().includes(query);
            const matchCat = !cat || f.category === cat;
            return matchRole && matchSearch && matchCat;
        });

        listDiv.innerHTML = '';

        if (filtered.length === 0) {
            listDiv.innerHTML = `
                <div class="col-span-3 text-center py-20 flex flex-col items-center gap-4">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                    </svg>
                    <span class="text-slate-400">No files found.</span>
                </div>`;
            return;
        }

        filtered.forEach(file => {
            const icon = getFileIcon(file.fileType);
            const size = formatSize(file.fileSize);
            const catColor = { 'Certificate': 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30', 'Document': 'text-blue-400 bg-blue-500/10 border-blue-500/30', 'Image': 'text-pink-400 bg-pink-500/10 border-pink-500/30', 'Other': 'text-slate-400 bg-slate-500/10 border-slate-500/30' };
            const permLabels = { 'viewer': 'Everyone', 'editor': 'Editor+', 'admin': 'Admin+', 'super_admin': 'Super Admin' };

            const adminControls = isAdmin ? `
                <div class="flex gap-2 pt-3 border-t border-slate-700 mt-3">
                    <button onclick="editFile('${file.id}')" class="flex-1 text-xs bg-slate-700 hover:bg-indigo-600 text-slate-300 hover:text-white py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"/></svg>
                        Edit
                    </button>
                    <button onclick="deleteFile('${file.id}')" class="flex-1 text-xs bg-slate-700 hover:bg-red-600 text-slate-300 hover:text-white py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>
                        Delete
                    </button>
                </div>` : '';

            listDiv.innerHTML += `
                <div class="bg-slate-800 rounded-2xl border border-slate-700 p-5 shadow-lg hover:border-cyan-500/50 transition-all group flex flex-col">
                    <!-- Icon & Type -->
                    <div class="flex items-start justify-between mb-4">
                        <div class="w-12 h-12 rounded-xl bg-slate-700/80 flex items-center justify-center text-2xl flex-shrink-0 border border-slate-600">
                            ${icon}
                        </div>
                        <div class="flex flex-col items-end gap-1">
                            <span class="text-xs px-2 py-0.5 rounded border ${catColor[file.category] || catColor['Other']}">${file.category || 'Other'}</span>
                            <span class="text-xs text-slate-500">${permLabels[file.permission] || 'Everyone'}</span>
                        </div>
                    </div>

                    <!-- Details -->
                    <h3 class="text-base font-semibold text-white mb-1 leading-tight">${file.title}</h3>
                    ${file.desc ? `<p class="text-slate-400 text-xs mb-3 line-clamp-2">${file.desc}</p>` : '<div class="mb-3"></div>'}
                    <div class="text-xs text-slate-500 flex gap-3 mt-auto mb-4">
                        <span>${file.fileName || 'Unknown'}</span>
                        <span>${size}</span>
                    </div>

                    <!-- Download Button -->
                    <a href="${file.url}" target="_blank" download
                        class="w-full bg-cyan-600 hover:bg-cyan-500 text-white text-center py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow shadow-cyan-600/30 group-hover:shadow-cyan-500/40">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                        </svg>
                        Download
                    </a>

                    ${adminControls}
                </div>`;
        });
    }

    /* ---- DELETE ---- */
    window.deleteFile = async function(id) {
        if (!confirm('Delete this file from the list?')) return;
        try {
            await downloadsRef.child(id).remove();
        } catch (err) {
            alert('Error deleting file.');
        }
    };

    /* ---- EDIT (Permission / Title / Desc) ---- */
    window.editFile = function(id) {
        const file = window.allFiles.find(f => f.id === id);
        if (!file) return;

        const newTitle = prompt('File Title:', file.title);
        if (newTitle === null) return;
        const newDesc = prompt('Description:', file.desc || '');
        const newPermission = prompt(
            'Permission Level:\n1 = Everyone (viewer)\n2 = Editor+\n3 = Admin+\n4 = Super Admin only\n\nEnter 1-4:',
            { 'viewer': '1', 'editor': '2', 'admin': '3', 'super_admin': '4' }[file.permission] || '1'
        );
        const permMap = { '1': 'viewer', '2': 'editor', '3': 'admin', '4': 'super_admin' };
        const resolvedPerm = permMap[newPermission?.trim()] || file.permission;

        downloadsRef.child(id).update({
            title: newTitle.trim() || file.title,
            desc: newDesc?.trim() || '',
            permission: resolvedPerm
        }).then(() => alert('File updated.')).catch(() => alert('Error updating file.'));
    };

    /* ---- HELPERS ---- */
    function getFileIcon(ext) {
        const icons = {
            pdf: '📄', jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️', webp: '🖼️',
            doc: '📝', docx: '📝', xls: '📊', xlsx: '📊', ppt: '📊', pptx: '📊',
            zip: '🗜️', rar: '🗜️', mp4: '🎬', mp3: '🎵', txt: '📃'
        };
        return icons[ext] || '📁';
    }

    function formatSize(bytes) {
        if (!bytes) return '';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
    }
});
