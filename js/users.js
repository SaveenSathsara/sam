// js/users.js

document.addEventListener('DOMContentLoaded', () => {
    if (typeof database === 'undefined' || typeof storage === 'undefined') {
        document.getElementById('usersList').innerHTML = '<div class="text-red-400 p-4 bg-red-900/20 rounded-lg border border-red-500/50">Firebase is not configured. Please add your config in js/firebase-config.js</div>';
        return;
    }

    const usersRef = database.ref('users');

    // Add User
    const addUserForm = document.getElementById('addUserForm');
    const submitBtn = document.getElementById('submitUserBtn');
    const spinner = document.getElementById('userLoadingSpinner');

    addUserForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        submitBtn.disabled = true;
        spinner.classList.remove('hidden');

        const fullName = document.getElementById('uFullName').value.trim();
        const username = document.getElementById('uUsername').value.trim();
        const password = document.getElementById('uPassword').value;
        const level = document.getElementById('uLevel').value;
        const imageFile = document.getElementById('uImage').files[0];

        try {
            // Check if username already exists
            const snapshot = await usersRef.orderByChild('username').equalTo(username).once('value');
            if (snapshot.exists()) {
                alert('Username already exists! Please choose another one.');
                return;
            }

            let profilePictureUrl = '';
            
            // Upload image if selected
            if (imageFile) {
                const storageRef = storage.ref(`users/${Date.now()}_${imageFile.name}`);
                const uploadSnap = await storageRef.put(imageFile);
                profilePictureUrl = await uploadSnap.ref.getDownloadURL();
            }

            // Save to database
            await usersRef.push({
                fullName,
                username,
                password,
                level,
                profilePictureUrl,
                createdAt: firebase.database.ServerValue.TIMESTAMP
            });

            addUserForm.reset();
            alert('User added successfully!');

        } catch (error) {
            console.error("Error adding user: ", error);
            alert('Error adding user.');
        } finally {
            submitBtn.disabled = false;
            spinner.classList.add('hidden');
        }
    });

    // Fetch and display users
    usersRef.on('value', (snapshot) => {
        const listDiv = document.getElementById('usersList');
        listDiv.innerHTML = '';
        const data = snapshot.val();
        
        if (!data) {
            listDiv.innerHTML = '<div class="text-slate-400 text-center py-10">No other users found.</div>';
            return;
        }

        const users = Object.keys(data).map(key => ({ id: key, ...data[key] })).reverse();

        users.forEach(user => {
            const badgeColor = user.level === 'admin' ? 'bg-red-500/20 text-red-400 border-red-500/30' 
                             : user.level === 'editor' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                             : 'bg-green-500/20 text-green-400 border-green-500/30';
            
            const imgHtml = user.profilePictureUrl 
                ? `<img src="${user.profilePictureUrl}" class="w-16 h-16 rounded-full object-cover border-2 border-emerald-500">`
                : `<div class="w-16 h-16 rounded-full bg-slate-700 flex items-center justify-center border-2 border-slate-600"><span class="text-2xl text-slate-400">${user.fullName.charAt(0)}</span></div>`;

            const card = document.createElement('div');
            card.className = 'bg-slate-800 rounded-2xl border border-slate-700 p-5 shadow-lg flex items-center justify-between hover:border-emerald-500 transition-colors';
            
            card.innerHTML = `
                <div class="flex items-center gap-5">
                    ${imgHtml}
                    <div>
                        <h3 class="text-lg font-bold text-white leading-tight">${user.fullName}</h3>
                        <div class="text-slate-400 text-sm mb-1">@${user.username}</div>
                        <span class="text-xs font-semibold px-2 py-0.5 rounded border ${badgeColor} uppercase tracking-wider">${user.level}</span>
                    </div>
                </div>
                <button onclick="deleteUser('${user.id}', '${user.username}')" class="text-slate-500 hover:text-red-400 p-2 transition-colors" title="Delete User">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                </button>
            `;
            listDiv.appendChild(card);
        });
    });

    window.deleteUser = async function(id, username) {
        if (confirm(`Are you sure you want to delete user @${username}?`)) {
            try {
                await usersRef.child(id).remove();
            } catch (error) {
                console.error("Error deleting user:", error);
                alert("Failed to delete user.");
            }
        }
    };
});
