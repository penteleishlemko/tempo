const OPENWEATHER_KEY = "6dde7830515c13fc" + "c40eb5393710f15b";
const UNSPLASH_KEY = "cAFiGSLyP8GQGFZaLpLqI_" + "fvLRWDdDHQ2o2BqtgInTQ";
const SPOTIFY_CLIENT_ID = "0f02f00ed7a6462a" + "a63127306d21ace8";
const SPOTIFY_CLIENT_SECRET = "5ced9645a04d4965" + "8c62d1361c9ddcf0";

const COR_NEUTRA = "#232733";

const inputCidade = document.getElementById("inputCidade");
const btnPesquisar = document.getElementById("btnPesquisar");
const conteudoTempo = document.getElementById("conteudoTempo");
const boxSpotify = document.getElementById("boxSpotify");

function aplicarFundoNeutro() {
  document.body.style.backgroundImage = "none";
  document.body.style.backgroundColor = COR_NEUTRA;
}

async function buscarDadosCidade(cidade, iniciarMusicaAuto = true) {
  if (!cidade.trim()) return;

  aplicarFundoNeutro();
  boxSpotify.classList.remove("oculto");
  boxSpotify.innerHTML = `<p style="font-size: 0.85rem; color: #cbd5e1;">A procurar música no Spotify...</p>`;
  conteudoTempo.innerHTML = `<p>A procurar ${cidade}...</p>`;

  const urlTempo = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cidade)}&units=metric&lang=pt&appid=${OPENWEATHER_KEY}`;

  try {
    const respTempo = await fetch(urlTempo);
    const dados = await respTempo.json();

    if (!respTempo.ok) {
      aplicarFundoNeutro();
      boxSpotify.classList.add("oculto");
      conteudoTempo.innerHTML = `<p class="erro">Cidade não encontrada (${dados.message}).</p>`;
      return;
    }

    const codigoPais = dados.sys.country;

    // 1. Atualiza o fundo com a foto da cidade (Unsplash API)
    atualizarFundoUnsplash(dados.name, codigoPais);

    // 2. Vai buscar e tocar a música do país no Spotify
    buscarMusicaSpotify(codigoPais, iniciarMusicaAuto);

    const codigoIcone = dados.weather[0].icon;
    const urlIconeAPI = `https://openweathermap.org/img/wn/${codigoIcone}@4x.png`;
    const ventoKmh = Math.round(dados.wind.speed * 3.6);

    conteudoTempo.innerHTML = `
      <div class="cidade">${dados.name}</div>
      <div class="pais">Código País: ${codigoPais}</div>

      <img class="icone-principal" src="${urlIconeAPI}" alt="${dados.weather[0].description}">

      <div class="temperatura">${Math.round(dados.main.temp)}°C</div>
      <div class="descricao">${dados.weather[0].description}</div>

      <div class="detalhes">
        <div class="item-detalhe">
          <span class="label">🌡️ Sensação</span>
          <span class="valor">${Math.round(dados.main.feels_like)}°C</span>
        </div>
        <div class="item-detalhe">
          <span class="label">💧 Humidade</span>
          <span class="valor">${dados.main.humidity}%</span>
        </div>
        <div class="item-detalhe">
          <span class="label">💨 Vento</span>
          <span class="valor">${ventoKmh} km/h</span>
        </div>
        <div class="item-detalhe">
          <span class="label">☁️ Nuvens</span>
          <span class="valor">${dados.clouds.all}%</span>
        </div>
      </div>
    `;
  } catch (erro) {
    aplicarFundoNeutro();
    boxSpotify.classList.add("oculto");
    conteudoTempo.innerHTML = `<p class="erro">Erro de ligação às APIs.</p>`;
  }
}

async function atualizarFundoUnsplash(nomeCidade, codigoPais) {
  const termoPesquisa = `${nomeCidade} ${codigoPais}`;
  const urlFoto = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(termoPesquisa)}&orientation=landscape&per_page=1&client_id=${UNSPLASH_KEY}`;

  try {
    const respFoto = await fetch(urlFoto);
    if (!respFoto.ok) {
      aplicarFundoNeutro();
      return;
    }

    const dadosFoto = await respFoto.json();

    if (dadosFoto.results && dadosFoto.results.length > 0) {
      const imagemUrl = dadosFoto.results[0].urls.regular;
      const imgTeste = new Image();
      imgTeste.onload = () => {
        document.body.style.backgroundImage = `url('${imagemUrl}')`;
      };
      imgTeste.onerror = () => aplicarFundoNeutro();
      imgTeste.src = imagemUrl;
    } else {
      aplicarFundoNeutro();
    }
  } catch (erro) {
    aplicarFundoNeutro();
  }
}

// 1. Pede o Access Token OAuth2 ao Spotify
async function obterTokenSpotify() {
  const credenciais = btoa(`${SPOTIFY_CLIENT_ID.trim()}:${SPOTIFY_CLIENT_SECRET.trim()}`);

  const resposta = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": `Basic ${credenciais}`
    },
    body: "grant_type=client_credentials"
  });

  if (!resposta.ok) {
    throw new Error("Chaves do Spotify inválidas (verifica Client ID e Client Secret).");
  }

  const dados = await resposta.json();
  return dados.access_token;
}

// 2. Pesquisa músicas populares no país e inicia reprodução dentro do site
async function buscarMusicaSpotify(codigoPais, autoplay = true) {
  boxSpotify.classList.remove("oculto");

  try {
    const token = await obterTokenSpotify();

    // Pesquisa faixas populares no mercado (país) escolhido (limit máximo permitido é 10)
    const termo = `top hits ${codigoPais}`;
    let urlPesquisa = `https://api.spotify.com/v1/search?q=${encodeURIComponent(termo)}&type=track&market=${codigoPais}&limit=10`;

    let respSpotify = await fetch(urlPesquisa, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    // Se algum código de país específico não for suportado pelo Spotify (erro 400), tenta sem o parâmetro market
    if (respSpotify.status === 400) {
      urlPesquisa = `https://api.spotify.com/v1/search?q=${encodeURIComponent(termo)}&type=track&limit=10`;
      respSpotify = await fetch(urlPesquisa, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
    }

    if (!respSpotify.ok) {
      const erroDetalhe = await respSpotify.json().catch(() => ({}));
      throw new Error(`Erro Spotify (${respSpotify.status}): ${erroDetalhe.error?.message || "Falha na pesquisa."}`);
    }

    const dadosSpotify = await respSpotify.json();
    const faixas = dadosSpotify.tracks?.items || [];

    if (faixas.length > 0) {
      // Sorteia uma das 10 faixas encontradas
      const musicaSorteada = faixas[Math.floor(Math.random() * faixas.length)];
      const paramAutoplay = autoplay ? "&autoplay=1" : "";

      boxSpotify.innerHTML = `
        <div class="spotify-topo">
          <span>🎧 Top Spotify (${codigoPais})</span>
          <button class="btn-trocar-musica" onclick="buscarMusicaSpotify('${codigoPais}', true)">🎲 Outra</button>
        </div>
        <iframe
          class="spotify-player"
          src="https://open.spotify.com/embed/track/${musicaSorteada.id}?utm_source=generator&theme=0${paramAutoplay}"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy">
        </iframe>
      `;
    } else {
      boxSpotify.innerHTML = `<p style="font-size: 0.85rem; color: #cbd5e1;">Sem músicas disponíveis para ${codigoPais}.</p>`;
    }
  } catch (erro) {
    console.error("Erro Spotify:", erro);
    boxSpotify.innerHTML = `<p class="erro" style="margin-top:0; font-size:0.85rem;">${erro.message}</p>`;
  }
}

btnPesquisar.addEventListener("click", () => {
  buscarDadosCidade(inputCidade.value, true);
});

inputCidade.addEventListener("keydown", (evento) => {
  if (evento.key === "Enter") {
    buscarDadosCidade(inputCidade.value, true);
  }
});

// Arranca com Paris por defeito
buscarDadosCidade("Paris", false);