const CODIGO_IPCA = 433;
const CODIGO_SELIC = 432;
const CODIGO_DOLAR = 1;

let graficoIPCAInstancia = null;
let graficoDolarInstancia = null;
let estaCarregando = false;

function formatarDataAPI(data) {
    const dia = String(data.getDate()).padStart(2, "0");
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const ano = data.getFullYear();
    return `${dia}/${mes}/${ano}`;
}

function converterDataParaTimestamp(dataTexto) {
    const [dia, mes, ano] = dataTexto.split("/").map(Number);
    return new Date(ano, mes - 1, dia).getTime();
}

function ordenarPorData(dados) {
    return [...dados].sort(
        (a, b) => converterDataParaTimestamp(a.data) - converterDataParaTimestamp(b.data)
    );
}

async function buscarIndicador(codigo, quantidade = 1) {
    let url = "";

    // A API SGS do Banco Central limita o endpoint /ultimos a no máximo 20 registros.
    // Para quantidades maiores (como 30 dias do dólar), consultamos por intervalo de datas.
    if (quantidade <= 20) {
        url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${codigo}/dados/ultimos/${quantidade}?formato=json`;
    } else {
        const dataFinal = new Date();
        const dataInicial = new Date();
        dataInicial.setDate(dataFinal.getDate() - (quantidade * 2 + 15));

        url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${codigo}/dados?formato=json&dataInicial=${formatarDataAPI(dataInicial)}&dataFinal=${formatarDataAPI(dataFinal)}`;
    }

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Erro HTTP ${response.status} ao consultar série ${codigo}`);
    }

    const dados = await response.json();

    if (!Array.isArray(dados) || dados.length === 0) {
        throw new Error(`Nenhum dado retornado para a série ${codigo}`);
    }

    const dadosOrdenados = ordenarPorData(dados);
    return dadosOrdenados.slice(-quantidade);
}

function formatarPercentual(valor) {
    return `${Number(valor).toFixed(2).replace(".", ",")}%`;
}

function formatarMoedaBRL(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function definirEstadoCarregando(ativo) {
    const botaoAtualizar = document.getElementById("btn-atualizar");
    const statusAtualizacao = document.getElementById("status-atualizacao");
    const idsValores = ["ipca", "selic", "dolar"];
    const idsDatas = ["data-ipca", "data-selic", "data-dolar"];

    botaoAtualizar.disabled = ativo;
    botaoAtualizar.innerText = ativo ? "Atualizando..." : "Atualizar dados";

    if (ativo) {
        statusAtualizacao.innerText = "Consultando Banco Central...";
        idsValores.forEach((id) => {
            const elemento = document.getElementById(id);
            elemento.innerText = "Carregando...";
            elemento.classList.remove("valor-indisponivel");
            elemento.classList.add("valor-carregando");
        });

        idsDatas.forEach((id) => {
            document.getElementById(id).innerText = "Referência: aguardando...";
        });
    }
}

function mostrarErro(mensagem) {
    const caixaErro = document.getElementById("mensagem-erro");
    const textoErro = document.getElementById("texto-erro");

    textoErro.innerText = mensagem;
    caixaErro.hidden = false;
}

function ocultarErro() {
    const caixaErro = document.getElementById("mensagem-erro");
    caixaErro.hidden = true;
}

function aplicarEstadoErroNosCards() {
    const idsValores = ["ipca", "selic", "dolar"];
    const idsDatas = ["data-ipca", "data-selic", "data-dolar"];

    idsValores.forEach((id) => {
        const elemento = document.getElementById(id);
        elemento.innerText = "Indisponível";
        elemento.classList.remove("valor-carregando");
        elemento.classList.add("valor-indisponivel");
    });

    idsDatas.forEach((id) => {
        document.getElementById(id).innerText = "Referência: falha na consulta";
    });
}

function atualizarCards(ultimoIPCA, ultimaSelic, ultimoDolar) {
    const elIpca = document.getElementById("ipca");
    const elSelic = document.getElementById("selic");
    const elDolar = document.getElementById("dolar");

    elIpca.classList.remove("valor-carregando", "valor-indisponivel");
    elSelic.classList.remove("valor-carregando", "valor-indisponivel");
    elDolar.classList.remove("valor-carregando", "valor-indisponivel");

    elIpca.innerText = formatarPercentual(ultimoIPCA.valor);
    document.getElementById("data-ipca").innerText = `Referência: ${ultimoIPCA.data}`;

    elSelic.innerText = formatarPercentual(ultimaSelic.valor);
    document.getElementById("data-selic").innerText = `Referência: ${ultimaSelic.data}`;

    elDolar.innerText = formatarMoedaBRL(ultimoDolar.valor);
    document.getElementById("data-dolar").innerText = `Referência: ${ultimoDolar.data}`;
}

function renderizarGraficoIPCA(historicoIPCA) {
    const canvas = document.getElementById("graficoIPCA");
    const datas = historicoIPCA.map((item) => item.data);
    const valores = historicoIPCA.map((item) => Number(item.valor));

    if (graficoIPCAInstancia) {
        graficoIPCAInstancia.destroy();
    }

    graficoIPCAInstancia = new Chart(canvas, {
        type: "line",
        data: {
            labels: datas,
            datasets: [
                {
                    label: "IPCA (% mensal)",
                    data: valores,
                    borderColor: "#0b2545",
                    backgroundColor: "rgba(29, 95, 168, 0.10)",
                    borderWidth: 2.5,
                    pointBackgroundColor: "#1d5fa8",
                    pointBorderColor: "#ffffff",
                    pointBorderWidth: 1.5,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    tension: 0.2,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: "#0b2545",
                    padding: 10,
                    callbacks: {
                        label: (contexto) => `IPCA: ${formatarPercentual(contexto.parsed.y)}`
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: "#526277",
                        maxRotation: 45,
                        autoSkip: true,
                        maxTicksLimit: 6
                    }
                },
                y: {
                    grid: {
                        color: "#e6ecf5"
                    },
                    ticks: {
                        color: "#526277",
                        callback: (valor) => formatarPercentual(valor)
                    }
                }
            }
        }
    });
}

function renderizarGraficoDolar(historicoDolar) {
    const canvas = document.getElementById("graficoDolar");
    const datas = historicoDolar.map((item) => item.data);
    const valores = historicoDolar.map((item) => Number(item.valor));

    if (graficoDolarInstancia) {
        graficoDolarInstancia.destroy();
    }

    graficoDolarInstancia = new Chart(canvas, {
        type: "line",
        data: {
            labels: datas,
            datasets: [
                {
                    label: "Dólar (R$)",
                    data: valores,
                    borderColor: "#1d5fa8",
                    backgroundColor: "rgba(29, 95, 168, 0.10)",
                    borderWidth: 2.5,
                    pointBackgroundColor: "#0b2545",
                    pointBorderColor: "#ffffff",
                    pointBorderWidth: 1.5,
                    pointRadius: 2.5,
                    pointHoverRadius: 6,
                    tension: 0.2,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: "#0b2545",
                    padding: 10,
                    callbacks: {
                        label: (contexto) => `Cotação: ${formatarMoedaBRL(contexto.parsed.y)}`
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: "#526277",
                        maxRotation: 45,
                        autoSkip: true,
                        maxTicksLimit: 6
                    }
                },
                y: {
                    grid: {
                        color: "#e6ecf5"
                    },
                    ticks: {
                        color: "#526277",
                        callback: (valor) => formatarMoedaBRL(valor)
                    }
                }
            }
        }
    });
}

async function carregarIndicadores() {
    if (estaCarregando) {
        return;
    }

    estaCarregando = true;
    ocultarErro();
    definirEstadoCarregando(true);

    const statusAtualizacao = document.getElementById("status-atualizacao");

    try {
        // Consumindo os três indicadores simultaneamente sem requisições duplicadas
        const [historicoIPCA, historicoSelic, historicoDolar] = await Promise.all([
            buscarIndicador(CODIGO_IPCA, 12),
            buscarIndicador(CODIGO_SELIC, 1),
            buscarIndicador(CODIGO_DOLAR, 30)
        ]);

        const ultimoIPCA = historicoIPCA[historicoIPCA.length - 1];
        const ultimaSelic = historicoSelic[historicoSelic.length - 1];
        const ultimoDolar = historicoDolar[historicoDolar.length - 1];

        atualizarCards(ultimoIPCA, ultimaSelic, ultimoDolar);

        if (typeof Chart === "undefined") {
            mostrarErro("Os indicadores foram carregados, mas a biblioteca Chart.js não pôde ser inicializada.");
        } else {
            renderizarGraficoIPCA(historicoIPCA);
            renderizarGraficoDolar(historicoDolar);
        }

        const agora = new Date().toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
        statusAtualizacao.innerText = `Atualizado às ${agora}`;
    } catch (error) {
        console.error("Erro ao carregar indicadores:", error);
        aplicarEstadoErroNosCards();
        statusAtualizacao.innerText = "Falha na última consulta";
        mostrarErro("Não foi possível consultar a API do Banco Central no momento. Tente novamente em instantes.");
    } finally {
        estaCarregando = false;
        definirEstadoCarregando(false);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("btn-atualizar").addEventListener("click", carregarIndicadores);
    document.getElementById("btn-tentar-novamente").addEventListener("click", carregarIndicadores);
    carregarIndicadores();
});
