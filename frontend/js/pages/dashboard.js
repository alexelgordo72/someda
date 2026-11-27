async function loadDashboard(container) {
    try {
        const stats = await api.get('/equipos');
        
        const html = `
            <div class="dashboard-stats">
                <div class="stat-card">
                    <i class="fas fa-tractor"></i>
                    <h3>Total Equipos</h3>
                    <p>${stats.length}</p>
                </div>
                <div class="stat-card">
                    <i class="fas fa-chart-line"></i>
                    <h3>Centros de Costo</h3>
                    <p>En configuración</p>
                </div>
            </div>
            <div class="dashboard-content">
                <h2>Bienvenido al Sistema Areconsa</h2>
                <p>Sistema de gestión de maquinaria pesada en desarrollo.</p>
            </div>
        `;
        
        container.innerHTML = html;
    } catch (error) {
        container.innerHTML = `<div class="alert alert-error">Error cargando dashboard: ${error.message}</div>`;
    }
}
