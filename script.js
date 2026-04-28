const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyv5R18xHa74Aib9Ua78eFy3bkdrQ8zr8j89o1cy3Rz9mG2RiwJYE6cSJAtOty81P2W/exec";

let miniCharts = {};
let mainChart;

const RANGES = {
    temp: 50,
    hum: 100,
    vol: 15,
    lvl: 100,
    deb: 20
};

async function fetchData() {
    try {
        const response = await fetch(SCRIPT_URL);
        const data = await response.json();
        if (data && data.length > 0) {
            updateDashboard(data);
        }
    } catch (error) {
        console.error("Error fetching data:", error);
    }
}

function updateDashboard(data) {
    const latest = data[data.length - 1];

    // Update Donut Gauges
    updateDonut('temp', latest.temp);
    updateDonut('hum', latest.hum);
    updateDonut('vol', latest.volume);
    updateDonut('lvl', latest.level);
    updateDonut('deb', latest.debit || 0);

    // Update Time Card
    const now = new Date();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    document.getElementById('update-day').innerText = days[now.getDay()];
    document.getElementById('update-time').innerText = now.toLocaleTimeString('en-GB');
    document.getElementById('update-date').innerText = now.toLocaleDateString('en-GB');

    // Update Mini Charts
    updateMiniChart('temp', data.map(d => d.temp), '#a78bfa');
    updateMiniChart('hum', data.map(d => d.hum), '#22d3ee');
    updateMiniChart('vol', data.map(d => d.volume), '#4ade80');
    updateMiniChart('lvl', data.map(d => d.level), '#fb923c');
    updateMiniChart('deb', data.map(d => d.debit || 0), '#f87171');

    // Update Main Chart
    updateMainChart(data);
}

function updateDonut(id, value) {
    const el = document.getElementById(`donut-${id}`);
    const valEl = document.getElementById(`val-${id}`);
    const max = RANGES[id];
    const percent = Math.min(value / max, 1);
    const offset = 251 - (percent * 251);
    el.style.strokeDashoffset = offset;
    valEl.innerText = parseFloat(value).toFixed(id === 'vol' ? 2 : 0);
}

function initMiniCharts() {
    const configs = ['temp', 'hum', 'vol', 'lvl', 'deb'];
    configs.forEach(id => {
        const ctx = document.getElementById(`mini-${id}`).getContext('2d');
        miniCharts[id] = new Chart(ctx, {
            type: 'bar',
            data: { labels: Array(10).fill(''), datasets: [{ data: [], borderRadius: 5 }] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { x: { display: false }, y: { display: false } }
            }
        });
    });
}

function updateMiniChart(id, data, color) {
    const last10 = data.slice(-10);
    miniCharts[id].data.datasets[0].data = last10;
    miniCharts[id].data.datasets[0].backgroundColor = color;
    miniCharts[id].update('none');
}

function initMainChart() {
    const ctx = document.getElementById('mainHistoryChart').getContext('2d');
    mainChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Overall Trend',
                data: [],
                borderColor: '#3b82f6',
                borderWidth: 3,
                pointBackgroundColor: '#3b82f6',
                pointRadius: 5,
                fill: false,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, grid: { color: '#eee' } },
                x: { grid: { display: false } }
            }
        }
    });
}

function updateMainChart(data) {
    const last20 = data.slice(-20);
    mainChart.data.labels = last20.map(d => d.timestamp.split(' ')[1].substring(0, 5));
    mainChart.data.datasets[0].data = last20.map(d => d.level); // Using level as trend
    mainChart.update();
}

// Start
initMiniCharts();
initMainChart();
fetchData();
setInterval(fetchData, 10000);
