const OPENWEATHER_KEY = "6dde7830515c13fc" + "c40eb5393710f15b";
const UNSPLASH_KEY = "cAFiGSLyP8GQGFZaLpLqI_" + "fvLRWDdDHQ2o2BqtgInTQ";
const SPOTIFY_CLIENT_ID = "0f02f00ed7a6462a" + "a63127306d21ace8";
const SPOTIFY_CLIENT_SECRET = "5ced9645a04d4965" + "8c62d1361c9ddcf0";

const inputCidade = document.getElementById("inputCidade");
const btnPesquisar = document.getElementById("btnPesquisar");
const conteudoTempo = document.getElementById("conteudoTempo");
const boxSpotify = document.getElementById("boxSpotify");

const containerCarrossel = document.getElementById("containerCarrossel");
const carrosselIndicadores = document.getElementById("carrosselIndicadores");
const carrosselSlides = document.getElementById("carrosselSlides");
const semFotosMsg = document.getElementById("semFotosMsg");
const badgeGaleria = document.getElementById("badgeGaleria");

let chartPrevisao = null;

async function buscarDadosCidade(cidade, iniciarMusicaAuto = true) {
  if (!cidade.trim()) return;

  conteudoTempo.innerHTML = `
    <div class="spinner-border text-info" role="status"></div>
    <p class="mt-2 text-secondary">A procurar ${cidade}...</p>
  `;
  boxSpotify.classList.add("d-none");

  const urlTempo = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cidade)}&units=metric&lang=pt&appid=${OPENWEATHER_KEY}`;

  try {
    const respTempo = await fetch(urlTempo);
    const dados = await respTempo.json();

    if (!respTempo.ok) {
      conteudoTempo.innerHTML = `
        <div class="alert alert-danger mb-0" role="alert">
          <i class="bi bi-exclamation-triangle-fill me-2"></i>Cidade não encontrada (${dados.message}).
        </div>
      `;
      return;
    }

    const codigoPais = dados.sys.country;
    const codigoIcone = dados.weather[0].icon;
    const urlIconeAPI = `https://openweathermap.org/img/wn/${codigoIcone}@4x.png`;
    const ventoKmh = Math.round(dados.wind.speed * 3.6);

    conteudoTempo.innerHTML = `
      <div class="d-flex flex-column flex-md-row align-items-center justify-content-between gap-3">
        <div class="text-center text-md-start">
          <span class="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 mb-2">
            <i class="bi bi-geo-alt-fill me-1"></i>${dados.name}, ${codigoPais}
          </span>
          <div class="d-flex align-items-center justify-content-center justify-content-md-start gap-2">
            <img class="icone-tempo" src="${urlIconeAPI}" alt="${dados.weather[0].description}">
            <div>
              <div class="temp-valor">${Math.round(dados.main.temp)}°C</div>
              <div class="text-capitalize text-secondary">${dados.weather[0].description}</div>
            </div>
          </div>
        </div>

        <div class="row g-2 w-100" style="max-width: 360px;">
          <div class="col-6">
            <div class="stat-box text-center">
              <div class="small text-secondary"><i class="bi bi-thermometer-sun text-warning me-1"></i>Sensação</div>
              <div class="fw-bold fs-6">${Math.round(dados.main.feels_like)}°C</div>
            </div>
          </div>
          <div class="col-6">
            <div class="stat-box text-center">
              <div class="small text-secondary"><i class="bi bi-droplet-fill text-info me-1"></i>Humidade</div>
              <div class="fw-bold fs-6">${dados.main.humidity}%</div>
            </div>
          </div>
          <div class="col-6">
            <div class="stat-box text-center">
              <div class="small text-secondary"><i class="bi bi-wind text-light me-1"></i>Vento</div>
              <div class="fw-bold fs-6">${ventoKmh} km/h</div>
            </div>
          </div>
          <div class="col-6">
            <div class="stat-box text-center">
              <div class="small text-secondary"><i class="bi bi-clouds-fill text-secondary me-1"></i>Nuvens</div>
              <div class="fw-bold fs-6">${dados.clouds.all}%</div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Carrega as restantes secções em paralelo
    carregarCarrosselUnsplash(dados.name, codigoPais);
    carregarPrevisao5Dias(dados.name, codigoPais);
    buscarMusicaSpotify(codigoPais, iniciarMusicaAuto);

  } catch (erro) {
    conteudoTempo.innerHTML = `
      <div class="alert alert-danger mb-0">Erro de ligação às APIs.</div>
    `;
  }
}

// Carrossel com 3 imagens da cidade via Unsplash API
async function carregarCarrosselUnsplash(nomeCidade, codigoPais) {
  badgeGaleria.textContent = `${nomeCidade}, ${codigoPais}`;
  const termo = `${nomeCidade} ${codigoPais}`;
  const urlFoto = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(termo)}&orientation=landscape&per_page=3&client_id=${UNSPLASH_KEY}`;

  try {
    const resp = await fetch(urlFoto);
    const dados = await resp.json();
    const fotos = dados.results || [];

    if (fotos.length === 0) {
      containerCarrossel.classList.add("d-none");
      semFotosMsg.classList.remove("d-none");
      return;
    }

    containerCarrossel.classList.remove("d-none");
    semFotosMsg.classList.add("d-none");

    carrosselIndicadores.innerHTML = "";
    carrosselSlides.innerHTML = "";

    fotos.forEach((foto, index) => {
      const ativo = index === 0 ? "active" : "";

      carrosselIndicadores.innerHTML += `
        <button type="button" data-bs-target="#carrosselCidade" data-bs-slide-to="${index}" class="${ativo}"></button>
      `;

      const descricaoFoto = foto.alt_description || `${nomeCidade} (${index + 1})`;
      carrosselSlides.innerHTML += `
        <div class="carousel-item ${ativo}">
          <img src="${foto.urls.regular}" class="d-block w-100" alt="${descricaoFoto}">
          <div class="carousel-caption carousel-caption-custom d-none d-md-block text-start">
            <p class="mb-0 small text-light text-capitalize">${descricaoFoto}</p>
            <span class="text-secondary" style="font-size: 0.75rem;">Foto por ${foto.user.name} • Unsplash</span>
          </div>
        </div>
      `;
    });
  } catch (erro) {
    containerCarrossel.classList.add("d-none");
    semFotosMsg.classList.remove("d-none");
  }
}

// Gráfico de Previsão para 5 Dias (OpenWeatherMap Forecast API + Chart.js)
async function carregarPrevisao5Dias(nomeCidade, codigoPais) {
  const urlForecast = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(nomeCidade)},${codigoPais}&units=metric&lang=pt&appid=${OPENWEATHER_KEY}`;

  try {
    const resp = await fetch(urlForecast);
    const dados = await resp.json();
    if (!resp.ok || !dados.list) return;

    // Agrupa por dia e calcula temperatura máxima e mínima diária
    const diasMap = {};
    dados.list.forEach((item) => {
      const dataObj = new Date(item.dt * 1000);
      const diaLabel = dataObj.toLocaleDateString("pt-PT", { weekday: "short", day: "2-digit", month: "2-digit" });

      if (!diasMap[diaLabel]) {
        diasMap[diaLabel] = {
          min: item.main.temp_min,
          max: item.main.temp_max
        };
      } else {
        diasMap[diaLabel].min = Math.min(diasMap[diaLabel].min, item.main.temp_min);
        diasMap[diaLabel].max = Math.max(diasMap[diaLabel].max, item.main.temp_max);
      }
    });

    const labels = Object.keys(diasMap).slice(0, 5);
    const tempsMax = labels.map((d) => Math.round(diasMap[d].max));
    const tempsMin = labels.map((d) => Math.round(diasMap[d].min));

    const ctx = document.getElementById("graficoPrevisao").getContext("2d");
    if (chartPrevisao) {
      chartPrevisao.destroy();
    }

    chartPrevisao = new Chart(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          {
            label: "Máxima (°C)",
            data: tempsMax,
            borderColor: "#38bdf8",
            backgroundColor: "rgba(56, 189, 248, 0.15)",
            borderWidth: 3,
            pointBackgroundColor: "#38bdf8",
            pointRadius: 4,
            tension: 0.35,
            fill: true
          },
          {
            label: "Mínima (°C)",
            data: tempsMin,
            borderColor: "#94a3b8",
            backgroundColor: "rgba(148, 163, 184, 0.08)",
            borderWidth: 2,
            borderDash: [5, 5],
            pointBackgroundColor: "#94a3b8",
            pointRadius: 4,
            tension: 0.35,
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: "#cbd5e1" }
          }
        },
        scales: {
          x: {
            ticks: { color: "#94a3b8" },
            grid: { color: "rgba(148, 163, 184, 0.1)" }
          },
          y: {
            ticks: {
              color: "#94a3b8",
              callback: (val) => `${val}°`
            },
            grid: { color: "rgba(148, 163, 184, 0.1)" }
          }
        }
      }
    });
  } catch (erro) {
    console.error("Erro ao carregar previsão de 5 dias:", erro);
  }
}

// Spotify OAuth2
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
    throw new Error("Chaves do Spotify inválidas.");
  }

  const dados = await resposta.json();
  return dados.access_token;
}

async function buscarMusicaSpotify(codigoPais, autoplay = true) {
  boxSpotify.classList.remove("d-none");
  boxSpotify.innerHTML = `<p class="small text-secondary mb-0">A procurar música no Spotify...</p>`;

  try {
    const token = await obterTokenSpotify();
    const termo = `top hits ${codigoPais}`;
    let urlPesquisa = `https://api.spotify.com/v1/search?q=${encodeURIComponent(termo)}&type=track&market=${codigoPais}&limit=10`;

    let respSpotify = await fetch(urlPesquisa, {
      headers: { "Authorization": `Bearer ${token}` }
    });

    if (respSpotify.status === 400) {
      urlPesquisa = `https://api.spotify.com/v1/search?q=${encodeURIComponent(termo)}&type=track&limit=10`;
      respSpotify = await fetch(urlPesquisa, {
        headers: { "Authorization": `Bearer ${token}` }
      });
    }

    if (!respSpotify.ok) {
      throw new Error(`Erro Spotify (${respSpotify.status})`);
    }

    const dadosSpotify = await respSpotify.json();
    const faixas = dadosSpotify.tracks?.items || [];

    if (faixas.length > 0) {
      const musicaSorteada = faixas[Math.floor(Math.random() * faixas.length)];
      const paramAutoplay = autoplay ? "&autoplay=1" : "";

      boxSpotify.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="small fw-bold text-success text-uppercase">
            <i class="bi bi-spotify me-1"></i>Top Spotify (${codigoPais})
          </span>
          <button class="btn btn-outline-light btn-sm py-0 px-2" onclick="buscarMusicaSpotify('${codigoPais}', true)">
            <i class="bi bi-shuffle me-1"></i>Outra
          </button>
        </div>
        <iframe
          class="spotify-player"
          src="https://open.spotify.com/embed/track/${musicaSorteada.id}?utm_source=generator&theme=0${paramAutoplay}"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy">
        </iframe>
      `;
    } else {
      boxSpotify.innerHTML = `<p class="small text-secondary mb-0">Sem músicas disponíveis para ${codigoPais}.</p>`;
    }
  } catch (erro) {
    boxSpotify.innerHTML = `<p class="small text-danger mb-0">${erro.message}</p>`;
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

// Arranca com Paris
buscarDadosCidade("Paris", false);