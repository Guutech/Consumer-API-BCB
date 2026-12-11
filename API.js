
async function buscarIPCA() {

    const url = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/12?formato=json";

    try {

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Erro ao consultar API");
        }

        const dados = await response.json();

        const tabela = document.getElementById("tabela-ipca");

        dados.forEach(item => {

            tabela.innerHTML += `
                <tr>
                    <td>${item.data}</td>
                    <td>${item.valor}%</td>
                </tr>
            `;

        });

    } catch (error) {

        console.log("Erro:", error);

    }
}

buscarIPCA();
