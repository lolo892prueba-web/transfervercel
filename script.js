document.addEventListener('DOMContentLoaded', () => {
    const fileInput = document.getElementById('fileInput');
    const fileListContainer = document.getElementById('fileList');
    const placeholder = document.getElementById('placeholder');

    // --- Conexión WebSocket ---
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${wsProtocol}//${window.location.host}`);

    ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === 'new_file') {
            addFileToList(message.file, true);
        }
    };

    ws.onopen = () => console.log('Conectado al servidor WebSocket');
    ws.onclose = () => console.log('Desconectado del servidor WebSocket');

    // --- Lógica de subida de archivos ---
    fileInput.addEventListener('change', async (event) => {
        const files = event.target.files;
        if (files.length === 0) return;

        const formData = new FormData();
        for (const file of files) {
            formData.append('files', file);
        }

        try {
            // Aquí podrías añadir una barra de progreso
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error('Error al subir los archivos.');
            }

            console.log('Archivos enviados al servidor.');
        } catch (error) {
            console.error(error);
            alert('Hubo un problema al subir los archivos.');
        }

        // Limpiar el input para poder seleccionar los mismos archivos de nuevo
        fileInput.value = '';
    });

    // --- Funciones de la UI ---
    function addFileToList(file, atTop = false) {
        if (placeholder) {
            placeholder.style.display = 'none';
        }

        const link = document.createElement('a');
        link.href = file.path;
        link.download = file.name; // Nombre original para la descarga
        link.target = '_blank'; // Abrir en nueva pestaña

        link.innerHTML = `
            <div class="file-info">
                <div class="file-name"></div>
                <div class="file-size">${formatBytes(file.size)}</div>
            </div>
        `;
        link.querySelector('.file-name').textContent = file.name; // Más seguro

        if (atTop) {
            fileListContainer.prepend(link);
        } else {
            fileListContainer.appendChild(link);
        }
    }

    async function loadInitialFiles() {
        const response = await fetch('/files');
        const files = await response.json();
        if (files.length > 0) {
            files.forEach(file => addFileToList(file));
        }
    }

    function formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
    }

    // Cargar los archivos que ya están en el servidor al iniciar
    loadInitialFiles();
});