// Navegación
document.addEventListener('DOMContentLoaded', () => {
    // Verificar autenticación
    const token = localStorage.getItem('token');
    if (!token && !window.location.pathname.includes('login.html')) {
        window.location.href = '/login.html';
        return;
    }
    
    // Configurar navegación
    const navLinks = document.querySelectorAll('[data-page]');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            loadPage(page);
        });
    });
    
    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.clear();
            window.location.href = '/login.html';
        });
    }
    
    // Menú toggle para responsive
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
    }
    
    // Cargar página inicial
    loadPage('dashboard');
});

async function loadPage(pageName) {
    const contentDiv = document.getElementById('dynamicContent');
    const pageTitle = document.getElementById('pageTitle');
    
    if (!contentDiv) return;
    
    contentDiv.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-pulse"></i> Cargando...</div>';
    
    try {
        switch(pageName) {
            case 'dashboard':
                pageTitle.textContent = 'Dashboard';
                await loadDashboard(contentDiv);
                break;
            case 'equipos':
                pageTitle.textContent = 'Equipos';
                await loadEquipos(contentDiv);
                break;
            case 'centros-costo':
                pageTitle.textContent = 'Centros de Costo';
                await loadCentrosCosto(contentDiv);
                break;
            default:
                contentDiv.innerHTML = '<p>Página en construcción</p>';
        }
    } catch (error) {
        contentDiv.innerHTML = `<div class="alert alert-error">Error: ${error.message}</div>`;
    }
}
