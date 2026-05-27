const Auth = (() => {
    const SECRET = 'ClinicaDistribuida2024!';
    const USERS = {
        admin:    { password: 'admin123', nombre: 'Administrador', rol: 'admin', scopes: ['*'] },
        medico:   { password: 'medico123', nombre: 'Dr. García', rol: 'medico', scopes: ['medico','resultados'] },
        enfermero:{ password: 'enfermero123', nombre: 'Enf. López', rol: 'enfermero', scopes: ['triage'] },
        admision: { password: 'admision123', nombre: 'Adm. Martínez', rol: 'admision', scopes: ['admision'] }
    };
    let currentUser = null;
    let token = null;

    function base64url(str) {
        return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    }

    async function login(username, password) {
        const user = USERS[username];
        if (!user || user.password !== password) throw new Error('Credenciales inválidas');
        const header = { alg: 'HS256', typ: 'JWT' };
        const now = Math.floor(Date.now() / 1000);
        const payload = { sub: username, name: user.nombre, role: user.rol, scopes: user.scopes, iat: now, exp: now + 3600 };
        token = base64url(JSON.stringify(header)) + '.' + base64url(JSON.stringify(payload)) + '.' + base64url('sig');
        currentUser = user;
        sessionStorage.setItem('token', token);
        sessionStorage.setItem('user', JSON.stringify(user));
        return { user, token };
    }

    function logout() {
        currentUser = null; token = null;
        sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
        location.reload();
    }

    function getCurrentUser() {
        if (currentUser) return currentUser;
        const s = sessionStorage.getItem('user');
        if (s) { currentUser = JSON.parse(s); token = sessionStorage.getItem('token'); return currentUser; }
        return null;
    }

    function isLoggedIn() { return !!getCurrentUser(); }
    function getToken() { if (!token) token = sessionStorage.getItem('token'); return token; }
    function getAuthHeaders() { return { 'Authorization': 'Bearer ' + getToken(), 'Content-Type': 'application/fhir+json' }; }

    return { login, logout, getCurrentUser, isLoggedIn, getToken, getAuthHeaders, USERS };
})();