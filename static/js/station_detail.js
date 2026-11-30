document.addEventListener('DOMContentLoaded', function () {
    const raiz = document.getElementById('station-detail');
    const id = raiz.dataset.stationId;
    const idUrl = encodeURIComponent(id);
    const selMetrica = document.getElementById('filtro-metrica');
    const selHoras = document.getElementById('filtro-horas');
    const aviso = document.getElementById('sem-dados');
    const areaGrafico = document.getElementById('area-grafico');
    const corpoTabela = document.getElementById('tabela-leituras');
    const tendencia = document.getElementById('tendencia');
    let grafico = null;
    let consulta = 0; // descarta respostas antigas quando o usuário troca o filtro rapidamente

    document.getElementById('hero-img').src = Hidro.imagem(id);

    // Apresentação apenas: compara a última leitura da janela com a primeira.
    function mostrarTendencia(pontos) {
        if (pontos.length < 2) { tendencia.textContent = ''; return; }
        const delta = Math.round((pontos[pontos.length - 1].y - pontos[0].y) * 100) / 100;
        if (delta > 0) tendencia.innerHTML = '<span class="badge text-bg-danger"><i class="bi bi-arrow-up-right"></i> Elevação (+' + delta + ')</span>';
        else if (delta < 0) tendencia.innerHTML = '<span class="badge text-bg-success"><i class="bi bi-arrow-down-right"></i> Redução (' + delta + ')</span>';
        else tendencia.innerHTML = '<span class="badge text-bg-secondary"><i class="bi bi-dash"></i> Estável</span>';
    }

    function limpar() {
        if (grafico) { grafico.destroy(); grafico = null; }
        corpoTabela.replaceChildren();
        tendencia.textContent = '';
    }

    async function carregarSerie() {
        const atual = ++consulta;
        const metrica = selMetrica.value;
        try {
            const serie = await Hidro.getJSON('/api/stations/' + idUrl + '/series/?metric=' + metrica + '&hours=' + selHoras.value);
            if (atual !== consulta) return;
            limpar();
            if (serie.count === 0) {
                Hidro.avisar(aviso, areaGrafico, 'info', 'Não há observações disponíveis para esta estação e métrica.');
                return;
            }
            Hidro.mostrarGrafico(aviso, areaGrafico);
            const pontos = Hidro.pontos(serie);
            grafico = new Chart(document.getElementById('grafico'), {
                type: 'line',
                data: { datasets: [{
                    label: Hidro.ROTULOS[metrica], data: pontos,
                    borderColor: metrica === 'rain' ? '#0891b2' : '#2563eb',
                    backgroundColor: metrica === 'rain' ? Hidro.degrade(8, 145, 178) : Hidro.degrade(37, 99, 235),
                    borderWidth: 2.5, fill: true, tension: 0.3, pointRadius: 0, pointHoverRadius: 5,
                }] },
                options: Hidro.opcoes(serie.unit, Hidro.ROTULOS[metrica]),
            });
            mostrarTendencia(pontos);
            corpoTabela.innerHTML = serie.points.slice(-10).reverse().map((p) =>
                '<tr><td>' + Hidro.formatarDataCompleta(p.observed_at) + '</td><td>' + Hidro.esc(p.value) + ' ' + Hidro.esc(p.unit) + '</td></tr>'
            ).join('');
        } catch (erro) {
            if (atual !== consulta) return;
            limpar();
            Hidro.avisar(aviso, areaGrafico, 'danger', erro.message);
        }
    }

    async function carregarEstacao() {
        try {
            const r = await Hidro.getJSON('/api/stations/' + idUrl + '/summary/');
            document.getElementById('estacao-nome').textContent = r.name + ' (' + r.id + ')';
            document.getElementById('estacao-local').textContent = r.river + ' — ' + r.municipality;
            document.getElementById('estacao-total').textContent = r.observations_count;
            ['level', 'rain'].forEach(function (m) {
                const o = r.latest[m];
                document.getElementById('ultimo-' + m).textContent = o ? o.value + ' ' + o.unit : 'sem leituras';
            });
        } catch (erro) {
            document.getElementById('estacao-nome').textContent = 'Estação não encontrada';
            document.getElementById('estacao-local').textContent = erro.message;
        }
    }

    selMetrica.addEventListener('change', carregarSerie);
    selHoras.addEventListener('change', carregarSerie);
    carregarEstacao();
    carregarSerie();
});
