document.addEventListener('DOMContentLoaded', async function () {
    // Números reais: o campo "count" da API paginada traz o total de registros.
    try {
        const [estacoes, observacoes] = await Promise.all([
            Hidro.getJSON('/api/stations/'),
            Hidro.getJSON('/api/observations/'),
        ]);
        document.getElementById('sobre-estacoes').textContent = estacoes.count;
        document.getElementById('sobre-observacoes').textContent = observacoes.count;
    } catch (erro) {
        document.getElementById('sobre-estacoes').textContent = '—';
        document.getElementById('sobre-observacoes').textContent = '—';
    }
});
