// Funciones para centros de costo

async function loadCentrosCosto(container) {
    try {
        const centros = await fetchAPI('/centros-costo');
        
        const html = `
            <div style="margin-bottom: 1rem;">
                <button onclick="showModalCentroCosto()" style="background:#003366;color:white;padding:0.5rem 1rem;border:none;border-radius:5px;cursor:pointer;">
                    <i class="fas fa-plus"></i> Nuevo Centro de Costo
                </button>
            </div>
            <div class="table-container">
                <table>
                    <thead><tr><th>Código</th><th>Nombre</th><th>Descripción</th><th>Nivel</th><th>Estado</th><th>Acciones</th></tr></thead>
                    <tbody>
                        ${centros.map(c => `
                            <tr>
                                <td>${c.codigo}</td>
                                <td>${c.nombre}</td>
                                <td>${c.descripcion || '-'}</td>
                                <td>${c.nivel}</td>
                                <td><span class="badge ${c.activo ? 'badge-success' : 'badge-danger'}">${c.activo ? 'Activo' : 'Inactivo'}</span></td>
                                <td>
                                    <button onclick="editCentroCosto(${c.id})" style="background:#ffc107;border:none;padding:0.25rem 0.5rem;border-radius:3px;cursor:pointer;"><i class="fas fa-edit"></i></button>
                                    <button onclick="deleteCentroCosto(${c.id})" style="background:#dc3545;color:white;border:none;padding:0.25rem 0.5rem;border-radius:3px;cursor:pointer;"><i class="fas fa-trash"></i></button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
        
        container.innerHTML = html;
    } catch (error) {
        container.innerHTML = `<div class="table-container"><h2>Error</h2><p>${error.message}</p></div>`;
    }
}

function showModalCentroCosto() {
    const modalHtml = `
        <div id="modalCentroCosto" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;justify-content:center;align-items:center;z-index:2000;">
            <div style="background:white;padding:2rem;border-radius:10px;max-width:500px;width:90%;">
                <div style="display:flex;justify-content:space-between;margin-bottom:1rem;">
                    <h2>Nuevo Centro de Costo</h2>
                    <button onclick="closeModal()" style="background:none;border:none;font-size:1.5rem;cursor:pointer;">&times;</button>
                </div>
                <form id="formCentroCosto">
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Código *</label>
                        <input type="text" name="codigo" required style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Nombre *</label>
                        <input type="text" name="nombre" required style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Descripción</label>
                        <textarea name="descripcion" rows="3" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;"></textarea>
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Centro Padre</label>
                        <select name="padre_id" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                            <option value="">Ninguno (Nivel 1)</option>
                            ${window.centrosCosto ? window.centrosCosto.filter(c => c.activo).map(c => `<option value="${c.id}">${c.codigo} - ${c.nombre}</option>`).join('') : ''}
                        </select>
                    </div>
                    <div style="display:flex;gap:1rem;">
                        <button type="submit" style="background:#003366;color:white;padding:0.5rem 1rem;border:none;border-radius:5px;cursor:pointer;">Guardar</button>
                        <button type="button" onclick="closeModal()" style="background:#6c757d;color:white;padding:0.5rem 1rem;border:none;border-radius:5px;cursor:pointer;">Cancelar</button>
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
            await fetchAPI('/centros-costo', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            closeModal();
            loadPage('centros-costo');
            showNotification('Centro de costo creado exitosamente', 'success');
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });
}

async function deleteCentroCosto(id) {
    if (confirm('¿Está seguro de eliminar este centro de costo?')) {
        try {
            await fetchAPI(`/centros-costo/${id}`, { method: 'DELETE' });
            loadPage('centros-costo');
            showNotification('Centro de costo eliminado exitosamente', 'success');
        } catch (error) {
            showNotification(error.message, 'error');
        }
    }
}
