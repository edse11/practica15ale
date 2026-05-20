/**
 * Lógica principal del Dashboard Financiero
 * Práctica 14: Consumo de APIs Externas
 * API utilizada: CoinCap (https://api.coincap.io/v2/assets)
 */

document.addEventListener('DOMContentLoaded', () => {
    // Referencias al DOM
    const tableBody = document.getElementById('crypto-table-body');
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = refreshBtn.querySelector('i');
    
    // Referencias para las tarjetas principales
    const btcPriceEl = document.getElementById('btc-price');
    const btcChangeEl = document.getElementById('btc-change');
    const ethPriceEl = document.getElementById('eth-price');
    const ethChangeEl = document.getElementById('eth-change');
    const globalTrendEl = document.getElementById('global-trend');

    // Configuración
    const API_URL = 'https://api.coinlore.net/api/tickers/?start=0&limit=15';
    const REFRESH_INTERVAL = 30000; // 30 segundos

    /**
     * Utilidades de Formateo
     */
    const formatCurrency = (value) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: value < 1 ? 4 : 2 // Muestra más decimales para monedas pequeñas
        }).format(value);
    };

    const formatCompactNumber = (number) => {
        return new Intl.NumberFormat('en-US', {
            notation: "compact",
            compactDisplay: "short",
            maximumFractionDigits: 2
        }).format(number);
    };

    const createPercentageBadge = (value, isGradientCard = false) => {
        const num = parseFloat(value);
        const isPositive = num >= 0;
        
        const iconClass = isPositive ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down';
        const colorClass = isPositive ? 'positive' : 'negative';
        
        // Si está en la tarjeta con gradiente (Tendencia Global), no aplicamos las clases de color estándar
        const finalClass = isGradientCard ? '' : colorClass;
        
        return `<i class="fa-solid ${iconClass}"></i> ${Math.abs(num).toFixed(2)}%`;
    };

    const applyPercentageStyle = (element, value, isGradientCard = false) => {
        element.innerHTML = createPercentageBadge(value, isGradientCard);
        
        if (!isGradientCard) {
            element.className = 'change-badge ' + (parseFloat(value) >= 0 ? 'positive' : 'negative');
        }
    };

    /**
     * Función principal para consumir la API (Asíncrona - Fetch)
     */
    const fetchMarketData = async () => {
        try {
            // Feedback visual de actualización
            refreshIcon.classList.add('fa-spin');
            
            // 1. Petición asíncrona a la API de CoinCap
            const response = await fetch(API_URL);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            // 2. Parseo de respuesta a JSON
            const data = await response.json();
            
            // Adaptar formato de CoinLore a lo esperado por la UI
            const assets = data.data.map(item => ({
                symbol: item.symbol,
                name: item.name,
                priceUsd: item.price_usd,
                changePercent24Hr: item.percent_change_24h,
                marketCapUsd: item.market_cap_usd,
                volumeUsd24Hr: item.volume24
            }));

            // 3. Renderizar la información externa
            updateTopCards(assets);
            renderMarketTable(assets);

        } catch (error) {
            console.error('Error al consumir la API:', error);
            showErrorInTable();
        } finally {
            // Detener el icono de carga después de un mínimo de tiempo para feedback visual
            setTimeout(() => {
                refreshIcon.classList.remove('fa-spin');
            }, 600);
        }
    };

    /**
     * Actualiza las tarjetas superiores del dashboard
     */
    const updateTopCards = (assets) => {
        // Encontrar BTC y ETH
        const btc = assets.find(a => a.symbol === 'BTC');
        const eth = assets.find(a => a.symbol === 'ETH');

        // Actualizar Bitcoin
        if (btc) {
            btcPriceEl.textContent = formatCurrency(btc.priceUsd);
            btcPriceEl.classList.remove('loading-text');
            applyPercentageStyle(btcChangeEl, btc.changePercent24Hr);
        }
        
        // Actualizar Ethereum
        if (eth) {
            ethPriceEl.textContent = formatCurrency(eth.priceUsd);
            ethPriceEl.classList.remove('loading-text');
            applyPercentageStyle(ethChangeEl, eth.changePercent24Hr);
        }

        // Calcular y actualizar Tendencia Global (Promedio del top 15)
        if (assets.length > 0) {
            const avgChange = assets.reduce((acc, curr) => acc + parseFloat(curr.changePercent24Hr), 0) / assets.length;
            
            // Determinar si el mercado en general sube o baja
            const trendLabel = avgChange >= 0 ? "Mercado Alcista" : "Mercado Bajista";
            
            globalTrendEl.textContent = trendLabel;
            globalTrendEl.classList.remove('loading-text');
            
            // El badge inferior en la tarjeta global muestra el porcentaje promedio
            const globalBadge = globalTrendEl.nextElementSibling;
            globalBadge.innerHTML = `<i class="fa-solid ${avgChange >= 0 ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down'}"></i> Promedio ${Math.abs(avgChange).toFixed(2)}%`;
        }
    };

    /**
     * Genera dinámicamente las filas de la tabla con los datos obtenidos
     */
    const renderMarketTable = (assets) => {
        // Limpiar tabla
        tableBody.innerHTML = '';
        
        assets.forEach((asset, index) => {
            const row = document.createElement('tr');
            
            // Iconos oficiales provistos por CoinCap en su CDN
            const iconUrl = `https://assets.coincap.io/assets/icons/${asset.symbol.toLowerCase()}@2x.png`;
            
            const changeVal = parseFloat(asset.changePercent24Hr);
            const isPositive = changeVal >= 0;
            const changeClass = isPositive ? 'positive' : 'negative';
            const changeIcon = isPositive ? 'fa-caret-up' : 'fa-caret-down';

            row.innerHTML = `
                <td>${index + 1}</td>
                <td>
                    <div class="asset-cell">
                        <div class="asset-icon-small">
                            <img src="${iconUrl}" alt="${asset.name}" 
                                 onerror="this.src='https://ui-avatars.com/api/?name=${asset.symbol}&background=random&color=fff&rounded=true'">
                        </div>
                        <div class="asset-details">
                            <span class="asset-name">${asset.name}</span>
                            <span class="asset-symbol">${asset.symbol}</span>
                        </div>
                    </div>
                </td>
                <td class="text-right price-cell">${formatCurrency(asset.priceUsd)}</td>
                <td class="text-right">
                    <div class="change-cell ${changeClass}">
                        <i class="fa-solid ${changeIcon}"></i>
                        ${Math.abs(changeVal).toFixed(2)}%
                    </div>
                </td>
                <td class="text-right metric-cell">$${formatCompactNumber(asset.marketCapUsd)}</td>
                <td class="text-right metric-cell">$${formatCompactNumber(asset.volumeUsd24Hr)}</td>
            `;
            
            tableBody.appendChild(row);
        });
    };

    /**
     * Muestra mensaje de error en la tabla si falla la petición
     */
    const showErrorInTable = () => {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="table-loading" style="color: var(--accent-red) !important;">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    Error al cargar los datos del mercado. Por favor, intenta nuevamente más tarde.
                </td>
            </tr>
        `;
        
        [btcPriceEl, ethPriceEl, globalTrendEl].forEach(el => {
            el.textContent = 'Error';
            el.classList.remove('loading-text');
        });
    };

    // Listeners de eventos
    refreshBtn.addEventListener('click', fetchMarketData);

    // Carga inicial
    fetchMarketData();

    // Refresco automático periódico para simular "Tiempo real"
    setInterval(fetchMarketData, REFRESH_INTERVAL);
});
