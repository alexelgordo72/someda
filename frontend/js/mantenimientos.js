// Funciones para el módulo de mantenimientos

async function loadMantenimientos(container) {
    try {
        const mantenimientos = await fetchAPI('/mantenimientos');
        const equipos = await fetchAPI('/equipos');
        const centros = await fetchAPI('/centros-costo');
        
        const html = `
            <div style="margin-bottom: 1rem;">
                <button onclick="showModalMantenimiento()" style="background:#003366;color:white;padding:0.5rem 1rem;border:none;border-radius:5px;cursor:pointer;">
                    <i class="fas fa-plus"></i> Registrar Mantenimiento
                </button>
            </div>
            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Equipo</th>
                            <th>Tipo</th>
                            <th>Descripción</th>
                            <th>Costo Total</th>
                            <th>Centro Costo</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${mantenimientos.map(m => `
                            <tr>
                                <td>${new Date(m.fecha).toLocaleDateString()}</td>
                                <td>${m.equipo_tipo || '-'} (${m.placa || '-'})</td>
                                <td><span class="badge ${m.tipo === 'PREVENTIVO' ? 'badge-success' : 'badge-warning'}">${m.tipo}</span></td>
                                <td>${m.descripcion || '-'}</td>
                                <td>$${Number(m.costo_total || 0).toLocaleString()}</td>
                                <td>${m.centro_costo_nombre || '-'}</td>
                                <td>
                                    <button onclick="editMantenimiento(${m.id})" style="background:#ffc107;border:none;padding:0.25rem 0.5rem;border-radius:3px;cursor:pointer;">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button onclick="deleteMantenimiento(${m.id})" style="background:#dc3545;color:white;border:none;padding:0.25rem 0.5rem;border-radius:3px;cursor:pointer;">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
        
        container.innerHTML = html;
        window.equiposList = equipos;
        window.centrosList = centros;
        
    } catch (error) {
        container.innerHTML = `<div class="table-container"><p style="color:red;">Error: ${error.message}</p></div>`;
    }
}

function showModalMantenimiento(mantenimiento = null) {
    const isEdit = !!mantenimiento;
    const modalHtml = `
        <div id="modalMantenimiento" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;justify-content:center;align-items:center;z-index:2000;">
            <div style="background:white;padding:2rem;border-radius:10px;max-width:500px;width:90%;">
                <div style="display:flex;justify-content:space-between;margin-bottom:1rem;">
                    <h2>${isEdit ? 'Editar Mantenimiento' : 'Registrar Mantenimiento'}</h2>
                    <button onclick="closeModal()" style="background:none;border:none;font-size:1.5rem;cursor:pointer;">&times;</button>
                </div>
                <form id="formMantenimiento">
                    <input type="hidden" name="id" value="${isEdit ? mantenimiento.id : ''}">
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Equipo *</label>
                        <select name="equipo_id" required style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                            <option value="">Seleccione equipo...</option>
                            ${window.equiposList ? window.equiposList.map(e => `<option value="${e.id}" ${isEdit && mantenimiento.equipo_id == e.id ? 'selected' : ''}>${e.tipo} - ${e.placa || e.modelo}</option>`).join('') : ''}
                        </select>
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Tipo *</label>
                        <select name="tipo" required style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                            <option value="PREVENTIVO" ${isEdit && mantenimiento.tipo === 'PREVENTIVO' ? 'selected' : ''}>Preventivo</option>
                            <option value="CORRECTIVO" ${isEdit && mantenimiento.tipo === 'CORRECTIVO' ? 'selected' : ''}>Correctivo</option>
                            <option value="ALISTAMIENTO" ${isEdit && mantenimiento.tipo === 'ALISTAMIENTO' ? 'selected' : ''}>Alistamiento</option>
                        </select>
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Fecha *</label>
                        <input type="date" name="fecha" required value="${isEdit ? mantenimiento.fecha : new Date().toISOString().split('T')[0]}" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Descripción</label>
                        <textarea name="descripcion" rows="3" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">${isEdit ? mantenimiento.descripcion || '' : ''}</textarea>
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Costo Total</label>
                        <input type="number" name="costo_total" step="0.01" value="${isEdit ? mantenimiento.costo_total || 0 : 0}" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Centro de Costo</label>
                        <select name="centro_costo_id" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                            <option value="">Seleccione...</option>
                            ${window.centrosList ? window.centrosList.filter(c => c.activo).map(c => `<option value="${c.id}" ${isEdit && mantenimiento.centro_costo_id == c.id ? 'selected' : ''}>${c.codigo} - ${c.nombre}</option>`).join('') : ''}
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
    
    document.getElementById('formMantenimiento').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        const id = data.id;
        delete data.id;
        
        // Convertir a números
        if (data.costo_total) data.costo_total = parseFloat(data.costo_total);
        if (data.equipo_id) data.equipo_id = parseInt(data.equipo_id);
        if (data.centro_costo_id) data.centro_costo_id = parseInt(data.centro_costo_id);
        
        try {
            if (isEdit && id) {
                await fetchAPI(`/mantenimientos/${id}`, { method: 'PUT', body: JSON.stringify(data) });
                showNotification('Mantenimiento actualizado exitosamente', 'success');
            } else {
                await fetchAPI('/mantenimientos', { method: 'POST', body: JSON.stringify(data) });
                showNotification('Mantenimiento registrado exitosamente', 'success');
            }
            closeModal();
            loadPage('mantenimientos');
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });
}

async function deleteMantenimiento(id) {
    if (confirm('¿Está seguro de eliminar este registro de mantenimiento?')) {
        try {
            await fetchAPI(`/mantenimientos/${id}`, { method: 'DELETE' });
            loadPage('mantenimientos');
            showNotification('Mantenimiento eliminado exitosamente', 'success');
        } catch (error) {
            showNotification(error.message, 'error');
        }
    }
}
