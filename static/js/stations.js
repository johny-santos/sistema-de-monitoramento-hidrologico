document.addEventListener('DOMContentLoaded', async function () {
    const grade = document.getElementById('stations-grid');
    const imagensPorEstacao = {
        'EST-01': 's1.jpg',
        'EST-02': 's2.jpg',
        'EST-03': 's3.jpg',
    };

    function leitura(rotulo, obs) {
        if (!obs) return '<li class="text-muted">' + rotulo + ': sem leituras</li>';
        return '<li>' + rotulo + ': <strong>' + obs.value + ' ' + obs.unit + '</strong> <small class="text-muted">(' +
            Hidro.formatarData(obs.observed_at) + ' UTC)</small></li>';
    }

    try {
        const estacoes = await Hidro.getAll('/api/stations/');

        if (!estacoes.length) {
            grade.innerHTML = '<div class="col-12"><div class="alert alert-info">Nenhuma estação cadastrada.</div></div>';
            return;
        }

        const resumos = await Promise.all(estacoes.map((e) => Hidro.getJSON('/api/stations/' + e.id + '/summary/')));

        const baseImagens = grade.dataset.imageBase;
        grade.innerHTML = resumos.map((r) => {
            const arquivoImagem = imagensPorEstacao[r.id];
            const cabecalhoImagem = arquivoImagem
                ? '<div class="station-card-image"><img src="' + baseImagens + arquivoImagem + '" alt=""></div>'
                : '';

            return '<div class="col-12 col-md-6 col-xl-4"><div class="card h-100 shadow-sm">' + cabecalhoImagem +
                '<div class="card-body">' +
                '<span class="badge text-bg-primary mb-2">' + r.id + '</span>' +
                '<h5 class="card-title text-center">' + r.name + '</h5>' +
                '<p class="card-text text-muted mb-2"><i class="bi bi-water"></i> ' + r.river +
                '<br><i class="bi bi-geo-alt"></i> ' + r.municipality + '</p>' +
                '<ul class="list-unstyled mb-2">' + leitura('Nível', r.latest.level) + leitura('Chuva', r.latest.rain) + '</ul>' +
                '<small class="text-muted">' + r.observations_count + ' observações</small>' +
                '</div><div class="card-footer bg-white text-center"><a class="btn btn-info btn-sm text-white fw-bold" href="/station/' + r.id +
                '/">Saiba mais</a></div></div></div>';
        }).join('');
    } catch (erro) {
        Hidro.mostrarErro(grade, erro);
    }
});
