async function loadCentrosCosto(container) {
    try {
        const centros = await api.get('/centros-costo');
        
        let html = `
            <div style="margin-bottom: 1rem;">
                <button class="btn btn-primary" onclick="showModalCentroCosto()">
                    <i class="fas fa-plus"></i> Nuevo Centro de Costo
                </button>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Código</th>
                        <th>Nombre</th>
                        <th>Descripción</th>
                        <th>Nivel</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        for (const centro of centros) {
            html += `
                <tr>
                    <td>${centro.codigo}</td>
                    <td>${centro.nombre}</td>
                    <td>${centro.descripcion || '-'}</td>
                    <td>${centro.nivel}</td>
                    <td>
                        <span class="badge ${centro.activo ? 'badge-success' : 'badge-danger'}">
                            ${centro.activo ? 'Activo' : 'Inactivo'}
                        </span>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-warning" onclick="editCentroCosto(${centro.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteCentroCosto(${centro.id})">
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
        
    } catch (error) {
        container.innerHTML = `<div class="alert alert-error">Error cargando centros de costo: ${error.message}</div>`;
    }
}

function showModalCentroCosto() {
    const modalHtml = `
        <div id="modalCentroCosto" class="modal" style="display: flex;">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Nuevo Centro de Costo</h2>
                    <button class="close-modal" onclick="closeModal()">&times;</button>
                </div>
                <form id="formCentroCosto">
                    <div class="form-group">
                        <label>Código</label>
                        <input type="text" name="codigo" required>
                    </div>
                    <div class="form-group">
                        <label>Nombre</label>
                        <input type="text" name="nombre" required>
                    </div>
                    <div class="form-group">
                        <label>Descripción</label>
                        <textarea name="descripcion" rows="3"></textarea>
                    </div>
                    <div class="form-group">
                        <label>Centro Padre</label>
                        <select name="padre_id">
                            <option value="">Ninguno (Nivel 1)</option>
                            ${window.centrosCosto ? window.centrosCosto.map(c => `<option value="${c.id}">${c.codigo} - ${c.nombre}</option>`).join('') : ''}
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
    
    document.getElementById('formCentroCosto').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        
        if (data.padre_id === '') delete data.padre_id;
        
        try {
            await api.post('/centros-costo', data);
            closeModal();
            loadPage('centros-costo');
            showAlert('Centro de costo creado exitosamente', 'success');
        } catch (error) {
            showAlert(error.message, 'error');
        }
    });
}

async function deleteCentroCosto(id) {
    if (confirm('¿Está seguro de eliminar este centro de costo?')) {
        try {
            await api.delete(`/centros-costo/${id}`);
            loadPage('centros-costo');
            showAlert('Centro de costo eliminado exitosamente', 'success');
        } catch (error) {
            showAlert(error.message, 'error');
        }
    }
}
