// ===============================
// ELEMENTOS DEL DOM PARA AUTH
// ===============================
const loginScreen = document.getElementById('login-screen');
const synthScreen = document.getElementById('synth-screen');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const showRegisterLink = document.getElementById('show-register');
const showLoginLink = document.getElementById('show-login');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const logoutBtn = document.getElementById('logout-btn');
const userEmailDisplay = document.getElementById('user-email');
const loginError = document.getElementById('login-error');
const registerError = document.getElementById('register-error');

// ===============================
// VARIABLES GLOBALES
// ===============================
let audioCtx, masterGain, analyser;
let timeCanvas, freqCanvas, timeCtx, freqCtx;
let synthInitialized = false;
let synthKeyboardEnabled = false;

// ===============================
// FUNCIONES DE VALIDACIÓN
// ===============================
function isValidEmail(email) {
  // Expresión regular para validar formato básico de email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function validatePassword(password) {
  if (password.length < 6) {
    return { valid: false, message: 'La contraseña debe tener al menos 6 caracteres' };
  }
  return { valid: true, message: '' };
}

function validateEmail(email) {
  if (!email) {
    return { valid: false, message: 'El email es requerido' };
  }
  
  if (!isValidEmail(email)) {
    return { valid: false, message: 'Por favor ingresa un email válido (ejemplo: usuario@dominio.com)' };
  }
  
  return { valid: true, message: '' };
}

// ===============================
// TOGGLE ENTRE LOGIN Y REGISTRO
// ===============================
showRegisterLink.addEventListener('click', (e) => {
  e.preventDefault();
  loginForm.style.display = 'none';
  registerForm.style.display = 'block';
  loginError.textContent = '';
  registerError.textContent = '';
});

showLoginLink.addEventListener('click', (e) => {
  e.preventDefault();
  registerForm.style.display = 'none';
  loginForm.style.display = 'block';
  loginError.textContent = '';
  registerError.textContent = '';
});

// ===============================
// FUNCIONES DE AUTENTICACIÓN
// ===============================
function showError(element, message) {
  element.textContent = message;
  setTimeout(() => {
    element.textContent = '';
  }, 5000);
}

// REGISTRO DE USUARIO
registerBtn.addEventListener('click', async () => {
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  const confirm = document.getElementById('register-confirm').value;
  
  // Validaciones paso a paso
  const emailValidation = validateEmail(email);
  if (!emailValidation.valid) {
    showError(registerError, emailValidation.message);
    return;
  }
  
  if (!password || !confirm) {
    showError(registerError, 'Todos los campos son requeridos');
    return;
  }
  
  if (password !== confirm) {
    showError(registerError, 'Las contraseñas no coinciden');
    return;
  }
  
  const passwordValidation = validatePassword(password);
  if (!passwordValidation.valid) {
    showError(registerError, passwordValidation.message);
    return;
  }
  
  try {
    // Crear usuario con Firebase
    const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
    console.log('Usuario registrado:', userCredential.user.email);
    
    // Limpiar formularios
    document.getElementById('register-email').value = '';
    document.getElementById('register-password').value = '';
    document.getElementById('register-confirm').value = '';
    
    // Mostrar mensaje de éxito
    showError(registerError, '¡Cuenta creada! Redirigiendo...');
    
    // Cambiar automáticamente a pantalla de login
    setTimeout(() => {
      registerForm.style.display = 'none';
      loginForm.style.display = 'block';
      document.getElementById('login-email').value = email;
      showError(registerError, '');
    }, 1500);
    
  } catch (error) {
    console.error('Error en registro:', error);
    let message = 'Error al crear cuenta';
    
    switch(error.code) {
      case 'auth/email-already-in-use':
        message = 'Este email ya está registrado';
        break;
      case 'auth/invalid-email':
        message = 'Email inválido';
        break;
      case 'auth/weak-password':
        message = 'Contraseña muy débil';
        break;
      case 'auth/operation-not-allowed':
        message = 'Operación no permitida';
        break;
    }
    
    showError(registerError, message);
  }
});

// INICIAR SESIÓN
loginBtn.addEventListener('click', async () => {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  
  // Validar email antes de enviar a Firebase
  const emailValidation = validateEmail(email);
  if (!emailValidation.valid) {
    showError(loginError, emailValidation.message);
    return;
  }
  
  if (!password) {
    showError(loginError, 'La contraseña es requerida');
    return;
  }
  
  try {
    // Iniciar sesión con Firebase
    const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
    console.log('Usuario logueado:', userCredential.user.email);
    
    // Limpiar formulario
    document.getElementById('login-email').value = '';
    document.getElementById('login-password').value = '';
    showError(loginError, '');
    
    // Mostrar sintetizador
    showSynth(userCredential.user);
    
  } catch (error) {
    console.error('Error en login:', error);
    let message = 'Error al iniciar sesión';
    
    switch(error.code) {
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        message = 'Email o contraseña incorrectos';
        break;
      case 'auth/invalid-email':
        message = 'Email inválido';
        break;
      case 'auth/user-disabled':
        message = 'Cuenta deshabilitada';
        break;
      case 'auth/too-many-requests':
        message = 'Demasiados intentos. Intenta más tarde';
        break;
      case 'auth/invalid-credential':
        message = 'Credenciales inválidas';
        break;
    }
    
    showError(loginError, message);
  }
});

// CERRAR SESIÓN
logoutBtn.addEventListener('click', () => {
  firebase.auth().signOut()
    .then(() => {
      console.log('Sesión cerrada');
      hideSynth();
    })
    .catch(error => {
      console.error('Error al cerrar sesión:', error);
    });
});

// ===============================
// MANEJO DE TECLADO DEL SINTETIZADOR
// ===============================
function enableSynthKeyboard() {
  synthKeyboardEnabled = true;
  console.log('Teclado del sintetizador habilitado');
}

function disableSynthKeyboard() {
  synthKeyboardEnabled = false;
  console.log('Teclado del sintetizador deshabilitado');
}

// ===============================
// MOSTRAR/OCULTAR SINTETIZADOR
// ===============================
function showSynth(user) {
  // Actualizar información del usuario
  userEmailDisplay.textContent = user.email;
  
  // Cambiar pantallas
  loginScreen.style.display = 'none';
  synthScreen.style.display = 'block';
  
  // Habilitar teclado del sintetizador
  enableSynthKeyboard();
  
  // Inicializar audio (si no está ya inicializado)
  if (!synthInitialized) {
    initAudio();
    synthInitialized = true;
  }
}

function hideSynth() {
  // Deshabilitar teclado del sintetizador primero
  disableSynthKeyboard();
  
  // Detener todas las notas activas (si el synth está inicializado)
  if (typeof voices !== 'undefined' && voices && typeof voices === 'object') {
    Object.keys(voices).forEach(key => {
      if (typeof noteOff === 'function') {
        noteOff(key);
      }
    });
  }
  
  // Cambiar pantallas
  synthScreen.style.display = 'none';
  loginScreen.style.display = 'flex';
  
  // Cambiar a formulario de login
  registerForm.style.display = 'none';
  loginForm.style.display = 'block';
  
  // Limpiar errores
  loginError.textContent = '';
  registerError.textContent = '';
}

// ===============================
// OBSERVADOR DE AUTENTICACIÓN
// ===============================
firebase.auth().onAuthStateChanged((user) => {
  if (user) {
    // Usuario ya está logueado (recargó la página)
    console.log('Usuario persistente:', user.email);
    showSynth(user);
  } else {
    // No hay usuario logueado
    console.log('No hay usuario logueado');
    hideSynth();
  }
});

// ===============================
// AUDIO CONTEXT (inicializado después del login)
// ===============================
let currentOctave = 4;
let lpfCutoff = 8000;
let hpfCutoff = 40;
let lfoState = {
  type: "vibrato",
  rate: 5.0,
  depth: 0.3,
  feedback: 0.5,
  enabled: true
};
const oscStates = {
  1: { on: true, volume: 0.5 },
  2: { on: true, volume: 0.5 },
  3: { on: true, volume: 0.5 }
};
const oscWaveforms = {
  1: "sine",
  2: "sine",
  3: "sine"
};
const baseNoteMap = {
  a: 261.63, w: 277.18, s: 293.66, e: 311.13,
  d: 329.63, f: 349.23, t: 369.99, g: 392.0,
  y: 415.30, h: 440.0, u: 466.16, j: 493.88,
  k: 523.25, o: 554.37, l: 587.33, p: 622.25,
  ";": 659.25
};
let voices = {};

function initAudio() {
  console.log('Inicializando sistema de audio...');
  
  // ===============================
  // AUDIO CONTEXT
  // ===============================
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  // ===============================
  // MASTER + ANALYSER
  // ===============================
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.5;

  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;

  masterGain.connect(analyser);
  analyser.connect(audioCtx.destination);

  // ===============================
  // CANVAS
  // ===============================
  timeCanvas = document.getElementById("timeCanvas");
  freqCanvas = document.getElementById("freqCanvas");

  timeCtx = timeCanvas.getContext("2d");
  freqCtx = freqCanvas.getContext("2d");

  // ===============================
  // UI CONTROLS
  // ===============================
  const volumeSlider = document.querySelector(".volume-slider input");
  const octaveSelect = document.getElementById("octave-select");
  const lpfSlider = document.getElementById("lpf-cutoff");
  const hpfSlider = document.getElementById("hpf-cutoff");
  const lfoTypeSelect = document.getElementById("lfo-type");
  const lfoRateSlider = document.getElementById("lfo-rate");
  const lfoDepthSlider = document.getElementById("lfo-depth");
  const flangerFeedbackSlider = document.getElementById("flanger-feedback");
  const lfoToggle = document.getElementById("lfo-on");
  const rateValueDisplay = document.getElementById("rate-value");
  const depthValueDisplay = document.getElementById("depth-value");
  const feedbackValueDisplay = document.getElementById("feedback-value");

  // ===============================
  // PIANO KEYS ELEMENTS
  // ===============================
  const pianoKeys = document.querySelectorAll('.piano-keys .key');

  // ===============================
  // UI → STATE
  // ===============================
  for (let i = 1; i <= 3; i++) {
    document.getElementById(`osc${i}-on`).onchange = e => {
      oscStates[i].on = e.target.checked;
    };

    document.getElementById(`osc${i}-vol`).oninput = e => {
      oscStates[i].volume = +e.target.value;
    };

    document.getElementById(`osc${i}-wave`).onchange = e => {
      oscWaveforms[i] = e.target.value;
      Object.values(voices).forEach(v =>
        v.oscillators[i - 1] &&
        (v.oscillators[i - 1].type = oscWaveforms[i])
      );
    };
  }

  // Controles LFO
  lfoTypeSelect.onchange = e => {
    lfoState.type = e.target.value;
    updateLFOParametersDisplay();
    updateAllVoicesLFO();
  };

  lfoRateSlider.oninput = e => {
    lfoState.rate = +e.target.value;
    rateValueDisplay.textContent = lfoState.rate.toFixed(1);
    updateAllVoicesLFO();
  };

  lfoDepthSlider.oninput = e => {
    lfoState.depth = +e.target.value;
    depthValueDisplay.textContent = lfoState.depth.toFixed(2);
    updateAllVoicesLFO();
  };

  flangerFeedbackSlider.oninput = e => {
    lfoState.feedback = +e.target.value;
    feedbackValueDisplay.textContent = lfoState.feedback.toFixed(2);
    updateAllVoicesLFO();
  };

  lfoToggle.onchange = e => {
    lfoState.enabled = e.target.checked;
    updateAllVoicesLFO();
  };

  volumeSlider.oninput = e => masterGain.gain.value = e.target.value;
  octaveSelect.onchange = e => currentOctave = +e.target.value;

  lpfSlider.oninput = e => {
    lpfCutoff = +e.target.value;
    Object.values(voices).forEach(v => v.lowPass.frequency.value = lpfCutoff);
  };

  hpfSlider.oninput = e => {
    hpfCutoff = +e.target.value;
    Object.values(voices).forEach(v => v.highPass.frequency.value = hpfCutoff);
  };

  // ===============================
  // HELPERS
  // ===============================
  function getFrequency(key) {
    return baseNoteMap[key] * Math.pow(2, currentOctave - 4);
  }

  function updateLFOParametersDisplay() {
    const flangerParam = document.querySelector('.flanger-param');
    if (lfoState.type === 'flanger') {
      flangerParam.style.display = 'block';
    } else {
      flangerParam.style.display = 'none';
    }
  }

  function updateAllVoicesLFO() {
    Object.values(voices).forEach(voice => {
      if (voice.lfo) {
        voice.lfo.oscillator.frequency.value = lfoState.rate;
        voice.lfo.gain.gain.value = lfoState.depth * getLFODepthFactor();
        
        if (voice.lfo.flangerDelay && lfoState.type === 'flanger') {
          voice.lfo.flangerDelay.delayTime.value = 0.005;
          voice.lfo.flangerGain.gain.value = lfoState.feedback;
        }
      }
    });
  }

  function getLFODepthFactor() {
    switch(lfoState.type) {
      case 'vibrato': return 50;
      case 'tremolo': return 0.5;
      case 'flanger': return 0.005;
      default: return 1;
    }
  }

  // ===============================
  // CREATE VOICE
  // ===============================
  function createVoice(freq) {
    const voiceGain = audioCtx.createGain();
    voiceGain.gain.value = 1;

    const lowPass = audioCtx.createBiquadFilter();
    lowPass.type = "lowpass";
    lowPass.frequency.value = lpfCutoff;

    const highPass = audioCtx.createBiquadFilter();
    highPass.type = "highpass";
    highPass.frequency.value = hpfCutoff;

    const inputNode = audioCtx.createGain();

    inputNode.connect(lowPass);
    lowPass.connect(highPass);
    highPass.connect(voiceGain);
    voiceGain.connect(masterGain);

    const oscillators = [];

    for (let i = 1; i <= 3; i++) {
      if (!oscStates[i].on) continue;

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = oscWaveforms[i];
      osc.frequency.value = freq;
      gain.gain.value = oscStates[i].volume;

      osc.connect(gain);
      gain.connect(inputNode);
      osc.start();

      oscillators.push(osc);
    }

    const lfoSystem = createLFOSystem(freq, voiceGain, oscillators);

    return { 
      voiceGain, 
      oscillators, 
      lowPass, 
      highPass,
      lfo: lfoSystem
    };
  }

  // ===============================
  // CREAR SISTEMA LFO
  // ===============================
  function createLFOSystem(baseFreq, voiceGain, voiceOscillators) {
    if (!lfoState.enabled) return null;

    const lfoOscillator = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    
    lfoOscillator.type = 'sine';
    lfoOscillator.frequency.value = lfoState.rate;
    lfoGain.gain.value = lfoState.depth * getLFODepthFactor();
    
    lfoOscillator.connect(lfoGain);
    lfoOscillator.start();

    let flangerDelay = null;
    let flangerGain = null;

    switch(lfoState.type) {
      case 'vibrato':
        lfoGain.connect(voiceOscillators[0].frequency);
        break;

      case 'tremolo':
        lfoGain.connect(voiceGain.gain);
        voiceGain.gain.value = 1;
        break;

      case 'flanger':
        flangerDelay = audioCtx.createDelay();
        flangerGain = audioCtx.createGain();
        
        flangerDelay.delayTime.value = 0.005;
        flangerGain.gain.value = lfoState.feedback;
        
        voiceGain.disconnect();
        voiceGain.connect(flangerDelay);
        flangerDelay.connect(flangerGain);
        flangerGain.connect(flangerDelay);
        flangerDelay.connect(masterGain);
        
        lfoGain.connect(flangerDelay.delayTime);
        break;
    }

    return {
      oscillator: lfoOscillator,
      gain: lfoGain,
      flangerDelay,
      flangerGain
    };
  }

  // ===============================
  // NOTE ON / OFF (SOLO CUANDO synthKeyboardEnabled = true)
  // ===============================
  function noteOn(key) {
    // Verificar si el teclado del sintetizador está habilitado
    if (!synthKeyboardEnabled || !baseNoteMap[key] || voices[key]) return;

    if (audioCtx.state === "suspended") audioCtx.resume();

    const voice = createVoice(getFrequency(key));
    voices[key] = voice;
    
    const keyElement = document.querySelector(`.key[data-key="${key}"]`);
    if (keyElement) {
      keyElement.classList.add('active');
    }
  }

  function noteOff(key) {
    // Verificar si el teclado del sintetizador está habilitado
    if (!synthKeyboardEnabled) return;
    
    const voice = voices[key];
    if (!voice) return;

    const keyElement = document.querySelector(`.key[data-key="${key}"]`);
    if (keyElement) {
      keyElement.classList.remove('active');
    }

    voice.oscillators.forEach(o => o.stop());
    
    if (voice.lfo && voice.lfo.oscillator) {
      voice.lfo.oscillator.stop();
    }

    setTimeout(() => {
      if (voice.lfo && voice.lfo.flangerDelay) {
        voice.lfo.flangerDelay.disconnect();
      }
      delete voices[key];
    }, 100);
  }

  // ===============================
  // EVENT HANDLERS PARA TÁCTIL Y RATÓN
  // ===============================
  function handleNoteStart(key) {
    if (synthKeyboardEnabled) {
      noteOn(key);
    }
  }

  function handleNoteEnd(key) {
    if (synthKeyboardEnabled) {
      noteOff(key);
    }
  }

  // Configurar eventos para cada tecla del piano
  pianoKeys.forEach(keyElement => {
    const key = keyElement.getAttribute('data-key');
    
    keyElement.addEventListener('touchstart', (e) => {
      e.preventDefault();
      handleNoteStart(key);
    });
    
    keyElement.addEventListener('touchend', (e) => {
      e.preventDefault();
      handleNoteEnd(key);
    });
    
    keyElement.addEventListener('touchcancel', (e) => {
      e.preventDefault();
      handleNoteEnd(key);
    });
    
    keyElement.addEventListener('mousedown', () => {
      handleNoteStart(key);
    });
    
    keyElement.addEventListener('mouseup', () => {
      handleNoteEnd(key);
    });
    
    keyElement.addEventListener('mouseleave', () => {
      if (voices[key]) {
        handleNoteEnd(key);
      }
    });
  });

  // ===============================
  // TECLADO FÍSICO - EVENTOS GLOBALES
  // ===============================
  function handleGlobalKeydown(e) {
    // Solo procesar teclas del sintetizador si está habilitado
    if (!synthKeyboardEnabled) return;
    
    // Verificar si es una tecla del sintetizador
    if (!e.repeat && baseNoteMap[e.key]) {
      noteOn(e.key);
    }
  }

  function handleGlobalKeyup(e) {
    // Solo procesar teclas del sintetizador si está habilitado
    if (!synthKeyboardEnabled) return;
    
    // Verificar si es una tecla del sintetizador
    if (baseNoteMap[e.key]) {
      noteOff(e.key);
    }
  }

  // Registrar eventos de teclado GLOBALES
  document.addEventListener("keydown", handleGlobalKeydown);
  document.addEventListener("keyup", handleGlobalKeyup);

  // ===============================
  // VISUALIZATION
  // ===============================
  function drawTime() {
    requestAnimationFrame(drawTime);

    const buffer = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(buffer);

    timeCtx.clearRect(0, 0, timeCanvas.width, timeCanvas.height);
    timeCtx.beginPath();

    buffer.forEach((v, i) => {
      const x = (i / buffer.length) * timeCanvas.width;
      const y = (v / 255) * timeCanvas.height;
      i === 0 ? timeCtx.moveTo(x, y) : timeCtx.lineTo(x, y);
    });

    timeCtx.stroke();
  }

  function drawFreq() {
    requestAnimationFrame(drawFreq);

    const buffer = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(buffer);

    freqCtx.clearRect(0, 0, freqCanvas.width, freqCanvas.height);

    buffer.forEach((v, i) => {
      const x = (i / buffer.length) * freqCanvas.width;
      const h = (v / 255) * freqCanvas.height;
      freqCtx.fillRect(x, freqCanvas.height - h, 2, h);
    });
  }

  // ===============================
  // INICIALIZACIÓN
  // ===============================
  drawTime();
  drawFreq();
  updateLFOParametersDisplay();

  // Actualizar displays iniciales
  rateValueDisplay.textContent = lfoState.rate.toFixed(1);
  depthValueDisplay.textContent = lfoState.depth.toFixed(2);
  feedbackValueDisplay.textContent = lfoState.feedback.toFixed(2);

  // Gira cualquier elemento .knob
  document.querySelectorAll('input.knob[type="range"]').forEach(input => {
    const min = parseFloat(input.min || 0);
    const max = parseFloat(input.max || 1);
    const setRotation = () => {
      const v = (parseFloat(input.value) - min) / (max - min);
      const deg = -135 + v * 270;
      input.style.setProperty('--rot', deg + 'deg');
    };
    setRotation();
    input.addEventListener('input', setRotation);
  });

  // Prevenir comportamiento por defecto de gestos táctiles
  document.querySelectorAll('.key').forEach(key => {
    key.addEventListener('touchmove', (e) => {
      e.preventDefault();
    });
  });
}

// ===============================
// INICIALIZAR AL CARGAR
// ===============================
console.log('Sintetizador MG1 cargado. Esperando autenticación...');
// Deshabilitar teclado del sintetizador inicialmente
disableSynthKeyboard();