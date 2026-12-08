const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ? 'http://localhost:3000'
  : 'https://perfume-match.onrender.com';

const GOOGLE_CLIENT_ID = '444499836652-6ea43jbg7k1iedarmno0mtt2s4ncskg9.apps.googleusercontent.com';

// =====================================================
// Sesión unificada
// Claves nuevas: pm_token, pm_usuario
// Compatibilidad: token, usuario, perfumeMatch*
// =====================================================

const SESSION_KEYS = [
    'pm_token', 'pm_usuario',
    'token', 'usuario',
    'perfumeMatchToken', 'perfumeMatchUser', 'perfumeMatchEmail', 'perfumeMatchUsuario'
];

function guardarSesion(token, usuario) {
    const u = usuario || {};
    const nombre = u.nombre || u.name || '';
    const email = u.email || u.correo || '';
    const usuarioJson = JSON.stringify({ id: u.id, nombre, email });

    localStorage.setItem('pm_token', token);
    localStorage.setItem('pm_usuario', usuarioJson);
    localStorage.setItem('token', token);
    localStorage.setItem('usuario', usuarioJson);

    // Compatibilidad con páginas existentes
    localStorage.setItem('perfumeMatchToken', token);
    localStorage.setItem('perfumeMatchUsuario', usuarioJson);
    if (nombre) localStorage.setItem('perfumeMatchUser', nombre);
    if (email) localStorage.setItem('perfumeMatchEmail', email);
}

function obtenerSesion() {
    const token = localStorage.getItem('pm_token')
        || localStorage.getItem('perfumeMatchToken')
        || localStorage.getItem('token');

    if (!token) return null;

    let usuario = null;
    const raw = localStorage.getItem('pm_usuario')
        || localStorage.getItem('usuario')
        || localStorage.getItem('perfumeMatchUsuario');

    if (raw) {
        try { usuario = JSON.parse(raw); } catch (e) { usuario = null; }
    }

    if (!usuario) {
        const nombre = localStorage.getItem('perfumeMatchUser') || '';
        const email = localStorage.getItem('perfumeMatchEmail') || '';
        if (nombre || email) usuario = { nombre, email };
    }

    return { token, usuario };
}

function cerrarSesion() {
    SESSION_KEYS.forEach(function(key) {
        localStorage.removeItem(key);
    });
}

// =====================================================
// Flujo de autenticación unificado
// Centraliza login, registro y Google en un solo lugar:
// guarda sesión con guardarSesion() y redirige al
// cuestionario una sola vez. Se instala al cargar el DOM,
// después de que los scripts inline definan sus handlers.
// =====================================================

function migrarCriterios() {
    var saved = sessionStorage.getItem('pm_criterios')
        || sessionStorage.getItem('perfumeMatchAnswers')
        || localStorage.getItem('pm_criterios')
        || localStorage.getItem('perfumeMatchAnswers');
    if (saved) {
        localStorage.setItem('pm_criterios', saved);
        sessionStorage.removeItem('pm_criterios');
        sessionStorage.removeItem('perfumeMatchAnswers');
        localStorage.removeItem('perfumeMatchAnswers');
    }
    return saved;
}

function obtenerDestinoDespuesDeLogin() {
    // Si ya hay criterios guardados, ir a recomendaciones
    if (localStorage.getItem('pm_criterios')) {
        return 'recomendaciones.html';
    }
    // Si no, ir al cuestionario
    return 'Formulario.html';
}

function installAuthFlow() {
    var path = decodeURIComponent(window.location.pathname).toLowerCase();
    var esLogin = path.indexOf('inicio de sesion') !== -1 || path.indexOf('iniciar sesion') !== -1;
    var esRegistro = path.indexOf('registro') !== -1;

    // Google: reemplaza el callback que usan los botones "Continuar con Google"
    window.handleCredentialResponse = async function(response) {
        try {
            var res = await fetch(API_BASE_URL + '/api/auth/google', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: response.credential })
            });
            var data = await res.json().catch(function() { return {}; });

            if (!res.ok || data.error || !data.ok || !data.token) {
                var msg = data.error || data.mensaje || ('Error del servidor (HTTP ' + res.status + ')');
                console.error('Error Google Auth:', msg, data);
                alert('Error Google Auth: ' + msg);
                return;
            }

            guardarSesion(data.token, data.usuario || data.user);
            migrarCriterios();
            window.location.href = obtenerDestinoDespuesDeLogin();
        } catch (err) {
            console.error('Error de red en Google Auth:', err);
            alert('Error Google Auth: ' + err.message);
        }
    };

    // Si Google Identity ya inicializó el botón con el callback viejo,
    // re-inicializar para que use el override de arriba
    var googleBtnContainer = document.getElementById('google-btn-container');
    if (googleBtnContainer && window.google && window.google.accounts && window.google.accounts.id) {
        try {
            window.google.accounts.id.initialize({
                client_id: GOOGLE_CLIENT_ID,
                callback: window.handleCredentialResponse,
                auto_select: false
            });
            googleBtnContainer.innerHTML = '';
            window.google.accounts.id.renderButton(googleBtnContainer, {
                theme: 'outline',
                size: 'large',
                width: 350,
                text: 'continue_with',
                logo_alignment: 'left'
            });
        } catch (e) {
            console.warn('No se pudo re-inicializar Google Identity:', e);
        }
    }

    // NOTA: Ya no interceptamos el submit de los formularios porque
    // los handlers originales ya tienen la lógica correcta de migración
    // de criterios y redirección al destino apropiado.
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installAuthFlow);
} else {
    installAuthFlow();
}
