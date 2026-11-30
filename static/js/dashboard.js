document.addEventListener('DOMContentLoaded', async function () {
    const selHoras = document.getElementById('filtro-horas');
    const aviso = document.getElementById('sem-dados');
    const areaGrafico = document.getElementById('area-grafico');
    const cores = ['#2563eb', '#16a34a', '#dc2626', '#d97706', '#7c3aed', '#0891b2'];
    let grafico = null;
    let estacoes = [];
    let consulta = 0; // descarta respostas antigas quando o usuário troca o filtro rapidamente

    async function carregarGrafico() {
        const atual = ++consulta;
        try {
            const series = await Promise.all(estacoes.map((e) =>
                Hidro.getJSON('/api/stations/' + encodeURIComponent(e.id) + '/series/?metric=level&hours=' + selHoras.value)));
            if (atual !== consulta) return;
            if (grafico) { grafico.destroy(); grafico = null; }
            const datasets = series.map((s, i) => ({
                label: estacoes[i].name, data: Hidro.pontos(s), borderColor: cores[i % cores.length],
                backgroundColor: cores[i % cores.length], borderWidth: 3, tension: 0.35,
                pointRadius: 0, pointHoverRadius: 6, pointHoverBorderWidth: 2, pointHoverBorderColor: '#fff', fill: false,
            })).filter((d) => d.data.length);
            if (!datasets.length) {
                Hidro.avisar(aviso, areaGrafico, 'info', 'Não há observações de nível disponíveis para o período.');
                return;
            }
            Hidro.mostrarGrafico(aviso, areaGrafico);
            grafico = new Chart(document.getElementById('grafico'), {
                type: 'line', data: { datasets: datasets }, options: Hidro.opcoes('m', 'Nível do rio'),
            });
        } catch (erro) {
            if (atual !== consulta) return;
            if (grafico) { grafico.destroy(); grafico = null; }
            Hidro.avisar(aviso, areaGrafico, 'danger', erro.message);
        }
    }

    try {
        estacoes = await Hidro.getAll('/api/stations/');
        const resumos = await Promise.all(estacoes.map((e) => Hidro.getJSON('/api/stations/' + encodeURIComponent(e.id) + '/summary/')));
        document.getElementById('total-estacoes').textContent = resumos.length;
        document.getElementById('total-observacoes').textContent =
            resumos.reduce((soma, r) => soma + r.observations_count, 0);
        document.getElementById('tabela-estacoes').innerHTML = resumos.map((r) => {
            const n = r.latest.level, c = r.latest.rain;
            return '<tr><td><a href="/station/' + encodeURIComponent(r.id) + '/">' + Hidro.esc(r.name) + '</a></td><td>' +
                Hidro.esc(r.river) + '</td><td>' + (n ? Hidro.esc(n.value) + ' ' + Hidro.esc(n.unit) : '—') + '</td><td>' +
                (c ? Hidro.esc(c.value) + ' ' + Hidro.esc(c.unit) : '—') + '</td></tr>';
        }).join('');
        selHoras.addEventListener('change', carregarGrafico);
        if (estacoes.length) carregarGrafico();
        else Hidro.avisar(aviso, areaGrafico, 'info', 'Não há observações de nível disponíveis para o período.');
    } catch (erro) {
        Hidro.avisar(aviso, areaGrafico, 'danger', erro.message);
    }
});
