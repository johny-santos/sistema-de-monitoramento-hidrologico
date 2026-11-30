document.addEventListener('DOMContentLoaded', function () {
    const grade = document.getElementById('stations-grid');
    const busca = document.getElementById('busca');
    let temporizador = null;
    let consulta = 0;

    // Usa o filtro "search" que a API já oferece (nome, rio ou município).
    async function carregar() {
        const atual = ++consulta;
        const termo = busca.value.trim();
        const url = '/api/stations/' + (termo ? '?search=' + encodeURIComponent(termo) : '');
        try {
            const estacoes = await Hidro.getAll(url);
            const resumos = await Promise.all(estacoes.map((e) => Hidro.getJSON('/api/stations/' + encodeURIComponent(e.id) + '/summary/')));
            if (atual !== consulta) return; // resposta antiga: ignora
            if (!resumos.length) {
                grade.innerHTML = '<div class="col-12"><div class="alert alert-info">' +
                    (termo ? 'Nenhuma estação encontrada para "' + Hidro.esc(termo) + '".' : 'Nenhuma estação cadastrada.') +
                    '</div></div>';
                return;
            }
            grade.innerHTML = resumos.map((r, i) => Hidro.cardEstacao(r, i)).join('');
        } catch (erro) {
            Hidro.mostrarErro(grade, erro);
        }
    }

    busca.addEventListener('input', function () {
        clearTimeout(temporizador);
        temporizador = setTimeout(carregar, 300);
    });
    carregar();
});
