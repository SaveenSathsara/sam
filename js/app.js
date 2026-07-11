// Global utility functions

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Any other shared logic can go here
console.log("Saveen's Manager initialized.");
