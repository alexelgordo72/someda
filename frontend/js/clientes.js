// Funciones para el módulo de clientes

async function loadClientes(container) {
    try {
        const clientes = await fetchAPI('/clientes');
        
        const html = `
            <div style="margin-bottom: 1rem;">
                <button onclick="showModalCliente()" style="background:#003366;color:white;padding:0.5rem 1rem;border:none;border-radius:5px;cursor:pointer;">
                    <i class="fas fa-plus"></i> Nuevo Cliente
                </button>
            </div>
            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Razón Social</th>
                            <th>NIT</th>
                            <th>Contacto</th>
                            <th>Email</th>
                            <th>Teléfono</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${clientes.map(c => `
                            <tr>
                                <td>${c.razon_social}</td>
                                <td>${c.nit || '-'}</td>
                                <td>${c.contacto_nombre || '-'}</td>
                                <td>${c.contacto_email || '-'}</td>
                                <td>${c.contacto_telefono || '-'}</td>
                                <td>
                                    <button onclick="editCliente(${c.id})" style="background:#ffc107;border:none;padding:0.25rem 0.5rem;border-radius:3px;cursor:pointer;margin-right:5px;">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button onclick="deleteCliente(${c.id})" style="background:#dc3545;color:white;border:none;padding:0.25rem 0.5rem;border-radius:3px;cursor:pointer;">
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
    } catch (error) {
        container.innerHTML = `<div class="table-container"><p style="color:red;">Error: ${error.message}</p></div>`;
    }
}

function showModalCliente(cliente = null) {
    const isEdit = !!cliente;
    const modalHtml = `
        <div id="modalCliente" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;justify-content:center;align-items:center;z-index:2000;">
            <div style="background:white;padding:2rem;border-radius:10px;max-width:500px;width:90%;max-height:80vh;overflow-y:auto;">
                <div style="display:flex;justify-content:space-between;margin-bottom:1rem;">
                    <h2>${isEdit ? 'Editar Cliente' : 'Nuevo Cliente'}</h2>
                    <button onclick="closeModal()" style="background:none;border:none;font-size:1.5rem;cursor:pointer;">&times;</button>
                </div>
                <form id="formCliente">
                    <input type="hidden" name="id" value="${isEdit ? cliente.id : ''}">
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Razón Social *</label>
                        <input type="text" name="razon_social" required value="${isEdit ? cliente.razon_social : ''}" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">NIT</label>
                        <input type="text" name="nit" value="${isEdit ? cliente.nit || '' : ''}" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Nombre de Contacto</label>
                        <input type="text" name="contacto_nombre" value="${isEdit ? cliente.contacto_nombre || '' : ''}" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Email</label>
                        <input type="email" name="contacto_email" value="${isEdit ? cliente.contacto_email || '' : ''}" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Teléfono</label>
                        <input type="text" name="contacto_telefono" value="${isEdit ? cliente.contacto_telefono || '' : ''}" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Dirección</label>
                        <textarea name="direccion" rows="2" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">${isEdit ? cliente.direccion || '' : ''}</textarea>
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
    
    document.getElementById('formCliente').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        const id = data.id;
        delete data.id;
        
        try {
            if (isEdit && id) {
                await fetchAPI(`/clientes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
                showNotification('Cliente actualizado exitosamente', 'success');
            } else {
                await fetchAPI('/clientes', { method: 'POST', body: JSON.stringify(data) });
                showNotification('Cliente creado exitosamente', 'success');
            }
            closeModal();
            loadPage('clientes');
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });
}

async function deleteCliente(id) {
    if (confirm('¿Está seguro de eliminar este cliente?')) {
        try {
            await fetchAPI(`/clientes/${id}`, { method: 'DELETE' });
            loadPage('clientes');
            showNotification('Cliente eliminado exitosamente', 'success');
        } catch (error) {
            showNotification(error.message, 'error');
        }
    }
}
