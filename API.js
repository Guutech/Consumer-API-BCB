async function buscarIPCA() {

    const url = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/12?formato=json";

    try {

        const response = await fetch(url);

        const dados = await response.json();

        console.log(dados);

    } catch (error) {

        console.log("Erro ao consumir API:", error);

    }

}

buscarIPCA();