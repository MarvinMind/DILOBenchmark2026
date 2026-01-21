// Main application page with authentication
export function renderAppPage(username: string, role: string) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>DILO Benchmarking Platform</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2.2.0/dist/chartjs-plugin-datalabels.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/plotly.js-dist@2.26.0/plotly.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        * { font-family: 'Inter', sans-serif; }
        body { margin: 0; padding: 0; }
        
        /* Top Navigation */
        .top-nav {
            background: linear-gradient(135deg, #001C44 0%, #0011AB 50%, #0027FF 100%);
            color: white;
            padding: 12px 32px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
            height: 72px;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            z-index: 1000;
        }
        .logo-container {
            display: flex;
            align-items: center;
            gap: 16px;
        }
        .logo-img {
            height: 40px;
            width: auto;
        }
        .top-nav-title {
            font-size: 24px;
            font-weight: 700;
        }
        .user-info {
            display: flex;
            align-items: center;
            gap: 16px;
        }
        .user-name {
            font-weight: 500;
            font-size: 14px;
        }
        .user-role {
            font-size: 12px;
            opacity: 0.8;
        }
        .logout-btn {
            background: rgba(255,255,255,0.15);
            padding: 8px 16px;
            border-radius: 6px;
            font-size: 14px;
            cursor: pointer;
            transition: all 0.2s;
            border: 1px solid rgba(255,255,255,0.3);
            color: white;
            text-decoration: none;
        }
        .logout-btn:hover {
            background: rgba(255,255,255,0.25);
        }
        
        /* Existing styles */
        .tab-content { display: none; }
        .tab-content.active { display: block; }
        .sidebar {
            position: fixed;
            left: 0;
            top: 72px;
            bottom: 0;
            width: 320px;
            background: #f8f9fa;
            padding: 20px;
            overflow-y: auto;
            border-right: 1px solid #ddd;
            transition: transform 0.3s ease;
        }
        .sidebar.collapsed {
            transform: translateX(-320px);
        }
        .sidebar-toggle {
            position: fixed;
            left: 320px;
            top: 80px;
            z-index: 1001;
            background: #3b82f6;
            color: white;
            border: none;
            border-radius: 0 8px 8px 0;
            padding: 12px 8px;
            cursor: pointer;
            box-shadow: 2px 2px 8px rgba(0,0,0,0.2);
            transition: left 0.3s ease;
        }
        .sidebar-toggle:hover {
            background: #2563eb;
        }
        .sidebar-toggle.collapsed {
            left: 0;
        }
        .filter-checkbox-container {
            max-height: 150px;
            overflow-y: auto;
            border: 1px solid #ddd;
            border-radius: 4px;
            padding: 8px;
            background: white;
        }
        .filter-checkbox-item {
            display: flex;
            align-items: center;
            padding: 4px 0;
            font-size: 13px;
        }
        .filter-checkbox-item input[type="checkbox"] {
            margin-right: 8px;
            cursor: pointer;
        }
        .filter-checkbox-item label {
            cursor: pointer;
            flex: 1;
        }
        .main-content {
            margin-left: 340px;
            margin-top: 72px;
            padding: 20px;
            transition: margin-left 0.3s ease;
        }
        .main-content.expanded {
            margin-left: 20px;
        }
        .stacked-bar-container { height: 180px; margin-bottom: 30px; position: relative; }
        .stacked-bar-container canvas { width: 100% !important; height: 100% !important; }
        .pie-chart-container { height: 350px; margin-bottom: 30px; position: relative; display: flex; justify-content: center; align-items: center; }
        .pie-chart-container canvas { max-width: 350px; max-height: 350px; width: 100% !important; height: 100% !important; }
        .chart-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 30px; margin-bottom: 40px; }
        .chart-card { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .chart-title { font-size: 16px; font-weight: 600; margin-bottom: 15px; text-align: center; color: #374151; }
        .form-section { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 20px; }
    </style>
</head>
<body class="bg-gray-50">
    <!-- Top Navigation -->
    <div class="top-nav">
        <div class="logo-container">
            <img src="/static/ycp-renoir-logo.png" alt="YCP Renoir" class="logo-img">
            <div class="top-nav-title">DILO Benchmarking</div>
        </div>
        <div class="user-info">
            <div>
                <div class="user-name">${username}</div>
                <div class="user-role">${role}</div>
            </div>
            ${role === 'Administrator' ? '<button onclick="openUserManagement()" class="logout-btn" style="margin-right: 8px;"><i class="fas fa-user-plus mr-2"></i>Create User</button>' : ''}
            <button onclick="handleLogout()" class="logout-btn">
                <i class="fas fa-sign-out-alt mr-2"></i>Logout
            </button>
        </div>
    </div>

    <!-- Sidebar -->
    <div class="sidebar">
        <h2 class="text-xl font-bold mb-6">Filters</h2>
        
        <div class="mb-6">
            <div class="mb-3">
                <label class="block text-sm font-medium mb-2">Study Type</label>
                <div id="filterType" class="filter-checkbox-container">
                    <!-- Populated dynamically -->
                </div>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-2">Region</label>
                <div id="filterRegion" class="filter-checkbox-container">
                    <!-- Populated dynamically -->
                </div>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-2">Country</label>
                <div id="filterCountry" class="filter-checkbox-container">
                    <!-- Populated dynamically -->
                </div>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-2">Industry</label>
                <div id="filterIndustry" class="filter-checkbox-container">
                    <!-- Populated dynamically -->
                </div>
            </div>
            
            <div class="mb-3">
                <label class="block text-sm font-medium mb-2">Workstream</label>
                <div id="filterWorkstream" class="filter-checkbox-container">
                    <!-- Populated dynamically -->
                </div>
            </div>
            
            <button onclick="applyFilters()" class="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700 mb-4">
                <i class="fas fa-filter mr-2"></i>Apply Filters
            </button>
        </div>
        
        <hr class="my-6">
        
        <!-- Client Search Section -->
        <div class="mb-6">
            <h3 class="font-semibold mb-3">Search Clients</h3>
            <p class="text-xs text-gray-600 mb-2">Search for specific clients in the benchmark database by name</p>
            <p class="text-xs text-blue-600 mb-3">
                <i class="fas fa-info-circle mr-1"></i>
                Tip: Use comma or semicolon to search multiple clients (e.g., "Company A, Company B")
            </p>
            
            <div class="mb-3">
                <input 
                    type="text" 
                    id="clientSearchInput" 
                    placeholder="Enter client name(s), e.g., Company A, Company B" 
                    class="w-full p-2 border rounded text-sm"
                    onkeyup="searchClients()"
                />
            </div>
            
            <div id="clientSearchResults" class="hidden mb-3">
                <div class="text-xs text-gray-600 mb-2" id="searchResultsCount"></div>
                <div id="clientSearchList" class="filter-checkbox-container" style="max-height: 200px;">
                    <!-- Populated dynamically -->
                </div>
            </div>
            
            <div class="flex gap-2">
                <button onclick="loadSelectedClients()" class="flex-1 bg-green-600 text-white p-2 rounded hover:bg-green-700 text-sm">
                    <i class="fas fa-check mr-1"></i>Load Selected
                </button>
                <button onclick="clearClientSearch()" class="flex-1 bg-gray-500 text-white p-2 rounded hover:bg-gray-600 text-sm">
                    <i class="fas fa-times mr-1"></i>Clear
                </button>
            </div>
        </div>
        
        <hr class="my-6">
        
        <!-- Admin Tools Section -->
        <div class="mb-6">
            <h3 class="font-semibold mb-3">Admin Tools</h3>
            <p class="text-xs text-gray-600 mb-3">Backup and restore your benchmark database</p>
            
            <button onclick="downloadBenchmarkData()" class="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700 text-sm mb-2">
                <i class="fas fa-download mr-2"></i>Download Benchmark Data (CSV)
            </button>
            <p class="text-xs text-gray-500 mb-3">Save all benchmark data to CSV file for backup</p>
            
            <div class="mb-3">
                <input type="file" id="uploadBenchmarkFile" accept=".csv" class="hidden" onchange="uploadBenchmarkData(event)">
                <button onclick="document.getElementById('uploadBenchmarkFile').click()" class="w-full bg-green-600 text-white p-2 rounded hover:bg-green-700 text-sm">
                    <i class="fas fa-upload mr-2"></i>Upload Benchmark Data (CSV)
                </button>
                <p class="text-xs text-gray-500 mt-1">Restore benchmark data from CSV backup</p>
            </div>
            
            <hr class="my-3">
            
            <button onclick="exportBenchmarksForMobile()" class="w-full bg-purple-600 text-white p-2 rounded hover:bg-purple-700 text-sm">
                <i class="fas fa-mobile-alt mr-2"></i>Export Mobile Benchmarks
            </button>
            <p class="text-xs text-gray-500 mt-2">Downloads dilo_benchmarks.dart file for iOS/Android app</p>
        </div>
    </div>

    <!-- Sidebar Toggle Button -->
    <button id="sidebarToggle" class="sidebar-toggle" onclick="toggleSidebar()" title="Toggle Filters">
        <i class="fas fa-chevron-left"></i>
    </button>

    <div class="main-content" id="mainContent">
        <h1 class="text-3xl font-bold mb-6">DILO Benchmark Analysis</h1>
        
        <div class="mb-4 border-b">
            <nav class="flex space-x-4">
                <button onclick="showTab('work')" class="tab-btn px-4 py-2 font-medium border-b-2 border-blue-600" data-tab="work">
                    Work Category Analysis
                </button>
                <button onclick="showTab('vaNva')" class="tab-btn px-4 py-2 font-medium border-b-2 border-transparent hover:border-gray-300" data-tab="vaNva">
                    Value Added Analysis (VA/BVA/NVA)
                </button>
                <button onclick="showTab('process')" class="tab-btn px-4 py-2 font-medium border-b-2 border-transparent hover:border-gray-300" data-tab="process">
                    Process Studies
                </button>
                <button onclick="showTab('advanced')" class="tab-btn px-4 py-2 font-medium border-b-2 border-transparent hover:border-gray-300" data-tab="advanced">
                    <i class="fas fa-chart-line mr-2"></i>Advanced Charts
                </button>
                <button onclick="showTab('entry')" class="tab-btn px-4 py-2 font-medium border-b-2 border-transparent hover:border-gray-300" data-tab="entry">
                    <i class="fas fa-keyboard mr-2"></i>Data Entry
                </button>
                <button onclick="showTab('import')" class="tab-btn px-4 py-2 font-medium border-b-2 border-transparent hover:border-gray-300" data-tab="import">
                    <i class="fas fa-file-import mr-2"></i>AI Import
                </button>
                <button onclick="showTab('admin')" class="tab-btn px-4 py-2 font-medium border-b-2 border-transparent hover:border-gray-300" data-tab="admin" id="adminTabBtn" style="display: none;">
                    <i class="fas fa-users-cog mr-2"></i>Admin Panel
                </button>
            </nav>
        </div>
        
        <!-- Work Category Tab -->
        <div id="workTab" class="tab-content active">
            <div class="mb-4">
                <label class="block text-sm font-medium mb-1">Work View</label>
                <select id="workView" onchange="updateWorkView()" class="p-2 border rounded">
                    <option value="horizontal">Horizontal Box Graph</option>
                    <option value="pie">Pie Chart</option>
                    <option value="box">Box and Whisker Plot</option>
                </select>
            </div>
            
            <div id="workCharts">
                <h3 class="text-xl font-semibold mb-6">Work Category Distribution</h3>
                <p class="text-sm text-gray-600 dark:text-gray-400 mb-6">Amalgamated Analysis Observations over 13 years for All Industries and Workstreams (Averaged)</p>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Benchmark</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title" id="workClientTitle">Test File</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workClientChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Best Practice for All Industries & Workstreams (Averaged)</h4>
                    <div class="stacked-bar-container">
                        <canvas id="workBestPracticeChart"></canvas>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- VA vs NVA Tab -->
        <div id="vaNvaTab" class="tab-content">
            <div class="mb-4">
                <label class="block text-sm font-medium mb-1">Value Added View</label>
                <select id="vaNvaView" onchange="updateVaNvaView()" class="p-2 border rounded">
                    <option value="horizontal">Horizontal Box Graph</option>
                    <option value="pie">Pie Chart</option>
                    <option value="box">Box and Whisker Plot</option>
                </select>
            </div>
            
            <div id="vaNvaCharts">
                <h3 class="text-xl font-semibold mb-6">VA vs NVA Distribution</h3>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Benchmark</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title" id="vaNvaClientTitle">Test File</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaClientChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Best Practice</h4>
                    <div class="stacked-bar-container">
                        <canvas id="vaNvaBestPracticeChart"></canvas>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Process Studies Tab -->
        <div id="processTab" class="tab-content">
            <div class="mb-4">
                <label class="block text-sm font-medium mb-1">Process View</label>
                <select id="processView" onchange="updateProcessView()" class="p-2 border rounded">
                    <option value="horizontal">Horizontal Box Graph</option>
                    <option value="pie">Pie Chart</option>
                    <option value="box">Box and Whisker Plot</option>
                </select>
            </div>
            
            <div id="processCharts">
                <h3 class="text-xl font-semibold mb-6">Process Study Distribution</h3>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Benchmark</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processBenchmarkChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title" id="processClientTitle">Test File</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processClientChart"></canvas>
                    </div>
                </div>
                
                <div class="chart-card mb-6">
                    <h4 class="chart-title">Best Practice</h4>
                    <div class="stacked-bar-container">
                        <canvas id="processBestPracticeChart"></canvas>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Advanced Charts Tab -->
        <div id="advancedTab" class="tab-content">
            <h3 class="text-2xl font-semibold mb-6">Advanced Visualizations</h3>
            
            <!-- Spider/Radar Chart -->
            <div class="form-section mb-6">
                <h4 class="text-xl font-semibold mb-4">Spider Chart - Multi-Metric Comparison</h4>
                <p class="text-sm text-gray-600 mb-4">Compare multiple work categories simultaneously in a radial format</p>
                <div id="spiderChartContainer" style="height: 500px;"></div>
            </div>
            
            <!-- Country Heatmap -->
            <div class="form-section mb-6">
                <h4 class="text-xl font-semibold mb-4">Heatmap - DILO Concentration by Country</h4>
                <p class="text-sm text-gray-600 mb-4">Shows the number of DILO studies conducted in each country</p>
                <div id="countryHeatmapContainer" style="height: 500px;"></div>
            </div>
            
            <!-- Industry Heatmap -->
            <div class="form-section mb-6">
                <h4 class="text-xl font-semibold mb-4">Heatmap - DILO Concentration by Industry</h4>
                <p class="text-sm text-gray-600 mb-4">Shows the number of DILO studies conducted in each industry</p>
                <div id="industryHeatmapContainer" style="height: 500px;"></div>
            </div>
        </div>
        
        <!-- Data Entry Tab -->
        <div id="entryTab" class="tab-content">
            <h3 class="text-2xl font-semibold mb-4">Spreadsheet Data Entry</h3>
            <p class="text-gray-600 dark:text-gray-400 mb-4">Enter multiple client observations in spreadsheet format. Data is held pending until you click "Compare to Benchmarks" or "Save to Database".</p>
            
            <div class="mb-4 flex gap-3">
                <button onclick="addNewRow()" class="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
                    <i class="fas fa-plus mr-2"></i>Add Row
                </button>
                <button onclick="compareClientData()" class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                    <i class="fas fa-chart-bar mr-2"></i>Compare to Benchmarks
                </button>
                <button onclick="clearAllRows()" class="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                    <i class="fas fa-trash mr-2"></i>Clear All
                </button>
                <button onclick="addToBenchmarks()" class="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700">
                    <i class="fas fa-database mr-2"></i>Save to Database
                </button>
            </div>
            
            <div class="bg-white dark:bg-gray-800 rounded-lg shadow overflow-x-auto">
                <table id="dataEntryTable" class="w-full text-sm">
                    <thead class="bg-gray-100 dark:bg-gray-700 sticky top-0">
                        <tr>
                            <th class="p-2 border">#</th>
                            <th class="p-2 border">TYPE</th>
                            <th class="p-2 border">FILE</th>
                            <th class="p-2 border">REGION</th>
                            <th class="p-2 border">COUNTRY</th>
                            <th class="p-2 border">DATE</th>
                            <th class="p-2 border">STREAM</th>
                            <th class="p-2 border">INDUSTRY 1</th>
                            <th class="p-2 border">INDUSTRY 2</th>
                            <th class="p-2 border">PATH</th>
                            <th class="p-2 border">VA</th>
                            <th class="p-2 border">NVA</th>
                            <th class="p-2 border">AS</th>
                            <th class="p-2 border">PS</th>
                            <th class="p-2 border">TR</th>
                            <th class="p-2 border">AD</th>
                            <th class="p-2 border">MW</th>
                            <th class="p-2 border">TL</th>
                            <th class="p-2 border">AV</th>
                            <th class="p-2 border">BR</th>
                            <th class="p-2 border">PR</th>
                            <th class="p-2 border">RO</th>
                            <th class="p-2 border">DO</th>
                            <th class="p-2 border">WORK</th>
                            <th class="p-2 border">STUDY</th>
                            <th class="p-2 border">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="dataEntryTableBody">
                        <!-- Rows added dynamically -->
                    </tbody>
                </table>
            </div>
            
            <div id="pendingDataInfo" class="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/30 rounded hidden">
                <p class="text-yellow-800 dark:text-yellow-100">
                    <i class="fas fa-exclamation-triangle mr-2"></i>
                    <span id="pendingDataText">0 observations pending. Use "Compare to Benchmarks" to view, or "Save to Database" to permanently add.</span>
                </p>
            </div>
        </div>
        
        <!-- AI Import Tab -->
        <div id="importTab" class="tab-content">
            <h3 class="text-2xl font-semibold mb-4">AI-Powered DILO Import</h3>
            <p class="text-gray-600 dark:text-gray-400 mb-4">
                Upload Excel DILO files to automatically extract all data and use AI to suggest Region, Country, Industry, and Workstream. Review and edit suggestions before importing.
            </p>
            
            <div class="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
                <div class="flex">
                    <div class="flex-shrink-0">
                        <i class="fas fa-exclamation-triangle text-yellow-400"></i>
                    </div>
                    <div class="ml-3">
                        <p class="text-sm text-yellow-700">
                            <strong>How AI Import Works:</strong>
                        </p>
                        <ul class="text-sm text-yellow-700 list-disc ml-4 mt-2 space-y-1">
                            <li><strong>With OpenAI API:</strong> Automatically suggests Region, Country, Industry, and Workstream</li>
                            <li><strong>Without OpenAI API:</strong> You manually select from smart dropdowns (use "Apply to All" to fill all DILOs at once)</li>
                            <li><strong>To enable AI:</strong> Configure OpenAI API key in GenSpark's API Keys tab → Inject → Redeploy</li>
                        </ul>
                        <p class="text-sm text-yellow-700 mt-2">
                            💡 <strong>Tip:</strong> Smart dropdowns remember your choices - enter once, click "Apply to All" to fill the entire batch!
                        </p>
                    </div>
                </div>
            </div>
            
            <div class="form-section">
                <div class="mb-4">
                    <label class="block text-sm font-medium mb-2">Upload DILO Excel File(s)</label>
                    <input type="file" id="aiImportFile" accept=".xlsx,.xls" multiple
                           class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 
                                  file:rounded file:border-0 file:text-sm file:font-semibold
                                  file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100">
                    <p class="mt-2 text-xs text-gray-500">
                        Select one or more DILO Excel files. AI will analyze and extract all data automatically.
                    </p>
                </div>
                
                <button onclick="processAIImport()" id="processImportBtn" class="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700">
                    <i class="fas fa-magic mr-2"></i>Process with AI
                </button>
            </div>
            
            <div id="importProgress" class="hidden mt-4">
                <div class="bg-blue-50 p-4 rounded-lg">
                    <div class="flex items-center">
                        <i class="fas fa-spinner fa-spin mr-3 text-blue-600"></i>
                        <div>
                            <p class="font-medium text-blue-900">Processing files...</p>
                            <p class="text-sm text-blue-700" id="progressText">Analyzing 0 of 0 files</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- AI Import Results Table -->
            <div id="importResultsSection" class="mt-6 hidden">
                <div class="mb-4 flex gap-3 flex-wrap">
                    <button onclick="copyFirstRowToAll()" class="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700">
                        <i class="fas fa-copy mr-2"></i>Copy First Row to All
                    </button>
                    <button onclick="compareImportedData()" class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                        <i class="fas fa-chart-bar mr-2"></i>Compare to Benchmarks
                    </button>
                    <button onclick="appendImportedToBenchmarks()" class="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
                        <i class="fas fa-database mr-2"></i>Append to Database
                    </button>
                    <button onclick="clearImportedData()" class="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                        <i class="fas fa-times mr-2"></i>Clear All
                    </button>
                </div>
                
                <div class="bg-white rounded-lg shadow overflow-x-auto">
                    <table id="importResultsTable" class="w-full text-sm">
                        <thead class="bg-gray-100 sticky top-0">
                            <tr>
                                <th class="p-2 border">#</th>
                                <th class="p-2 border">TYPE</th>
                                <th class="p-2 border">FILE</th>
                                <th class="p-2 border">REGION</th>
                                <th class="p-2 border">COUNTRY</th>
                                <th class="p-2 border">DATE</th>
                                <th class="p-2 border">STREAM</th>
                                <th class="p-2 border">INDUSTRY 1</th>
                                <th class="p-2 border">INDUSTRY 2</th>
                                <th class="p-2 border">PATH</th>
                                <th class="p-2 border">VA</th>
                                <th class="p-2 border">BVA</th>
                                <th class="p-2 border">NVA</th>
                                <th class="p-2 border">AS</th>
                                <th class="p-2 border">PS</th>
                                <th class="p-2 border">TR</th>
                                <th class="p-2 border">AD</th>
                                <th class="p-2 border">MW</th>
                                <th class="p-2 border">TL</th>
                                <th class="p-2 border">AV</th>
                                <th class="p-2 border">BR</th>
                                <th class="p-2 border">PR</th>
                                <th class="p-2 border">RO</th>
                                <th class="p-2 border">DO</th>
                                <th class="p-2 border">WORK</th>
                                <th class="p-2 border">STUDY</th>
                                <th class="p-2 border">AI Confidence</th>
                                <th class="p-2 border">Actions</th>
                            </tr>
                        </thead>
                        <tbody id="importResultsTableBody">
                            <!-- Rows added dynamically -->
                        </tbody>
                    </table>
                </div>
                
                <div id="importPendingInfo" class="mt-4 p-4 bg-yellow-50 rounded">
                    <p class="text-yellow-800">
                        <i class="fas fa-exclamation-triangle mr-2"></i>
                        <span id="importPendingText">0 DILO(s) imported. Review AI suggestions (highlighted in yellow) and edit as needed before appending to database.</span>
                    </p>
                </div>
            </div>
        </div>
        
        <!-- Admin Panel Tab -->
        <div id="adminContent" class="tab-content hidden">
            <div class="mb-6">
                <h2 class="text-2xl font-bold mb-2"><i class="fas fa-users-cog mr-2"></i>User Management</h2>
                <p class="text-gray-600">Manage system users, create new accounts, block/unblock users, and reset passwords.</p>
            </div>
            
            <!-- Create User Section -->
            <div class="bg-white rounded-lg shadow p-6 mb-6">
                <h3 class="text-lg font-semibold mb-4"><i class="fas fa-user-plus mr-2"></i>Create New User</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label class="block text-sm font-medium mb-1">Username *</label>
                        <input type="text" id="newUsername" placeholder="username" class="w-full p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-medium mb-1">Full Name *</label>
                        <input type="text" id="newFullName" placeholder="John Smith" class="w-full p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-medium mb-1">Password * (min 6 characters)</label>
                        <input type="password" id="newPassword" placeholder="******" class="w-full p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-medium mb-1">Role *</label>
                        <select id="newRole" class="w-full p-2 border rounded">
                            <option value="Administrator">Administrator</option>
                            <option value="Senior Consultant">Senior Consultant</option>
                            <option value="Consultant" selected>Consultant</option>
                        </select>
                    </div>
                </div>
                <button onclick="createUser()" class="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700">
                    <i class="fas fa-plus mr-2"></i>Create User
                </button>
            </div>
            
            <!-- Users Table -->
            <div class="bg-white rounded-lg shadow overflow-hidden">
                <div class="p-4 bg-gray-50 border-b">
                    <h3 class="text-lg font-semibold"><i class="fas fa-users mr-2"></i>Current Users</h3>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-100">
                            <tr>
                                <th class="p-3 text-left text-sm font-semibold">ID</th>
                                <th class="p-3 text-left text-sm font-semibold">Username</th>
                                <th class="p-3 text-left text-sm font-semibold">Full Name</th>
                                <th class="p-3 text-left text-sm font-semibold">Role</th>
                                <th class="p-3 text-left text-sm font-semibold">Status</th>
                                <th class="p-3 text-left text-sm font-semibold">Created</th>
                                <th class="p-3 text-left text-sm font-semibold">Actions</th>
                            </tr>
                        </thead>
                        <tbody id="usersTableBody" class="divide-y divide-gray-200">
                            <!-- Populated dynamically -->
                        </tbody>
                    </table>
                </div>
                <div id="usersLoadingMessage" class="p-8 text-center text-gray-500">
                    <i class="fas fa-spinner fa-spin mr-2"></i>Loading users...
                </div>
                <div id="usersEmptyMessage" class="p-8 text-center text-gray-500 hidden">
                    No users found.
                </div>
            </div>
        </div>
        
        <!-- AI Analysis Section -->
        <div class="mt-8 border-t pt-6">
            <details class="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
                <summary class="cursor-pointer font-semibold text-lg">
                    🤖 AI Driven Commentary
                </summary>
                <div class="mt-4">
                    <button onclick="generateAIAnalysis()" class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                        Analyze Current View
                    </button>
                    <div id="aiAnalysis" class="mt-4 prose dark:prose-invert"></div>
                </div>
            </details>
        </div>
        
        <!-- Copyright -->
        <div class="mt-8 border-t pt-4">
            <p class="text-sm text-gray-600 dark:text-gray-400">
                Renoir Benchmarking Platform<br>
                Copyright © 2025 Keith Symondson and the Renoir Group<br>
                This software and data is proprietary and confidential. For internal use only.
            </p>
        </div>
    </div>

    <!-- User Management Modal -->
    <div id="userManagementModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000] hidden">
        <div class="bg-white rounded-lg p-8 max-w-md w-full mx-4">
            <div class="flex justify-between items-center mb-6">
                <h3 class="text-2xl font-bold">Create New User</h3>
                <button onclick="closeUserManagement()" class="text-gray-500 hover:text-gray-700">
                    <i class="fas fa-times text-xl"></i>
                </button>
            </div>
            
            <form id="createUserForm" onsubmit="return createNewUser(event)">
                <div class="mb-4">
                    <label class="block text-sm font-medium mb-2">Username</label>
                    <input type="text" id="newUsername" required 
                           class="w-full p-3 border rounded"
                           placeholder="Enter username">
                </div>
                
                <div class="mb-4">
                    <label class="block text-sm font-medium mb-2">Full Name</label>
                    <input type="text" id="newFullName" required 
                           class="w-full p-3 border rounded"
                           placeholder="Enter full name">
                </div>
                
                <div class="mb-4">
                    <label class="block text-sm font-medium mb-2">Role</label>
                    <select id="newRole" required 
                            class="w-full p-3 border rounded">
                        <option value="Consultant">Consultant</option>
                        <option value="Senior Consultant">Senior Consultant</option>
                        <option value="Administrator">Administrator</option>
                    </select>
                </div>
                
                <div class="mb-6">
                    <label class="block text-sm font-medium mb-2">Password</label>
                    <input type="password" id="newPassword" required 
                           class="w-full p-3 border rounded"
                           placeholder="Enter password" minlength="6">
                    <p class="text-xs text-gray-500 mt-1">Minimum 6 characters</p>
                </div>
                
                <div class="flex gap-3">
                    <button type="submit" class="flex-1 bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700 font-medium">
                        <i class="fas fa-user-plus mr-2"></i>Create User
                    </button>
                    <button type="button" onclick="closeUserManagement()" 
                            class="flex-1 bg-gray-300 text-gray-800 px-6 py-3 rounded hover:bg-gray-400 font-medium">
                        Cancel
                    </button>
                </div>
            </form>
            
            <div id="userCreationMessage" class="mt-4 p-3 rounded hidden"></div>
        </div>
    </div>

    <script>
        // Make user role available to JavaScript
        window.currentUserRole = '${role}';
        window.currentUsername = '${username}';
    </script>
    <script src="/static/app.js"></script>
    <script>
        // Show admin tab only for administrators
        document.addEventListener('DOMContentLoaded', () => {
            if (window.currentUserRole === 'Administrator') {
                document.getElementById('adminTabBtn').style.display = 'block';
            }
        });
        
        // User Management Functions
        function openUserManagement() {
            document.getElementById('userManagementModal').classList.remove('hidden');
            document.getElementById('createUserForm').reset();
            document.getElementById('userCreationMessage').classList.add('hidden');
        }
        
        function closeUserManagement() {
            document.getElementById('userManagementModal').classList.add('hidden');
        }
        
        async function createNewUser(event) {
            event.preventDefault();
            
            const username = document.getElementById('newUsername').value;
            const fullName = document.getElementById('newFullName').value;
            const role = document.getElementById('newRole').value;
            const password = document.getElementById('newPassword').value;
            
            const messageDiv = document.getElementById('userCreationMessage');
            
            try {
                const response = await fetch('/api/users/create', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, fullName, role, password })
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    messageDiv.className = 'mt-4 p-3 rounded bg-green-100 text-green-800';
                    messageDiv.textContent = data.message || 'User created successfully!';
                    messageDiv.classList.remove('hidden');
                    
                    setTimeout(() => {
                        closeUserManagement();
                    }, 2000);
                } else {
                    messageDiv.className = 'mt-4 p-3 rounded bg-red-100 text-red-800';
                    messageDiv.textContent = data.message || 'Failed to create user';
                    messageDiv.classList.remove('hidden');
                }
            } catch (error) {
                console.error('Error creating user:', error);
                messageDiv.className = 'mt-4 p-3 rounded bg-red-100 text-red-800';
                messageDiv.textContent = 'An error occurred. Please try again.';
                messageDiv.classList.remove('hidden');
            }
            
            return false;
        }

        // Logout handler
        async function handleLogout() {
            if (!confirm('Are you sure you want to logout?')) {
                return;
            }

            try {
                const response = await fetch('/api/logout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                });

                if (response.ok) {
                    // Redirect to login page
                    window.location.href = '/login';
                } else {
                    alert('Logout failed. Please try again.');
                }
            } catch (error) {
                console.error('Logout error:', error);
                alert('Logout failed. Please try again.');
            }
        }
    </script>
</body>
</html>
  `;
}
