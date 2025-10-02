class CSVToXMLConverter {
    constructor() {
        this.csvData = null;
        this.xmlData = null;
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        const fileInput = document.getElementById('csvFile');
        fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
    }

    handleFileSelect(event) {
        const file = event.target.files[0];
        if (!file) return;

        if (!file.name.toLowerCase().endsWith('.csv')) {
            this.showError('Пожалуйста, выберите CSV файл');
            return;
        }

        this.showFileInfo(file);
        this.parseCSV(file);
    }

    showFileInfo(file) {
        const fileInfo = document.getElementById('fileInfo');
        fileInfo.innerHTML = `
            <strong>Выбранный файл:</strong> ${file.name}<br>
            <strong>Размер:</strong> ${this.formatFileSize(file.size)}<br>
            <strong>Тип:</strong> ${file.type || 'text/csv'}
        `;
        fileInfo.style.display = 'block';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    parseCSV(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target.result;
                this.csvData = this.parseCSVText(text);
                document.getElementById('convertBtn').disabled = false;
                this.showSuccess('CSV файл успешно загружен и обработан');
            } catch (error) {
                this.showError('Ошибка при чтении CSV файла: ' + error.message);
            }
        };
        reader.onerror = () => {
            this.showError('Ошибка при чтении файла');
        };
        reader.readAsText(file, 'UTF-8');
    }

    parseCSVText(text) {
        const lines = text.split('\n').filter(line => line.trim());
        if (lines.length < 2) {
            throw new Error('CSV файл должен содержать заголовки и данные');
        }

        // Парсинг с учетом разделителя ";"
        const headers = this.parseCSVLine(lines[0]);
        const data = [];

        for (let i = 1; i < lines.length; i++) {
            const values = this.parseCSVLine(lines[i]);
            if (values.length === headers.length) {
                const row = {};
                headers.forEach((header, index) => {
                    row[header] = values[index];
                });
                data.push(row);
            }
        }

        return { headers, data };
    }

    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            
            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ';' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        
        result.push(current.trim());
        return result;
    }

    convertToXML() {
        if (!this.csvData) {
            this.showError('Сначала загрузите CSV файл');
            return;
        }

        this.showProgress();
        
        try {
            const rootElement = 'root_element';
            const itemElement = 'element';
            const encoding = 'utf-8';

            this.xmlData = this.generateXML(this.csvData, rootElement, itemElement, encoding);
            
            this.hideProgress();
            this.showResults();
            // Вызов showXMLPreview удалён
            
        } catch (error) {
            this.hideProgress();
            this.showError('Ошибка при преобразовании: ' + error.message);
        }
    }

    generateXML(csvData, rootElement, itemElement, encoding) {
        let xml = `<?xml version="1.0" encoding="${encoding}"?>\n`;
        xml += `<${rootElement}>\n`;
        xml += `  <metadata>\n`;
        xml += `    <source>Open Data Portal</source>\n`;
        xml += `    <description>Dataset converted from CSV to XML</description>\n`;
        xml += `    <total_records>${csvData.data.length}</total_records>\n`;
        xml += `    <generated_at>${new Date().toISOString()}</generated_at>\n`;
        xml += `  </metadata>\n`;
        xml += `  <records>\n`;

        csvData.data.forEach((row, index) => {
            xml += `    <${itemElement} id="${index + 1}">\n`;
            
            Object.entries(row).forEach(([key, value]) => {
                const cleanKey = this.sanitizeXMLName(key);
                const cleanValue = this.escapeXML(value);
                xml += `      <${cleanKey}>${cleanValue}</${cleanKey}>\n`;
            });
            
            xml += `    </${itemElement}>\n`;
        });

        xml += `  </records>\n`;
        xml += `</${rootElement}>`;

        return xml;
    }

    sanitizeXMLName(name) {
        // Удаляем недопустимые символы и заменяем пробелы на подчеркивания
        return name
            .replace(/[^a-zA-Z0-9_-]/g, '_')
            .replace(/^[0-9]/, 'field_$&')
            .toLowerCase();
    }

    escapeXML(text) {
        if (typeof text !== 'string') text = String(text);
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    generateSchema(rootElement, itemElement) {
        const schemaDiagram = document.getElementById('schemaDiagram');
        const headers = this.csvData.headers;
        
        let schemaHTML = `
            <div class="schema-node">${rootElement}</div>
            <div class="schema-node">metadata</div>
            <div class="schema-node">records</div>
        `;
        
        if (headers.length > 0) {
            schemaHTML += `<div style="margin-top: 20px;">`;
            schemaHTML += `<h4>Поля элемента ${itemElement}:</h4>`;
            headers.forEach(header => {
                const cleanHeader = this.sanitizeXMLName(header);
                schemaHTML += `<div class="schema-node" style="background: #28a745; font-size: 0.9rem; padding: 8px 15px;">${cleanHeader}</div>`;
            });
            schemaHTML += `</div>`;
        }
        
        schemaDiagram.innerHTML = schemaHTML;
    }

    // showXMLPreview метод полностью удалён

    showResults() {
        document.getElementById('results').style.display = 'block';
        
        const status = document.getElementById('conversionStatus');
        const downloadSection = document.getElementById('downloadSection');
        
        status.innerHTML = `
            <div class="success">
                <i class="fas fa-check-circle"></i> 
                Преобразование завершено успешно! Обработано ${this.csvData.data.length} записей.
            </div>
        `;
        
        downloadSection.innerHTML = `
            <a href="#" class="download-btn" onclick="converter.downloadXML()">
                <i class="fas fa-download"></i> Скачать XML файл
            </a>
        `;
    }

    downloadXML() {
        this.downloadFile(this.xmlData, 'root_element.xml', 'application/xml');
    }

    downloadValidatedXML() {
        // Создаем валидный XML с XSD схемой
        const validatedXML = this.createValidatedXML();
        this.downloadFile(validatedXML, 'root_element_validated.xml', 'application/xml');
    }

    createValidatedXML() {
        const rootElement = 'root_element';
        const itemElement = 'element';
        const encoding = 'utf-8';

        let xml = `<?xml version="1.0" encoding="${encoding}"?>\n`;
        xml += `<${rootElement} xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="schema.xsd">\n`;
        xml += `  <metadata>\n`;
        xml += `    <source>Open Data Portal</source>\n`;
        xml += `    <description>Dataset converted from CSV to XML</description>\n`;
        xml += `    <total_records>${this.csvData.data.length}</total_records>\n`;
        xml += `    <generated_at>${new Date().toISOString()}</generated_at>\n`;
        xml += `  </metadata>\n`;
        xml += `  <records>\n`;

        this.csvData.data.forEach((row, index) => {
            xml += `    <${itemElement} id="${index + 1}">\n`;
            
            Object.entries(row).forEach(([key, value]) => {
                const cleanKey = this.sanitizeXMLName(key);
                const cleanValue = this.escapeXML(value);
                xml += `      <${cleanKey}>${cleanValue}</${cleanKey}>\n`;
            });
            
            xml += `    </${itemElement}>\n`;
        });

        xml += `  </records>\n`;
        xml += `</${rootElement}>`;

        return xml;
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    showProgress() {
        const progressBar = document.getElementById('progressBar');
        const progressFill = document.getElementById('progressFill');
        
        progressBar.style.display = 'block';
        progressFill.style.width = '0%';
        
        // Анимация прогресса
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 15;
            if (progress > 90) progress = 90;
            progressFill.style.width = progress + '%';
            
            if (progress >= 90) {
                clearInterval(interval);
            }
        }, 100);
        
        // Завершаем анимацию через 1 секунду
        setTimeout(() => {
            clearInterval(interval);
            progressFill.style.width = '100%';
        }, 1000);
    }

    hideProgress() {
        setTimeout(() => {
            document.getElementById('progressBar').style.display = 'none';
        }, 500);
    }

    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error';
        errorDiv.innerHTML = `<i class="fas fa-exclamation-triangle"></i> ${message}`;
        
        const results = document.getElementById('results');
        results.style.display = 'block';
        results.insertBefore(errorDiv, results.firstChild);
        
        setTimeout(() => {
            errorDiv.remove();
        }, 5000);
    }

    showSuccess(message) {
        const successDiv = document.createElement('div');
        successDiv.className = 'success';
        successDiv.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;
        
        const results = document.getElementById('results');
        results.style.display = 'block';
        results.insertBefore(successDiv, results.firstChild);
        
        setTimeout(() => {
            successDiv.remove();
        }, 3000);
    }
}

// Инициализация приложения
const converter = new CSVToXMLConverter();

// Функция для глобального доступа
function convertToXML() {
    converter.convertToXML();
}
