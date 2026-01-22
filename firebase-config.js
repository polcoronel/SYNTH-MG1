// firebase-config.js
// Configuración de Firebase para POL'S SYNTH MG1

const firebaseConfig = {
  apiKey: "AIzaSyBJm1nCVWCsX4Qk6Jf-LpHY3Pc2gGNuMJ8",
  authDomain: "pol-s-synth-mg1.firebaseapp.com",
  projectId: "pol-s-synth-mg1",
  storageBucket: "pol-s-synth-mg1.firebasestorage.app",
  messagingSenderId: "509418437036",
  appId: "1:509418437036:web:445cd304aac2800c5b6209",
  measurementId: "G-NYL6VYBX26"
};

// Inicializar Firebase con la versión compat (que ya incluimos en el HTML)
try {
  // Verificar que firebase está cargado
  if (typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
    console.log("Firebase inicializado correctamente");
  } else {
    console.error("Firebase no está cargado. Verifica los scripts en el HTML.");
  }
} catch (error) {
  console.error("Error inicializando Firebase:", error);
}