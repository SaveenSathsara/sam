// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDzt4nsJCxYOr0qtk-rIVH9QcD1WGzSAP4",
  authDomain: "saveen-s-all-manager.firebaseapp.com",
  databaseURL: "https://saveen-s-all-manager-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "saveen-s-all-manager",
  storageBucket: "saveen-s-all-manager.firebasestorage.app",
  messagingSenderId: "877454735213",
  appId: "1:877454735213:web:48ed3c6cfddc069faacc64",
  measurementId: "G-J36HKJHERJ"
};

// Initialize Firebase
let app, database, storage;

try {
    app = firebase.initializeApp(firebaseConfig);
    database = firebase.database();
    storage = firebase.storage();
    console.log("Firebase initialized successfully");
} catch (error) {
    console.error("Firebase initialization error:", error);
    alert("Firebase config is missing or invalid. Please check js/firebase-config.js");
}
