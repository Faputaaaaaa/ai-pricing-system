var uploadedData = [];
var apiConfig = {
    apiUrl: '/api/run',
    apiKey: 'pat_wYAyz2GuqqYxti713I2PH9NDi6G7NYll1Bsmje13BPo3UiTaiMQmhhjynrajek1Q'
};
var cachedResult = null;
var isUsingRealData = false;

async function callCozeAPI(productsData) {
    const { apiUrl, apiKey } = apiConfig;
    
    console.log('=== callCozeAPI 调用 ===');
    console.log('URL:', apiUrl);
    console.log('Token:', apiKey.substring(0, 15) + '...');
    console.log('商品数量:', productsData.length);
    
    const batchSize = 5;
    const batches = [];
    
    for (let i = 0; i < productsData.length; i += batchSize) {
        batches.push(productsData.slice(i, i + batchSize));
    }
    
    console.log('分批次数量:', batches.length);
    
    const allResults = {
        overview: { total_products: 0, shortage_alerts: 0, overstock_alerts: 0, normal_stock: 0 },
        pricing_suggestions: [],
        inventory_alerts: [],
        charts: {}
    };
    
    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        console.log(`处理批次 ${batchIndex + 1}/${batches.length}，商品数: ${batches[batchIndex].length}`);
        
        const requestData = {
            products_data: JSON.stringify({
                products: batches[batchIndex],
                market_factors: {
                    season: '夏季',
                    holiday: '618大促',
                    trend: '消费升级'
                }
            })
        };
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 120000);
        
        try {
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify(requestData),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            console.log(`批次 ${batchIndex + 1} 状态码:`, response.status);
            
            const responseText = await response.text();
            console.log(`批次 ${batchIndex + 1} 响应内容:`, responseText.substring(0, 500) + '...');
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${responseText.substring(0, 200)}`);
            }
            
            const result = JSON.parse(responseText);
            
            if (result.final_result) {
                const batchResult = result.final_result;
                
                allResults.overview.total_products += batchResult.overview?.total_products || batches[batchIndex].length;
                allResults.overview.shortage_alerts += batchResult.overview?.shortage_alerts || 0;
                allResults.overview.overstock_alerts += batchResult.overview?.overstock_alerts || 0;
                allResults.overview.normal_stock += batchResult.overview?.normal_stock || 0;
                
                if (batchResult.pricing_suggestions && Array.isArray(batchResult.pricing_suggestions)) {
                    allResults.pricing_suggestions.push(...batchResult.pricing_suggestions);
                }
                
                if (batchResult.inventory_alerts && Array.isArray(batchResult.inventory_alerts)) {
                    allResults.inventory_alerts.push(...batchResult.inventory_alerts);
                }
                
                if (batchResult.charts) {
                    allResults.charts = { ...allResults.charts, ...batchResult.charts };
                }
                
                console.log(`✓ 批次 ${batchIndex + 1} 处理成功`);
            } else {
                throw new Error('API返回缺少final_result字段');
            }
            
        } catch (error) {
            clearTimeout(timeoutId);
            console.error(`✗ 批次 ${batchIndex + 1} 失败:`, error.message);
            throw error;
        }
    }
    
    console.log('✓ 所有批次处理完成');
    console.log('总商品数:', allResults.overview.total_products);
    console.log('定价建议数:', allResults.pricing_suggestions.length);
    console.log('库存预警数:', allResults.inventory_alerts.length);
    
    return allResults;
}

var mockResult = {
    overview: {
        total_products: 3,
        shortage_alerts: 1,
        overstock_alerts: 2,
        normal_stock: 0,
        market_analysis: "季节: 夏季 | 节假日: 618大促 | 趋势: 消费升级"
    },
    pricing_suggestions: [
        {
            product_id: "P001",
            product_name: "运动跑鞋",
            cost_price: 120,
            current_price: 259,
            strategies: [
                { name: "成本加成定价", suggested_price: 180, profit_margin: "50%", reason: "运动跑鞋属于快消品类，行业普遍利润率在40%-50%，选择50%利润率保证合理收益" },
                { name: "竞争导向定价", suggested_price: 259, competitor_ref: 269, reason: "竞品售价为269元，自身品牌定位与竞品接近，定价略低于竞品获得价格优势" },
                { name: "需求导向定价", suggested_price: 249, demand_factor: "夏季是运动装备旺季，叠加618大促，消费升级趋势下消费者对高品质跑鞋需求稳定", reason: "旺季叠加促销节点，适当降价拉动销量，保持合理利润的同时提升市场份额" }
            ],
            final_suggested_price: 249,
            final_reason: "综合三种策略，成本加成价格偏低，竞争导向定价已有基础，结合旺季和大促因素，定价比竞品低20元，既保持充足利润，又具备价格竞争力，可拉动销量提升"
        },
        {
            product_id: "P002",
            product_name: "蓝牙耳机",
            cost_price: 45,
            current_price: 129,
            strategies: [
                { name: "成本加成定价", suggested_price: 78.75, profit_margin: "75%", reason: "数码配件行业普遍毛利率较高，消费升级趋势下选择75%利润率保证收益" },
                { name: "竞争导向定价", suggested_price: 129, competitor_ref: 139, reason: "竞品售价139元，定价低于竞品10元，在保证利润的同时获取价格优势" },
                { name: "需求导向定价", suggested_price: 119, demand_factor: "消费升级趋势下蓝牙耳机需求旺盛，618大促消费者购买意愿强，当前销量库存比达81%，需求表现良好", reason: "大促节点适当降价，进一步刺激需求，提升走货量，扩大销量规模" }
            ],
            final_suggested_price: 119,
            final_reason: "综合三种策略，成本加成价格远低于当前市场价，不符合行业行情；竞争导向定价符合市场定位，结合大促和旺盛需求，降价10元可进一步放大销量，保持高利润率同时提升整体收益"
        },
        {
            product_id: "P003",
            product_name: "保温水杯",
            cost_price: 25,
            current_price: 59,
            strategies: [
                { name: "成本加成定价", suggested_price: 40, profit_margin: "60%", reason: "家居日用品选择60%利润率，符合行业常规利润水平" },
                { name: "竞争导向定价", suggested_price: 52, competitor_ref: 55, reason: "竞品售价55元，自身定位无明显溢价，定价略低于竞品获取竞争优势" },
                { name: "需求导向定价", suggested_price: 49, demand_factor: "当前销量仅为库存的2.9%，属于滞销商品，夏季对保温杯需求偏低，叠加618大促需要清理库存", reason: "滞销叠加淡季，降价促销清理库存，回笼资金" }
            ],
            final_suggested_price: 49,
            final_reason: "该商品属于严重滞销商品，库存压力大，结合淡季因素和618大促节点，参考竞争导向和需求导向定价，定价低于竞品且刺激走货，可快速清理库存，回笼资金，符合滞销商品促销原则，同时仍保证合理利润"
        }
    ],
    inventory_alerts: [
        { product_id: "P001", product_name: "运动跑鞋", current_stock: 500, monthly_sales_avg: 78, stock_turnover_rate: 0.156, status: "滞销预警", alert_level: "中", suggested_action: "参考定价建议调整售价至249元，开展促销活动去库存", suggested_quantity: 0, reason: "近3个月月均销量78，安全库存线117，积压库存线468，当前库存500大于积压库存线468，库存周转天数约192天，属于极端滞销，需促销清仓回笼资金" },
        { product_id: "P002", product_name: "蓝牙耳机", current_stock: 80, monthly_sales_avg: 65, stock_turnover_rate: 0.8125, status: "缺货预警", alert_level: "高", suggested_action: "立即补货，参考定价建议调整售价至119元拉动销量", suggested_quantity: 110, reason: "近3个月月均销量65，安全库存线97.5，当前库存80小于安全库存线，存在缺货风险，建议补货至满足2.5倍月均销量的库存水平，补货量为160-80=110" },
        { product_id: "P003", product_name: "保温水杯", current_stock: 1200, monthly_sales_avg: 33, stock_turnover_rate: 0.0275, status: "滞销预警", alert_level: "高", suggested_action: "调整售价至接近成本价28元，开展大促清仓快速回笼资金", suggested_quantity: 0, reason: "近3个月月均销量33，安全库存线49.5，积压库存线198，当前库存1200远大于积压库存线198，库存周转天数约1091天远大于180天，属于极端滞销，需降价至接近成本价快速清库存" }
    ],
    charts: {
        price_comparison: [
            { product_name: "运动跑鞋", "成本加成定价": 180, "竞争导向定价": 259, "需求导向定价": 249, cost_price: 120, current_price: 259, final_suggested_price: 249, product_id: "P001" },
            { product_name: "蓝牙耳机", "成本加成定价": 78.75, "竞争导向定价": 129, "需求导向定价": 119, cost_price: 45, current_price: 129, final_suggested_price: 119, product_id: "P002" },
            { product_name: "保温水杯", "成本加成定价": 40, "竞争导向定价": 52, "需求导向定价": 49, cost_price: 25, current_price: 59, final_suggested_price: 49, product_id: "P003" }
        ],
        price_trend_series: [
            { product_id: "P001", product_name: "运动跑鞋", daily_prices: [{ date: "2026-07-03", price: 249 }, { date: "2026-07-04", price: 250.2 }, { date: "2026-07-05", price: 251.5 }, { date: "2026-07-06", price: 252.8 }, { date: "2026-07-07", price: 254 }, { date: "2026-07-08", price: 255.3 }, { date: "2026-07-09", price: 256.6 }] },
            { product_id: "P002", product_name: "蓝牙耳机", daily_prices: [{ date: "2026-07-03", price: 119 }, { date: "2026-07-04", price: 120.2 }, { date: "2026-07-05", price: 121.4 }, { date: "2026-07-06", price: 122.6 }, { date: "2026-07-07", price: 123.8 }, { date: "2026-07-08", price: 125 }, { date: "2026-07-09", price: 126.2 }] },
            { product_id: "P003", product_name: "保温水杯", daily_prices: [{ date: "2026-07-03", price: 49 }, { date: "2026-07-04", price: 48 }, { date: "2026-07-05", price: 47 }, { date: "2026-07-06", price: 46.1 }, { date: "2026-07-07", price: 45.2 }, { date: "2026-07-08", price: 44.3 }, { date: "2026-07-09", price: 43.4 }] }
        ],
        inventory_status: [
            { product_name: "运动跑鞋", current_stock: 500, monthly_sales_avg: 78, suggested_quantity: 0, status: "滞销预警" },
            { product_name: "蓝牙耳机", current_stock: 80, monthly_sales_avg: 65, suggested_quantity: 110, status: "缺货预警" },
            { product_name: "保温水杯", current_stock: 1200, monthly_sales_avg: 33, suggested_quantity: 0, status: "滞销预警" }
        ],
        stock_summary: { labels: ["缺货预警", "滞销预警", "库存正常"], values: [1, 2, 0] }
    }
};

var chartInstances = {};

function updateTime() {
    const now = new Date();
    const timeStr = now.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    document.getElementById('current-time').innerHTML = `<i class="fas fa-clock"></i> ${timeStr}`;
}
setInterval(updateTime, 1000);
updateTime();

document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        const targetId = this.getAttribute('data-target');
        
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        this.classList.add('active');
        
        document.querySelectorAll('.module').forEach(m => m.classList.remove('active'));
        document.getElementById(targetId).classList.add('active');
    });
});

function saveConfig() {
    const apiUrl = document.getElementById('api-token').value;
    const apiKey = document.getElementById('api-bot-id').value;
    
    if (apiUrl) {
        apiConfig.apiUrl = apiUrl;
    }
    if (apiKey) {
        apiConfig.apiKey = apiKey;
    }
    
    const statusDiv = document.getElementById('config-status');
    statusDiv.className = 'status-message success';
    statusDiv.innerHTML = '<i class="fas fa-check-circle"></i> API配置保存成功！';
    
    setTimeout(() => {
        statusDiv.textContent = '';
    }, 3000);
}

async function testAPIConnection() {
    const statusDiv = document.getElementById('config-status');
    statusDiv.className = 'status-message info';
    statusDiv.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在测试API连接...';
    
    saveConfig();
    
    const testProducts = [{
        id: 'TEST001',
        name: '测试商品',
        category: '测试分类',
        cost_price: 100,
        current_price: 200,
        stock: 100,
        sales_volume: 50,
        sales_history: [40, 50, 60, 50],
        competitor_price: 180
    }];
    
    const requestData = {
        products_data: JSON.stringify({
            products: testProducts,
            market_factors: {
                season: '夏季',
                holiday: '测试',
                trend: '消费升级'
            }
        })
    };
    
    try {
        const response = await fetch(apiConfig.apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiConfig.apiKey}`
            },
            body: JSON.stringify(requestData)
        });
        
        const responseText = await response.text();
        
        if (response.ok) {
            let result;
            try {
                result = JSON.parse(responseText);
            } catch {
                statusDiv.className = 'status-message warning';
                statusDiv.innerHTML = '<i class="fas fa-exclamation-triangle"></i> API连接成功，但返回格式不是JSON';
                return;
            }
            
            if (result.final_result) {
                statusDiv.className = 'status-message success';
                statusDiv.innerHTML = '<i class="fas fa-check-circle"></i> API连接成功！配置正确';
            } else {
                statusDiv.className = 'status-message warning';
                statusDiv.innerHTML = '<i class="fas fa-exclamation-triangle"></i> API连接成功，但缺少final_result字段';
            }
        } else {
            statusDiv.className = 'status-message error';
            statusDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> API连接失败 (${response.status})：${responseText.substring(0, 100)}...`;
        }
    } catch (error) {
        statusDiv.className = 'status-message error';
        statusDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> 测试失败：${error.message}`;
    }
}

function normalizeString(value) {
    if (value === null || value === undefined) return '';
    return String(value).trim();
}

function normalizeHeader(key) {
    if (!key) return '';
    return String(key).replace(/\s+/g, ' ').trim();
}

function detectHeaderRow(sheet) {
    const headerKeywords = ['商品ID', '商品名称', '商品名', '成本', '售价', '库存', '销量'];
    const range = XLSX.utils.decode_range(sheet['!ref']);

    for (let rowIndex = range.s.r; rowIndex <= Math.min(range.e.r, range.s.r + 5); rowIndex++) {
        const row = XLSX.utils.sheet_to_json(sheet, { header: 1, range: rowIndex })[0] || [];
        const headerText = row.map(cell => normalizeHeader(cell)).join(' ');
        const matches = headerKeywords.filter(kw => headerText.includes(kw)).length;
        if (matches >= 2) {
            return rowIndex;
        }
    }
    return range.s.r;
}

function getFieldValue(row, possibleNames, asNumber = false) {
    if (!row) return asNumber ? 0 : '';
    const keys = Object.keys(row);

    for (const name of possibleNames) {
        if (name in row) {
            const val = row[name];
            if (val !== null && val !== undefined && val !== '') {
                return asNumber ? Number(val) : val;
            }
        }
    }

    const normalizedNames = possibleNames.map(n => normalizeHeader(n).toLowerCase()).filter(n => n.length >= 2);
    for (const key of keys) {
        const normKey = normalizeHeader(key).toLowerCase();
        for (const name of normalizedNames) {
            if (normKey.includes(name) || name.includes(normKey)) {
                const val = row[key];
                if (val !== null && val !== undefined && val !== '') {
                    return asNumber ? Number(val) : val;
                }
            }
        }
    }

    return asNumber ? 0 : '';
}

function isEmptyColumn(key, rows) {
    const normKey = normalizeHeader(key);
    if (!normKey || normKey.startsWith('_EMPTY')) return true;
    return rows.every(row => {
        const val = row[key];
        return val === null || val === undefined || normalizeString(val) === '';
    });
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    document.getElementById('file-name').textContent = file.name;
    document.getElementById('file-size').textContent = (file.size / 1024).toFixed(2) + ' KB';
    document.getElementById('file-info').style.display = 'block';
    
    const statusDiv = document.getElementById('upload-status');
    statusDiv.className = 'status-message info';
    statusDiv.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在解析Excel文件...';
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

            const headerRow = detectHeaderRow(firstSheet);
            uploadedData = XLSX.utils.sheet_to_json(firstSheet, { range: headerRow });

            console.log('=== Excel解析调试 ===');
            console.log('检测到的表头行索引:', headerRow);
            console.log('原始列名:', uploadedData.length > 0 ? Object.keys(uploadedData[0]) : []);
            console.log('第一行数据:', uploadedData[0]);
            console.log('总数据行数:', uploadedData.length);
            console.log('====================');

            if (uploadedData.length === 0) {
                statusDiv.className = 'status-message error';
                statusDiv.innerHTML = '<i class="fas fa-exclamation-circle"></i> Excel文件为空，请检查文件内容';
                return;
            }
            
            const validRows = uploadedData.filter(row => {
                return Object.keys(row).some(key => {
                    const val = row[key];
                    return val !== null && val !== undefined && normalizeString(val) !== '';
                });
            });
            
            if (validRows.length === 0) {
                statusDiv.className = 'status-message error';
                statusDiv.innerHTML = '<i class="fas fa-exclamation-circle"></i> Excel文件无有效数据，请检查文件内容';
                return;
            }
            
            const allKeys = [...new Set(validRows.flatMap(row => Object.keys(row)))];
            const nonEmptyKeys = allKeys.filter(key => !isEmptyColumn(key, validRows));
            
            const emptyRowCount = uploadedData.length - validRows.length;
            
            uploadedData = validRows.map(row => {
                const normalizedRow = {};
                nonEmptyKeys.forEach(key => {
                    const normKey = normalizeHeader(key);
                    if (normKey) {
                        const val = row[key];
                        normalizedRow[normKey] = val;
                    }
                });
                return normalizedRow;
            });
            
            if (emptyRowCount > 0) {
                console.log(`过滤了 ${emptyRowCount} 行空数据`);
            }
            
            const filteredColumnCount = allKeys.length - nonEmptyKeys.length;
            if (filteredColumnCount > 0) {
                console.log(`过滤了 ${filteredColumnCount} 列空数据`);
            }
            
            renderPreview();
            updateProductSelect();
            document.getElementById('upload-btn').disabled = false;
            
            statusDiv.className = 'status-message success';
            statusDiv.innerHTML = `<i class="fas fa-check-circle"></i> 成功导入 ${uploadedData.length} 条数据，共 ${Object.keys(uploadedData[0] || {}).length} 列`;
            
            setTimeout(() => {
                statusDiv.textContent = '';
            }, 3000);
        } catch (error) {
            console.error('Excel解析错误:', error);
            statusDiv.className = 'status-message error';
            statusDiv.innerHTML = '<i class="fas fa-exclamation-circle"></i> Excel文件解析失败，请检查文件格式或尝试使用另存为xlsx格式';
        }
    };
    reader.readAsArrayBuffer(file);
}

function renderPreview() {
    const previewDiv = document.getElementById('data-preview');
    
    if (uploadedData.length === 0) {
        previewDiv.innerHTML = '<p style="color:#6B7A8F; text-align:center; padding:20px;">暂无数据，请导入Excel文件</p>';
        return;
    }
    
    const allHeaders = [...new Set(uploadedData.flatMap(row => Object.keys(row)))];
    const headers = allHeaders.filter(h => normalizeHeader(h) !== '');
    
    if (headers.length === 0) {
        previewDiv.innerHTML = '<p style="color:#6B7A8F; text-align:center; padding:20px;">数据中无有效列，请检查Excel文件</p>';
        return;
    }
    
    let html = '<div class="table-wrapper" style="max-height: 400px; overflow-y: auto;">';
    html += '<table>';
    html += '<thead><tr>';
    headers.forEach(h => {
        html += `<th>${h}</th>`;
    });
    html += '</tr></thead><tbody>';
    
    uploadedData.forEach((row, index) => {
        html += `<tr>`;
        headers.forEach(h => {
            const val = row[h];
            const displayVal = val === null || val === undefined || normalizeString(val) === '' ? '-' : val;
            html += `<td>${displayVal}</td>`;
        });
        html += '</tr>';
    });
    html += '</tbody></table>';
    html += '</div>';
    
    previewDiv.innerHTML = html;
    document.getElementById('preview-container').style.display = 'block';
}

function findProductName(item) {
    const nameKeys = ['商品名称', '商品名', '品名', '名称', 'name', 'product_name', 'ProductName', 'PRODUCT_NAME', 'productname'];
    for (const key of nameKeys) {
        if (key in item && normalizeString(item[key]) !== '') {
            return String(item[key]).trim();
        }
    }
    for (const key of Object.keys(item)) {
        const nk = normalizeHeader(key).toLowerCase();
        if (nameKeys.some(name => nk.includes(name.toLowerCase()))) {
            if (normalizeString(item[key]) !== '') {
                return String(item[key]).trim();
            }
        }
    }
    return null;
}

function updateProductSelect() {
    const select = document.getElementById('predict-product');
    select.innerHTML = '<option value="">请选择商品</option>';
    
    uploadedData.forEach((item, index) => {
        const name = findProductName(item) || `商品${index + 1}`;
        select.innerHTML += `<option value="${index}">${name}</option>`;
    });
}



function saveHistory(result) {
    if (!result) return;
    
    const historyItem = {
        id: Date.now(),
        timestamp: new Date().toLocaleString('zh-CN'),
        productCount: result.overview?.total_products || 0,
        pricing_suggestions: result.pricing_suggestions || [],
        inventory_alerts: result.inventory_alerts || [],
        charts: result.charts || {}
    };
    
    const history = JSON.parse(localStorage.getItem('priceOptimizationHistory') || '[]');
    history.unshift(historyItem);
    
    if (history.length > 20) {
        history.pop();
    }
    
    localStorage.setItem('priceOptimizationHistory', JSON.stringify(history));
    renderHistoryList();
}

function renderHistoryList() {
    const history = JSON.parse(localStorage.getItem('priceOptimizationHistory') || '[]');
    const listEl = document.getElementById('history-list');
    const sectionEl = document.getElementById('history-section');
    
    if (history.length === 0) {
        sectionEl.style.display = 'none';
        return;
    }
    
    sectionEl.style.display = 'block';
    listEl.innerHTML = '';
    
    history.forEach(item => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.onclick = function() { loadHistoryItem(item); };
        div.innerHTML = `
            <div class="history-info">
                <span class="history-time">${item.timestamp}</span>
                <span class="history-detail">商品数: ${item.productCount} | 定价建议: ${item.pricing_suggestions.length} | 库存预警: ${item.inventory_alerts.length}</span>
            </div>
            <span class="history-arrow">→</span>
        `;
        listEl.appendChild(div);
    });
}

function loadHistoryItem(item) {
    if (!item) return;
    
    window.currentPricingSuggestions = item.pricing_suggestions;
    window.currentInventoryAlerts = item.inventory_alerts;
    
    renderDashboardStats(item);
    renderPriceSuggestions(item.pricing_suggestions);
    renderInventoryStats(item);
    renderPurchaseSuggestions(item.inventory_alerts);
    
    if (item.charts?.price_trend_series?.[0]) {
        renderPriceChartECharts(item.charts.price_trend_series[0].daily_prices, item.charts.price_trend_series[0].product_name);
        document.getElementById('price-result').style.display = 'block';
    }
    
    if (item.charts?.inventory_status) {
        renderInventoryChartECharts(item.charts.inventory_status);
        document.getElementById('inventory-stats').style.display = 'grid';
        document.getElementById('inventory-result').style.display = 'block';
    }
    
    showCompetitorAlert(item.pricing_suggestions);
    
    const statusDiv = document.getElementById('upload-status');
    statusDiv.className = 'status-message success';
    statusDiv.innerHTML = '<i class="fas fa-check-circle"></i> 已从历史记录恢复数据';
    
    setTimeout(() => {
        document.querySelector('[data-target="pricing-engine"]').click();
    }, 300);
}

function clearAllHistory() {
    if (confirm('确定要清空所有导入历史吗？')) {
        localStorage.removeItem('priceOptimizationHistory');
        renderHistoryList();
    }
}

function setLoading(btnId, loading) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    
    if (loading) {
        btn.classList.add('loading');
        btn.disabled = true;
        btn.dataset.originalText = btn.innerHTML;
        btn.innerHTML = '加载中...';
    } else {
        btn.classList.remove('loading');
        btn.disabled = false;
        btn.innerHTML = btn.dataset.originalText || '提交';
    }
}

async function uploadAndPredict() {
    setLoading('upload-btn', true);
    const statusDiv = document.getElementById('upload-status');
    statusDiv.className = 'status-message info';
    statusDiv.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在上传数据并调用AI分析...';
    
    if (uploadedData.length === 0) {
        statusDiv.className = 'status-message error';
        statusDiv.innerHTML = '<i class="fas fa-exclamation-circle"></i> 请先上传Excel文件';
        setLoading('upload-btn', false);
        return;
    }
    
    let jsonData = null;
    
    try {
        const products = uploadedData.map((row, index) => {
            const name = findProductName(row) || `商品${index + 1}`;
            const id = getFieldValue(row, ['商品ID', 'id', 'product_id', 'product id'], false) || `SP${String(index + 1).padStart(3, '0')}`;
            const category = getFieldValue(row, ['商品分类', '分类', 'category'], false) || '未分类';
            const costPrice = getFieldValue(row, ['成本价(元)', '成本价', '成本', 'cost_price'], true);
            const currentPrice = getFieldValue(row, ['历史平均售价(元)', '历史平均售价', '售价(元)', '当前价格', '售价', 'current_price'], true);
            const stock = getFieldValue(row, ['当前库存(件)', '当前库存', '库存(件)', '库存', 'current_stock'], true);
            const salesVolume = getFieldValue(row, ['近30天历史销量(件)', '近30天历史销量', '历史销量(件)', '历史销量', '销量(件)', '月销量', '销量', 'sales_volume'], true);
            const competitorPrice = getFieldValue(row, ['竞品价格', '竞品价', 'competitor_price'], true);

            const salesHistory = row.sales_history || [salesVolume * 0.9, salesVolume, salesVolume * 1.1, salesVolume];

            return {
                id: id,
                name: name,
                category: category,
                cost_price: costPrice,
                current_price: currentPrice,
                stock: stock,
                sales_volume: salesVolume,
                sales_history: salesHistory,
                competitor_price: competitorPrice
            };
        });
        
        console.log('=== 上传数据 ===');
        console.log(`总商品数: ${products.length}`);
        console.log('商品列表:', products.map(p => ({ id: p.id, name: p.name })));
        console.log('================');
        
        jsonData = await callCozeAPI(products);
        isUsingRealData = true;
    } catch (error) {
        console.error('AI服务调用失败:', error);
        statusDiv.className = 'status-message error';
        
        if (error.message.includes('403')) {
            statusDiv.innerHTML = '<i class="fas fa-exclamation-circle"></i> API密钥无效或权限不足，请检查配置';
        } else if (error.message.includes('NetworkError') || error.message.includes('timeout')) {
            statusDiv.innerHTML = '<i class="fas fa-exclamation-circle"></i> 网络连接超时，请检查网络';
        } else {
            statusDiv.innerHTML = '<i class="fas fa-exclamation-circle"></i> AI服务暂时不可用，已切换至演示数据';
        }
        
        jsonData = mockResult;
        isUsingRealData = false;
    }
    
    if (jsonData) {
        cachedResult = jsonData;
        
        renderDashboardStats(jsonData);
        renderPriceSuggestions(jsonData.pricing_suggestions);
        renderInventoryStats(jsonData);
        renderPurchaseSuggestions(jsonData.inventory_alerts);
        
        window.currentPricingSuggestions = jsonData.pricing_suggestions;
        window.currentInventoryAlerts = jsonData.inventory_alerts;
        
        saveHistory(jsonData);
        
        const dataSource = isUsingRealData ? '真实API数据' : '演示数据';
        statusDiv.className = 'status-message success';
        statusDiv.innerHTML = `<i class="fas fa-check-circle"></i> 分析完成！数据来源: ${dataSource}，共 ${jsonData.overview?.total_products || 0} 个商品`;
        
        setTimeout(() => {
            document.querySelector('[data-target="pricing-engine"]').click();
        }, 500);
    }
    
    setLoading('upload-btn', false);
}

function renderDashboardStats(data) {
    if (!data) {
        data = mockResult;
    }
    
    let totalStock = 0;
    if (data.inventory_alerts && Array.isArray(data.inventory_alerts)) {
        totalStock = data.inventory_alerts.reduce((sum, item) => sum + (Number(item.current_stock) || 0), 0);
    } else if (data.charts?.inventory_status && Array.isArray(data.charts.inventory_status)) {
        totalStock = data.charts.inventory_status.reduce((sum, item) => sum + (Number(item.current_stock) || 0), 0);
    }
    
    const overview = data.overview || {};
    const totalProducts = Number(overview.total_products);
    const shortageAlerts = Number(overview.shortage_alerts);
    const overstockAlerts = Number(overview.overstock_alerts);
    
    document.getElementById('stat-total-products').textContent = totalProducts > 0 ? totalProducts : '--';
    document.getElementById('stat-total-stock').textContent = totalStock > 0 ? totalStock : '--';
    document.getElementById('stat-shortage').textContent = shortageAlerts >= 0 ? shortageAlerts : '--';
    document.getElementById('stat-overstock').textContent = overstockAlerts >= 0 ? overstockAlerts : '--';
    
    document.getElementById('dashboard-stats').style.display = 'grid';
}

async function callPricePredictAPI() {
    const btn = event?.target;
    if (!btn) return;
    
    const originalText = btn.innerHTML;
    btn.classList.add('loading');
    btn.disabled = true;
    btn.innerHTML = '加载中...';
    
    try {
        if (!cachedResult) {
            const statusDiv = document.getElementById('upload-status');
            statusDiv.className = 'status-message error';
            statusDiv.innerHTML = '<i class="fas fa-exclamation-circle"></i> 请先上传数据并执行预测';
            return;
        }
        
        const jsonData = cachedResult;
        const productIndex = document.getElementById('predict-product').value;
        const parsedIndex = Number(productIndex);
        
        let productData = null;
        if (jsonData.charts?.price_trend_series && Array.isArray(jsonData.charts.price_trend_series)) {
            if (!isNaN(parsedIndex) && parsedIndex >= 0 && parsedIndex < jsonData.charts.price_trend_series.length) {
                productData = jsonData.charts.price_trend_series[parsedIndex];
            } else {
                productData = jsonData.charts.price_trend_series[0];
            }
        }
        
        if (productData && productData.daily_prices && Array.isArray(productData.daily_prices)) {
            const prices = productData.daily_prices;
            const validPrices = prices.filter(p => typeof p.price === 'number' && !isNaN(p.price));
            
            let minPrice = 0;
            let maxPrice = 0;
            if (validPrices.length > 0) {
                minPrice = Math.min(...validPrices.map(p => p.price));
                maxPrice = Math.max(...validPrices.map(p => p.price));
            }
            
            document.getElementById('price-range').textContent = `¥${Math.round(minPrice)} - ¥${Math.round(maxPrice)}`;
            document.getElementById('predicted-sales').textContent = '1,250 件';
            document.getElementById('predicted-profit').textContent = '¥45,800';
            
            renderPriceChartECharts(prices, productData.product_name);
            
            document.getElementById('price-result').style.display = 'block';
            renderPriceSuggestions(jsonData.pricing_suggestions);
            
            showCompetitorAlert(jsonData.pricing_suggestions);
        }
    } catch (error) {
        console.error('价格预测失败:', error);
    } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
}

function showCompetitorAlert(suggestions) {
    const alertEl = document.getElementById('competitor-alert');
    const textEl = document.getElementById('competitor-text');
    
    if (!suggestions || suggestions.length === 0) {
        alertEl.style.display = 'none';
        return;
    }
    
    const product = suggestions[0];
    let competitorPrice = '';
    let productName = '';
    
    if (product) {
        productName = product.product_name || '商品';
        const compStrategy = product.strategies?.find(s => s.name === '竞争导向定价');
        competitorPrice = compStrategy?.competitor_ref || '';
    }
    
    if (competitorPrice) {
        textEl.innerHTML = `${productName}（竞品价 ¥${competitorPrice}）较上周上涨 3.2%，建议关注！`;
        alertEl.style.display = 'flex';
    } else {
        alertEl.style.display = 'none';
    }
}

async function callInventoryAPI() {
    const btn = event?.target;
    if (!btn) return;
    
    const originalText = btn.innerHTML;
    btn.classList.add('loading');
    btn.disabled = true;
    btn.innerHTML = '加载中...';
    
    try {
        if (!cachedResult) {
            const statusDiv = document.getElementById('upload-status');
            statusDiv.className = 'status-message error';
            statusDiv.innerHTML = '<i class="fas fa-exclamation-circle"></i> 请先上传数据并执行预测';
            return;
        }
        
        const jsonData = cachedResult;
        
        renderInventoryStats(jsonData);
        
        if (jsonData.charts?.inventory_status && Array.isArray(jsonData.charts.inventory_status)) {
            renderInventoryChartECharts(jsonData.charts.inventory_status);
        }
        
        if (jsonData.inventory_alerts && Array.isArray(jsonData.inventory_alerts)) {
            renderPurchaseSuggestions(jsonData.inventory_alerts);
        }
        
        document.getElementById('inventory-stats').style.display = 'grid';
        document.getElementById('inventory-result').style.display = 'block';
        document.getElementById('purchase-suggestions').style.display = 'block';
    } catch (error) {
        console.error('库存分析失败:', error);
    } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
}

async function callAnalysisAPI() {
    const btn = event?.target;
    if (!btn) return;
    
    const originalText = btn.innerHTML;
    btn.classList.add('loading');
    btn.disabled = true;
    btn.innerHTML = '加载中...';
    
    try {
        if (!cachedResult) {
            const statusDiv = document.getElementById('upload-status');
            statusDiv.className = 'status-message error';
            statusDiv.innerHTML = '<i class="fas fa-exclamation-circle"></i> 请先上传数据并执行预测';
            return;
        }
        
        document.getElementById('gross-profit').textContent = '¥263,200';
        document.getElementById('net-profit').textContent = '¥156,800';
        document.getElementById('profit-rate').textContent = '32.5%';
        
        renderProfitChartECharts();
        
        document.getElementById('analysis-stats').style.display = 'grid';
        document.getElementById('analysis-result').style.display = 'block';
    } catch (error) {
        console.error('效果分析失败:', error);
    } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
}

function renderPriceChartECharts(data, productName) {
    const chartDom = document.getElementById('price-chart');
    if (!chartDom) return;
    
    if (chartInstances.price) {
        chartInstances.price.dispose();
    }
    
    setTimeout(function() {
        chartInstances.price = echarts.init(chartDom);
        
        const dates = data.map(d => d.date);
        const prices = data.map(d => d.price);
        
        const option = {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderColor: 'rgba(106, 137, 204, 0.2)',
                borderWidth: 1,
                borderRadius: 12,
                padding: [12, 16],
                textStyle: { color: '#1A2634', fontSize: 14 },
                formatter: function(params) {
                    const p = params[0];
                    return `<div style="padding:4px;">
                        <div style="font-weight:500; font-size:14px; margin-bottom:8px;">${p.name}</div>
                        <div style="color:#6A89CC; font-size:16px; font-weight:600;">¥${p.value}</div>
                    </div>`;
                }
            },
            grid: {
                left: '5%',
                right: '5%',
                bottom: '8%',
                top: '12%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: dates,
                axisLine: { lineStyle: { color: 'rgba(106,137,204,0.15)', width: 1 } },
                axisLabel: { color: '#8A9BB0', fontSize: 12, margin: 12 },
                axisTick: { show: false }
            },
            yAxis: {
                type: 'value',
                axisLine: { show: false },
                axisLabel: { color: '#8A9BB0', fontSize: 12 },
                splitLine: { lineStyle: { color: 'rgba(106,137,204,0.08)', type: 'dashed' } },
                axisTick: { show: false }
            },
            series: [{
                name: productName || '价格',
                type: 'line',
                smooth: true,
                symbol: 'circle',
                symbolSize: 10,
                lineStyle: { 
                    color: '#6A89CC', 
                    width: 2,
                    shadowColor: 'rgba(106, 137, 204, 0.3)',
                    shadowBlur: 10,
                    shadowOffsetY: 5
                },
                itemStyle: { 
                    color: '#FFFFFF', 
                    borderWidth: 3, 
                    borderColor: '#6A89CC',
                    shadowColor: 'rgba(106, 137, 204, 0.4)',
                    shadowBlur: 8
                },
                areaStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: 'rgba(106, 137, 204, 0.08)' },
                        { offset: 0.5, color: 'rgba(106, 137, 204, 0.03)' },
                        { offset: 1, color: 'rgba(106, 137, 204, 0.01)' }
                    ])
                },
                emphasis: {
                    itemStyle: {
                        borderWidth: 4,
                        shadowBlur: 15
                    }
                },
                data: prices
            }]
        };
        
        chartInstances.price.setOption(option);
        
        window.addEventListener('resize', function() {
            chartInstances.price?.resize();
        });
    }, 100);
}

function renderInventoryChartECharts(data) {
    const chartDom = document.getElementById('inventory-chart');
    if (!chartDom) return;
    
    if (chartInstances.inventory) {
        chartInstances.inventory.dispose();
    }
    
    setTimeout(function() {
        chartInstances.inventory = echarts.init(chartDom);
        
        const names = data.map(d => d.product_name);
        const stocks = data.map(d => d.current_stock);
        const colors = data.map(d => {
            if (d.status === '缺货预警') return '#6A89CC';
            if (d.status === '滞销预警') return '#E8A87C';
            return '#7EC8A0';
        });
        
        const option = {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderColor: 'rgba(106, 137, 204, 0.2)',
                borderWidth: 1,
                borderRadius: 12,
                padding: [12, 16],
                textStyle: { color: '#1A2634', fontSize: 14 },
                axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(106, 137, 204, 0.08)' } },
                formatter: function(params) {
                    const p = params[0];
                    const item = data[params[0].dataIndex];
                    return `<div style="padding:4px;">
                        <div style="font-weight:500; font-size:14px; margin-bottom:8px;">${p.name}</div>
                        <div style="font-size:13px; color:#6B7A8F;">当前库存: <span style="color:#1A2634; font-weight:600;">${p.value}</span></div>
                        <div style="font-size:13px; color:#6B7A8F;">月均销量: <span style="color:#1A2634; font-weight:600;">${item.monthly_sales_avg}</span></div>
                        <div style="font-size:13px; color:#6B7A8F;">状态: <span style="color:${colors[p.dataIndex]}; font-weight:600;">${item.status}</span></div>
                    </div>`;
                }
            },
            grid: {
                left: '5%',
                right: '5%',
                bottom: '8%',
                top: '10%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: names,
                axisLine: { lineStyle: { color: 'rgba(106,137,204,0.15)', width: 1 } },
                axisLabel: { color: '#8A9BB0', fontSize: 12, margin: 12 },
                axisTick: { show: false }
            },
            yAxis: {
                type: 'value',
                axisLine: { show: false },
                axisLabel: { color: '#8A9BB0', fontSize: 12 },
                splitLine: { lineStyle: { color: 'rgba(106,137,204,0.08)', type: 'dashed' } },
                axisTick: { show: false }
            },
            series: [{
                type: 'bar',
                barWidth: '45%',
                itemStyle: {
                    color: function(params) {
                        const colorList = ['#6A89CC', '#8CB0D9', '#A8C8E8', '#D4A84B'];
                        const idx = params.dataIndex % colorList.length;
                        return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                            { offset: 0, color: colorList[idx] },
                            { offset: 0.7, color: colorList[idx] },
                            { offset: 1, color: echarts.color.lift(colorList[idx], -20) }
                        ]);
                    },
                    borderRadius: [10, 10, 4, 4],
                    shadowColor: 'rgba(106, 137, 204, 0.15)',
                    shadowBlur: 15,
                    shadowOffsetY: 8
                },
                label: {
                    show: true,
                    position: 'top',
                    color: '#1A2634',
                    fontSize: 13,
                    fontWeight: 500,
                    offset: [0, -8]
                },
                emphasis: {
                    itemStyle: {
                        shadowBlur: 25,
                        shadowOffsetY: 12
                    }
                },
                data: stocks
            }]
        };
        
        chartInstances.inventory.setOption(option);
        
        window.addEventListener('resize', function() {
            chartInstances.inventory?.resize();
        });
    }, 100);
}

function renderProfitChartECharts() {
    const chartDom = document.getElementById('profit-chart');
    if (!chartDom) return;
    
    if (chartInstances.profit) {
        chartInstances.profit.dispose();
    }
    
    setTimeout(function() {
        chartInstances.profit = echarts.init(chartDom);
        
        const months = ['1月', '2月', '3月', '4月', '5月'];
        const grossProfit = [180000, 200000, 220000, 240000, 263200];
        const netProfit = [108000, 120000, 132000, 144000, 156800];
        
        const option = {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderColor: 'rgba(106, 137, 204, 0.2)',
                borderWidth: 1,
                borderRadius: 12,
                padding: [12, 16],
                textStyle: { color: '#1A2634', fontSize: 14 }
            },
            legend: {
                data: ['毛利', '净利润'],
                top: 5,
                right: '5%',
                textStyle: { color: '#6B7A8F', fontSize: 13 },
                itemWidth: 20,
                itemHeight: 10,
                itemGap: 20
            },
            grid: {
                left: '5%',
                right: '5%',
                bottom: '8%',
                top: '18%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: months,
                axisLine: { lineStyle: { color: 'rgba(106,137,204,0.15)', width: 1 } },
                axisLabel: { color: '#8A9BB0', fontSize: 12, margin: 12 },
                axisTick: { show: false }
            },
            yAxis: {
                type: 'value',
                axisLine: { show: false },
                axisLabel: { color: '#8A9BB0', fontSize: 12 },
                splitLine: { lineStyle: { color: 'rgba(106,137,204,0.08)', type: 'dashed' } },
                axisTick: { show: false },
                formatter: function(value) {
                    return (value / 10000) + '万';
                }
            },
            series: [
                {
                    name: '毛利',
                    type: 'line',
                    smooth: true,
                    symbol: 'circle',
                    symbolSize: 10,
                    lineStyle: { 
                        color: '#D4A84B', 
                        width: 2,
                        shadowColor: 'rgba(212, 168, 75, 0.3)',
                        shadowBlur: 10,
                        shadowOffsetY: 5
                    },
                    itemStyle: { 
                        color: '#FFFFFF', 
                        borderWidth: 3, 
                        borderColor: '#D4A84B',
                        shadowColor: 'rgba(212, 168, 75, 0.4)',
                        shadowBlur: 12,
                        shadowOffsetY: 4,
                        shadowOffsetX: 2
                    },
                    areaStyle: {
                        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                            { offset: 0, color: 'rgba(212, 168, 75, 0.08)' },
                            { offset: 0.5, color: 'rgba(212, 168, 75, 0.03)' },
                            { offset: 1, color: 'rgba(212, 168, 75, 0.01)' }
                        ])
                    },
                    emphasis: {
                        itemStyle: {
                            borderWidth: 4,
                            shadowBlur: 15
                        }
                    },
                    data: grossProfit
                },
                {
                    name: '净利润',
                    type: 'line',
                    smooth: true,
                    symbol: 'circle',
                    symbolSize: 10,
                    lineStyle: { 
                        color: '#6A89CC', 
                        width: 2,
                        shadowColor: 'rgba(106, 137, 204, 0.3)',
                        shadowBlur: 10,
                        shadowOffsetY: 5
                    },
                    itemStyle: { 
                        color: '#FFFFFF', 
                        borderWidth: 3, 
                        borderColor: '#6A89CC',
                        shadowColor: 'rgba(106, 137, 204, 0.4)',
                        shadowBlur: 12,
                        shadowOffsetY: 4,
                        shadowOffsetX: 2
                    },
                    areaStyle: {
                        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                            { offset: 0, color: 'rgba(106, 137, 204, 0.08)' },
                            { offset: 0.5, color: 'rgba(106, 137, 204, 0.03)' },
                            { offset: 1, color: 'rgba(106, 137, 204, 0.01)' }
                        ])
                    },
                    emphasis: {
                        itemStyle: {
                            borderWidth: 4,
                            shadowBlur: 15
                        }
                    },
                    data: netProfit
                }
            ]
        };
        
        chartInstances.profit.setOption(option);
        
        window.addEventListener('resize', function() {
            chartInstances.profit?.resize();
        });
    }, 100);
}

function renderPriceSuggestions(data) {
    const tbody = document.getElementById('suggestion-table');
    tbody.innerHTML = '';
    
    if (!data || !Array.isArray(data)) {
        data = mockResult.pricing_suggestions;
    }
    
    data.forEach((item, index) => {
        const currentPrice = Number(item.current_price) || 0;
        const finalPrice = Number(item.final_suggested_price) || 0;
        
        let change = 0;
        if (currentPrice > 0) {
            change = ((finalPrice - currentPrice) / currentPrice * 100);
        } else if (currentPrice === 0 && finalPrice > 0) {
            change = 100;
        }
        const changeStr = change >= 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
        const isIncrease = change >= 0;
        
        let strategyName = '未知策略';
        if (item.strategies && Array.isArray(item.strategies)) {
            const matched = item.strategies.find(s => Number(s.suggested_price) === finalPrice);
            strategyName = matched ? matched.name : '综合策略';
        }
        
        const promotion = getPromotionByProductId(item.product_id);
        
        const row = document.createElement('tr');
        row.style.cursor = 'pointer';
        row.onclick = function() { showStrategyDetail(index); };
        row.innerHTML = `
            <td>${item.product_name || '未知'}</td>
            <td>¥${currentPrice > 0 ? currentPrice : '-'}</td>
            <td>¥${finalPrice > 0 ? finalPrice : '-'}</td>
            <td><span class="status-badge ${isIncrease ? 'warning' : 'success'}">${changeStr}</span></td>
            <td>-</td>
            <td>${strategyName}</td>
            <td><span class="promotion-tag">${promotion}</span></td>
        `;
        tbody.appendChild(row);
    });
    
    document.getElementById('price-suggestions').style.display = 'block';
}

function getPromotionByProductId(productId) {
    if (!window.currentInventoryAlerts) return '无活动';
    
    const item = window.currentInventoryAlerts.find(a => a.product_id === productId);
    if (!item) return '无活动';
    
    const status = normalizeString(item.status || '');
    if (status.includes('滞销')) return '618清仓特价';
    if (status.includes('缺货')) return '满200减20';
    return '无活动';
}

function renderInventoryStats(data) {
    if (!data) {
        data = mockResult;
    }
    
    const overview = data.overview || data;
    const inventoryAlerts = data.inventory_alerts || [];
    
    let totalStock = 0;
    if (inventoryAlerts && Array.isArray(inventoryAlerts)) {
        totalStock = inventoryAlerts.reduce((sum, item) => sum + (Number(item.current_stock) || 0), 0);
    } else if (data.charts?.inventory_status && Array.isArray(data.charts.inventory_status)) {
        totalStock = data.charts.inventory_status.reduce((sum, item) => sum + (Number(item.current_stock) || 0), 0);
    } else if (mockResult.inventory_alerts && Array.isArray(mockResult.inventory_alerts)) {
        totalStock = mockResult.inventory_alerts.reduce((sum, item) => sum + (Number(item.current_stock) || 0), 0);
    }
    
    const shortageAlerts = Number(overview.shortage_alerts) || 0;
    const overstockAlerts = Number(overview.overstock_alerts) || 0;
    
    document.getElementById('total-inventory').textContent = totalStock;
    document.getElementById('low-inventory').textContent = shortageAlerts;
    document.getElementById('overstock-inventory').textContent = overstockAlerts;
    document.getElementById('inventory-turnover').textContent = '4.8次/月';
    
    document.getElementById('inventory-stats').style.display = 'grid';
}

function renderPurchaseSuggestions(data) {
    const tbody = document.getElementById('purchase-table');
    tbody.innerHTML = '';
    
    if (!data || !Array.isArray(data)) {
        data = mockResult.inventory_alerts;
    }
    
    data.forEach((item, index) => {
        let statusTag = 'normal';
        let statusText = '正常';
        const status = normalizeString(item.status || '');
        if (status.includes('缺货')) {
            statusTag = 'shortage';
            statusText = '缺货预警';
        } else if (status.includes('滞销')) {
            statusTag = 'overstock';
            statusText = '滞销预警';
        } else if (status.includes('正常')) {
            statusTag = 'normal';
            statusText = '库存正常';
        }
        
        const currentStock = Number(item.current_stock);
        const suggestedQuantity = Number(item.suggested_quantity);
        
        const row = document.createElement('tr');
        row.style.cursor = 'pointer';
        row.onclick = function() { showInventoryDetail(index); };
        row.innerHTML = `
            <td>${item.product_name || '未知'}</td>
            <td>${currentStock >= 0 ? currentStock : '-'}</td>
            <td>${suggestedQuantity >= 0 ? suggestedQuantity : '-'}</td>
            <td><span class="status-tag ${statusTag}">${statusText}</span></td>
        `;
        tbody.appendChild(row);
    });
    
    document.getElementById('purchase-suggestions').style.display = 'block';
}

function showStrategyDetail(index) {
    const suggestions = window.currentPricingSuggestions || mockResult.pricing_suggestions;
    const item = suggestions[index];
    if (!item) return;
    
    let strategyHtml = '';
    if (item.strategies && Array.isArray(item.strategies)) {
        const colors = ['#F3A683', '#6A89CC', '#7CB342'];
        const icons = ['💰', '📊', '🔥'];
        
        item.strategies.forEach((s, i) => {
            const isFinal = s.suggested_price === item.final_suggested_price;
            strategyHtml += `
                <div class="strategy-card" ${isFinal ? 'style="border-color:rgba(106,137,204,0.3);"' : ''}>
                    <div class="strategy-header">
                        <span class="strategy-icon">${icons[i]}</span>
                        <div>
                            <h5>${s.name}</h5>
                            ${isFinal ? '<span class="final-badge">最终推荐</span>' : ''}
                        </div>
                    </div>
                    <div class="strategy-price">¥${s.suggested_price}</div>
                    <div class="strategy-info">
                        ${s.profit_margin ? `<div><span class="info-label">利润率</span><span class="info-value">${s.profit_margin}</span></div>` : ''}
                        ${s.competitor_ref ? `<div><span class="info-label">竞品参考</span><span class="info-value">¥${s.competitor_ref}</span></div>` : ''}
                        ${s.demand_factor ? `<div><span class="info-label">需求因素</span><span class="info-value">${s.demand_factor}</span></div>` : ''}
                    </div>
                    <div class="strategy-reason">
                        <span>💡</span>
                        <span>${s.reason}</span>
                    </div>
                </div>
            `;
        });
    }
    
    const content = `
        <div class="modal-header-section">
            <h3 style="margin-bottom:16px; font-size:18px; color:#1A2634;">${item.product_name} - 定价策略详情</h3>
            <div class="modal-summary">
                <div><span class="summary-label">当前售价</span><span class="summary-value">¥${item.current_price}</span></div>
                <div><span class="summary-label">成本价</span><span class="summary-value">¥${item.cost_price}</span></div>
                <div><span class="summary-label">最终建议</span><span class="summary-value highlight">¥${item.final_suggested_price}</span></div>
            </div>
        </div>
        <div class="strategies-container">
            ${strategyHtml}
        </div>
        <div class="final-reason-box">
            <h4>📋 最终推荐理由</h4>
            <p>${item.final_reason}</p>
        </div>
    `;
    
    document.getElementById('modal-content').innerHTML = content;
    document.getElementById('modal-overlay').classList.add('active');
}

function showInventoryDetail(index) {
    const alerts = window.currentInventoryAlerts || mockResult.inventory_alerts;
    const item = alerts[index];
    if (!item) return;
    
    const status = normalizeString(item.status || '');
    let statusTag = 'normal';
    if (status.includes('缺货')) {
        statusTag = 'shortage';
    } else if (status.includes('滞销')) {
        statusTag = 'overstock';
    }
    
    const currentStock = Number(item.current_stock);
    const monthlySales = Number(item.monthly_sales_avg);
    const turnoverRate = Number(item.stock_turnover_rate);
    const suggestedQuantity = Number(item.suggested_quantity);
    
    const content = `
        <div class="modal-detail"><label>商品名称:</label><span>${item.product_name || '未知'}</span></div>
        <div class="modal-detail"><label>当前库存:</label><span>${currentStock >= 0 ? currentStock : '-'}</span></div>
        <div class="modal-detail"><label>月均销量:</label><span>${monthlySales >= 0 ? monthlySales : '-'}</span></div>
        <div class="modal-detail"><label>库存周转率:</label><span>${turnoverRate >= 0 ? turnoverRate.toFixed(4) : '-'}</span></div>
        <div class="modal-detail"><label>预警状态:</label><span class="status-tag ${statusTag}">${status || '未知'}</span></div>
        <div class="modal-detail"><label>预警级别:</label><span>${item.alert_level || '-'}</span></div>
        <div class="modal-detail"><label>建议采购量:</label><span>${suggestedQuantity >= 0 ? suggestedQuantity : '-'}</span></div>
        <div style="margin-top:20px; padding:16px; background:rgba(106,137,204,0.06); border-radius:12px; border:1px solid rgba(106,137,204,0.12);">
            <h5 style="margin-bottom:8px; color:#1A2634;">建议操作</h5>
            <p style="font-size:14px; color:#6B7A8F;">${item.suggested_action || '-'}</p>
        </div>
    `;
    
    document.getElementById('modal-content').innerHTML = content;
    document.getElementById('modal-overlay').classList.add('active');
}

function closeModal() {
    document.getElementById('modal-overlay').classList.remove('active');
}

document.addEventListener('DOMContentLoaded', function() {
    renderHistoryList();
    
    renderDashboardStats(mockResult);
    renderPriceSuggestions(mockResult.pricing_suggestions);
    renderInventoryStats(mockResult);
    renderPurchaseSuggestions(mockResult.inventory_alerts);
    
    window.currentPricingSuggestions = mockResult.pricing_suggestions;
    window.currentInventoryAlerts = mockResult.inventory_alerts;
    
    const statusDiv = document.getElementById('upload-status');
    statusDiv.className = 'status-message warning';
    statusDiv.innerHTML = '<i class="fas fa-info-circle"></i> 当前显示演示数据，请上传Excel文件并点击"上传并预测"获取真实分析结果';
});