// Global state
let benchmarkData = null;
let clientData = null;
let bestPracticeData = null;
let filterOptions = {
    types: [],
    regions: [],
    countries: [],
    industries: [],
    streams: []
};
let currentFilters = {
    type: 'All',
    region: 'All',
    country: 'All',
    industry: 'All',
    workstream: 'All'
};

// Color schemes
const workCategoryColors = {
    'AS': 'rgb(0,255,0)',      // Active Supervision
    'PS': 'rgb(0,130,0)',      // Passive Supervision
    'TR': 'rgb(0,0,255)',      // Training
    'AD': 'rgb(255,255,0)',    // Administration
    'MW': 'rgb(255,128,0)',    // Manual Work
    'TL': 'rgb(204,51,103)',   // Travelling
    'AV': 'rgb(255,0,0)'       // Available
};

const workCategoryLabels = {
    'AS': 'Active Supervision',
    'PS': 'Passive Supervision',
    'TR': 'Training',
    'AD': 'Administration',
    'MW': 'Manual Work',
    'TL': 'Travelling',
    'AV': 'Available'
};

const vaNvaColors = {
    'VA': 'rgb(0,255,0)',
    'NVA': 'rgb(255,0,0)'
};

const processColors = {
    'PR': 'rgb(0,255,0)',
    'RO': 'rgb(0,0,255)',
    'DO': 'rgb(255,0,0)'
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Initializing application...');
    await loadRealBenchmarkData();
    await loadRealBestPracticeData();
    console.log('Data loaded, populating filters...');
    populateFilters();
    populateEntryForm();  // Also populate the data entry form
    console.log('Filters populated, initializing charts...');
    initializeCharts();
    console.log('Initialization complete!');
    
    // Add filter change listeners
    ['filterType', 'filterRegion', 'filterCountry', 'filterIndustry', 'filterWorkstream'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', () => {
            currentFilters[id.replace('filter', '').toLowerCase()] = document.getElementById(id).value;
        });
    });
});

// Populate entry form dropdowns
function populateEntryForm() {
    const populateSelect = (id, options) => {
        const select = document.getElementById(id);
        if (!select) return;
        
        select.innerHTML = '';
        options.slice(1).forEach(opt => { // Skip "All" option
            const option = document.createElement('option');
            option.value = opt;
            option.textContent = opt;
            select.appendChild(option);
        });
    };
    
    populateSelect('entryRegion', filterOptions.regions);
    populateSelect('entryCountry', filterOptions.countries);
    populateSelect('entryIndustry', filterOptions.industries);
    populateSelect('entryStream', filterOptions.streams);
}

// Load REAL benchmark data from JSON (exported from Excel)
async function loadRealBenchmarkData() {
    try {
        const response = await fetch('/static/benchmark_data.json');
        benchmarkData = await response.json();
        console.log(`Loaded ${benchmarkData.length} benchmark records`);
        
        // Extract unique filter options
        filterOptions.types = ['All', ...new Set(benchmarkData.map(r => r.TYPE).filter(Boolean))].sort();
        filterOptions.regions = ['All', ...new Set(benchmarkData.map(r => r.REGION).filter(Boolean))].sort();
        filterOptions.countries = ['All', ...new Set(benchmarkData.map(r => r.COUNTRY).filter(Boolean))].sort();
        filterOptions.industries = ['All', ...new Set(benchmarkData.map(r => r['INDUSTRY 1']).filter(Boolean))].sort();
        filterOptions.streams = ['All', ...new Set(benchmarkData.map(r => r.STREAM).filter(Boolean))].sort();
        
    } catch (error) {
        console.error('Error loading benchmark data:', error);
        alert('Failed to load benchmark data. Please refresh the page.');
    }
}

// Load REAL best practice data from JSON
async function loadRealBestPracticeData() {
    try {
        const response = await fetch('/static/best_practice_data.json');
        const bpArray = await response.json();
        bestPracticeData = bpArray; // This is an array of best practices by industry/stream
        console.log(`Loaded ${bpArray.length} best practice records`);
    } catch (error) {
        console.error('Error loading best practice data:', error);
    }
}

// Populate filter dropdowns with real data
function populateFilters() {
    const populateSelect = (id, options) => {
        const select = document.getElementById(id);
        if (!select) return;
        
        select.innerHTML = '';
        options.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt;
            option.textContent = opt;
            select.appendChild(option);
        });
    };
    
    populateSelect('filterType', filterOptions.types);
    populateSelect('filterRegion', filterOptions.regions);
    populateSelect('filterCountry', filterOptions.countries);
    populateSelect('filterIndustry', filterOptions.industries);
    populateSelect('filterWorkstream', filterOptions.streams);
}

// Tab switching
function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('border-blue-600');
        btn.classList.add('border-transparent');
    });
    
    const tab = document.getElementById(tabName + 'Tab');
    if (tab) {
        tab.classList.add('active');
    }
    
    const btn = document.querySelector(`[data-tab="${tabName}"]`);
    if (btn) {
        btn.classList.add('border-blue-600');
        btn.classList.remove('border-transparent');
    }
    
    if (tabName === 'work') {
        updateWorkView();
    } else if (tabName === 'vaNva') {
        updateVaNvaView();
    } else if (tabName === 'process') {
        updateProcessView();
    } else if (tabName === 'entry') {
        // Data entry tab - nothing to refresh
    }
}

// Filter data based on current filters
function filterData(data) {
    return data.filter(row => {
        if (currentFilters.type !== 'All' && row.TYPE !== currentFilters.type) return false;
        if (currentFilters.region !== 'All' && row.REGION !== currentFilters.region) return false;
        if (currentFilters.country !== 'All' && row.COUNTRY !== currentFilters.country) return false;
        if (currentFilters.industry !== 'All' && row['INDUSTRY 1'] !== currentFilters.industry) return false;
        if (currentFilters.workstream !== 'All' && row.STREAM !== currentFilters.workstream) return false;
        return true;
    });
}

// Get best practice data for current filters
function getBestPracticeForFilters() {
    if (!bestPracticeData || bestPracticeData.length === 0) return null;
    
    let filtered = bestPracticeData;
    
    if (currentFilters.industry !== 'All') {
        filtered = filtered.filter(bp => bp['INDUSTRY 1'] === currentFilters.industry);
    }
    
    if (currentFilters.workstream !== 'All') {
        filtered = filtered.filter(bp => bp.STREAM === currentFilters.workstream);
    }
    
    if (filtered.length === 0) {
        // Return average of all best practices if no specific match
        const avgBP = {};
        const keys = ['AS', 'PS', 'TR', 'AD', 'MW', 'TL', 'AV', 'VA', 'NVA', 'PR', 'RO', 'DO'];
        keys.forEach(key => {
            const values = bestPracticeData.map(bp => bp[key]).filter(v => v != null);
            avgBP[key] = values.reduce((a, b) => a + b, 0) / values.length;
        });
        return avgBP;
    }
    
    // Return first match (or could average multiple matches)
    return filtered[0];
}

// Calculate averages for filtered data
function calculateAverages(data, columns) {
    if (!data || data.length === 0) return {};
    
    console.log('calculateAverages called with columns:', columns);
    const sums = {};
    columns.forEach(col => sums[col] = 0);
    
    data.forEach(row => {
        columns.forEach(col => {
            sums[col] += row[col] || 0;
        });
    });
    
    const averages = {};
    columns.forEach(col => {
        averages[col] = sums[col] / data.length;
    });
    
    console.log('calculateAverages result:', averages);
    return averages;
}

// Calculate percentages for stacked bar chart
function calculatePercentages(data, columns) {
    const total = columns.reduce((sum, col) => sum + (data[col] || 0), 0);
    const percentages = {};
    
    columns.forEach(col => {
        percentages[col] = total > 0 ? (data[col] / total) * 100 : 0;
    });
    
    return percentages;
}

// Convert best practice decimals to percentages for stacked bars
function convertBPToPercentages(bpData, columns) {
    const percentages = {};
    const total = columns.reduce((sum, col) => sum + (bpData[col] || 0), 0);
    
    columns.forEach(col => {
        percentages[col] = total > 0 ? ((bpData[col] || 0) / total) * 100 : 0;
    });
    
    return percentages;
}

// Create horizontal stacked bar chart
function createStackedBarChart(canvasId, data, colors, labels) {
    console.log('createStackedBarChart called for', canvasId, 'with data:', data);
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
        console.error('Canvas not found:', canvasId);
        return;
    }
    console.log('Canvas found:', canvasId);
    
    const ctx = canvas.getContext('2d');
    if (canvas.chart) {
        canvas.chart.destroy();
    }
    
    const datasets = Object.keys(data).map(key => ({
        label: labels[key] || key,
        data: [data[key]],
        backgroundColor: colors[key],
        borderWidth: 0
    }));
    
    console.log('Creating chart with', datasets.length, 'datasets');
    
    try {
        canvas.chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [''],
            datasets: datasets
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + context.parsed.x.toFixed(1) + '%';
                        }
                    }
                }
            },
            scales: {
                x: {
                    stacked: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                },
                y: {
                    stacked: true,
                    display: false
                }
            }
        }
    });
        console.log('Chart created successfully for', canvasId);
    } catch (error) {
        console.error('Error creating chart for', canvasId, ':', error);
    }
}

// Create pie chart
function createPieChart(canvasId, data, colors, labels) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (canvas.chart) {
        canvas.chart.destroy();
    }
    
    const chartLabels = Object.keys(data).map(key => labels[key] || key);
    const chartData = Object.values(data);
    const chartColors = Object.keys(data).map(key => colors[key]);
    
    canvas.chart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: chartLabels,
            datasets: [{
                data: chartData,
                backgroundColor: chartColors,
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return context.label + ': ' + context.parsed.toFixed(2) + ' (' + percentage + '%)';
                        }
                    }
                }
            }
        }
    });
}

// Create box and whisker plot using Plotly
function createBoxPlot(containerId, data, clientData, columns, colors, labels) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const traces = [];
    
    // Benchmark data traces
    columns.forEach(col => {
        const values = data.map(row => row[col]).filter(v => v != null && v > 0);
        traces.push({
            y: values,
            name: labels[col] || col,
            type: 'box',
            marker: { color: colors[col] },
            boxmean: 'sd'
        });
    });
    
    // Overlay client data points if available
    if (clientData && clientData.length > 0) {
        columns.forEach((col, idx) => {
            const values = clientData.map(row => row[col]).filter(v => v != null && v > 0);
            if (values.length > 0) {
                traces.push({
                    y: values,
                    name: 'Client - ' + (labels[col] || col),
                    type: 'scatter',
                    mode: 'markers',
                    marker: { 
                        color: 'red', 
                        size: 10,
                        symbol: 'circle'
                    },
                    x: values.map(() => idx),
                    showlegend: false
                });
            }
        });
    }
    
    const layout = {
        title: '',
        yaxis: { title: 'Hours' },
        showlegend: true,
        height: 400,
        margin: { l: 50, r: 50, t: 30, b: 100 }
    };
    
    Plotly.newPlot(containerId, traces, layout, { responsive: true });
}

// Initialize all charts
function initializeCharts() {
    updateWorkView();
    updateVaNvaView();
    updateProcessView();
}

// Apply filters and refresh data
function applyFilters() {
    currentFilters = {
        type: document.getElementById('filterType').value,
        region: document.getElementById('filterRegion').value,
        country: document.getElementById('filterCountry').value,
        industry: document.getElementById('filterIndustry').value,
        workstream: document.getElementById('filterWorkstream').value
    };
    
    initializeCharts();
    
    const filterSummary = [];
    if (currentFilters.type !== 'All') filterSummary.push(`Type: ${currentFilters.type}`);
    if (currentFilters.region !== 'All') filterSummary.push(`Region: ${currentFilters.region}`);
    if (currentFilters.country !== 'All') filterSummary.push(`Country: ${currentFilters.country}`);
    if (currentFilters.industry !== 'All') filterSummary.push(`Industry: ${currentFilters.industry}`);
    if (currentFilters.workstream !== 'All') filterSummary.push(`Workstream: ${currentFilters.workstream}`);
    
    const message = filterSummary.length > 0 
        ? 'Filters applied: ' + filterSummary.join(', ')
        : 'Showing all data';
    
    alert(message);
}

// Update work category charts
function updateWorkView() {
    console.log('updateWorkView called');
    const view = document.getElementById('workView')?.value || 'horizontal';
    console.log('View mode:', view);
    const workColumns = ['AS', 'PS', 'TR', 'AD', 'MW', 'TL', 'AV'];
    
    const filtered = filterData(benchmarkData).filter(row => row.TYPE !== 'Process');
    console.log('Filtered benchmark data:', filtered.length, 'records');
    const benchAvg = calculateAverages(filtered, workColumns);
    console.log('Benchmark averages:', benchAvg);
    const benchPerc = calculatePercentages(benchAvg, workColumns);
    console.log('Benchmark percentages:', benchPerc);
    
    if (view === 'horizontal') {
        createStackedBarChart('workBenchmarkChart', benchPerc, workCategoryColors, workCategoryLabels);
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => !row.TYPE || row.TYPE !== 'Process');
            const clientAvg = calculateAverages(clientFiltered, workColumns);
            const clientPerc = calculatePercentages(clientAvg, workColumns);
            createStackedBarChart('workClientChart', clientPerc, workCategoryColors, workCategoryLabels);
        }
        
        const bp = getBestPracticeForFilters();
        if (bp) {
            const bpPerc = convertBPToPercentages(bp, workColumns);
            createStackedBarChart('workBestPracticeChart', bpPerc, workCategoryColors, workCategoryLabels);
        }
    } else if (view === 'pie') {
        createPieChart('workBenchmarkChart', benchAvg, workCategoryColors, workCategoryLabels);
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => !row.TYPE || row.TYPE !== 'Process');
            const clientAvg = calculateAverages(clientFiltered, workColumns);
            createPieChart('workClientChart', clientAvg, workCategoryColors, workCategoryLabels);
        }
        
        const bp = getBestPracticeForFilters();
        if (bp) {
            const bpData = {};
            workColumns.forEach(col => bpData[col] = bp[col] || 0);
            createPieChart('workBestPracticeChart', bpData, workCategoryColors, workCategoryLabels);
        }
    } else if (view === 'box') {
        // Box and whisker requires different layout
        const workChartsDiv = document.getElementById('workCharts');
        if (workChartsDiv) {
            workChartsDiv.innerHTML = '<h3 class="text-xl font-semibold mb-4">Box and Whisker Analysis</h3><div id="workBoxPlot" style="height: 500px;"></div>';
            
            const clientFiltered = clientData ? filterData(clientData).filter(row => !row.TYPE || row.TYPE !== 'Process') : null;
            createBoxPlot('workBoxPlot', filtered, clientFiltered, workColumns, workCategoryColors, workCategoryLabels);
        }
    }
}

// Update VA vs NVA charts
function updateVaNvaView() {
    const view = document.getElementById('vaNvaView')?.value || 'horizontal';
    const vaNvaColumns = ['VA', 'NVA'];
    
    const filtered = filterData(benchmarkData).filter(row => row.TYPE !== 'Process');
    const benchAvg = calculateAverages(filtered, vaNvaColumns);
    const benchPerc = calculatePercentages(benchAvg, vaNvaColumns);
    
    if (view === 'horizontal') {
        createStackedBarChart('vaNvaBenchmarkChart', benchPerc, vaNvaColors, {});
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => !row.TYPE || row.TYPE !== 'Process');
            const clientAvg = calculateAverages(clientFiltered, vaNvaColumns);
            const clientPerc = calculatePercentages(clientAvg, vaNvaColumns);
            createStackedBarChart('vaNvaClientChart', clientPerc, vaNvaColors, {});
        }
        
        const bp = getBestPracticeForFilters();
        if (bp) {
            const bpPerc = convertBPToPercentages(bp, vaNvaColumns);
            createStackedBarChart('vaNvaBestPracticeChart', bpPerc, vaNvaColors, {});
        }
    } else if (view === 'pie') {
        createPieChart('vaNvaBenchmarkChart', benchAvg, vaNvaColors, {});
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => !row.TYPE || row.TYPE !== 'Process');
            const clientAvg = calculateAverages(clientFiltered, vaNvaColumns);
            createPieChart('vaNvaClientChart', clientAvg, vaNvaColors, {});
        }
        
        const bp = getBestPracticeForFilters();
        if (bp) {
            const bpData = {};
            vaNvaColumns.forEach(col => bpData[col] = bp[col] || 0);
            createPieChart('vaNvaBestPracticeChart', bpData, vaNvaColors, {});
        }
    } else if (view === 'box') {
        const vaNvaChartsDiv = document.getElementById('vaNvaCharts');
        if (vaNvaChartsDiv) {
            vaNvaChartsDiv.innerHTML = '<h3 class="text-xl font-semibold mb-4">VA vs NVA Box and Whisker Analysis</h3><div id="vaNvaBoxPlot" style="height: 500px;"></div>';
            
            const clientFiltered = clientData ? filterData(clientData).filter(row => !row.TYPE || row.TYPE !== 'Process') : null;
            createBoxPlot('vaNvaBoxPlot', filtered, clientFiltered, vaNvaColumns, vaNvaColors, {});
        }
    }
}

// Update process study charts
function updateProcessView() {
    const view = document.getElementById('processView')?.value || 'horizontal';
    const processColumns = ['PR', 'RO', 'DO'];
    
    const filtered = filterData(benchmarkData).filter(row => row.TYPE === 'Process');
    const benchAvg = calculateAverages(filtered, processColumns);
    const benchPerc = calculatePercentages(benchAvg, processColumns);
    
    if (view === 'horizontal') {
        createStackedBarChart('processBenchmarkChart', benchPerc, processColors, {});
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => row.TYPE === 'Process');
            const clientAvg = calculateAverages(clientFiltered, processColumns);
            const clientPerc = calculatePercentages(clientAvg, processColumns);
            createStackedBarChart('processClientChart', clientPerc, processColors, {});
        }
        
        const bp = getBestPracticeForFilters();
        if (bp) {
            const bpPerc = convertBPToPercentages(bp, processColumns);
            createStackedBarChart('processBestPracticeChart', bpPerc, processColors, {});
        }
    } else if (view === 'pie') {
        createPieChart('processBenchmarkChart', benchAvg, processColors, {});
        
        if (clientData) {
            const clientFiltered = filterData(clientData).filter(row => row.TYPE === 'Process');
            const clientAvg = calculateAverages(clientFiltered, processColumns);
            createPieChart('processClientChart', clientAvg, processColors, {});
        }
        
        const bp = getBestPracticeForFilters();
        if (bp) {
            const bpData = {};
            processColumns.forEach(col => bpData[col] = bp[col] || 0);
            createPieChart('processBestPracticeChart', bpData, processColors, {});
        }
    } else if (view === 'box') {
        const processChartsDiv = document.getElementById('processCharts');
        if (processChartsDiv) {
            processChartsDiv.innerHTML = '<h3 class="text-xl font-semibold mb-4">Process Studies Box and Whisker Analysis</h3><div id="processBoxPlot" style="height: 500px;"></div>';
            
            const clientFiltered = clientData ? filterData(clientData).filter(row => row.TYPE === 'Process') : null;
            createBoxPlot('processBoxPlot', filtered, clientFiltered, processColumns, processColors, {});
        }
    }
}

// Setup file upload handler
function setupFileUpload() {
    const fileInput = document.getElementById('clientFile');
    if (!fileInput) return;
    
    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        try {
            const data = await file.arrayBuffer();
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(firstSheet);
            
            clientData = normalizeClientData(jsonData);
            
            if (clientData) {
                alert(`Client data loaded successfully! ${clientData.length} records imported.`);
                initializeCharts();
            } else {
                alert('Error: The uploaded file is missing required columns. Please use the template.');
            }
        } catch (error) {
            console.error('Error reading file:', error);
            alert('Error reading Excel file: ' + error.message);
        }
    });
}

// Normalize client data column names
function normalizeClientData(data) {
    const requiredCols = ['AS', 'PS', 'TR', 'AD', 'MW', 'TL', 'AV', 'VA', 'NVA', 'PR', 'RO', 'DO'];
    const colAliases = {
        'AS': ['active supervision', 'as'],
        'PS': ['passive supervision', 'ps'],
        'TR': ['training', 'tr'],
        'AD': ['administration', 'ad'],
        'MW': ['manual work', 'mw'],
        'TL': ['travelling', 'tl'],
        'AV': ['available', 'av'],
        'VA': ['va'],
        'NVA': ['nva'],
        'PR': ['pr'],
        'RO': ['ro'],
        'DO': ['do']
    };
    
    const normalizedData = data.map(row => {
        const normalizedRow = {};
        const rowKeys = Object.keys(row).map(k => k.toLowerCase().trim());
        
        for (const [stdName, aliases] of Object.entries(colAliases)) {
            let found = false;
            for (const alias of aliases) {
                const idx = rowKeys.indexOf(alias);
                if (idx !== -1) {
                    normalizedRow[stdName] = parseFloat(Object.values(row)[idx]) || 0;
                    found = true;
                    break;
                }
            }
            if (!found) {
                normalizedRow[stdName] = 0;
            }
        }
        
        for (const [key, value] of Object.entries(row)) {
            const upperKey = key.toUpperCase().trim();
            if (!requiredCols.includes(upperKey)) {
                normalizedRow[upperKey] = value;
            }
        }
        
        return normalizedRow;
    });
    
    return normalizedData;
}

// Download template
function downloadTemplate() {
    const templateData = [
        {
            TYPE: 'Supervision',
            REGION: 'Europe',
            COUNTRY: 'United Kingdom',
            'INDUSTRY 1': 'Financial Services',
            STREAM: 'Operations',
            AS: 2.5, PS: 1.5, TR: 0.8, AD: 1.2, MW: 0.9, TL: 0.6, AV: 0.3,
            VA: 55, NVA: 45,
            PR: 65, RO: 20, DO: 15
        }
    ];
    
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DILO');
    XLSX.writeFile(wb, 'DILOTemplate.xlsx');
}

// Add client data entry from form
function addClientEntry() {
    const formData = {
        TYPE: document.getElementById('entryType').value,
        REGION: document.getElementById('entryRegion').value,
        COUNTRY: document.getElementById('entryCountry').value,
        'INDUSTRY 1': document.getElementById('entryIndustry').value,
        STREAM: document.getElementById('entryStream').value,
        AS: parseFloat(document.getElementById('entryAS').value) || 0,
        PS: parseFloat(document.getElementById('entryPS').value) || 0,
        TR: parseFloat(document.getElementById('entryTR').value) || 0,
        AD: parseFloat(document.getElementById('entryAD').value) || 0,
        MW: parseFloat(document.getElementById('entryMW').value) || 0,
        TL: parseFloat(document.getElementById('entryTL').value) || 0,
        AV: parseFloat(document.getElementById('entryAV').value) || 0,
        VA: parseFloat(document.getElementById('entryVA').value) || 0,
        NVA: parseFloat(document.getElementById('entryNVA').value) || 0,
        PR: parseFloat(document.getElementById('entryPR').value) || 0,
        RO: parseFloat(document.getElementById('entryRO').value) || 0,
        DO: parseFloat(document.getElementById('entryDO').value) || 0
    };
    
    if (!clientData) {
        clientData = [];
    }
    
    clientData.push(formData);
    
    alert(`Entry added successfully! Total client records: ${clientData.length}`);
    document.getElementById('clientEntryForm').reset();
    
    initializeCharts();
}

// Clear all client data
function clearClientData() {
    if (confirm('Are you sure you want to clear all client data?')) {
        clientData = null;
        initializeCharts();
        alert('Client data cleared.');
    }
}

// Add to benchmarks (placeholder - requires D1 database)
function addToBenchmarks() {
    if (!clientData) {
        alert('Please upload or enter client data first.');
        return;
    }
    
    alert(`This feature will add ${clientData.length} client records to the benchmark database. This requires Cloudflare D1 setup. See README for implementation details.`);
}

// Generate AI analysis (placeholder)
function generateAIAnalysis() {
    const analysisDiv = document.getElementById('aiAnalysis');
    if (!analysisDiv) return;
    
    analysisDiv.innerHTML = '<p class="text-gray-600">AI analysis requires OpenAI API integration. To enable:</p><ul class="list-disc pl-6 mt-2 text-gray-600"><li>Add OpenAI API key as Cloudflare secret</li><li>Implement backend endpoint for analysis</li><li>Generate insights based on current filters and data</li></ul>';
}
