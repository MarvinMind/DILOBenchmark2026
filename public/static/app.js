// Global state
let benchmarkData = null;
let clientData = null;
let pendingClientData = null;  // Pending data for comparison before saving
let bestPracticeData = null;
let clientName = 'Test File';  // Default client name for charts

// Load benchmarks from D1 database on page load
async function loadBenchmarksFromDatabase() {
    try {
        console.log('📊 Loading benchmarks from D1 database...');
        const response = await fetch('/api/benchmarks');
        
        if (!response.ok) {
            throw new Error(`Failed to load benchmarks: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            benchmarkData = result.data || [];
            console.log(`✅ Loaded ${benchmarkData.length} benchmarks from database`);
            
            // Update filters and charts
            if (benchmarkData.length > 0) {
                // Extract unique filter options from loaded data
                filterOptions.types = ['All', ...new Set(benchmarkData.map(r => r.TYPE).filter(Boolean))].sort();
                filterOptions.regions = ['All', ...new Set(benchmarkData.map(r => r.REGION).filter(Boolean))].sort();
                filterOptions.countries = ['All', ...new Set(benchmarkData.map(r => r.COUNTRY).filter(Boolean))].sort();
                filterOptions.industries = ['All', ...new Set(benchmarkData.map(r => r['INDUSTRY 1']).filter(Boolean))].sort();
                filterOptions.streams = ['All', ...new Set(benchmarkData.map(r => r.STREAM).filter(Boolean))].sort();
                
                populateFilters();
                updateWorkView();
                updateVaNvaView();
                updateProcessView();
            }
        } else {
            console.warn('⚠️ No benchmarks loaded:', result.message);
            benchmarkData = [];
        }
        
    } catch (error) {
        console.error('❌ Error loading benchmarks from database:', error);
        // Fallback to empty array if database fails
        benchmarkData = [];
    }
}

// Sidebar toggle functionality
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const mainContent = document.getElementById('mainContent');
    const toggleBtn = document.getElementById('sidebarToggle');
    const icon = toggleBtn.querySelector('i');
    
    sidebar.classList.toggle('collapsed');
    mainContent.classList.toggle('expanded');
    toggleBtn.classList.toggle('collapsed');
    
    // Change icon direction
    if (sidebar.classList.contains('collapsed')) {
        icon.className = 'fas fa-chevron-right';
    } else {
        icon.className = 'fas fa-chevron-left';
    }
}

// Client search functionality
let clientSearchResults = [];

function searchClients() {
    const searchInput = document.getElementById('clientSearchInput');
    const searchText = searchInput.value.trim().toLowerCase();
    const resultsDiv = document.getElementById('clientSearchResults');
    const resultsList = document.getElementById('clientSearchList');
    const resultsCount = document.getElementById('searchResultsCount');
    
    if (searchText.length < 2) {
        resultsDiv.classList.add('hidden');
        return;
    }
    
    // Split search text by comma or semicolon to support multiple terms
    // Examples: "Company A, Company B" or "Company A; Company B" or "Company A,Company B"
    const searchTerms = searchText
        .split(/[,;]/)  // Split by comma or semicolon
        .map(term => term.trim().toLowerCase())  // Trim whitespace and convert to lowercase
        .filter(term => term.length >= 2);  // Only keep terms with 2+ chars
    
    if (searchTerms.length === 0) {
        resultsDiv.classList.add('hidden');
        return;
    }
    
    console.log('🔍 Searching for clients with terms:', searchTerms);
    
    // Debug: Show sample PATH values from benchmark data
    if (benchmarkData.length > 0) {
        const samplePaths = benchmarkData.slice(0, 10).map(r => r.PATH).filter(p => p);
        console.log('  📋 Sample PATH values in database:', samplePaths);
    }
    
    // Search in PATH column of benchmark data - match ANY search term (OR logic)
    clientSearchResults = benchmarkData.filter(row => {
        const path = (row.PATH || '').toLowerCase();
        // Return true if path contains ANY of the search terms
        const matches = searchTerms.some(term => path.includes(term));
        return matches;
    });
    
    console.log(`  ✅ Found ${clientSearchResults.length} DILOs matching ANY of the search terms`);
    
    // Group by PATH and show unique clients
    const uniquePaths = [...new Set(clientSearchResults.map(r => r.PATH))];
    
    // Build display text based on number of search terms
    const searchDisplay = searchTerms.length > 1 
        ? `"${searchTerms.join('", "')}"` 
        : `"${searchTerms[0]}"`;
    
    resultsCount.textContent = `Found ${uniquePaths.length} client(s) matching ${searchDisplay} (${clientSearchResults.length} DILOs)`;
    
    resultsList.innerHTML = '';
    uniquePaths.forEach((path, index) => {
        const dilosForPath = clientSearchResults.filter(r => r.PATH === path);
        const itemDiv = document.createElement('div');
        itemDiv.className = 'filter-checkbox-item';
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `clientSearch_${index}`;
        checkbox.value = path;
        
        const label = document.createElement('label');
        label.htmlFor = `clientSearch_${index}`;
        label.textContent = `${path} (${dilosForPath.length} DILOs)`;
        label.style.fontSize = '11px';
        
        itemDiv.appendChild(checkbox);
        itemDiv.appendChild(label);
        resultsList.appendChild(itemDiv);
    });
    
    resultsDiv.classList.remove('hidden');
}

function loadSelectedClients() {
    const resultsList = document.getElementById('clientSearchList');
    const checkedBoxes = resultsList.querySelectorAll('input[type="checkbox"]:checked');
    
    if (checkedBoxes.length === 0) {
        alert('Please select at least one client to load');
        return;
    }
    
    const selectedPaths = Array.from(checkedBoxes).map(cb => cb.value);
    
    // Load all DILOs for selected paths
    const selectedDilos = benchmarkData.filter(row => selectedPaths.includes(row.PATH));
    
    // Prompt for client name
    const name = prompt(`Enter a name for this comparison (${selectedDilos.length} DILOs from ${selectedPaths.length} client(s)):`, selectedPaths[0]);
    if (name === null) {
        return; // User cancelled
    }
    clientName = name.trim() || selectedPaths[0];
    
    // Set as client data
    clientData = selectedDilos;
    
    // Update charts
    initializeCharts();
    
    // Switch to work tab
    showTab('work');
    
    alert(`Loaded ${selectedDilos.length} DILOs for "${clientName}" comparison`);
}

function clearClientSearch() {
    document.getElementById('clientSearchInput').value = '';
    document.getElementById('clientSearchResults').classList.add('hidden');
    clientSearchResults = [];
}

// Export benchmarks for mobile app
async function exportBenchmarksForMobile() {
    try {
        const response = await fetch('/api/benchmarks/export');
        
        if (!response.ok) {
            throw new Error(`Failed to export benchmarks: ${response.statusText}`);
        }
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'dilo_benchmarks.dart';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        alert('Benchmark file downloaded successfully! Place this file in your mobile app\'s lib/ directory.');
    } catch (error) {
        console.error('Export error:', error);
        alert(`Error exporting benchmarks: ${error.message}`);
    }
}

// Download benchmark data as CSV for backup
function downloadBenchmarkData() {
    if (benchmarkData.length === 0) {
        alert('No benchmark data to download. Import some DILOs first.');
        return;
    }
    
    // Get all unique columns from benchmark data
    const columns = Object.keys(benchmarkData[0] || {});
    
    // Create CSV header
    let csv = columns.join(',') + '\n';
    
    // Add data rows
    benchmarkData.forEach(row => {
        const values = columns.map(col => {
            let value = row[col] || '';
            // Escape commas and quotes in values
            if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
                value = '"' + value.replace(/"/g, '""') + '"';
            }
            return value;
        });
        csv += values.join(',') + '\n';
    });
    
    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `benchmark_data_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    alert(`Downloaded ${benchmarkData.length} benchmark records as CSV.`);
}

// Upload benchmark data from CSV backup
function uploadBenchmarkData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.name.endsWith('.csv')) {
        alert('Please upload a CSV file.');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const csvText = e.target.result;
            const lines = csvText.split('\n');
            
            if (lines.length < 2) {
                throw new Error('CSV file is empty or invalid');
            }
            
            // Parse header
            const headers = lines[0].split(',').map(h => h.trim());
            
            // Parse data rows
            const newData = [];
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;
                
                // Simple CSV parsing (handles basic cases)
                const values = line.split(',');
                const row = {};
                headers.forEach((header, index) => {
                    let value = values[index] || '';
                    // Remove quotes if present
                    if (value.startsWith('"') && value.endsWith('"')) {
                        value = value.slice(1, -1).replace(/""/g, '"');
                    }
                    // Convert numeric strings to numbers
                    if (!isNaN(value) && value !== '') {
                        value = parseFloat(value);
                    }
                    row[header] = value;
                });
                newData.push(row);
            }
            
            if (newData.length === 0) {
                throw new Error('No data rows found in CSV');
            }
            
            // Ask user whether to replace or append
            const action = confirm(
                `Found ${newData.length} records in CSV file.\n\n` +
                `Current database has ${benchmarkData.length} records.\n\n` +
                `Click OK to REPLACE current data, or Cancel to APPEND to current data.`
            );
            
            if (action) {
                // Replace
                benchmarkData = newData;
                alert(`Replaced benchmark data with ${newData.length} records from CSV.`);
            } else {
                // Append
                benchmarkData = benchmarkData.concat(newData);
                alert(`Appended ${newData.length} records to benchmark data. Total: ${benchmarkData.length} records.`);
            }
            
            // Update filters and refresh charts
            populateFilters();
            updateWorkView();
            updateVaNvaView();
            updateProcessView();
            
            // Clear file input
            event.target.value = '';
            
        } catch (error) {
            console.error('CSV upload error:', error);
            alert(`Error uploading CSV: ${error.message}`);
        }
    };
    reader.readAsText(file);
}

// Helper function to update all client chart titles
function updateClientChartTitles() {
    const titles = ['workClientTitle', 'vaNvaClientTitle', 'processClientTitle'];
    titles.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = clientName;
    });
}

let filterOptions = {
    types: [],
    regions: [],
    countries: [],
    industries: [],
    streams: []
};
let currentFilters = {
    type: ['All'],
    region: ['All'],
    country: ['All'],
    industry: ['All'],
    workstream: ['All']
};

// Color schemes - Supervision/Process
const supervisionColors = {
    'AS': 'rgb(0,255,0)',      // Active Supervision
    'PS': 'rgb(0,130,0)',      // Passive Supervision
    'TR': 'rgb(0,0,255)',      // Training
    'AD': 'rgb(255,255,0)',    // Administration
    'MW': 'rgb(255,128,0)',    // Manual Work
    'TL': 'rgb(204,51,103)',   // Travelling
    'AV': 'rgb(255,0,0)'       // Available
};

const supervisionLabels = {
    'AS': 'Active Supervision',
    'PS': 'Passive Supervision',
    'TR': 'Training',
    'AD': 'Administration',
    'MW': 'Manual Work',
    'TL': 'Travelling',
    'AV': 'Available'
};

// Color schemes - Sales
const salesColors = {
    'AS': 'rgb(0,255,0)',      // Active Sales
    'PS': 'rgb(0,130,0)',      // Passive Sales
    'SK': 'rgb(0,0,255)',      // Product/Service Related
    'MK': 'rgb(255,165,0)',    // Marketing & Merchandising
    'AD': 'rgb(255,255,0)',    // Administration
    'CO': 'rgb(138,43,226)',   // Collections & Payments
    'TL': 'rgb(204,51,103)',   // Traveling
    'AV': 'rgb(255,0,0)'       // Available
};

const salesLabels = {
    'AS': 'Active Sales',
    'PS': 'Passive Sales',
    'SK': 'Product/Service Related',
    'MK': 'Marketing & Merchandising',
    'AD': 'Administration',
    'CO': 'Collections & Payments',
    'TL': 'Traveling',
    'AV': 'Available'
};

// Helper to get appropriate colors/labels based on study type
function getWorkCategoryConfig(studyType) {
    if (studyType === 'Sales') {
        return {
            columns: ['AS', 'PS', 'SK', 'MK', 'AD', 'CO', 'TL', 'AV'],
            colors: salesColors,
            labels: salesLabels
        };
    } else {
        return {
            columns: ['AS', 'PS', 'TR', 'AD', 'MW', 'TL', 'AV'],
            colors: supervisionColors,
            labels: supervisionLabels
        };
    }
}

// Helper to generate filter description for chart titles
function getFilterDescription() {
    const parts = [];
    
    if (currentFilters.type && !currentFilters.type.includes('All')) {
        parts.push(currentFilters.type.join(', '));
    }
    
    if (currentFilters.region && !currentFilters.region.includes('All')) {
        parts.push(currentFilters.region.join(', '));
    }
    
    if (currentFilters.country && !currentFilters.country.includes('All')) {
        parts.push(currentFilters.country.join(', '));
    }
    
    if (currentFilters.industry && !currentFilters.industry.includes('All')) {
        parts.push(currentFilters.industry.join(', '));
    }
    
    if (currentFilters.workstream && !currentFilters.workstream.includes('All')) {
        parts.push(currentFilters.workstream.join(', '));
    }
    
    if (parts.length === 0) {
        return 'All Industries and Workstreams (Averaged)';
    }
    
    return parts.join(', ');
}

const vaNvaColors = {
    'VA': 'rgb(0,255,0)',      // Green - Value Added
    'BVA': 'rgb(0,191,255)',   // DeepSkyBlue - Business Value Added
    'NVA': 'rgb(255,0,0)'      // Red - Non-Value Added
};

const processColors = {
    'PR': 'rgb(0,255,0)',
    'RO': 'rgb(0,0,255)',
    'DO': 'rgb(255,0,0)'
};

// Register Chart.js datalabels plugin globally
if (typeof ChartDataLabels !== 'undefined') {
    Chart.register(ChartDataLabels);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Initializing application...');
    
    // Try to load from D1 database first
    await loadBenchmarksFromDatabase();
    
    // If D1 database is empty or fails, fallback to JSON file
    if (!benchmarkData || benchmarkData.length === 0) {
        console.log('📂 No data in D1 database, loading from JSON fallback...');
        await loadRealBenchmarkData();
    }
    
    await loadRealBestPracticeData();
    console.log('Data loaded, populating filters...');
    populateFilters();
    populateEntryForm();  // Also populate the data entry form
    console.log('Filters populated, initializing charts...');
    initializeCharts();
    initializeDataEntry();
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
    const populateCheckboxes = (id, options) => {
        const container = document.getElementById(id);
        if (!container) return;
        
        container.innerHTML = '';
        options.forEach((opt, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'filter-checkbox-item';
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.id = `${id}_${index}`;
            checkbox.value = opt;
            checkbox.checked = (opt === 'All'); // Default 'All' checked
            
            const label = document.createElement('label');
            label.htmlFor = `${id}_${index}`;
            label.textContent = opt;
            
            itemDiv.appendChild(checkbox);
            itemDiv.appendChild(label);
            container.appendChild(itemDiv);
            
            // If 'All' is selected, uncheck others; if others are selected, uncheck 'All'
            checkbox.addEventListener('change', () => {
                const allCheckboxes = container.querySelectorAll('input[type="checkbox"]');
                if (opt === 'All' && checkbox.checked) {
                    allCheckboxes.forEach(cb => {
                        if (cb !== checkbox) cb.checked = false;
                    });
                } else if (opt !== 'All' && checkbox.checked) {
                    allCheckboxes[0].checked = false; // Uncheck 'All'
                }
                
                // If nothing is checked, check 'All' again
                const anyChecked = Array.from(allCheckboxes).some(cb => cb.checked);
                if (!anyChecked) {
                    allCheckboxes[0].checked = true;
                }
            });
        });
    };
    
    populateCheckboxes('filterType', filterOptions.types);
    populateCheckboxes('filterRegion', filterOptions.regions);
    populateCheckboxes('filterCountry', filterOptions.countries);
    populateCheckboxes('filterIndustry', filterOptions.industries);
    populateCheckboxes('filterWorkstream', filterOptions.streams);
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
    } else if (tabName === 'admin') {
        // Load users when admin tab is shown
        console.log('Admin tab clicked - loading users...');
        loadUsers();
    }
    
    // Show/hide content divs
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
        content.classList.add('hidden');
    });
    
    const content = document.getElementById(tabName + 'Content');
    console.log('Looking for content:', tabName + 'Content', 'Found:', !!content);
    if (content) {
        content.classList.add('active');
        content.classList.remove('hidden');
        console.log('Content classes after show:', content.className);
    }
}

// Filter data based on current filters
function filterData(data) {
    return data.filter(row => {
        // For multi-select: if 'All' is in array OR the row value is in the selected values
        if (!currentFilters.type.includes('All') && !currentFilters.type.includes(row.TYPE)) return false;
        if (!currentFilters.region.includes('All') && !currentFilters.region.includes(row.REGION)) return false;
        if (!currentFilters.country.includes('All') && !currentFilters.country.includes(row.COUNTRY)) return false;
        if (!currentFilters.industry.includes('All') && !currentFilters.industry.includes(row['INDUSTRY 1'])) return false;
        if (!currentFilters.workstream.includes('All') && !currentFilters.workstream.includes(row.STREAM)) return false;
        return true;
    });
}

// Get best practice data for current filters
function getBestPracticeForFilters() {
    if (!bestPracticeData || bestPracticeData.length === 0) return null;
    
    let filtered = bestPracticeData;
    
    if (!currentFilters.industry.includes('All')) {
        filtered = filtered.filter(bp => currentFilters.industry.includes(bp['INDUSTRY 1']));
    }
    
    if (!currentFilters.workstream.includes('All')) {
        filtered = filtered.filter(bp => currentFilters.workstream.includes(bp.STREAM));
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
                },
                datalabels: {
                    display: true,  // Always show labels, even for small values
                    color: function(context) {
                        const value = context.dataset.data[0];
                        // For very small values (<3%), use contrasting color that overlaps into next bar
                        if (value < 3) {
                            return '#000';  // Black for small labels
                        }
                        // Use black for light colors, white for dark colors
                        const bgColor = context.dataset.backgroundColor;
                        // Simple heuristic: use white for darker colors
                        if (bgColor === 'rgb(0,130,0)' || bgColor === 'rgb(0,0,255)' || 
                            bgColor === 'rgb(204,51,103)' || bgColor === 'rgb(255,0,0)' ||
                            bgColor === 'rgb(138,43,226)') {
                            return '#fff';
                        }
                        return '#000';
                    },
                    font: {
                        weight: 'bold',
                        size: 16
                    },
                    formatter: function(value, context) {
                        return value.toFixed(1) + '%';
                    },
                    anchor: 'center',
                    align: 'center',
                    clip: false  // Allow labels to overflow bar boundaries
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
    
    // Calculate total for percentages
    const total = chartData.reduce((a, b) => a + b, 0);
    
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
                    position: 'bottom',
                    labels: {
                        boxWidth: 15,
                        padding: 10,
                        font: {
                            size: 11
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return context.label + ': ' + context.parsed.toFixed(2) + ' (' + percentage + '%)';
                        }
                    }
                },
                datalabels: {
                    display: function(context) {
                        const percentage = ((context.dataset.data[context.dataIndex] / total) * 100);
                        return percentage > 3;
                    },
                    color: '#fff',
                    font: {
                        weight: 'bold',
                        size: 14
                    },
                    formatter: function(value, context) {
                        const percentage = ((value / total) * 100).toFixed(1);
                        return percentage + '%';
                    },
                    anchor: 'center',
                    align: 'center',
                    offset: 0,
                    textStrokeColor: '#000',
                    textStrokeWidth: 2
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
                // Add scatter points overlaid on the box plot
                // Use the category name as x-axis to align with box plots
                const categoryName = labels[col] || col;
                traces.push({
                    y: values,
                    x: values.map(() => categoryName),
                    name: clientName + ' - Individual',
                    type: 'scatter',
                    mode: 'markers',
                    marker: { 
                        color: 'red', 
                        size: 8,
                        symbol: 'diamond',
                        line: {
                            color: 'darkred',
                            width: 1
                        }
                    },
                    hovertemplate: clientName + '<br>' + categoryName + ': %{y:.2f} hours<extra></extra>',
                    legendgroup: 'client',
                    showlegend: idx === 0  // Only show in legend once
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
    updateAdvancedCharts();
}

// Apply filters and refresh data
function applyFilters() {
    // Get selected values from checkboxes
    const getSelectedValues = (containerId) => {
        const container = document.getElementById(containerId);
        const checked = Array.from(container.querySelectorAll('input[type="checkbox"]:checked'));
        const values = checked.map(cb => cb.value);
        return values.includes('All') ? ['All'] : values;
    };
    
    currentFilters = {
        type: getSelectedValues('filterType'),
        region: getSelectedValues('filterRegion'),
        country: getSelectedValues('filterCountry'),
        industry: getSelectedValues('filterIndustry'),
        workstream: getSelectedValues('filterWorkstream')
    };
    
    initializeCharts();
    
    const filterSummary = [];
    if (!currentFilters.type.includes('All')) filterSummary.push(`Type: ${currentFilters.type.join(', ')}`);
    if (!currentFilters.region.includes('All')) filterSummary.push(`Region: ${currentFilters.region.join(', ')}`);
    if (!currentFilters.country.includes('All')) filterSummary.push(`Country: ${currentFilters.country.join(', ')}`);
    if (!currentFilters.industry.includes('All')) filterSummary.push(`Industry: ${currentFilters.industry.join(', ')}`);
    if (!currentFilters.workstream.includes('All')) filterSummary.push(`Workstream: ${currentFilters.workstream.join(', ')}`);
    
    const message = filterSummary.length > 0 
        ? 'Filters applied: ' + filterSummary.join(' | ')
        : 'Showing all data';
    
    alert(message);
}

// Update work category charts
function updateWorkView() {
    console.log('updateWorkView called');
    const view = document.getElementById('workView')?.value || 'horizontal';
    console.log('View mode:', view);
    
    // Determine study type from client data first, then fall back to filters
    let studyType = 'Supervision'; // Default
    if (clientData && clientData.length > 0) {
        // Use the TYPE from the first client record
        const firstClientType = clientData[0].TYPE;
        studyType = firstClientType === 'Sales' ? 'Sales' : 'Supervision';
        console.log('Using client data TYPE:', firstClientType, '→', studyType);
    } else {
        // No client data, use filter
        studyType = currentFilters.type === 'Sales' ? 'Sales' : 'Supervision';
        console.log('Using filter TYPE:', currentFilters.type, '→', studyType);
    }
    
    const config = getWorkCategoryConfig(studyType);
    const workColumns = config.columns;
    const workCategoryColors = config.colors;
    const workCategoryLabels = config.labels;
    
    console.log('Study type:', studyType, 'Columns:', workColumns);
    
    const filtered = filterData(benchmarkData).filter(row => row.TYPE !== 'Process');
    console.log('Filtered benchmark data:', filtered.length, 'records');
    const benchAvg = calculateAverages(filtered, workColumns);
    console.log('Benchmark averages:', benchAvg);
    const benchPerc = calculatePercentages(benchAvg, workColumns);
    console.log('Benchmark percentages:', benchPerc);
    
    if (view === 'horizontal') {
        const filterDesc = getFilterDescription();
        const workChartsDiv = document.getElementById('workCharts');
        if (workChartsDiv) {
            workChartsDiv.innerHTML = `
                <h3 class="text-xl font-semibold mb-6">Work Category Distribution</h3>
                <p class="text-sm text-gray-600 dark:text-gray-400 mb-6">Amalgamated Analysis Observations over 13 years for ${filterDesc}</p>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Benchmark - ${filterDesc}</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">${clientName}</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workClientChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Best Practice for ${filterDesc}</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workBestPracticeChart"></canvas>
                    </div>
                </div>
            `;
        }
        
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
        const filterDesc = getFilterDescription();
        const workChartsDiv = document.getElementById('workCharts');
        if (workChartsDiv) {
            workChartsDiv.innerHTML = `
                <h3 class="text-xl font-semibold mb-6">Work Category Distribution</h3>
                <div class="chart-grid">
                    <div class="chart-card">
                        <h4 class="chart-title">Benchmark - ${filterDesc}</h4>
                        <div class="pie-chart-container">
                            <canvas id="workBenchmarkChart"></canvas>
                        </div>
                    </div>
                    <div class="chart-card">
                        <h4 class="chart-title">${clientName}</h4>
                        <div class="pie-chart-container">
                            <canvas id="workClientChart"></canvas>
                        </div>
                    </div>
                    <div class="chart-card">
                        <h4 class="chart-title">Best Practice - ${filterDesc}</h4>
                        <div class="pie-chart-container">
                            <canvas id="workBestPracticeChart"></canvas>
                        </div>
                    </div>
                </div>
            `;
        }
        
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
    const vaNvaColumns = ['VA', 'BVA', 'NVA'];
    
    // Include ALL study types for VA/BVA/NVA analysis (all have value-added data)
    const filtered = filterData(benchmarkData);
    const benchAvg = calculateAverages(filtered, vaNvaColumns);
    const benchPerc = calculatePercentages(benchAvg, vaNvaColumns);
    
    if (view === 'horizontal') {
        const filterDesc = getFilterDescription();
        const vaNvaChartsDiv = document.getElementById('vaNvaCharts');
        if (vaNvaChartsDiv) {
            vaNvaChartsDiv.innerHTML = `
                <h3 class="text-xl font-semibold mb-6">Value Added Distribution (VA / BVA / NVA)</h3>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Benchmark - ${filterDesc}</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">${clientName}</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaClientChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Best Practice - ${filterDesc}</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaBestPracticeChart"></canvas>
                    </div>
                </div>
            `;
        }
        
        createStackedBarChart('vaNvaBenchmarkChart', benchPerc, vaNvaColors, {});
        
        if (clientData) {
            console.log('VA/BVA/NVA View - clientData exists:', clientData.length, 'records');
            console.log('VA/BVA/NVA View - Sample client data:', clientData[0]);
            
            // Include ALL study types (Process, Supervision, Sales all have VA/BVA/NVA)
            const clientFiltered = filterData(clientData);
            console.log('VA/BVA/NVA View - After filterData:', clientFiltered.length, 'records');
            
            if (clientFiltered.length > 0) {
                console.log('VA/BVA/NVA View - vaNvaColumns:', vaNvaColumns);
                const clientAvg = calculateAverages(clientFiltered, vaNvaColumns);
                console.log('VA/BVA/NVA View - Client averages:', clientAvg);
                const clientPerc = calculatePercentages(clientAvg, vaNvaColumns);
                console.log('VA/BVA/NVA View - Client percentages:', clientPerc);
                
                // Check if all percentages are zero or NaN
                const hasValidData = Object.values(clientPerc).some(v => v > 0 && !isNaN(v));
                console.log('VA/BVA/NVA View - Has valid percentage data:', hasValidData);
                
                if (hasValidData) {
                    createStackedBarChart('vaNvaClientChart', clientPerc, vaNvaColors, {});
                } else {
                    console.error('VA/BVA/NVA View - No valid percentage data to chart!');
                }
            } else {
                console.warn('VA/BVA/NVA View - No records after filtering!');
            }
        } else {
            console.log('VA/BVA/NVA View - No clientData available');
        }
        
        const bp = getBestPracticeForFilters();
        if (bp) {
            const bpPerc = convertBPToPercentages(bp, vaNvaColumns);
            createStackedBarChart('vaNvaBestPracticeChart', bpPerc, vaNvaColors, {});
        }
    } else if (view === 'pie') {
        const filterDesc = getFilterDescription();
        const vaNvaChartsDiv = document.getElementById('vaNvaCharts');
        if (vaNvaChartsDiv) {
            vaNvaChartsDiv.innerHTML = `
                <h3 class="text-xl font-semibold mb-6">Value Added Distribution (VA / BVA / NVA)</h3>
                <div class="chart-grid">
                    <div class="chart-card">
                        <h4 class="chart-title">Benchmark - ${filterDesc}</h4>
                        <div class="pie-chart-container">
                            <canvas id="vaNvaBenchmarkChart"></canvas>
                        </div>
                    </div>
                    <div class="chart-card">
                        <h4 class="chart-title">${clientName}</h4>
                        <div class="pie-chart-container">
                            <canvas id="vaNvaClientChart"></canvas>
                        </div>
                    </div>
                    <div class="chart-card">
                        <h4 class="chart-title">Best Practice - ${filterDesc}</h4>
                        <div class="pie-chart-container">
                            <canvas id="vaNvaBestPracticeChart"></canvas>
                        </div>
                    </div>
                </div>
            `;
        }
        
        createPieChart('vaNvaBenchmarkChart', benchAvg, vaNvaColors, {});
        
        if (clientData) {
            // Include ALL study types (Process, Supervision, Sales all have VA/BVA/NVA)
            const clientFiltered = filterData(clientData);
            if (clientFiltered.length > 0) {
                const clientAvg = calculateAverages(clientFiltered, vaNvaColumns);
                createPieChart('vaNvaClientChart', clientAvg, vaNvaColors, {});
            }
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
            vaNvaChartsDiv.innerHTML = '<h3 class="text-xl font-semibold mb-4">Value Added Box and Whisker Analysis</h3><div id="vaNvaBoxPlot" style="height: 500px;"></div>';
            
            // Include ALL study types (Process, Supervision, Sales all have VA/BVA/NVA)
            const clientFiltered = clientData ? filterData(clientData) : null;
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
        const filterDesc = getFilterDescription();
        const processChartsDiv = document.getElementById('processCharts');
        if (processChartsDiv) {
            // Always create HTML for all three charts
            processChartsDiv.innerHTML = `
                <h3 class="text-xl font-semibold mb-6">Process Study Distribution</h3>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Benchmark - ${filterDesc}</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title" id="processClientTitle">${clientName}</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processClientChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Best Practice - ${filterDesc}</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processBestPracticeChart"></canvas>
                    </div>
                </div>
            `;
        }
        
        // Draw benchmark chart
        createStackedBarChart('processBenchmarkChart', benchPerc, processColors, {});
        
        // Draw client chart if data exists
        if (clientData) {
            console.log('Process View - clientData exists:', clientData.length, 'records');
            console.log('Sample clientData:', clientData.slice(0, 2));
            const clientFiltered = clientData.filter(row => {
                console.log('Checking row TYPE:', row.TYPE, 'against "Process"');
                return row.TYPE === 'Process';
            });
            console.log('Filtered Process records:', clientFiltered.length);
            
            if (clientFiltered.length > 0) {
                const clientAvg = calculateAverages(clientFiltered, processColumns);
                console.log('Process client averages:', clientAvg);
                const clientPerc = calculatePercentages(clientAvg, processColumns);
                console.log('Process client percentages:', clientPerc);
                createStackedBarChart('processClientChart', clientPerc, processColors, {});
            } else {
                console.warn('No Process records found! Available TYPEs:', [...new Set(clientData.map(r => r.TYPE))]);
            }
        } else {
            console.log('No clientData available for Process View');
        }
        
        // Draw best practice chart
        const bp = getBestPracticeForFilters();
        if (bp) {
            const bpPerc = convertBPToPercentages(bp, processColumns);
            createStackedBarChart('processBestPracticeChart', bpPerc, processColors, {});
        }
    } else if (view === 'pie') {
        const filterDesc = getFilterDescription();
        const processChartsDiv = document.getElementById('processCharts');
        if (processChartsDiv) {
            // Always create HTML for all three charts
            processChartsDiv.innerHTML = `
                <h3 class="text-xl font-semibold mb-6">Process Study Distribution</h3>
                <div class="chart-grid">
                    <div class="chart-card">
                        <h4 class="chart-title">Benchmark - ${filterDesc}</h4>
                        <div class="pie-chart-container">
                            <canvas id="processBenchmarkChart"></canvas>
                        </div>
                    </div>
                    <div class="chart-card">
                        <h4 class="chart-title" id="processClientTitle">${clientName}</h4>
                        <div class="pie-chart-container">
                            <canvas id="processClientChart"></canvas>
                        </div>
                    </div>
                    <div class="chart-card">
                        <h4 class="chart-title">Best Practice - ${filterDesc}</h4>
                        <div class="pie-chart-container">
                            <canvas id="processBestPracticeChart"></canvas>
                        </div>
                    </div>
                </div>
            `;
        }
        
        // Draw benchmark chart
        createPieChart('processBenchmarkChart', benchAvg, processColors, {});
        
        // Draw client chart if data exists
        if (clientData) {
            const clientFiltered = clientData.filter(row => row.TYPE === 'Process');
            if (clientFiltered.length > 0) {
                const clientAvg = calculateAverages(clientFiltered, processColumns);
                createPieChart('processClientChart', clientAvg, processColors, {});
            }
        }
        
        // Draw best practice chart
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
            
            // For client data, only filter by TYPE (ignore other filters to ensure client data shows)
            const clientFiltered = clientData ? clientData.filter(row => row.TYPE === 'Process') : null;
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
    const requiredCols = ['AS', 'PS', 'TR', 'AD', 'MW', 'TL', 'AV', 'SK', 'MK', 'CO', 'VA', 'NVA', 'PR', 'RO', 'DO'];
    const colAliases = {
        // Supervision codes
        'AS': ['active supervision', 'as', 'active sales'],
        'PS': ['passive supervision', 'ps', 'passive sales'],
        'TR': ['training', 'tr'],
        'AD': ['administration', 'ad'],
        'MW': ['manual work', 'mw'],
        // Sales-specific codes
        'SK': ['product/service related', 'sk', 'product', 'service'],
        'MK': ['marketing & merchandising', 'mk', 'marketing', 'merchandising'],
        'CO': ['collections & payments', 'co', 'collections', 'payments'],
        // Common codes
        'TL': ['travelling', 'tl', 'traveling'],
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
            SK: 0, MK: 0, CO: 0,  // Sales codes (not used for Supervision)
            VA: 55, NVA: 45,
            PR: 65, RO: 20, DO: 15
        },
        {
            TYPE: 'Sales',
            REGION: 'North America',
            COUNTRY: 'United States of America',
            'INDUSTRY 1': 'FMCG',
            STREAM: 'Sales and Marketing',
            AS: 3.2, PS: 2.1, SK: 1.5, MK: 0.8, AD: 1.0, CO: 0.5, TL: 0.7, AV: 0.2,
            TR: 0, MW: 0,  // Supervision codes (not used for Sales)
            VA: 60, NVA: 40,
            PR: 0, RO: 0, DO: 0  // Process codes (not used for Sales)
        },
        {
            TYPE: 'Process',
            REGION: 'South East Asia',
            COUNTRY: 'Singapore',
            'INDUSTRY 1': 'Manufacturing',
            STREAM: 'Production',
            AS: 0, PS: 0, TR: 0, AD: 0, MW: 0, TL: 0, AV: 0,  // Work categories not used
            SK: 0, MK: 0, CO: 0,  // Sales codes not used
            VA: 0, NVA: 0,  // VA/NVA not used for Process
            PR: 70, RO: 18, DO: 12  // Process-specific codes
        }
    ];
    
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DILO');
    XLSX.writeFile(wb, 'DILOTemplate.xlsx');
}

// Add client data entry from form
// ============================================
// SPREADSHEET-STYLE DATA ENTRY FUNCTIONS
// ============================================

// Initialize data entry table with one empty row
function initializeDataEntry() {
    if (!document.getElementById('dataEntryTableBody')) return;
    
    // Clear any existing rows
    pendingClientData = [];
    document.getElementById('dataEntryTableBody').innerHTML = '';
    
    // Add one empty row to start
    addNewRow();
}

// Add a new empty row to the data entry table
function addNewRow() {
    const tbody = document.getElementById('dataEntryTableBody');
    if (!tbody) return;
    
    const rowIndex = tbody.children.length;
    const row = tbody.insertRow();
    row.id = `row_${rowIndex}`;
    
    // 1. Row number
    row.insertCell().innerHTML = `<span class="font-semibold">${rowIndex + 1}</span>`;
    
    // 2. TYPE dropdown
    const typeCell = row.insertCell();
    typeCell.innerHTML = `
        <select id="type_${rowIndex}" class="w-full p-1 border rounded">
            <option value="">Select...</option>
            <option value="Supervision">Supervision</option>
            <option value="Sales">Sales</option>
            <option value="Process">Process</option>
        </select>
    `;
    
    // 3. FILE (text input)
    row.insertCell().innerHTML = `<input type="text" id="file_${rowIndex}" class="w-full p-1 border rounded" placeholder="Filename">`;
    
    // 4. REGION dropdown
    const regionOptions = ['<option value="">Select...</option>'];
    if (filterOptions.regions) {
        filterOptions.regions.forEach(r => regionOptions.push(`<option value="${r}">${r}</option>`));
    }
    row.insertCell().innerHTML = `<select id="region_${rowIndex}" class="w-full p-1 border rounded">${regionOptions.join('')}</select>`;
    
    // 5. COUNTRY dropdown
    const countryOptions = ['<option value="">Select...</option>'];
    if (filterOptions.countries) {
        filterOptions.countries.forEach(c => countryOptions.push(`<option value="${c}">${c}</option>`));
    }
    row.insertCell().innerHTML = `<select id="country_${rowIndex}" class="w-full p-1 border rounded">${countryOptions.join('')}</select>`;
    
    // 6. DATE (date input)
    const today = new Date().toISOString().split('T')[0];
    row.insertCell().innerHTML = `<input type="date" id="date_${rowIndex}" class="w-full p-1 border rounded" value="${today}">`;
    
    // 7. STREAM dropdown
    const streamOptions = ['<option value="">Select...</option>'];
    if (filterOptions.streams) {
        filterOptions.streams.forEach(s => streamOptions.push(`<option value="${s}">${s}</option>`));
    }
    row.insertCell().innerHTML = `<select id="stream_${rowIndex}" class="w-full p-1 border rounded">${streamOptions.join('')}</select>`;
    
    // 8. INDUSTRY 1 dropdown
    const industry1Options = ['<option value="">Select...</option>'];
    if (filterOptions.industries) {
        filterOptions.industries.forEach(i => industry1Options.push(`<option value="${i}">${i}</option>`));
    }
    row.insertCell().innerHTML = `<select id="industry1_${rowIndex}" class="w-full p-1 border rounded">${industry1Options.join('')}</select>`;
    
    // 9. INDUSTRY 2 (text input)
    row.insertCell().innerHTML = `<input type="text" id="industry2_${rowIndex}" class="w-full p-1 border rounded" placeholder="Industry 2">`;
    
    // 10. PATH (text input)
    row.insertCell().innerHTML = `<input type="text" id="path_${rowIndex}" class="w-full p-1 border rounded" placeholder="Path">`;
    
    // 11-25: Numeric columns (VA, NVA, AS, PS, TR, AD, MW, TL, AV, BR, PR, RO, DO, WORK, STUDY)
    const numericCols = ['VA', 'NVA', 'AS', 'PS', 'TR', 'AD', 'MW', 'TL', 'AV', 'BR', 'PR', 'RO', 'DO', 'WORK', 'STUDY'];
    numericCols.forEach(col => {
        row.insertCell().innerHTML = `<input type="number" id="${col}_${rowIndex}" class="w-full p-1 border rounded" min="0" step="0.01" value="0.00">`;
    });
    
    // 26. Actions column
    row.insertCell().innerHTML = `
        <button onclick="deleteRow(${rowIndex})" class="text-red-600 hover:text-red-800">
            <i class="fas fa-trash"></i>
        </button>
    `;
}

// Update column headers based on study type for a specific row
function updateColumnHeaders(rowIndex) {
    // This just tracks if we need to show different labels
    // The actual labels are already in the HTML as "TR/SK", "AD/MK", "MW/CO"
    // Users know to enter the right values based on study type
}

// Delete a row from the table
function deleteRow(rowIndex) {
    const row = document.getElementById(`row_${rowIndex}`);
    if (row) {
        row.remove();
        updateRowNumbers();
    }
}

// Update row numbers after deletion
function updateRowNumbers() {
    const tbody = document.getElementById('dataEntryTableBody');
    if (!tbody) return;
    
    Array.from(tbody.children).forEach((row, idx) => {
        row.children[0].innerHTML = `<span class="font-semibold">${idx + 1}</span>`;
    });
}

// Clear all rows and reset
function clearAllRows() {
    if (confirm('Are you sure you want to clear all entered data?')) {
        pendingClientData = null;
        initializeDataEntry();
        updatePendingInfo();
    }
}

// Collect all data from the table
function collectTableData() {
    const tbody = document.getElementById('dataEntryTableBody');
    if (!tbody) return [];
    
    const data = [];
    const rows = tbody.children;
    
    for (let i = 0; i < rows.length; i++) {
        const studyType = document.getElementById(`type_${i}`)?.value;
        const region = document.getElementById(`region_${i}`)?.value;
        const country = document.getElementById(`country_${i}`)?.value;
        const industry = document.getElementById(`industry_${i}`)?.value;
        const stream = document.getElementById(`stream_${i}`)?.value;
        
        // Skip rows without basic info
        if (!studyType || !region || !country) continue;
        
        // Determine which work category columns to use based on study type
        let workData = {};
        if (studyType === 'Sales') {
            workData = {
                AS: parseFloat(document.getElementById(`AS_${i}`)?.value) || 0,
                PS: parseFloat(document.getElementById(`PS_${i}`)?.value) || 0,
                SK: parseFloat(document.getElementById(`col3_${i}`)?.value) || 0,  // Product/Service
                MK: parseFloat(document.getElementById(`col4_${i}`)?.value) || 0,  // Marketing
                AD: 0,  // Not used in Sales work categories (but used in generic)
                CO: parseFloat(document.getElementById(`col5_${i}`)?.value) || 0,  // Collections
                TL: parseFloat(document.getElementById(`TL_${i}`)?.value) || 0,
                AV: parseFloat(document.getElementById(`AV_${i}`)?.value) || 0,
                // Still need to set these to 0 for data structure
                TR: 0,
                MW: 0
            };
        } else {
            // Supervision or Process
            workData = {
                AS: parseFloat(document.getElementById(`AS_${i}`)?.value) || 0,
                PS: parseFloat(document.getElementById(`PS_${i}`)?.value) || 0,
                TR: parseFloat(document.getElementById(`col3_${i}`)?.value) || 0,
                AD: parseFloat(document.getElementById(`col4_${i}`)?.value) || 0,
                MW: parseFloat(document.getElementById(`col5_${i}`)?.value) || 0,
                TL: parseFloat(document.getElementById(`TL_${i}`)?.value) || 0,
                AV: parseFloat(document.getElementById(`AV_${i}`)?.value) || 0,
                // Set Sales columns to 0
                SK: 0,
                MK: 0,
                CO: 0
            };
        }
        
        const rowData = {
            TYPE: studyType,
            REGION: region,
            COUNTRY: country,
            'INDUSTRY 1': industry || '',
            STREAM: stream || '',
            ...workData,
            VA: parseFloat(document.getElementById(`VA_${i}`)?.value) || 0,
            NVA: parseFloat(document.getElementById(`NVA_${i}`)?.value) || 0,
            PR: parseFloat(document.getElementById(`PR_${i}`)?.value) || 0,
            RO: parseFloat(document.getElementById(`RO_${i}`)?.value) || 0,
            DO: parseFloat(document.getElementById(`DO_${i}`)?.value) || 0
        };
        
        data.push(rowData);
    }
    
    return data;
}

// Compare client data to benchmarks (without saving)
function compareClientData() {
    const data = collectTableData();
    
    if (data.length === 0) {
        alert('Please enter at least one complete observation (Type, Region, and Country are required).');
        return;
    }
    
    // Prompt for client name
    const name = prompt('Enter a name for this client/project (will appear on charts):', clientName);
    if (name === null) {
        return; // User cancelled
    }
    clientName = name.trim() || 'Test File';
    updateClientChartTitles();
    
    // Store in pending data
    pendingClientData = data;
    
    // Set as active client data for charts
    clientData = pendingClientData;
    
    // Update charts
    initializeCharts();
    
    // Update info banner
    updatePendingInfo();
    
    alert(`${data.length} observation(s) for "${clientName}" loaded for comparison. Review the charts, then click "Save to Database" to permanently add this data.`);
}

// Update the pending data info banner
function updatePendingInfo() {
    const infoDiv = document.getElementById('pendingDataInfo');
    const infoText = document.getElementById('pendingDataText');
    
    if (!infoDiv || !infoText) return;
    
    if (pendingClientData && pendingClientData.length > 0) {
        infoDiv.classList.remove('hidden');
        infoText.textContent = `${pendingClientData.length} observation(s) pending. Data is displayed in charts for comparison. Click "Save to Database" to permanently add.`;
    } else {
        infoDiv.classList.add('hidden');
    }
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
    if (!pendingClientData || pendingClientData.length === 0) {
        alert('Please enter data and click "Compare to Benchmarks" first.');
        return;
    }
    
    if (!confirm(`Are you sure you want to save ${pendingClientData.length} observation(s) to the benchmark database? This action cannot be undone.`)) {
        return;
    }
    
    // TODO: Implement actual D1 database save
    // For now, just add to the in-memory benchmark data
    if (!benchmarkData) {
        benchmarkData = [];
    }
    
    // Add pending data to benchmarks
    benchmarkData.push(...pendingClientData);
    
    // Clear pending data
    pendingClientData = null;
    clientData = null;
    
    // Clear the table
    initializeDataEntry();
    
    // Update charts
    initializeCharts();
    
    // Update info banner
    updatePendingInfo();
    
    alert(`Successfully saved to benchmark database! Note: This is currently in-memory only. For permanent storage, Cloudflare D1 database setup is required. See README for implementation details.`);
}

// Generate AI analysis (placeholder)
async function generateAIAnalysis() {
    const analysisDiv = document.getElementById('aiAnalysis');
    if (!analysisDiv) return;
    
    analysisDiv.innerHTML = '<p class="text-blue-600"><i class="fas fa-spinner fa-spin mr-2"></i>Generating AI analysis...</p>';
    
    try {
        // Gather current data statistics
        const filtered = filterData(benchmarkData);
        
        // Handle currentFilters.type as array (from multi-select filters)
        const typeArray = Array.isArray(currentFilters.type) ? currentFilters.type : [currentFilters.type];
        const studyType = typeArray.some(t => t === 'Sales') ? 'Sales' : 'Supervision';
        
        const config = getWorkCategoryConfig(studyType);
        const columns = config.columns;
        
        const benchAvg = calculateAverages(filtered, columns);
        const vaAvg = calculateAverages(filtered, ['VA', 'NVA']);
        
        const benchmarkStats = {
            totalDilos: filtered.length,
            VA: ((vaAvg.VA / (vaAvg.VA + vaAvg.NVA)) * 100).toFixed(1),
            VAHours: vaAvg.VA.toFixed(2),
            NVA: ((vaAvg.NVA / (vaAvg.VA + vaAvg.NVA)) * 100).toFixed(1),
            NVAHours: vaAvg.NVA.toFixed(2),
            workCategories: Object.fromEntries(columns.map(col => [col, benchAvg[col].toFixed(2)]))
        };
        
        let clientStats = null;
        if (clientData && clientData.length > 0) {
            const clientFiltered = filterData(clientData);
            const clientAvg = calculateAverages(clientFiltered, columns);
            const clientVaAvg = calculateAverages(clientFiltered, ['VA', 'NVA']);
            
            clientStats = {
                clientName: clientName,
                totalDilos: clientFiltered.length,
                VA: ((clientVaAvg.VA / (clientVaAvg.VA + clientVaAvg.NVA)) * 100).toFixed(1),
                VAHours: clientVaAvg.VA.toFixed(2),
                NVA: ((clientVaAvg.NVA / (clientVaAvg.VA + clientVaAvg.NVA)) * 100).toFixed(1),
                NVAHours: clientVaAvg.NVA.toFixed(2),
                workCategories: Object.fromEntries(columns.map(col => [col, clientAvg[col].toFixed(2)]))
            };
        }
        
        // Prepare request data with serializable filters
        const requestData = {
            filters: {
                type: Array.isArray(currentFilters.type) ? currentFilters.type.join(', ') : currentFilters.type,
                region: Array.isArray(currentFilters.region) ? currentFilters.region.join(', ') : currentFilters.region,
                country: Array.isArray(currentFilters.country) ? currentFilters.country.join(', ') : currentFilters.country,
                industry: Array.isArray(currentFilters.industry) ? currentFilters.industry.join(', ') : currentFilters.industry,
                workstream: Array.isArray(currentFilters.workstream) ? currentFilters.workstream.join(', ') : currentFilters.workstream
            },
            benchmarkStats: benchmarkStats,
            clientStats: clientStats
        };
        
        // Call backend API
        const response = await fetch('/api/analysis/commentary', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestData)
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('API response error:', errorText);
            
            // Display detailed error in UI
            analysisDiv.innerHTML = `
                <div class="bg-red-50 border border-red-200 rounded p-4">
                    <h4 class="text-red-800 font-semibold mb-2">Server Error (${response.status})</h4>
                    <p class="text-red-700 text-sm mb-2">The server returned an error:</p>
                    <pre class="text-xs bg-white p-2 rounded border overflow-auto max-h-40">${errorText.substring(0, 500)}</pre>
                    <p class="text-red-600 text-xs mt-2">Please check that the OpenAI API key is configured in Cloudflare environment variables.</p>
                </div>
            `;
            return;
        }
        
        const result = await response.json();
        
        if (result.success) {
            analysisDiv.innerHTML = result.commentary;
        } else {
            analysisDiv.innerHTML = `
                <div class="bg-red-50 border border-red-200 rounded p-4">
                    <h4 class="text-red-800 font-semibold mb-2">Analysis Failed</h4>
                    <p class="text-red-700">${result.message}</p>
                </div>
            `;
        }
        
    } catch (error) {
        console.error('AI analysis error:', error);
        analysisDiv.innerHTML = `
            <div class="bg-red-50 border border-red-200 rounded p-4">
                <h4 class="text-red-800 font-semibold mb-2">Error Generating Analysis</h4>
                <p class="text-red-700 mb-2">${error.message}</p>
                <details class="mt-2">
                    <summary class="text-sm text-red-600 cursor-pointer">Technical Details</summary>
                    <pre class="text-xs bg-white p-2 rounded border mt-2 overflow-auto max-h-40">${error.stack || error.toString()}</pre>
                </details>
            </div>
        `;
    }
}

// ============================================
// AI IMPORT FUNCTIONALITY
// ============================================

// Global variable to store imported DILOs (editable)
let importedDilos = [];

// Helper function to extract date from filename
function extractDateFromFilename(filename) {
    // Try various date formats in filename
    const patterns = [
        /(\d{4})(\d{2})(\d{2})/,           // YYYYMMDD
        /(\d{4})-(\d{2})-(\d{2})/,          // YYYY-MM-DD
        /(\d{2})-(\d{2})-(\d{4})/,          // DD-MM-YYYY
        /(\d{2})\/(\d{2})\/(\d{4})/,        // DD/MM/YYYY
        /(\d{4})\/(\d{2})\/(\d{2})/         // YYYY/MM/DD
    ];
    
    for (const pattern of patterns) {
        const match = filename.match(pattern);
        if (match) {
            if (match[0].length === 8 && !match[0].includes('-')) {
                // YYYYMMDD format
                const year = match[1];
                const month = match[2];
                const day = match[3];
                return `${year}-${month}-${day}`;
            } else if (pattern.source.includes('\\d{4}.*\\d{2}.*\\d{2}')) {
                // YYYY-MM-DD or YYYY/MM/DD
                return `${match[1]}-${match[2]}-${match[3]}`;
            } else {
                // DD-MM-YYYY or DD/MM/YYYY - convert to YYYY-MM-DD
                return `${match[3]}-${match[2]}-${match[1]}`;
            }
        }
    }
    return null;
}

// Process AI Import - reads from CHARTS sheet
async function processAIImport() {
    const fileInput = document.getElementById('aiImportFile');
    const files = fileInput.files;
    
    if (!files || files.length === 0) {
        alert('Please select at least one Excel file to import');
        return;
    }
    
    const progressDiv = document.getElementById('importProgress');
    const resultsSection = document.getElementById('importResultsSection');
    const progressText = document.getElementById('progressText');
    const processBtn = document.getElementById('processImportBtn');
    
    // Show progress
    progressDiv.classList.remove('hidden');
    resultsSection.classList.add('hidden');
    processBtn.disabled = true;
    importedDilos = [];
    
    // Process each file
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        progressText.textContent = `Analyzing ${i + 1} of ${files.length} files: ${file.name}`;
        
        console.log(`\n${'='.repeat(80)}`);
        console.log(`📁 Processing file ${i + 1}/${files.length}: ${file.name}`);
        console.log(`${'='.repeat(80)}`);
        
        try {
            // Read the Excel file
            console.log('📖 Reading Excel file...');
            const arrayBuffer = await file.arrayBuffer();
            console.log(`✅ File read successfully (${arrayBuffer.byteLength} bytes)`);
            
            const workbook = XLSX.read(arrayBuffer, { type: 'array' });
            console.log(`✅ Workbook parsed. Sheets: ${workbook.SheetNames.join(', ')}`);
            
            // Check for required sheets
            if (!workbook.Sheets['DILO']) {
                throw new Error('DILO sheet not found in Excel file');
            }
            if (!workbook.Sheets['CHARTS']) {
                throw new Error('CHARTS sheet not found in Excel file. Please use a standard DILO template.');
            }
            
            const diloSheet = workbook.Sheets['DILO'];
            const chartsSheet = workbook.Sheets['CHARTS'];
            
            // Parse DILO sheet for metadata and sample observations
            const diloData = XLSX.utils.sheet_to_json(diloSheet, { header: 1 });
            
            // Extract metadata from DILO sheet
            const studyType = diloSheet['I2'] ? diloSheet['I2'].v : 'Supervision';
            
            // Extract date: Try filename first, then H3 cell, then file last modified date
            let dateValue = extractDateFromFilename(file.name);
            if (!dateValue && diloSheet['H3']) {
                const h3Value = diloSheet['H3'].v;
                if (typeof h3Value === 'number') {
                    // Excel serial date number
                    const excelDate = XLSX.SSF.parse_date_code(h3Value);
                    dateValue = `${excelDate.y}-${String(excelDate.m).padStart(2, '0')}-${String(excelDate.d).padStart(2, '0')}`;
                } else {
                    dateValue = h3Value;
                }
            }
            if (!dateValue) {
                // Fall back to file last modified date
                dateValue = new Date(file.lastModified).toISOString().split('T')[0];
            }
            
            // Extract sample observations for AI context
            const sampleObservations = [];
            for (let row = 10; row < Math.min(15, diloData.length); row++) {
                if (diloData[row] && diloData[row].length > 0) {
                    sampleObservations.push({
                        time: diloData[row][0] || '',
                        activity: diloData[row][2] || '',
                        code: diloData[row][3] || ''
                    });
                }
            }
            
            // Extract totals from CHARTS sheet
            const totals = {
                VA: 0, NVA: 0, BVA: 0, AS: 0, PS: 0, TR: 0, AD: 0, MW: 0, TL: 0, AV: 0,
                BR: 0, PR: 0, RO: 0, DO: 0, WORK: 0, STUDY: 0, SK: 0, MK: 0, CO: 0
            };
            
            // Parse CHARTS sheet as JSON array
            const chartsData = XLSX.utils.sheet_to_json(chartsSheet, { header: 1 });
            
            // Helper function to find value by searching for label (EXACT MATCH ONLY)
            function findValueByLabel(data, labelPatterns, valueOffset = 1) {
                for (let rowIdx = 0; rowIdx < data.length; rowIdx++) {
                    const row = data[rowIdx];
                    if (!row) continue;
                    
                    for (let colIdx = 0; colIdx < row.length; colIdx++) {
                        const cellValue = String(row[colIdx] || '').trim();
                        
                        // Check if cell matches any label pattern (EXACT MATCH OR STARTS WITH)
                        for (const pattern of labelPatterns) {
                            const cellUpper = cellValue.toUpperCase();
                            const patternUpper = pattern.toUpperCase();
                            
                            // Match exact code (e.g., "AS") or code with delimiter (e.g., "AS:", "AS -")
                            const isExactMatch = cellUpper === patternUpper;
                            const startsWithCode = cellUpper.startsWith(patternUpper + ':') || 
                                                   cellUpper.startsWith(patternUpper + ' -') ||
                                                   cellUpper.startsWith(patternUpper + ' ');
                            
                            if (isExactMatch || startsWithCode) {
                                console.log(`  🔍 Found label "${pattern}" at row ${rowIdx + 1}, col ${colIdx + 1}`);
                                
                                // Found label, look for numeric value in adjacent cells (RIGHT and BELOW)
                                // First try: Look to the RIGHT (offset 1-5)
                                for (let offset = 1; offset <= 5; offset++) {
                                    const valueCell = row[colIdx + offset];
                                    if (typeof valueCell === 'number' && valueCell >= 0) { // Allow zero values!
                                        console.log(`  ✅ Found ${pattern}: ${valueCell} at row ${rowIdx + 1}, col ${colIdx + offset + 1} (offset ${offset})`);
                                        return valueCell;
                                    }
                                }
                                
                                // Second try: Look BELOW (same column, next row)
                                if (data[rowIdx + 1]) {
                                    const valueBelowCell = data[rowIdx + 1][colIdx];
                                    if (typeof valueBelowCell === 'number' && valueBelowCell >= 0) {
                                        console.log(`  ✅ Found ${pattern}: ${valueBelowCell} BELOW at row ${rowIdx + 2}, col ${colIdx + 1}`);
                                        return valueBelowCell;
                                    }
                                }
                                
                                console.log(`  ⚠️ Label found but no numeric value nearby for: ${pattern}`);
                            }
                        }
                    }
                }
                console.log(`  ❌ Label not found for: ${labelPatterns.join(', ')}`);
                return 0;
            }
            
            // DEBUG: Show first 10 rows of CHARTS sheet
            console.log('📊 CHARTS Sheet Structure (first 10 rows):');
            for (let i = 0; i < Math.min(10, chartsData.length); i++) {
                console.log(`  Row ${i + 1}:`, chartsData[i]);
            }
            console.log(`  Total rows: ${chartsData.length}`);
            console.log(`  studyType from I2: "${studyType}"`);
            
            // =============================================
            // STUDY-SPECIFIC SMART EXTRACTION
            // =============================================
            console.log(`🔍 Detecting study type from Charts sheet...`);
            
            // Detect study type from chart title/labels in Charts sheet
            let detectedStudyType = studyType; // Start with I2 value
            for (let rowIdx = 0; rowIdx < Math.min(15, chartsData.length); rowIdx++) {
                const row = chartsData[rowIdx];
                if (!row) continue;
                const rowText = row.join(' ').toUpperCase();
                if (rowText.includes('SALES DILO')) {
                    detectedStudyType = 'Sales';
                    break;
                } else if (rowText.includes('SUPERVISION DILO')) {
                    detectedStudyType = 'Supervision';
                    break;
                } else if (rowText.includes('PROCESS DILO') || rowText.includes('PRODUCTION DILO')) {
                    detectedStudyType = 'Process';
                    break;
                } else if (rowText.includes('PLANNING DILO')) {
                    detectedStudyType = 'Planning';
                    break;
                } else if (rowText.includes('MAINTENANCE DILO')) {
                    detectedStudyType = 'Maintenance';
                    break;
                }
            }
            console.log(`📋 Study type: "${detectedStudyType}" (from ${detectedStudyType === studyType ? 'I2' : 'Charts sheet title'})`);
            
            // Extract VA/BVA/NVA (common to all studies)
            totals.VA = findValueByLabel(chartsData, ['VA', 'Value Added Activity']);
            totals.BVA = findValueByLabel(chartsData, ['BVA', 'Business Value Added']);
            totals.NVA = findValueByLabel(chartsData, ['NVA', 'Non-Value Added Activity', 'Non Value Added Activity']);
            
            // Study-specific extraction
            const studyTypeUpper = detectedStudyType.toUpperCase();
            
            if (studyTypeUpper.includes('SALES')) {
                // Sales DILO: AS, PS, SK, MK, AD, CO, TL, AV
                console.log('🔍 Extracting SALES DILO categories...');
                totals.AS = findValueByLabel(chartsData, ['AS', 'Active Sales']);
                totals.PS = findValueByLabel(chartsData, ['PS', 'Passive Sales']);
                totals.SK = findValueByLabel(chartsData, ['SK', 'Product/Service Related', 'Service Related']);
                totals.MK = findValueByLabel(chartsData, ['MK', 'Marketing & Merchandising', 'Marketing']);
                totals.AD = findValueByLabel(chartsData, ['AD', 'Administration']);
                totals.CO = findValueByLabel(chartsData, ['CO', 'Collections & Payments', 'Collections']);
                totals.TL = findValueByLabel(chartsData, ['TL', 'Traveling', 'Travel']);
                totals.AV = findValueByLabel(chartsData, ['AV', 'Available']);
                console.log(`📊 Sales: AS=${totals.AS}, PS=${totals.PS}, SK=${totals.SK}, MK=${totals.MK}, AD=${totals.AD}, CO=${totals.CO}, TL=${totals.TL}, AV=${totals.AV}`);
                
            } else if (studyTypeUpper.includes('SUPERVISION')) {
                // Supervision DILO: AS, PS, TR, AD, MW, TL, AV
                console.log('🔍 Extracting SUPERVISION DILO categories...');
                totals.AS = findValueByLabel(chartsData, ['AS', 'Active Supervision']);
                totals.PS = findValueByLabel(chartsData, ['PS', 'Passive Supervision']);
                totals.TR = findValueByLabel(chartsData, ['TR', 'Training']);
                totals.AD = findValueByLabel(chartsData, ['AD', 'Administration']);
                totals.MW = findValueByLabel(chartsData, ['MW', 'Manual Work']);
                totals.TL = findValueByLabel(chartsData, ['TL', 'Traveling', 'Travel']);
                totals.AV = findValueByLabel(chartsData, ['AV', 'Available']);
                totals.BR = findValueByLabel(chartsData, ['BR', 'Break']);
                console.log(`📊 Supervision: AS=${totals.AS}, PS=${totals.PS}, TR=${totals.TR}, AD=${totals.AD}, MW=${totals.MW}, TL=${totals.TL}, AV=${totals.AV}`);
                
            } else if (studyTypeUpper.includes('PLANNING')) {
                // Planning DILO: PL, SC, TE, AD, ME, RC, TL, AV
                console.log('🔍 Extracting PLANNING DILO categories...');
                totals.PL = findValueByLabel(chartsData, ['PL', 'Planning']);
                totals.SC = findValueByLabel(chartsData, ['SC', 'Scheduling']);
                totals.TE = findValueByLabel(chartsData, ['TE', 'Technical']);
                totals.AD = findValueByLabel(chartsData, ['AD', 'Administration']);
                totals.ME = findValueByLabel(chartsData, ['ME', 'Meetings']);
                totals.RC = findValueByLabel(chartsData, ['RC', 'Rework/Changes']);
                totals.TL = findValueByLabel(chartsData, ['TL', 'Traveling', 'Travel']);
                totals.AV = findValueByLabel(chartsData, ['AV', 'Available']);
                console.log(`📊 Planning: PL=${totals.PL}, SC=${totals.SC}, TE=${totals.TE}, AD=${totals.AD}, ME=${totals.ME}, RC=${totals.RC}, TL=${totals.TL}, AV=${totals.AV}`);
                
            } else if (studyTypeUpper.includes('PROCESS') || studyTypeUpper.includes('PRODUCTION')) {
                // Process/Production DILO: PR, SU, DO, SL, QL
                console.log('🔍 Extracting PROCESS/PRODUCTION DILO categories...');
                totals.PR = findValueByLabel(chartsData, ['PR', 'Productive']);
                totals.SU = findValueByLabel(chartsData, ['SU', 'Support']);
                totals.DO = findValueByLabel(chartsData, ['DO', 'Downtime']);
                totals.SL = findValueByLabel(chartsData, ['SL', 'Setup/Load']);
                totals.QL = findValueByLabel(chartsData, ['QL', 'Quality']);
                console.log(`📊 Process: PR=${totals.PR}, SU=${totals.SU}, DO=${totals.DO}, SL=${totals.SL}, QL=${totals.QL}`);
                
            } else if (studyTypeUpper.includes('MAINTENANCE')) {
                // Maintenance DILO: PR, SU, DO
                console.log('🔍 Extracting MAINTENANCE DILO categories...');
                totals.PR = findValueByLabel(chartsData, ['PR', 'Productive']);
                totals.SU = findValueByLabel(chartsData, ['SU', 'Support']);
                totals.DO = findValueByLabel(chartsData, ['DO', 'Downtime']);
                console.log(`📊 Maintenance: PR=${totals.PR}, SU=${totals.SU}, DO=${totals.DO}`);
                
            } else {
                // Unknown study type - extract all possible fields
                console.log('⚠️ Unknown study type, extracting all fields...');
                totals.AS = findValueByLabel(chartsData, ['AS', 'Active Supervision', 'Active Sales']);
                totals.PS = findValueByLabel(chartsData, ['PS', 'Passive Supervision', 'Passive Sales']);
                totals.TR = findValueByLabel(chartsData, ['TR', 'Training']);
                totals.AD = findValueByLabel(chartsData, ['AD', 'Administration']);
                totals.MW = findValueByLabel(chartsData, ['MW', 'Manual Work']);
                totals.TL = findValueByLabel(chartsData, ['TL', 'Traveling', 'Travel']);
                totals.AV = findValueByLabel(chartsData, ['AV', 'Available']);
                totals.BR = findValueByLabel(chartsData, ['BR', 'Break']);
                totals.PR = findValueByLabel(chartsData, ['PR', 'Productive']);
                totals.SU = findValueByLabel(chartsData, ['SU', 'Support']);
                totals.DO = findValueByLabel(chartsData, ['DO', 'Downtime']);
                totals.SK = findValueByLabel(chartsData, ['SK', 'Product/Service Related']);
                totals.MK = findValueByLabel(chartsData, ['MK', 'Marketing & Merchandising']);
                totals.CO = findValueByLabel(chartsData, ['CO', 'Collections & Payments']);
            }
            
            console.log(`📊 Extracted values: VA=${totals.VA}, BVA=${totals.BVA}, NVA=${totals.NVA}`);
            
            // OLD FORMAT DETECTION (keeping for backwards compatibility if label search fails)
            // CHARTS sheet has two possible formats:
            // Format 1: Headers in row 1, data in rows 5-11 (column-based)
            // Format 2: Headers in row 10, data in rows 14+ (row-based with side-by-side blocks)
            
            let studyColumnOffset = -1;
            let foundStudyType = false;
            let formatType = 0; // 0=unknown, 1=column-based, 2=row-based
            
            // Try Format 1: Check row 1 for study type header (e.g., "SUPERVISION DILO")
            console.log('🔍 Checking Format 1 (row 1 for study type header)...');
            if (chartsData.length > 0) {
                const row1 = chartsData[0];
                console.log('  Row 1:', row1);
                for (let col = 0; col < row1.length; col++) {
                    const cellValue = String(row1[col] || '').trim().toUpperCase();
                    // Match patterns like "SUPERVISION DILO", "SALES DILO", "PROCESS DILO"
                    if (cellValue.includes(studyType.toUpperCase())) {
                        console.log(`  ✅ Found "${studyType}" at column ${col}: "${cellValue}"`);
                        studyColumnOffset = col;
                        foundStudyType = true;
                        formatType = 1;
                        break;
                    }
                }
            }
            if (!foundStudyType) {
                console.log('  ❌ Format 1 not detected');
            }
            
            // Try Format 2: Check row 10 for study type header
            if (!foundStudyType) {
                console.log('🔍 Checking Format 2 (row 10 for study type header)...');
                if (chartsData.length > 9) {
                    const row10 = chartsData[9];
                    console.log('  Row 10:', row10);
                    for (let col = 0; col < row10.length; col++) {
                        const cellValue = String(row10[col] || '').trim().toUpperCase();
                        if (cellValue === studyType.toUpperCase()) {
                            console.log(`  ✅ Found "${studyType}" at column ${col}: "${cellValue}"`);
                            studyColumnOffset = col;
                            foundStudyType = true;
                            formatType = 2;
                            break;
                        }
                    }
                }
                if (!foundStudyType) {
                    console.log('  ❌ Format 2 not detected');
                }
            }
            
            console.log(`📋 Format Detection Result: formatType=${formatType}, studyColumnOffset=${studyColumnOffset}, foundStudyType=${foundStudyType}`);
            
            if (foundStudyType && studyColumnOffset >= 0) {
                if (formatType === 1) {
                    console.log('✅ Using Format 1 (Column-based) to extract VA/BVA/NVA');
                    // Format 1: Column-based (headers in row 1, data in rows 5-11)
                    // VALUE ADDED section (always at column 0)
                    
                    if (chartsData.length > 6) {
                        // Row 5 (index 4): VA - value at column 3
                        const vaValue = parseFloat(chartsData[4][3]) || 0;
                        console.log(`  ✅ VA: chartsData[4][3] = ${chartsData[4][3]} → ${vaValue}`);
                        totals.VA = vaValue;
                        
                        // Row 6 (index 5): NVA - value at column 3
                        const nvaValue = parseFloat(chartsData[5][3]) || 0;
                        console.log(`  ✅ NVA: chartsData[5][3] = ${chartsData[5][3]} → ${nvaValue}`);
                        totals.NVA = nvaValue;
                        
                        // Row 7 (index 6): BVA - value at column 3
                        if (chartsData.length > 7) {
                            const bvaValue = parseFloat(chartsData[6][3]) || 0;
                            console.log(`  ✅ BVA: chartsData[6][3] = ${chartsData[6][3]} → ${bvaValue}`);
                            totals.BVA = bvaValue;
                        }
                        
                        console.log(`  📊 Final totals: VA=${totals.VA}, BVA=${totals.BVA}, NVA=${totals.NVA}`);
                    }
                    
                    // Study-specific data (rows 5-11, code at offset+1, value at offset+3)
                    const codeCol = studyColumnOffset + 1;
                    const valueCol = studyColumnOffset + 3;
                    
                    for (let rowIdx = 4; rowIdx < Math.min(15, chartsData.length); rowIdx++) {
                        const row = chartsData[rowIdx];
                        if (!row || row.length <= valueCol) continue;
                        
                        const code = String(row[codeCol] || '').trim().toUpperCase();
                        const value = parseFloat(row[valueCol]) || 0;
                        
                        if (code === 'AS') totals.AS = value;
                        else if (code === 'PS') totals.PS = value;
                        else if (code === 'TR') totals.TR = value;
                        else if (code === 'AD') totals.AD = value;
                        else if (code === 'MW') totals.MW = value;
                        else if (code === 'TL') totals.TL = value;
                        else if (code === 'AV') totals.AV = value;
                        else if (code === 'BR') totals.BR = value;
                        else if (code === 'P' || code === 'PR') totals.PR = value;
                        else if (code === 'S' || code === 'SU' || code === 'RO') totals.RO = value;
                        else if (code === 'D' || code === 'DO') totals.DO = value;
                        // Sales codes
                        else if (code === 'SK') totals.SK = value;
                        else if (code === 'MK') totals.MK = value;
                        else if (code === 'CO') totals.CO = value;
                    }
                    
                } else if (formatType === 2) {
                    console.log('✅ Using Format 2 (Row-based) to extract VA/BVA/NVA');
                    // Format 2: Row-based (headers in row 10, data in rows 6-8)
                    // VALUE ADDED data is at studyColumnOffset + 2 (same as other values)
                    if (chartsData.length > 7) {
                        const vaCol = studyColumnOffset + 2;
                        const vaValue = parseFloat(chartsData[5][vaCol]) || 0;
                        console.log(`  ✅ VA: chartsData[5][${vaCol}] = ${chartsData[5][vaCol]} → ${vaValue}`);
                        totals.VA = vaValue;
                        
                        const bvaValue = parseFloat(chartsData[6][vaCol]) || 0;
                        console.log(`  ✅ BVA: chartsData[6][${vaCol}] = ${chartsData[6][vaCol]} → ${bvaValue}`);
                        totals.BVA = bvaValue;
                        
                        const nvaValue = parseFloat(chartsData[7][vaCol]) || 0;
                        console.log(`  ✅ NVA: chartsData[7][${vaCol}] = ${chartsData[7][vaCol]} → ${nvaValue}`);
                        totals.NVA = nvaValue;
                        
                        console.log(`  📊 Final totals: VA=${totals.VA}, BVA=${totals.BVA}, NVA=${totals.NVA}`);
                    }
                    
                    // Study-specific data (rows 14+, code at offset, value at offset+2)
                    const codeCol = studyColumnOffset;
                    const valueCol = studyColumnOffset + 2;
                    
                    for (let rowIdx = 13; rowIdx < Math.min(25, chartsData.length); rowIdx++) {
                        const row = chartsData[rowIdx];
                        if (!row || row.length <= valueCol) continue;
                        
                        const code = String(row[codeCol] || '').trim().toUpperCase();
                        const value = parseFloat(row[valueCol]) || 0;
                        
                        if (code === 'AS') totals.AS = value;
                        else if (code === 'PS') totals.PS = value;
                        else if (code === 'TR') totals.TR = value;
                        else if (code === 'AD') totals.AD = value;
                        else if (code === 'MW') totals.MW = value;
                        else if (code === 'TL') totals.TL = value;
                        else if (code === 'AV') totals.AV = value;
                        else if (code === 'BR') totals.BR = value;
                        else if (code === 'PR') totals.PR = value;
                        else if (code === 'SU' || code === 'RO') totals.RO = value;
                        else if (code === 'DO') totals.DO = value;
                        // Sales codes
                        else if (code === 'SK') totals.SK = value;
                        else if (code === 'MK') totals.MK = value;
                        else if (code === 'CO') totals.CO = value;
                    }
                }
                
                // Calculate WORK and STUDY
                if (studyType === 'Sales') {
                    totals.WORK = totals.AS + totals.PS + totals.SK + totals.MK + totals.AD + totals.CO + totals.TL;
                } else {
                    totals.WORK = totals.AS + totals.PS + totals.TR + totals.AD + totals.MW + totals.TL;
                }
                totals.STUDY = totals.WORK + totals.AV + totals.BR;
            } else {
                console.error('❌ NO FORMAT DETECTED! Cannot extract VA/BVA/NVA data.');
                console.error(`   foundStudyType: ${foundStudyType}, studyColumnOffset: ${studyColumnOffset}, formatType: ${formatType}`);
            }
            
            // Send to backend for AI analysis
            let aiSuggestions = {
                region: '',
                country: '',
                workstream: '',
                industry: '',
                confidence: 'Low',
                rationale: 'AI analysis not available'
            };
            
            try {
                const response = await fetch('/api/import/analyze', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        filename: file.name,
                        extractedData: {
                            studyType: studyType,
                            date: dateValue,
                            totalObservations: diloData.length - 10,
                            sampleObservations: sampleObservations
                        }
                    })
                });
                
                if (response.ok) {
                    const contentType = response.headers.get('content-type');
                    if (contentType && contentType.includes('application/json')) {
                        const result = await response.json();
                        if (result.success) {
                            aiSuggestions = result.data.aiSuggestions;
                        } else {
                            console.warn('AI analysis returned unsuccessful result:', result.message);
                        }
                    } else {
                        console.warn('AI analysis returned non-JSON response, skipping AI suggestions');
                    }
                } else {
                    console.warn('AI analysis request failed with status:', response.status);
                }
            } catch (aiError) {
                console.warn('AI analysis failed, continuing without AI suggestions:', aiError.message);
            }
            
            // Continue processing even if AI analysis fails
            {
                
                // INTELLIGENT TYPE DETECTION:
                // Override studyType based on which data codes are present
                let detectedType = studyType; // Start with extracted value from cell I2
                
                // Check for Process Study indicators (PR, RO, DO codes)
                const hasProcessCodes = totals.PR > 0 || totals.RO > 0 || totals.DO > 0;
                
                // Check for Supervision indicators (AS, PS, TR, etc.)
                const hasSupervisionCodes = totals.AS > 0 || totals.PS > 0 || totals.TR > 0 || 
                                           totals.AD > 0 || totals.MW > 0 || totals.TL > 0;
                
                // Check for Sales-specific indicators (SK, MK, CO codes)
                const hasSalesCodes = totals.SK > 0 || totals.MK > 0 || totals.CO > 0;
                
                // Determine type based on data codes (priority order matters)
                // 1. Check for Process Study (exclusive - no supervision/sales codes)
                if (hasProcessCodes && !hasSupervisionCodes && !hasSalesCodes) {
                    detectedType = 'Process';
                    console.log('✅ Detected TYPE: Process (has PR/RO/DO, no supervision/sales codes)');
                }
                // 2. Check for Sales Study (has sales-specific codes)
                else if (hasSalesCodes && hasSupervisionCodes) {
                    detectedType = 'Sales';
                    console.log('✅ Detected TYPE: Sales (has SK/MK/CO codes with supervision codes)');
                }
                // 3. Check for pure Supervision Study
                else if (hasSupervisionCodes && !hasSalesCodes && !hasProcessCodes) {
                    detectedType = 'Supervision';
                    console.log('✅ Detected TYPE: Supervision (has AS/PS/TR/etc, no sales/process codes)');
                }
                // 4. Fallback to cell I2 value if detection unclear
                else {
                    console.log(`⚠️ Using TYPE from cell I2: ${studyType} (codes: PR=${totals.PR}, RO=${totals.RO}, DO=${totals.DO}, AS=${totals.AS}, PS=${totals.PS}, SK=${totals.SK}, MK=${totals.MK}, CO=${totals.CO})`);
                }
                
                // Create a DILO entry with AI suggestions
                const diloEntry = {
                    TYPE: detectedType,
                    FILE: file.name,
                    REGION: aiSuggestions.region,
                    COUNTRY: aiSuggestions.country,
                    DATE: dateValue,
                    STREAM: aiSuggestions.workstream,
                    'INDUSTRY 1': aiSuggestions.industry,
                    'INDUSTRY 2': '',
                    PATH: file.name,  // Set to filename, user can edit manually
                    VA: totals.VA.toFixed(2),
                    BVA: totals.BVA.toFixed(2),
                    NVA: totals.NVA.toFixed(2),
                    AS: totals.AS.toFixed(2),
                    PS: totals.PS.toFixed(2),
                    TR: totals.TR.toFixed(2),
                    AD: totals.AD.toFixed(2),
                    MW: totals.MW.toFixed(2),
                    TL: totals.TL.toFixed(2),
                    AV: totals.AV.toFixed(2),
                    BR: totals.BR.toFixed(2),
                    PR: totals.PR.toFixed(2),
                    RO: totals.RO.toFixed(2),
                    DO: totals.DO.toFixed(2),
                    WORK: totals.WORK.toFixed(2),
                    STUDY: totals.STUDY.toFixed(2),
                    aiConfidence: aiSuggestions.confidence,
                    aiRationale: aiSuggestions.rationale,
                    // Mark which fields are AI-suggested
                    aiSuggestedFields: ['REGION', 'COUNTRY', 'STREAM', 'INDUSTRY 1']
                };
                
                console.log('\n📦 Created DILO entry:');
                console.log(`  TYPE: ${diloEntry.TYPE}`);
                console.log(`  VA: ${diloEntry.VA}, BVA: ${diloEntry.BVA}, NVA: ${diloEntry.NVA}`);
                console.log(`  AS: ${diloEntry.AS}, PS: ${diloEntry.PS}, TR: ${diloEntry.TR}`);
                console.log(`  AD: ${diloEntry.AD}, MW: ${diloEntry.MW}, TL: ${diloEntry.TL}, AV: ${diloEntry.AV}`);
                
                importedDilos.push(diloEntry);
                console.log(`✅ DILO added to import list. Total DILOs: ${importedDilos.length}`);
            }
            
        } catch (error) {
            console.error('❌ Error processing file:', error);
            console.error('Error stack:', error.stack);
            alert(`Error processing ${file.name}: ${error.message}`);
        }
    }
    
    console.log(`\n${'='.repeat(80)}`);
    console.log(`📊 IMPORT COMPLETE: ${importedDilos.length} DILO(s) processed`);
    console.log(`${'='.repeat(80)}\n`);
    
    // Hide progress
    progressDiv.classList.add('hidden');
    processBtn.disabled = false;
    
    // Clear file input to allow re-upload
    fileInput.value = '';
    
    // Display results
    displayImportedDilos();
}

// Display imported DILOs in table format
function displayImportedDilos() {
    const resultsSection = document.getElementById('importResultsSection');
    const tbody = document.getElementById('importResultsTableBody');
    const pendingText = document.getElementById('importPendingText');
    
    if (importedDilos.length === 0) {
        resultsSection.classList.add('hidden');
        return;
    }
    
    resultsSection.classList.remove('hidden');
    tbody.innerHTML = '';
    
    importedDilos.forEach((dilo, index) => {
        const row = document.createElement('tr');
        row.id = `importRow${index}`;
        
        // Confidence badge color
        const confidenceColor = {
            'High': 'bg-green-100 text-green-800',
            'Medium': 'bg-yellow-100 text-yellow-800',
            'Low': 'bg-orange-100 text-orange-800'
        }[dilo.aiConfidence] || 'bg-gray-100 text-gray-800';
        
        row.innerHTML = `
            <td class="p-2 border text-center">${index + 1}</td>
            <td class="p-2 border">
                <select class="w-full p-1 border rounded text-xs" onchange="updateImportedDilo(${index}, 'TYPE', this.value)">
                    <option value="Supervision" ${dilo.TYPE === 'Supervision' ? 'selected' : ''}>Supervision</option>
                    <option value="Sales" ${dilo.TYPE === 'Sales' ? 'selected' : ''}>Sales</option>
                    <option value="Process" ${dilo.TYPE === 'Process' ? 'selected' : ''}>Process</option>
                </select>
            </td>
            <td class="p-2 border"><input type="text" class="w-full p-1 border rounded text-xs" value="${dilo.FILE}" readonly style="min-width: 150px;" /></td>
            <td class="p-2 border ${dilo.aiSuggestedFields.includes('REGION') ? 'bg-yellow-50' : ''}">
                <select class="w-full p-1 border rounded text-xs" onchange="updateImportedDilo(${index}, 'REGION', this.value)" style="min-width: 120px;">
                    ${getRegionOptions(dilo.REGION)}
                </select>
            </td>
            <td class="p-2 border ${dilo.aiSuggestedFields.includes('COUNTRY') ? 'bg-yellow-50' : ''}">
                <select class="w-full p-1 border rounded text-xs" onchange="updateImportedDilo(${index}, 'COUNTRY', this.value)" style="min-width: 120px;">
                    ${getCountryOptions(dilo.COUNTRY)}
                </select>
            </td>
            <td class="p-2 border"><input type="date" class="w-full p-1 border rounded text-xs" value="${dilo.DATE}" onchange="updateImportedDilo(${index}, 'DATE', this.value)" style="min-width: 110px;" /></td>
            <td class="p-2 border ${dilo.aiSuggestedFields.includes('STREAM') ? 'bg-yellow-50' : ''}">
                <select class="w-full p-1 border rounded text-xs" onchange="updateImportedDilo(${index}, 'STREAM', this.value)" style="min-width: 120px;">
                    ${getStreamOptions(dilo.STREAM)}
                </select>
            </td>
            <td class="p-2 border ${dilo.aiSuggestedFields.includes('INDUSTRY 1') ? 'bg-yellow-50' : ''}">
                <select class="w-full p-1 border rounded text-xs" onchange="updateImportedDilo(${index}, 'INDUSTRY 1', this.value)" style="min-width: 120px;">
                    ${getIndustryOptions(dilo['INDUSTRY 1'])}
                </select>
            </td>
            <td class="p-2 border"><input type="text" class="w-full p-1 border rounded text-xs" value="${dilo['INDUSTRY 2']}" onchange="updateImportedDilo(${index}, 'INDUSTRY 2', this.value)" style="min-width: 100px;" /></td>
            <td class="p-2 border"><input type="text" class="w-full p-1 border rounded text-xs" value="${dilo.PATH}" onchange="updateImportedDilo(${index}, 'PATH', this.value)" style="min-width: 150px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.VA}" onchange="updateImportedDilo(${index}, 'VA', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.BVA}" onchange="updateImportedDilo(${index}, 'BVA', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.NVA}" onchange="updateImportedDilo(${index}, 'NVA', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.AS}" onchange="updateImportedDilo(${index}, 'AS', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.PS}" onchange="updateImportedDilo(${index}, 'PS', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.TR}" onchange="updateImportedDilo(${index}, 'TR', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.AD}" onchange="updateImportedDilo(${index}, 'AD', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.MW}" onchange="updateImportedDilo(${index}, 'MW', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.TL}" onchange="updateImportedDilo(${index}, 'TL', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.AV}" onchange="updateImportedDilo(${index}, 'AV', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.BR}" onchange="updateImportedDilo(${index}, 'BR', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.PR}" onchange="updateImportedDilo(${index}, 'PR', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.RO}" onchange="updateImportedDilo(${index}, 'RO', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.DO}" onchange="updateImportedDilo(${index}, 'DO', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.WORK}" onchange="updateImportedDilo(${index}, 'WORK', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border"><input type="number" step="0.01" class="w-full p-1 border rounded text-xs" value="${dilo.STUDY}" onchange="updateImportedDilo(${index}, 'STUDY', this.value)" style="min-width: 60px;" /></td>
            <td class="p-2 border text-center" style="min-width: 100px;">
                <span class="inline-block px-2 py-1 text-xs rounded ${confidenceColor}" title="${dilo.aiRationale || ''}">${dilo.aiConfidence}</span>
            </td>
            <td class="p-2 border text-center">
                <button onclick="deleteImportedDilo(${index})" class="text-red-600 hover:text-red-800">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
    
    pendingText.textContent = `${importedDilos.length} DILO(s) imported. Review AI suggestions (highlighted in yellow) and edit as needed before appending to database.`;
}

// Helper functions to generate dropdown options
function getRegionOptions(selected) {
    const regions = filterOptions.regions || [];
    
    // Collect all unique regions from current import batch
    const importRegions = new Set();
    importedDilos.forEach(dilo => {
        if (dilo.REGION && dilo.REGION.trim()) {
            importRegions.add(dilo.REGION);
        }
    });
    
    // Merge database regions with import regions
    const allRegions = new Set([...regions.filter(r => r !== 'All'), ...importRegions]);
    const sortedRegions = Array.from(allRegions).sort();
    
    let html = '<option value="">Select...</option>';
    
    sortedRegions.forEach(region => {
        const isFromImport = importRegions.has(region) && !regions.includes(region);
        const label = isFromImport ? `${region} (New)` : region;
        html += `<option value="${region}" ${region === selected ? 'selected' : ''}>${label}</option>`;
    });
    
    html += '<option value="__CUSTOM__">+ Add Custom Region...</option>';
    return html;
}

function getCountryOptions(selected) {
    const dbCountries = filterOptions.countries || [];
    
    // Comprehensive list of all countries
    const ALL_COUNTRIES = [
        "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Antigua and Barbuda",
        "Argentina", "Armenia", "Australia", "Austria", "Azerbaijan", "Bahamas",
        "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize",
        "Benin", "Bhutan", "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil",
        "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cabo Verde", "Cambodia",
        "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China",
        "Colombia", "Comoros", "Congo (Congo-Brazzaville)", "Congo (DRC)", "Costa Rica", "Croatia",
        "Cuba", "Cyprus", "Czech Republic", "Denmark", "Djibouti", "Dominica",
        "Dominican Republic", "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea",
        "Estonia", "Eswatini", "Ethiopia", "Fiji", "Finland", "France",
        "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece",
        "Grenada", "Guatemala", "Guinea", "Guinea-Bissau", "Guyana", "Haiti",
        "Honduras", "Hong Kong", "Hungary", "Iceland", "India", "Indonesia",
        "Iran", "Iraq", "Ireland", "Israel", "Italy", "Jamaica",
        "Japan", "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kosovo",
        "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho",
        "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg", "Madagascar",
        "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands",
        "Mauritania", "Mauritius", "Mexico", "Micronesia", "Moldova", "Monaco",
        "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar (Burma)", "Namibia",
        "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger",
        "Nigeria", "North Korea", "North Macedonia", "Norway", "Oman", "Pakistan",
        "Palau", "Palestine", "Panama", "Papua New Guinea", "Paraguay", "Peru",
        "Philippines", "Poland", "Portugal", "Qatar", "Romania", "Russia",
        "Rwanda", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Samoa", "San Marino",
        "Sao Tome and Principe", "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone",
        "Singapore", "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa",
        "South Korea", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Suriname",
        "Sweden", "Switzerland", "Syria", "Taiwan", "Tajikistan", "Tanzania",
        "Thailand", "Timor-Leste", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia",
        "Turkey", "Turkmenistan", "Tuvalu", "Uganda", "Ukraine", "United Arab Emirates",
        "United Kingdom", "United States", "Uruguay", "Uzbekistan", "Vanuatu", "Vatican City",
        "Venezuela", "Vietnam", "Yemen", "Zambia", "Zimbabwe"
    ];
    
    // Collect all unique countries from current import batch
    const importCountries = new Set();
    importedDilos.forEach(dilo => {
        if (dilo.COUNTRY && dilo.COUNTRY.trim()) {
            importCountries.add(dilo.COUNTRY);
        }
    });
    
    // Merge: All Countries + DB Countries + Import Countries
    const allCountries = new Set([...ALL_COUNTRIES, ...dbCountries.filter(c => c !== 'All'), ...importCountries]);
    const sortedCountries = Array.from(allCountries).sort();
    
    let html = '<option value="">Select...</option>';
    
    sortedCountries.forEach(country => {
        const isInDB = dbCountries.includes(country);
        const isFromImport = importCountries.has(country) && !isInDB;
        let label = country;
        if (isFromImport) {
            label = `${country} (New)`;
        } else if (!isInDB && !ALL_COUNTRIES.includes(country)) {
            label = `${country} (Custom)`;
        }
        html += `<option value="${country}" ${country === selected ? 'selected' : ''}>${label}</option>`;
    });
    
    html += '<option value="__CUSTOM__">+ Add Custom Country...</option>';
    return html;
}

function getStreamOptions(selected) {
    const streams = filterOptions.streams || [];
    
    // Collect all unique streams from current import batch
    const importStreams = new Set();
    importedDilos.forEach(dilo => {
        if (dilo.STREAM && dilo.STREAM.trim()) {
            importStreams.add(dilo.STREAM);
        }
    });
    
    // Merge database streams with import streams
    const allStreams = new Set([...streams.filter(s => s !== 'All'), ...importStreams]);
    const sortedStreams = Array.from(allStreams).sort();
    
    let html = '<option value="">Select...</option>';
    
    sortedStreams.forEach(stream => {
        const isFromImport = importStreams.has(stream) && !streams.includes(stream);
        const label = isFromImport ? `${stream} (New)` : stream;
        html += `<option value="${stream}" ${stream === selected ? 'selected' : ''}>${label}</option>`;
    });
    
    html += '<option value="__CUSTOM__">+ Add Custom Workstream...</option>';
    return html;
}

function getIndustryOptions(selected) {
    const industries = filterOptions.industries || [];
    
    // Collect all unique industries from current import batch
    const importIndustries = new Set();
    importedDilos.forEach(dilo => {
        if (dilo['INDUSTRY 1'] && dilo['INDUSTRY 1'].trim()) {
            importIndustries.add(dilo['INDUSTRY 1']);
        }
    });
    
    // Merge database industries with import industries
    const allIndustries = new Set([...industries.filter(i => i !== 'All'), ...importIndustries]);
    const sortedIndustries = Array.from(allIndustries).sort();
    
    let html = '<option value="">Select...</option>';
    
    sortedIndustries.forEach(industry => {
        const isFromImport = importIndustries.has(industry) && !industries.includes(industry);
        const label = isFromImport ? `${industry} (New)` : industry;
        html += `<option value="${industry}" ${industry === selected ? 'selected' : ''}>${label}</option>`;
    });
    
    // Add custom value if it doesn't exist in the list
    const isCustom = selected && selected.trim() && !sortedIndustries.includes(selected);
    if (isCustom) {
        html += `<option value="${selected}" selected>${selected} (Custom)</option>`;
    }
    
    html += '<option value="__CUSTOM__">+ Add Custom Industry...</option>';
    return html;
}

// Update imported DILO field
function updateImportedDilo(index, field, value) {
    if (!importedDilos[index]) return;
    
    // Handle custom value entry
    if (value === '__CUSTOM__') {
        let fieldLabel = '';
        let customValue = '';
        
        if (field === 'REGION') {
            fieldLabel = 'region';
        } else if (field === 'COUNTRY') {
            fieldLabel = 'country';
        } else if (field === 'STREAM') {
            fieldLabel = 'workstream';
        } else if (field === 'INDUSTRY 1') {
            fieldLabel = 'industry';
        }
        
        customValue = prompt(`Enter custom ${fieldLabel} name:`, '');
        
        if (customValue && customValue.trim()) {
            customValue = customValue.trim();
            
            // Ask if user wants to apply to all empty fields
            const applyToAll = confirm(`Apply "${customValue}" to all remaining DILOs with empty ${fieldLabel}?`);
            
            if (applyToAll) {
                // Apply to all DILOs with empty or matching AI-suggested value
                importedDilos.forEach((dilo, i) => {
                    if (!dilo[field] || dilo[field].trim() === '' || dilo.aiSuggestedFields.includes(field)) {
                        dilo[field] = customValue;
                    }
                });
            } else {
                // Apply only to current DILO
                importedDilos[index][field] = customValue;
            }
            
            displayImportedDilos(); // Refresh the table to show the new values
        }
        return;
    }
    
    importedDilos[index][field] = value;
}

// Delete imported DILO
function deleteImportedDilo(index) {
    if (confirm('Are you sure you want to remove this DILO from the import?')) {
        importedDilos.splice(index, 1);
        displayImportedDilos();
    }
}

// Copy first row fields to all other DILOs
function copyFirstRowToAll() {
    if (importedDilos.length === 0) {
        alert('No DILOs to copy.');
        return;
    }
    
    if (importedDilos.length === 1) {
        alert('Only one DILO imported. Nothing to copy to.');
        return;
    }
    
    const firstDilo = importedDilos[0];
    const fieldsToCopy = ['REGION', 'COUNTRY', 'STREAM', 'INDUSTRY 1', 'INDUSTRY 2'];
    
    // Check if first DILO has required fields filled
    const emptyFields = fieldsToCopy.filter(field => !firstDilo[field] || firstDilo[field].trim() === '');
    if (emptyFields.length > 0) {
        alert(`Please fill in the following fields in the first DILO before copying:\n${emptyFields.join(', ')}`);
        return;
    }
    
    if (!confirm(`Copy Region, Country, Workstream, and Industry from first DILO to all ${importedDilos.length - 1} remaining DILOs?`)) {
        return;
    }
    
    // Copy fields from first DILO to all others
    for (let i = 1; i < importedDilos.length; i++) {
        fieldsToCopy.forEach(field => {
            importedDilos[i][field] = firstDilo[field];
        });
    }
    
    displayImportedDilos();
    alert(`✅ Copied fields from first DILO to ${importedDilos.length - 1} other DILO(s)!`);
}

// Compare imported data to benchmarks
function compareImportedData() {
    if (importedDilos.length === 0) {
        alert('No data to compare. Please import files first.');
        return;
    }
    
    // Prompt for client name
    const name = prompt('Enter a name for this client/project (will appear on charts):', clientName);
    if (name === null) {
        return; // User cancelled
    }
    clientName = name.trim() || 'Test File';
    updateClientChartTitles();
    
    // Set imported DILOs as client data for comparison
    clientData = importedDilos.map(dilo => ({
        TYPE: dilo.TYPE,
        REGION: dilo.REGION,
        COUNTRY: dilo.COUNTRY,
        INDUSTRY: dilo['INDUSTRY 1'],
        STREAM: dilo.STREAM,
        AS: parseFloat(dilo.AS) || 0,
        PS: parseFloat(dilo.PS) || 0,
        TR: parseFloat(dilo.TR) || 0,
        AD: parseFloat(dilo.AD) || 0,
        MW: parseFloat(dilo.MW) || 0,
        TL: parseFloat(dilo.TL) || 0,
        AV: parseFloat(dilo.AV) || 0,
        VA: parseFloat(dilo.VA) || 0,
        BVA: parseFloat(dilo.BVA) || 0,
        NVA: parseFloat(dilo.NVA) || 0,
        PR: parseFloat(dilo.PR) || 0,
        RO: parseFloat(dilo.RO) || 0,
        DO: parseFloat(dilo.DO) || 0
    }));
    
    // Refresh all charts to show comparison
    updateWorkView();
    updateVaNvaView();
    updateProcessView();
    
    // Switch to Work Category tab
    showTab('work');
    
    alert(`${importedDilos.length} DILO(s) for "${clientName}" loaded for comparison. Charts now show imported data vs benchmarks.`);
}

// Append imported data to database (benchmarks)
async function appendImportedToBenchmarks() {
    if (importedDilos.length === 0) {
        alert('No data to append. Please import files first.');
        return;
    }
    
    if (!confirm(`Are you sure you want to append ${importedDilos.length} DILO(s) to the benchmark database? This will be saved permanently to the D1 database.`)) {
        return;
    }
    
    // Convert imported DILOs to benchmark format
    const newBenchmarks = importedDilos.map(dilo => ({
        TYPE: dilo.TYPE,
        FILE: dilo.FILE,
        REGION: dilo.REGION,
        COUNTRY: dilo.COUNTRY,
        DATE: dilo.DATE,
        STREAM: dilo.STREAM,
        'INDUSTRY 1': dilo['INDUSTRY 1'],
        'INDUSTRY 2': dilo['INDUSTRY 2'] || '',
        PATH: dilo.PATH || '',
        VA: parseFloat(dilo.VA) || 0,
        BVA: parseFloat(dilo.BVA) || 0,
        NVA: parseFloat(dilo.NVA) || 0,
        AS: parseFloat(dilo.AS) || 0,
        PS: parseFloat(dilo.PS) || 0,
        TR: parseFloat(dilo.TR) || 0,
        AD: parseFloat(dilo.AD) || 0,
        MW: parseFloat(dilo.MW) || 0,
        TL: parseFloat(dilo.TL) || 0,
        AV: parseFloat(dilo.AV) || 0,
        BR: parseFloat(dilo.BR) || 0,
        PR: parseFloat(dilo.PR) || 0,
        RO: parseFloat(dilo.RO) || 0,
        DO: parseFloat(dilo.DO) || 0,
        WORK: parseFloat(dilo.WORK) || 0,
        STUDY: parseFloat(dilo.STUDY) || 0,
        SK: parseFloat(dilo.SK) || 0,
        MK: parseFloat(dilo.MK) || 0,
        CO: parseFloat(dilo.CO) || 0
    }));
    
    try {
        // Save to D1 database
        console.log(`💾 Saving ${newBenchmarks.length} benchmarks to D1 database...`);
        const response = await fetch('/api/benchmarks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ benchmarks: newBenchmarks })
        });
        
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.message || 'Failed to save benchmarks');
        }
        
        console.log('✅ Benchmarks saved to database successfully');
        
        // Reload benchmarks from database
        await loadBenchmarksFromDatabase();
        
        // Clear imported data
        importedDilos = [];
        document.getElementById('importResultsSection').classList.add('hidden');
        document.getElementById('aiImportFile').value = '';
        
        alert(`Successfully saved ${newBenchmarks.length} DILO(s) to the database! Total observations: ${benchmarkData.length}`);
        
    } catch (error) {
        console.error('❌ Error saving benchmarks:', error);
        alert(`Error saving to database: ${error.message}\n\nData has been added to memory but NOT saved permanently.`);
        
        // Fallback: add to memory only
        benchmarkData = benchmarkData.concat(newBenchmarks);
        populateFilters();
        updateWorkView();
        updateVaNvaView();
        updateProcessView();
    }
}

// Clear imported data
function clearImportedData() {
    if (importedDilos.length === 0) {
        return;
    }
    
    if (confirm('Are you sure you want to clear all imported data?')) {
        importedDilos = [];
        document.getElementById('importResultsSection').classList.add('hidden');
        document.getElementById('aiImportFile').value = '';
        alert('Imported data cleared.');
    }
}

// Advanced Charts - Spider Chart and Heatmaps
function updateAdvancedCharts() {
    renderSpiderChart();
    renderCountryHeatmap();
    renderIndustryHeatmap();
}

function renderSpiderChart() {
    const filtered = filterData(benchmarkData).filter(row => row.TYPE !== 'Process');
    
    // Determine study type from filters
    const studyType = currentFilters.type.includes('Sales') ? 'Sales' : 'Supervision';
    const config = getWorkCategoryConfig(studyType);
    const columns = config.columns;
    const labels = config.labels;
    
    // Calculate benchmark averages
    const benchAvg = calculateAverages(filtered, columns);
    
    // Benchmark trace
    const benchmarkTrace = {
        type: 'scatterpolar',
        r: columns.map(col => benchAvg[col] || 0),
        theta: columns.map(col => labels[col] || col),
        fill: 'toself',
        name: 'Benchmark Average',
        line: { color: '#3b82f6' },
        fillcolor: 'rgba(59, 130, 246, 0.2)'
    };
    
    const traces = [benchmarkTrace];
    
    // Add client data if available
    if (clientData && clientData.length > 0) {
        const clientFiltered = filterData(clientData).filter(row => !row.TYPE || row.TYPE !== 'Process');
        const clientAvg = calculateAverages(clientFiltered, columns);
        
        const clientTrace = {
            type: 'scatterpolar',
            r: columns.map(col => clientAvg[col] || 0),
            theta: columns.map(col => labels[col] || col),
            fill: 'toself',
            name: clientName,
            line: { color: '#ef4444' },
            fillcolor: 'rgba(239, 68, 68, 0.2)'
        };
        
        traces.push(clientTrace);
    }
    
    const layout = {
        title: 'Work Category Comparison - Spider Chart',
        polar: {
            radialaxis: {
                visible: true,
                range: [0, Math.max(...traces.flatMap(t => t.r)) * 1.2]
            }
        },
        showlegend: true,
        legend: { x: 0.8, y: 1 }
    };
    
    Plotly.newPlot('spiderChartContainer', traces, layout, { responsive: true });
}

function renderCountryHeatmap() {
    const filtered = filterData(benchmarkData);
    
    // Count DILOs by country
    const countryCounts = {};
    filtered.forEach(row => {
        const country = row.COUNTRY || 'Unknown';
        countryCounts[country] = (countryCounts[country] || 0) + 1;
    });
    
    // Sort by count
    const sortedCountries = Object.entries(countryCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20); // Top 20 countries
    
    const trace = {
        type: 'bar',
        x: sortedCountries.map(c => c[0]),
        y: sortedCountries.map(c => c[1]),
        marker: {
            color: sortedCountries.map(c => c[1]),
            colorscale: 'Blues',
            showscale: true,
            colorbar: {
                title: 'DILO Count'
            }
        },
        text: sortedCountries.map(c => c[1]),
        textposition: 'outside'
    };
    
    const layout = {
        title: 'DILO Distribution by Country (Top 20)',
        xaxis: { title: 'Country', tickangle: -45 },
        yaxis: { title: 'Number of DILOs' },
        height: 500,
        margin: { b: 120 }
    };
    
    Plotly.newPlot('countryHeatmapContainer', [trace], layout, { responsive: true });
}

function renderIndustryHeatmap() {
    const filtered = filterData(benchmarkData);
    
    // Count DILOs by industry
    const industryCounts = {};
    filtered.forEach(row => {
        const industry = row['INDUSTRY 1'] || 'Unknown';
        industryCounts[industry] = (industryCounts[industry] || 0) + 1;
    });
    
    // Sort by count
    const sortedIndustries = Object.entries(industryCounts)
        .sort((a, b) => b[1] - a[1]);
    
    const trace = {
        type: 'bar',
        x: sortedIndustries.map(i => i[0]),
        y: sortedIndustries.map(i => i[1]),
        marker: {
            color: sortedIndustries.map(i => i[1]),
            colorscale: 'Greens',
            showscale: true,
            colorbar: {
                title: 'DILO Count'
            }
        },
        text: sortedIndustries.map(i => i[1]),
        textposition: 'outside'
    };
    
    const layout = {
        title: 'DILO Distribution by Industry',
        xaxis: { title: 'Industry', tickangle: -45 },
        yaxis: { title: 'Number of DILOs' },
        height: 500,
        margin: { b: 150 }
    };
    
    Plotly.newPlot('industryHeatmapContainer', [trace], layout, { responsive: true });
}

// ==========================================
// USER MANAGEMENT FUNCTIONS
// ==========================================

// Load all users (admin only)
async function loadUsers() {
    console.log('loadUsers() called');
    try {
        console.log('Fetching /api/admin/users...');
        const response = await fetch('/api/admin/users');
        console.log('Response status:', response.status);
        const data = await response.json();
        console.log('Response data:', data);
        
        if (!response.ok) {
            if (response.status === 403) {
                alert('Access denied. Admin privileges required.');
                return;
            }
            throw new Error(data.message || 'Failed to load users');
        }
        
        console.log('Calling displayUsers with', data.users?.length, 'users');
        displayUsers(data.users || []);
    } catch (error) {
        console.error('Load users error:', error);
        document.getElementById('usersLoadingMessage').innerHTML = 
            `<i class="fas fa-exclamation-triangle text-red-500 mr-2"></i>Error loading users: ${error.message}`;
    }
}

// Display users in table
function displayUsers(users) {
    console.log('displayUsers() called with', users.length, 'users');
    const tbody = document.getElementById('usersTableBody');
    const loading = document.getElementById('usersLoadingMessage');
    const empty = document.getElementById('usersEmptyMessage');
    
    console.log('Table elements found:', {tbody: !!tbody, loading: !!loading, empty: !!empty});
    loading.classList.add('hidden');
    
    if (users.length === 0) {
        tbody.innerHTML = '';
        empty.classList.remove('hidden');
        return;
    }
    
    empty.classList.add('hidden');
    
    tbody.innerHTML = users.map(user => {
        const statusClass = user.isActive ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50';
        const statusIcon = user.isActive ? 'fa-check-circle' : 'fa-ban';
        const createdDate = new Date(user.createdAt).toLocaleDateString();
        
        return `
            <tr class="hover:bg-gray-50">
                <td class="p-3 text-sm">${user.id}</td>
                <td class="p-3 text-sm font-medium">${user.username}</td>
                <td class="p-3 text-sm">${user.fullName}</td>
                <td class="p-3 text-sm">
                    <span class="px-2 py-1 rounded text-xs bg-blue-100 text-blue-800">${user.role}</span>
                </td>
                <td class="p-3 text-sm">
                    <span class="px-2 py-1 rounded text-xs ${statusClass}">
                        <i class="fas ${statusIcon} mr-1"></i>
                        ${user.isActive ? 'Active' : 'Blocked'}
                    </span>
                </td>
                <td class="p-3 text-sm text-gray-600">${createdDate}</td>
                <td class="p-3 text-sm">
                    <div class="flex gap-2">
                        <button onclick="toggleUserStatus(${user.id}, ${user.isActive})" 
                                class="px-3 py-1 rounded text-xs ${user.isActive ? 'bg-orange-600 hover:bg-orange-700' : 'bg-green-600 hover:bg-green-700'} text-white"
                                title="${user.isActive ? 'Block User' : 'Unblock User'}">
                            <i class="fas ${user.isActive ? 'fa-ban' : 'fa-check'}"></i>
                        </button>
                        <button onclick="changePassword(${user.id}, '${user.username}')" 
                                class="px-3 py-1 rounded text-xs bg-blue-600 hover:bg-blue-700 text-white"
                                title="Change Password">
                            <i class="fas fa-key"></i>
                        </button>
                        <button onclick="deleteUser(${user.id}, '${user.username}')" 
                                class="px-3 py-1 rounded text-xs bg-red-600 hover:bg-red-700 text-white"
                                title="Delete User">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Create new user
async function createUser() {
    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value;
    const fullName = document.getElementById('newFullName').value.trim();
    const role = document.getElementById('newRole').value;
    
    // Validate inputs
    if (!username) {
        alert('Username is required');
        return;
    }
    
    if (!password || password.length < 6) {
        alert('Password must be at least 6 characters');
        return;
    }
    
    if (!fullName) {
        alert('Full name is required');
        return;
    }
    
    try {
        const response = await fetch('/api/admin/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, role, fullName })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Failed to create user');
        }
        
        alert('✅ User created successfully!');
        
        // Clear form
        document.getElementById('newUsername').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('newFullName').value = '';
        document.getElementById('newRole').value = 'Consultant';
        
        // Reload users
        loadUsers();
    } catch (error) {
        alert('Error creating user: ' + error.message);
    }
}

// Toggle user status (block/unblock)
async function toggleUserStatus(userId, currentStatus) {
    const action = currentStatus ? 'block' : 'unblock';
    
    if (!confirm(`Are you sure you want to ${action} this user?`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/users/${userId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isActive: !currentStatus })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || `Failed to ${action} user`);
        }
        
        alert(`✅ User ${action}ed successfully!`);
        loadUsers();
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// Change user password
async function changePassword(userId, username) {
    const password = prompt(`Enter new password for "${username}" (min 6 characters):`);
    
    if (!password) {
        return; // User cancelled
    }
    
    if (password.length < 6) {
        alert('Password must be at least 6 characters');
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/users/${userId}/password`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Failed to change password');
        }
        
        alert('✅ Password updated successfully!');
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// Delete user
async function deleteUser(userId, username) {
    if (!confirm(`⚠️ Are you sure you want to permanently delete user "${username}"?\n\nThis action cannot be undone!`)) {
        return;
    }
    
    // Double confirmation for safety
    if (!confirm(`Type "DELETE" to confirm deletion of user "${username}"`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Failed to delete user');
        }
        
        alert('✅ User deleted successfully!');
        loadUsers();
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// Show admin tab only for administrators
function checkAdminAccess() {
    // This will be called when the page loads
    // The backend will control actual access, this just hides/shows the tab
    // Note: Admin access is enforced on the backend
}
