const API_URL = "http://192.168.191.1:6001/api";

window.getToken = () => localStorage.getItem('token');

window.apiRequest = async function(endpoint, options = {}) {
    const token = getToken();
    if (!token && !endpoint.includes('/auth/login')) {
        window.location.href = '/login.html';
        return null;
    }
    
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                ...options.headers
            }
        });
        
        if (response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/login.html';
            return null;
        }
        
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
};

window.showNotification = function(message, type) {
    const div = document.createElement('div');
    div.className = `notification notification-${type}`;
    div.textContent = message;
    div.style.cssText = `position:fixed; top:80px; right:20px; padding:10px; background:${type === 'success' ? '#d4edda' : '#f8d7da'}; color:${type === 'success' ? '#155724' : '#721c24'}; border-radius:5px; z-index:2000;`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
};
