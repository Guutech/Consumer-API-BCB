
async function buscarIndicador(codigo) {

    const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${codigo}/dados/ultimos/1?formato=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Erro ao consultar série ${codigo}`);
    }

    const dados = await response.json();

    return dados[0];
}


async function carregarIndicadores() {

    try {

        // Consumindo as três APIs simultaneamente

        const [ipca, selic, dolar] = await Promise.all([

            buscarIndicador(433),
            buscarIndicador(432),
            buscarIndicador(1)

        ]);

        // Exibindo IPCA

        document.getElementById("ipca").innerText =
            `${Number(ipca.valor).toFixed(2)}%`;

        document.getElementById("data-ipca").innerText =
            `Referência: ${ipca.data}`;


        // Exibindo Selic

        document.getElementById("selic").innerText =
            `${Number(selic.valor).toFixed(2)}%`;

        document.getElementById("data-selic").innerText =
            `Referência: ${selic.data}`;


        // Exibindo Dólar

        document.getElementById("dolar").innerText =
            Number(dolar.valor).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

        document.getElementById("data-dolar").innerText =
            `Referência: ${dolar.data}`;


    } catch (error) {

        console.error("Erro ao carregar indicadores:", error);

    }

}

carregarIndicadores();
