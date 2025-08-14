 // Color schemes
        
        const colors = {
            primary: ['#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#34495e', '#f1c40f', '#e67e22', '#95a5a6'],
            gradient: ['rgba(52, 152, 219, 0.8)', 'rgba(231, 76, 60, 0.8)', 'rgba(46, 204, 113, 0.8)', 'rgba(243, 156, 18, 0.8)', 'rgba(155, 89, 182, 0.8)']
        };
        

        // Chart instances
        let statusChart, priorityChart, assigneeChart, timelineChart, typeChart, matrixChart, trendsChart;

         // Charger les statuts dynamiquement depuis l'API
        async function loadStatusFilter() {
            try {
            const response = await fetch('/status_list');
            const statuses = await response.json();

            const statusFilter = document.getElementById('statusFilter');

            statuses.forEach(status => {
                const option = document.createElement('option');
                option.value = status;
                option.textContent = status;
                statusFilter.appendChild(option);
            });

            } catch (error) {
            console.error("Erreur lors du chargement des statuts :", error);
            }
        }

        

         // Charger les priorités dynamiquement
        async function loadPriorityFilter() {
            try {
            const response = await fetch('/priority_list');
            const priorities = await response.json();

            const priorityFilter = document.getElementById('priorityFilter');

            priorities.forEach(priority => {
                const option = document.createElement('option');
                option.value = priority;
                option.textContent = priority;
                priorityFilter.appendChild(option);
            });

            } catch (error) {
            console.error("Erreur lors du chargement des priorités :", error);
            }
        }

        // Charger dynamiquement la liste des types
        async function loadTypeFilter() {
            try {
                const response = await fetch('/type_list');
                const types = await response.json();

                const typeFilter = document.getElementById('typeFilter');

                types.forEach(type => {
                    const option = document.createElement('option');
                    option.value = type;
                    option.textContent = type;
                    typeFilter.appendChild(option);
                });

            } catch (error) {
                console.error("Erreur lors du chargement des types :", error);
            }
        }


        // Filtrer les tickets quand on change le statut ou la priorité
        document.getElementById('priorityFilter').addEventListener('change', filterTickets);
        document.getElementById('statusFilter').addEventListener('change', filterTickets);
        document.getElementById('typeFilter').addEventListener('change', filterTickets);

        async function filterTickets() {
            const status = document.getElementById('statusFilter').value;
            const priority = document.getElementById('priorityFilter').value;
            const type = document.getElementById('typeFilter').value;

            let url = '/tickets';
            const params = [];

            if (status) params.push(`status=${encodeURIComponent(status)}`);
            if (priority) params.push(`priority=${encodeURIComponent(priority)}`);
            if (type) params.push(`type=${encodeURIComponent(type)}`);

            if (params.length > 0) {
            url += `?${params.join('&')}`;
            }

            const response = await fetch(url);
            const tickets = await response.json();

            // Met ici ton code pour afficher les tickets dans le tableau ou dashboard
            console.log(tickets);
        }

        // Charger tous les filtres au chargement de la page
        window.onload = function() {
            loadStatusFilter();
            loadPriorityFilter();
            loadTypeFilter();
            filterTickets(); 
        };

        // Fetch Key to description
        
        let keyToDescription = {};
        let keyToSummary = {};

        async function loadKeysAndDescriptions() {
            try {
                const response = await fetch("/Key_description");
                const data = await response.json();

                const keyFilter = document.getElementById("keyFilter");
                keyFilter.innerHTML = '<option value="">All Keys</option>';

                data.forEach(item => {
                    const key = item.Key || "Unknown";
                    const description = item.Description || "No description available.";
                    const summary = item.Summary || "No summary available.";

                    keyToDescription[key] = description;
                    keyToSummary[key] = summary;

                    // Ajouter dans le select
                    const option = document.createElement("option");
                    option.value = key;
                    option.textContent = key;
                    keyFilter.appendChild(option);
                });
            } catch (error) {
                console.error("Error loading keys, descriptions and summary :", error);
            }
        }

        function updateDescriptionDisplay() {
            const selectedKey = document.getElementById("keyFilter").value;
            const descriptionContainer = document.getElementById("descriptionDisplay");
            const summaryContainer = document.getElementById("summaryDisplay");

            descriptionContainer.textContent =
                selectedKey && keyToDescription[selectedKey]
                    ? keyToDescription[selectedKey]
                    : "No description available.";

            summaryContainer.textContent =
                selectedKey && keyToSummary[selectedKey]
                    ? keyToSummary[selectedKey]
                    : "No summary available.";
        }

        window.addEventListener("DOMContentLoaded", async () => {
            await loadKeysAndDescriptions();
        });




        // Fetch data from API
        async function fetchData() {
            try {
                // KPIs
                const kpisResponse = await fetch('/kpis');
                const kpis = await kpisResponse.json();
                
                document.getElementById('totalTickets').textContent = kpis.total;
                document.getElementById('openTickets').textContent = kpis.opened;
                document.getElementById('criticalTickets').textContent = kpis.critical;
                document.getElementById('closedTickets').textContent = kpis.closed;

                
                // chart data
                const statusResponse = await fetch('/status_distribution');
                const statusData = await statusResponse.json();
                
                const priorityResponse = await fetch('/priority_levels');
                const priorityData = await priorityResponse.json();
                
                const trendsResponse = await fetch('/monthly_trends');
                const trendsData = await trendsResponse.json();
                
                const timelineResponse = await fetch('/tickets_over_time');
                const timelineData = await timelineResponse.json();
                
                const typeResponse = await fetch('/type_distribution');
                const typeData = await typeResponse.json();

                const matrixResponse = await fetch('/priority_status_matrix');
                const matrixData = await matrixResponse.json();

                const sampleDataResponse = await fetch('/sample_data');
                const sampleData = await sampleDataResponse.json();
                
                return {
                    status: statusData,
                    priority: priorityData,
                    
                    timeline: Object.fromEntries(timelineData),
                    type: typeData,
                    matrix: matrixData,
                    trends: trendsData,
                    sampleData: sampleData
                };

            } catch (error) {
                console.error('Error fetching data:', error);
                return null;
            }
        }


        const rowsPerPage = 5;
        let currentPage = 1;
        let tableData = [];
        let openedChatRow = null; // garde trace du chatbot ouvert

        function populateTable(data) {
            tableData = data?.sampleData || [];
            currentPage = 1;
            renderTable();
        }

        function renderTable() {
            const tableBody = document.getElementById('tableBody');
            tableBody.innerHTML = '';

            if (tableData.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No data available</td></tr>';
                document.getElementById('pagination').innerHTML = '';
                return;
            }

            const start = (currentPage - 1) * rowsPerPage;
            const end = start + rowsPerPage;
            const pageData = tableData.slice(start, end);

            pageData.forEach((item, index) => {
                const row = document.createElement('tr');

                row.innerHTML = `
                    <td>${item.Metadata?.Key || 'None'}</td>
                    <td class="clickable" data-row="${start + index}" data-field="Summary">${item.Summary || 'None'}</td>
                    <td class="clickable" data-row="${start + index}" data-field="Description">${item.Description || 'None'}</td>
                    <td>${item.Metadata?.Status || 'None'}</td>
                    <td>${item.Metadata?.Priority || 'None'}</td>
                    <td>${item.Metadata?.Type || 'None'}</td>
                    <td>${item.Metadata?.['Updated Date']?.substring(0, 10) || 'None'}</td>
                `;

                tableBody.appendChild(row);
            });

            // Ajout des listeners après affichage
            document.querySelectorAll('.clickable').forEach(cell => {
                cell.style.cursor = "pointer";
                cell.addEventListener('click', handleChatClick);
            });

            renderPagination();
        }

        function handleChatClick(e) {
            const rowIndex = e.target.dataset.row;
            const fieldName = e.target.dataset.field;
            const tableBody = document.getElementById('tableBody');

            // Supprime le chatbot précédent si ouvert
            if (openedChatRow !== null) {
                const oldRow = document.getElementById('chat-row');
                if (oldRow) oldRow.remove();
                if (openedChatRow == rowIndex) {
                    openedChatRow = null;
                    return;
                }
            }

            openedChatRow = rowIndex;

            // Crée une ligne chatbot juste après la ligne cliquée
            const chatRow = document.createElement('tr');
            chatRow.id = 'chat-row';
            chatRow.innerHTML = `
                <td colspan="7" style="background:#f9f9f9; padding:10px;">
                    <strong>Chatbot:</strong> You are discussing about <em>${fieldName}</em> :<br>
                    <input type="text" placeholder="Ask a question..." style="width:80%;">
                    <button onclick="alert('Sending to the chatbot...')">Send</button>
                </td>
            `;

            const clickedRow = e.target.parentNode;
            clickedRow.parentNode.insertBefore(chatRow, clickedRow.nextSibling);
        }





        function renderPagination() {
            const totalPages = Math.ceil(tableData.length / rowsPerPage);
            let html = '';

            if (totalPages > 1) {
                html += `<button onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>Previous</button>`;
                html += ` Page ${currentPage} / ${totalPages} `;
                html += `<button onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>Next</button>`;
            }

            document.getElementById('pagination').innerHTML = html;
        }

        function changePage(page) {
            const totalPages = Math.ceil(tableData.length / rowsPerPage);
            if (page >= 1 && page <= totalPages) {
                currentPage = page;
                renderTable();
            }
        }


        // Initialize charts with data
        function createChart(canvasId, type, labels, datasets, options = {}) {
            const ctx = document.getElementById(canvasId);
            if (!ctx) {
                console.error(`Canvas avec ID "${canvasId}" introuvable`);
                return null;
            }
            return new Chart(ctx, {
                type: type,
                data: {
                    labels: labels,
                    datasets: datasets
                },
                options: Object.assign({
                    responsive: true,
                    maintainAspectRatio: false
                }, options)
            });
        }

        async function initializeCharts() {
            const ticketData = await fetchData();
            if (!ticketData) {
                alert('Failed to load data. Please try again later.');
                return;
            }

            // Remplir le tableau
            populateTable(ticketData);


            // 1. Status Pie
            statusChart = createChart('statusChart', 'pie',
                Object.keys(ticketData.status),
                [{
                    data: Object.values(ticketData.status),
                    backgroundColor: colors.primary.slice(0, Object.keys(ticketData.status).length),
                    borderWidth: 3,
                    borderColor: '#fff'
                }],
                {
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { usePointStyle: true, font: { size: 11 } }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((context.parsed / total) * 100).toFixed(1);
                                    return `${context.label}: ${context.parsed} (${percentage}%)`;
                                }
                            }
                        }
                    }
                }
            );

            // 2. Priority Bar
            priorityChart = createChart('priorityChart', 'bar',
                Object.keys(ticketData.priority),
                [{
                    label: 'Number of Tickets',
                    data: Object.values(ticketData.priority),
                    backgroundColor: colors.gradient,
                    borderColor: colors.primary.slice(0, Object.keys(ticketData.priority).length),
                    borderWidth: 2,
                    borderRadius: 8
                }],
                {
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { beginAtZero: true, ticks: { font: { size: 11 } } },
                        x: { ticks: { font: { size: 11 } } }
                    }
                }
            );

            // 3. Trends Line
            trendsChart = createChart('trendsChart', 'line',
                Object.keys(ticketData.trends),
                [{
                    label: 'Tickets Created',
                    data: Object.values(ticketData.trends),
                    borderColor: '#9b59b6',
                    backgroundColor: 'rgba(155, 89, 182, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#9b59b6',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 6
                }],
                {
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { beginAtZero: true, ticks: { font: { size: 11 } } },
                        x: { ticks: { font: { size: 10 }, maxRotation: 45 } }
                    }
                }
            );

            // 4. Timeline Line
            const sortedTimeline = Object.keys(ticketData.timeline).sort();
            timelineChart = createChart('timelineChart', 'line',
                sortedTimeline,
                [{
                    label: 'Tickets Updated',
                    data: sortedTimeline.map(date => ticketData.timeline[date]),
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#e74c3c',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 6
                }],
                {
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { beginAtZero: true, ticks: { font: { size: 11 } } },
                        x: { ticks: { font: { size: 10 }, maxRotation: 45 } }
                    }
                }
            );

            // 5. Type Doughnut
            typeChart = createChart('typeChart', 'doughnut',
                Object.keys(ticketData.type),
                [{
                    data: Object.values(ticketData.type),
                    backgroundColor: ['#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#e67e22'],
                    borderWidth: 3,
                    borderColor: '#fff'
                }],
                {
                    cutout: '60%',
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { usePointStyle: true, font: { size: 11 } }
                        }
                    }
                }
            );

            // 6. Matrix Stacked Bar
            if (!ticketData.matrix || Object.keys(ticketData.matrix).length === 0) return;

            const statuses = Object.keys(ticketData.matrix[Object.keys(ticketData.matrix)[0]]);
            const datasets = Object.keys(ticketData.matrix).map((priority, idx) => ({
                label: priority,
                data: Object.values(ticketData.matrix[priority]),
                backgroundColor: colors.primary[idx],
                borderColor: '#fff',
                borderWidth: 1
            }));

            matrixChart = createChart('matrixChart', 'bar',
                statuses,
                datasets,
                {
                    scales: {
                        x: { stacked: true, ticks: { font: { size: 10 } } },
                        y: { stacked: true, beginAtZero: true, ticks: { font: { size: 11 } } }
                    },
                    plugins: {
                        legend: { position: 'top', labels: { font: { size: 11 } } }
                    }
                }
            );
        }


         // --- Rafraîchir le dashboard avec filtres ---
        async function refreshDashboard() {
            const btn = document.querySelector('.refresh-btn');
            if (btn) {
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
                btn.disabled = true;
            }

            try {
                // Récupération des valeurs de filtres
                const status = document.getElementById('statusFilter')?.value || "";
                const priority = document.getElementById('priorityFilter')?.value || "";
                const type = document.getElementById('typeFilter')?.value || "";

                // Charger les données avec filtres
                const ticketData = await fetchData({ status, priority, type });

                if (ticketData) {
                    // --- KPI ---
                    document.getElementById('totalTickets').textContent = ticketData.total ?? 0;
                    document.getElementById('openTickets').textContent = ticketData.opened ?? 0;
                    document.getElementById('criticalTickets').textContent = ticketData.critical ?? 0;
                    document.getElementById('closedTickets').textContent = ticketData.closed ?? 0;

                    // --- Charts ---
                    if (statusChart) {
                        statusChart.data.labels = Object.keys(ticketData.status || {});
                        statusChart.data.datasets[0].data = Object.values(ticketData.status || {});
                        statusChart.update();
                    }

                    if (priorityChart) {
                        priorityChart.data.labels = Object.keys(ticketData.priority || {});
                        priorityChart.data.datasets[0].data = Object.values(ticketData.priority || {});
                        priorityChart.update();
                    }

                    if (timelineChart) {
                        const sortedDates = Object.keys(ticketData.timeline || {}).sort();
                        timelineChart.data.labels = sortedDates;
                        timelineChart.data.datasets[0].data = sortedDates.map(date => ticketData.timeline[date]);
                        timelineChart.update();
                    }

                    if (typeChart) {
                        typeChart.data.labels = Object.keys(ticketData.type || {});
                        typeChart.data.datasets[0].data = Object.values(ticketData.type || {});
                        typeChart.update();
                    }

                    if (matrixChart && ticketData.matrix && Object.keys(ticketData.matrix).length > 0) {
                        const firstKey = Object.keys(ticketData.matrix)[0];
                        matrixChart.data.labels = Object.keys(ticketData.matrix[firstKey] || {});
                        matrixChart.data.datasets = Object.keys(ticketData.matrix).map((priority, idx) => ({
                            label: priority,
                            data: Object.values(ticketData.matrix[priority] || {}),
                            backgroundColor: colors.primary[idx],
                            borderColor: '#fff',
                            borderWidth: 1
                        }));
                        matrixChart.update();
                    }

                    if (trendsChart) {
                        trendsChart.data.labels = Object.keys(ticketData.trends || {});
                        trendsChart.data.datasets[0].data = Object.values(ticketData.trends || {});
                        trendsChart.update();
                    }

                    // --- Table ---
                    populateTable(ticketData);
                }
            } catch (error) {
                console.error('Error refreshing data:', error);
            } finally {
                if (btn) {
                    btn.innerHTML = 'Refresh';
                    btn.disabled = false;
                }
            }
        }

        // --- fetchData modifié pour accepter les filtres ---
        async function fetchData(filters = {}) {
            try {
                const params = new URLSearchParams();
                if (filters.status) params.append("status", filters.status);
                if (filters.priority) params.append("priority", filters.priority);
                if (filters.type) params.append("type", filters.type);

                // Fetch KPIs
                const kpisResponse = await fetch('/kpis?' + params.toString());
                const kpis = await kpisResponse.json();

                // Autres données
                const statusData = await (await fetch('/status_distribution?' + params.toString())).json();
                const priorityData = await (await fetch('/priority_levels?' + params.toString())).json();
                const trendsData = await (await fetch('/monthly_trends?' + params.toString())).json();
                const timelineData = await (await fetch('/tickets_over_time?' + params.toString())).json();
                const typeData = await (await fetch('/type_distribution?' + params.toString())).json();
                const matrixData = await (await fetch('/priority_status_matrix?' + params.toString())).json();
                const sampleData = await (await fetch('/sample_data?' + params.toString())).json();

                return {
                    total: kpis.total,
                    opened: kpis.opened,
                    critical: kpis.critical,
                    closed: kpis.closed,
                    status: statusData,
                    priority: priorityData,
                    trends: trendsData,
                    timeline: Object.fromEntries(timelineData),
                    type: typeData,
                    matrix: matrixData,
                    sampleData: sampleData
                };
            } catch (error) {
                console.error('Error fetching data:', error);
                return null;
            }
        }

        // --- Liaison des filtres ---
        ['statusFilter', 'priorityFilter', 'typeFilter'].forEach(id => {
            document.getElementById(id)?.addEventListener('change', refreshDashboard);
        });

        // --- Initialisation au chargement ---
        document.addEventListener('DOMContentLoaded', function () {
            initializeCharts();
            refreshDashboard(true);
        });


        /*
        // Initialize the dashboard when the page loads
        document.addEventListener('DOMContentLoaded', function() {
            initializeCharts();
            
            
            const charts = document.querySelectorAll('.chart-container, .data-table');
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.style.opacity = '1';
                        entry.target.style.transform = 'translateY(0)';
                    }
                });
            });
            
            charts.forEach(chart => {
                chart.style.opacity = '0';
                chart.style.transform = 'translateY(30px)';
                chart.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
                observer.observe(chart);
            });
        });
        */
