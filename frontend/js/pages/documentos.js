// Función para eliminar documentos - LA QUE FUNCIONA
window.eliminarDocumento = async function(id) {
    if(!confirm(`¿Eliminar documento ID ${id}?`)) return;
    
    try {
        const res = await fetch(`${API_URL}/documentos/equipo/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        
        if(res.ok) {
            alert('✅ Documento eliminado');
            cargarDocumentos();
        } else {
            alert('Error: ' + res.status);
        }
    } catch(e) {
        alert('Error: ' + e.message);
    }
};

async function cargarDocumentos() {
    const container = document.getElementById('page-content');
    if(!container) return;
    
    container.innerHTML = '<div class="loading">Cargando documentos...</div>';
    
    try {
        const equipos = await apiRequest('/equipos');
        let html = `
            <div class="card">
                <h2>📁 Gestor Documental</h2>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr><th>ID</th><th>Equipo</th><th>Tipo</th><th>Número</th><th>Vencimiento</th><th>Acciones</th></tr>
                        </thead>
                        <tbody>
        `;
        
        for(const equipo of equipos) {
            const docs = await apiRequest(`/documentos/equipo/${equipo.id}`);
            if(docs && docs.length) {
                docs.forEach(doc => {
                    html += `
                        <tr>
                            <td>${doc.id}</td}
                            <td>${equipo.tipo} (${equipo.placa || equipo.modelo})</td}
                            <td>${doc.tipo_documento}</td}
                            <td>${doc.numero_documento || '-'}</td}
                            <td>${doc.fecha_vencimiento ? new Date(doc.fecha_vencimiento).toLocaleDateString() : '-'}</td}
                            <td><button class="btn-danger" onclick="eliminarDocumento(${doc.id})">Eliminar</button></td}
                        </tr>
                    `;
                });
            }
        }
        
        html += `</tbody></table></div></div>`;
        container.innerHTML = html;
    } catch(e) {
        container.innerHTML = `<div class="card"><p style="color:red;">Error: ${e.message}</p></div>`;
    }
}

// Inicializar la página
if(document.getElementById('page-content')) {
    cargarDocumentos();
}
