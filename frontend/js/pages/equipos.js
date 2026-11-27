async function loadEquipos(container) {
    try {
        const equipos = await api.get('/equipos');
        
        let html = `
            <div style="margin-bottom: 1rem;">
                <button class="btn btn-primary" onclick="showModalEquipo()">
                    <i class="fas fa-plus"></i> Nuevo Equipo
                </button>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Tipo</th>
                        <th>Marca</th>
                        <th>Modelo</th>
                        <th>Placa</th>
                        <th>Estado</th>
                        <th>Centro Costo</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        for (const equipo of equipos) {
            html += `
                <tr>
                    <td>${equipo.tipo || '-'}</td>
                    <td>${equipo.marca || '-'}</td>
                    <td>${equipo.modelo || '-'}</td>
                    <td>${equipo.placa || '-'}</td>
                    <td>
                        <span class="badge ${equipo.estado === 'disponible' ? 'badge-success' : 'badge-warning'}">
                            ${equipo.estado || 'disponible'}
                        </span>
                    </td>
                    <td>${equipo.centro_costo_nombre || '-'}</td>
                    <td>
                        <button class="btn btn-sm btn-warning" onclick="editEquipo(${equipo.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteEquipo(${equipo.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }
        
        html += `
                </tbody>
            </table>
        `;
        
        container.innerHTML = html;
        
        // Cargar centros de costo para el select
        const centros = await api.get('/centros-costo');
        window.centrosCosto = centros;
        
    } catch (error) {
        container.innerHTML = `<div class="alert alert-error">Error cargando equipos: ${error.message}</div>`;
    }
}

function showModalEquipo() {
    const modalHtml = `
        <div id="modalEquipo" class="modal" style="display: flex;">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Nuevo Equipo</h2>
                    <button class="close-modal" onclick="closeModal()">&times;</button>
                </div>
                <form id="formEquipo">
                    <div class="form-group">
                        <label>Tipo</label>
                        <input type="text" name="tipo" required>
                    </div>
                    <div class="form-group">
                        <label>Marca</label>
                        <input type="text" name="marca">
                    </div>
                    <div class="form-group">
                        <label>Modelo</label>
                        <input type="text" name="modelo">
                    </div>
                    <div class="form-group">
                        <label>Placa</label>
                        <input type="text" name="placa">
                    </div>
                    <div class="form-group">
                        <label>Número de Serie</label>
                        <input type="text" name="numero_serie">
                    </div>
                    <div class="form-group">
                        <label>Año Fabricación</label>
                        <input type="number" name="ano_fabricacion">
                    </div>
                    <div class="form-group">
                        <label>Centro de Costo</label>
                        <select name="centro_costo_id">
                            <option value="">Seleccione...</option>
                            ${window.centrosCosto.map(c => `<option value="${c.id}">${c.codigo} - ${c.nombre}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <button type="submit" class="btn btn-primary">Guardar</button>
                        <button type="button" class="btn" onclick="closeModal()">Cancelar</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    document.getElementById('formEquipo').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        
        try {
            await api.post('/equipos', data);
            closeModal();
            loadPage('equipos');
            showAlert('Equipo creado exitosamente', 'success');
        } catch (error) {
            showAlert(error.message, 'error');
        }
    });
}

function closeModal() {
    const modal = document.getElementById('modalEquipo');
    if (modal) modal.remove();
}

async function deleteEquipo(id) {
    if (confirm('¿Está seguro de eliminar este equipo?')) {
        try {
            await api.delete(`/equipos/${id}`);
            loadPage('equipos');
            showAlert('Equipo eliminado exitosamente', 'success');
        } catch (error) {
            showAlert(error.message, 'error');
        }
    }
}

function showAlert(message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.style.position = 'fixed';
    alertDiv.style.top = '80px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '3000';
    document.body.appendChild(alertDiv);
    
    setTimeout(() => alertDiv.remove(), 3000);
}
