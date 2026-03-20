// ============================================
// js/firebase-config.js
// تهيئة Firebase موحدة للمشروع كله
// ============================================

const firebaseConfig = {
    apiKey: "AIzaSyC335cO1rbZcCCmCcQSjkEiaME7BHXX9EU",
    authDomain: "technomarket.firebaseapp.com",
    projectId: "technomarket",
    storageBucket: "technomarket.firebasestorage.app",
    messagingSenderId: "256096186247",
    appId: "1:256096186247:web:fe8ff4d11bc4dc9b41ed22"
};

// تأكد أن Firebase محمل قبل استخدامه
if (typeof firebase !== 'undefined' && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
    console.log("✅ Firebase initialized from central config");
} else if (typeof firebase === 'undefined') {
    console.error("❌ Firebase SDK not loaded! Make sure scripts are included.");
}

// تصدير المتغيرات للاستخدام في الملفات الأخرى
const db = firebase.firestore();
const auth = firebase.auth();