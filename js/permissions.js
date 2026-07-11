// js/permissions.js
// Manages what each user level can access in the system.
// Permissions are stored in Firebase: /permissions/<level>/<feature> = true/false

document.addEventListener('DOMContentLoaded', () => {
    // Guard: Only Admins can access this page
    const userRole = sessionStorage.getItem('userRole');
    if (userRole !== 'admin' && userRole !== 'super_admin') {
        alert('Access Denied: You do not have permission to manage system permissions.');
        window.location.href = 'dashboard.html';
        return;
    }

    if (typeof database === 'undefined') {
        document.getElementById('permissionMatrix').innerHTML =
            '<div class="text-red-400 p-4 bg-red-900/20 rounded-lg border border-red-500/50">Firebase not configured.</div>';
        return;
    }

    const permRef = database.ref('permissions');

    // Define all features / sections in the system
    const features = [
        { key: 'view_certificates',    label: 'View Certificates & Awards',   icon: '🏅' },
        { key: 'add_certificates',     label: 'Add / Edit Certificates',       icon: '➕' },
        { key: 'delete_certificates',  label: 'Delete Certificates',           icon: '🗑️' },
        { key: 'view_schools',         label: 'View Schools & Teachers',       icon: '🏫' },
        { key: 'add_schools',          label: 'Add / Edit Schools & Teachers', icon: '✏️' },
        { key: 'delete_schools',       label: 'Delete Schools & Teachers',     icon: '🗑️' },
        { key: 'view_downloads',       label: 'View Downloads Page',           icon: '📥' },
        { key: 'upload_downloads',     label: 'Upload / Manage Downloads',     icon: '⬆️' },
        { key: 'manage_users',         label: 'Manage Users',                  icon: '👤' },
        { key: 'manage_permissions',   label: 'Manage Permissions',            icon: '🔐' },
    ];

    const levels = [
        { key: 'viewer',      label: 'Viewer',      color: 'emerald' },
        { key: 'editor',      label: 'Editor',      color: 'blue' },
        { key: 'admin',       label: 'Admin',        color: 'orange' },
        { key: 'super_admin', label: 'Super Admin',  color: 'red' },
    ];

    // Default permissions for each level (used if not yet in DB)
    const defaults = {
        viewer:      { view_certificates: true,  add_certificates: false, delete_certificates: false, view_schools: true,  add_schools: false, delete_schools: false, view_downloads: true,  upload_downloads: false, manage_users: false, manage_permissions: false },
        editor:      { view_certificates: true,  add_certificates: true,  delete_certificates: false, view_schools: true,  add_schools: true,  delete_schools: false, view_downloads: true,  upload_downloads: false, manage_users: false, manage_permissions: false },
        admin:       { view_certificates: true,  add_certificates: true,  delete_certificates: true,  view_schools: true,  add_schools: true,  delete_schools: true,  view_downloads: true,  upload_downloads: true,  manage_users: true,  manage_permissions: false },
        super_admin: { view_certificates: true,  add_certificates: true,  delete_certificates: true,  view_schools: true,  add_schools: true,  delete_schools: true,  view_downloads: true,  upload_downloads: true,  manage_users: true,  manage_permissions: true  },
    };

    const colorMap = {
        emerald: { badge: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40', active: 'bg-emerald-600 border-emerald-500 text-white', inactive: 'bg-slate-700/50 border-slate-600 text-slate-400' },
        blue:    { badge: 'bg-blue-500/20 text-blue-400 border-blue-500/40',          active: 'bg-blue-600 border-blue-500 text-white',          inactive: 'bg-slate-700/50 border-slate-600 text-slate-400' },
        orange:  { badge: 'bg-orange-500/20 text-orange-400 border-orange-500/40',    active: 'bg-orange-500 border-orange-400 text-white',       inactive: 'bg-slate-700/50 border-slate-600 text-slate-400' },
        red:     { badge: 'bg-red-500/20 text-red-400 border-red-500/40',             active: 'bg-red-600 border-red-500 text-white',             inactive: 'bg-slate-700/50 border-slate-600 text-slate-400' },
    };

    let currentPerms = {};

    permRef.once('value', async (snapshot) => {
        const stored = snapshot.val() || {};

        // Merge stored with defaults for all levels
        for (const level of levels) {
            currentPerms[level.key] = { ...defaults[level.key], ...(stored[level.key] || {}) };
        }

        // If no stored perms, write defaults to DB
        if (!snapshot.val()) {
            await permRef.set(currentPerms);
        }

        renderMatrix();
    });

    function renderMatrix() {
        const container = document.getElementById('permissionMatrix');
        container.innerHTML = '';

        levels.forEach(level => {
            const c = colorMap[level.color];
            const card = document.createElement('div');
            card.className = 'bg-slate-800 rounded-2xl border border-slate-700 p-6 shadow-xl';
            card.innerHTML = `
                <div class="flex items-center justify-between mb-5">
                    <div class="flex items-center gap-3">
                        <span class="px-3 py-1 rounded-full text-sm font-semibold border ${c.badge}">${level.label}</span>
                        <span class="text-slate-400 text-sm" id="saved-${level.key}"></span>
                    </div>
                    <button onclick="saveLevel('${level.key}')" 
                        class="text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-1.5 rounded-lg transition-colors font-medium">
                        Save Changes
                    </button>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3" id="features-${level.key}">
                </div>`;
            container.appendChild(card);

            const featGrid = card.querySelector(`#features-${level.key}`);
            features.forEach(feat => {
                const enabled = currentPerms[level.key][feat.key] === true;
                const chip = document.createElement('div');
                chip.className = `toggle-chip flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium ${enabled ? c.active : c.inactive}`;
                chip.dataset.level = level.key;
                chip.dataset.feature = feat.key;
                chip.innerHTML = `
                    <span>${feat.icon}</span>
                    <span class="flex-grow">${feat.label}</span>
                    <span class="chip-status text-xs opacity-80">${enabled ? 'ON' : 'OFF'}</span>`;
                chip.addEventListener('click', () => toggleChip(chip, level.color));
                featGrid.appendChild(chip);
            });
        });
    }

    function toggleChip(chip, color) {
        const c = colorMap[color];
        const level = chip.dataset.level;
        const feature = chip.dataset.feature;
        const isActive = chip.classList.contains(c.active.split(' ')[0]);

        if (isActive) {
            chip.classList.remove(...c.active.split(' '));
            chip.classList.add(...c.inactive.split(' '));
            chip.querySelector('.chip-status').textContent = 'OFF';
            currentPerms[level][feature] = false;
        } else {
            chip.classList.remove(...c.inactive.split(' '));
            chip.classList.add(...c.active.split(' '));
            chip.querySelector('.chip-status').textContent = 'ON';
            currentPerms[level][feature] = true;
        }
    }

    window.saveLevel = async function(level) {
        try {
            await permRef.child(level).set(currentPerms[level]);
            const el = document.getElementById(`saved-${level}`);
            el.textContent = '✓ Saved!';
            el.classList.add('text-emerald-400');
            setTimeout(() => { el.textContent = ''; }, 2500);
        } catch (err) {
            alert('Error saving permissions: ' + err.message);
        }
    };
});
