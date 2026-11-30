// Funções compartilhadas pelas páginas (JavaScript puro).
const Hidro = {
    ROTULOS: { level: 'Nível do rio', rain: 'Precipitação' },

    // Escapa texto vindo da API antes de montar HTML (evita injeção de HTML/XSS).
    esc(valor) {
        return String(valor).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },

    // Mostra uma mensagem no lugar do gráfico, sem destruir o <canvas>.
    avisar(aviso, area, tipo, texto) {
        aviso.className = 'alert alert-' + tipo;
        aviso.textContent = texto;
        area.classList.add('d-none');
    },

    // Volta a exibir o gráfico e esconde a mensagem.
    mostrarGrafico(aviso, area) {
        aviso.className = 'alert alert-info d-none';
        area.classList.remove('d-none');
    },

    async getJSON(url) {
        const resp = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!resp.ok) throw new Error('Falha ao consultar ' + url + ' (HTTP ' + resp.status + ')');
        return resp.json();
    },

    // Percorre a paginação do DRF e devolve todos os resultados.
    async getAll(url) {
        let itens = [];
        while (url) {
            const pagina = await Hidro.getJSON(url);
            itens = itens.concat(pagina.results);
            url = pagina.next;
        }
        return itens;
    },

    formatarData(valor) {
        return new Date(valor).toLocaleString('pt-BR', {
            timeZone: 'UTC', day: '2-digit', month: '2-digit',
            hour: '2-digit', minute: '2-digit',
        });
    },

    formatarDataCompleta(valor) {
        return new Date(valor).toLocaleString('pt-BR', { timeZone: 'UTC' }) + ' UTC';
    },

    // Opções comuns de gráfico de linha: eixo X temporal numérico (UTC).
    opcoes(unidade, rotuloY) {
        return {
            responsive: true,
            maintainAspectRatio: false,
            parsing: false,
            interaction: { mode: 'x', intersect: false },
            font: { family: 'Arial, Helvetica, sans-serif' },
            scales: {
                x: {
                    type: 'linear',
                    title: { display: true, text: 'Data e hora (UTC)', color: '#829ab1' },
                    ticks: { maxTicksLimit: 8, color: '#829ab1', callback: (v) => Hidro.formatarData(v) },
                    grid: { color: 'rgba(130, 154, 177, 0.15)' },
                },
                y: {
                    title: { display: true, text: rotuloY + ' (' + unidade + ')', color: '#829ab1' },
                    ticks: { color: '#829ab1' },
                    grid: { color: 'rgba(130, 154, 177, 0.15)' },
                },
            },
            plugins: {
                legend: {
                    position: 'top',
                    align: 'end',
                    labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 18, color: '#243447' },
                },
                tooltip: {
                    backgroundColor: 'rgba(16, 42, 67, 0.95)',
                    padding: 12,
                    cornerRadius: 10,
                    boxPadding: 5,
                    usePointStyle: true,
                    titleColor: '#cbd5e1',
                    bodyColor: '#fff',
                    callbacks: {
                        title: (itens) => Hidro.formatarDataCompleta(itens[0].parsed.x),
                        label: (item) => item.dataset.label + ': ' + item.parsed.y + ' ' + unidade,
                    },
                },
            },
        };
    },

    // Preenchimento em degradê vertical para gráficos de linha (Chart.js chama a função com o contexto).
    degrade(r, g, b) {
        return function (contexto) {
            const area = contexto.chart.chartArea;
            if (!area) return 'rgba(' + r + ',' + g + ',' + b + ',0.15)';
            const grad = contexto.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
            grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',0.40)');
            grad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0.02)');
            return grad;
        };
    },

    pontos(serie) {
        return serie.points.map((p) => ({ x: Date.parse(p.observed_at), y: p.value }));
    },

    // Escolhe uma das 5 fotos a partir do número do id (EST-01 -> 1), igual em todas as páginas.
    imagem(id, padrao) {
        const n = parseInt(String(id).replace(/\D/g, ''), 10);
        const base = isNaN(n) ? (padrao || 0) + 1 : n;
        return '/static/img/estacao-' + (((base - 1) % 5 + 5) % 5 + 1) + '.jpg';
    },

    // Card de estação (imagem ilustrativa fictícia + dados reais do summary/).
    cardEstacao(r, indice) {
        function leitura(icone, rotulo, obs) {
            if (!obs) return '<div class="station-metric text-muted"><i class="bi ' + icone + '"></i>' + rotulo + ': sem leituras</div>';
            return '<div class="station-metric"><i class="bi ' + icone + '"></i><span>' + rotulo + ': <strong>' +
                Hidro.esc(obs.value) + ' ' + Hidro.esc(obs.unit) + '</strong></span><small>' + Hidro.formatarData(obs.observed_at) + ' UTC</small></div>';
        }
        const img = Hidro.imagem(r.id, indice);
        return '<div class="col-12 col-md-6 col-xl-4"><div class="card station-card h-100">' +
            '<div class="station-card-media"><img src="' + img + '" alt="Foto ilustrativa da ' + Hidro.esc(r.name) + '" loading="lazy">' +
            '<span class="station-card-badge">' + Hidro.esc(r.id) + '</span></div>' +
            '<div class="card-body">' +
            '<h5 class="card-title">' + Hidro.esc(r.name) + '</h5>' +
            '<p class="card-text text-muted mb-3"><i class="bi bi-water"></i> ' + Hidro.esc(r.river) +
            ' &middot; <i class="bi bi-geo-alt"></i> ' + Hidro.esc(r.municipality) + '</p>' +
            '<div class="d-grid gap-2 mb-3">' + leitura('bi-moisture', 'Nível', r.latest.level) +
            leitura('bi-cloud-rain', 'Chuva', r.latest.rain) + '</div>' +
            '<small class="text-muted">' + Hidro.esc(r.observations_count) + ' observações registradas</small>' +
            '</div><div class="card-footer bg-white"><a class="btn btn-primary" href="/station/' + encodeURIComponent(r.id) +
            '/">Saber mais <i class="bi bi-arrow-right"></i></a></div></div></div>';
    },

    // Mensagem de erro em um contêiner qualquer (texto puro, sem HTML).
    mostrarErro(elemento, erro) {
        const caixa = document.createElement('div');
        caixa.className = 'alert alert-danger';
        caixa.textContent = erro.message;
        elemento.replaceChildren(caixa);
    },
};
