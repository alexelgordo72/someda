// Funciones para el módulo de equipos

function showModalEquipo() {
    const modalHtml = `
        <div id="modalEquipo" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;justify-content:center;align-items:center;z-index:2000;">
            <div style="background:white;padding:2rem;border-radius:10px;max-width:500px;width:90%;">
                <div style="display:flex;justify-content:space-between;margin-bottom:1rem;">
                    <h2>Nuevo Equipo</h2>
                    <button onclick="closeModal()" style="background:none;border:none;font-size:1.5rem;cursor:pointer;">&times;</button>
                </div>
                <form id="formEquipo">
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Tipo *</label>
                        <input type="text" name="tipo" required style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Marca</label>
                        <input type="text" name="marca" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Modelo</label>
                        <input type="text" name="modelo" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Placa</label>
                        <input type="text" name="placa" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Número de Serie</label>
                        <input type="text" name="numero_serie" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Año Fabricación</label>
                        <input type="number" name="ano_fabricacion" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                    </div>
                    <div style="margin-bottom:1rem;">
                        <label style="display:block;margin-bottom:0.5rem;">Centro de Costo</label>
                        <select name="centro_costo_id" style="width:100%;padding:0.5rem;border:1px solid #ddd;border-radius:5px;">
                            <option value="">Seleccione...</option>
                            ${window.centrosCosto ? window.centrosCosto.map(c => `<option value="${c.id}">${c.codigo} - ${c.nombre}</option>`).join('') : ''}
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
    
    document.getElementById('formEquipo').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData.entries());
        
        try {
            await fetchAPI('/equipos', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            closeModal();
            loadPage('equipos');
            showNotification('Equipo creado exitosamente', 'success');
        } catch (error) {
            showNotification(error.message, 'error');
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
            await fetchAPI(`/equipos/${id}`, { method: 'DELETE' });
            loadPage('equipos');
            showNotification('Equipo eliminado exitosamente', 'success');
        } catch (error) {
            showNotification(error.message, 'error');
        }
    }
}

function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        padding: 1rem;
        background: ${type === 'success' ? '#d4edda' : '#f8d7da'};
        color: ${type === 'success' ? '#155724' : '#721c24'};
        border: 1px solid ${type === 'success' ? '#c3e6cb' : '#f5c6cb'};
        border-radius: 5px;
        z-index: 3000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => notification.remove(), 3000);
}
