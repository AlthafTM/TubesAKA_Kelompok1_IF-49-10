const MAX_LEN = 10000;
const utf8Enc = new TextEncoder();

let daftarBuku = [];
let historiList = [];
let kurvaSekarang = [];
let titikGrafik = [];
let titikBarHistori = [];
let animasiId = null;
let sudahBandingkan = false;
let tundaAnimasi = false;
let modePilih = "both";

function bacaInputTeks() {
  let teks1 = bersihkanTeks(document.getElementById("text1").value, MAX_LEN);
  let teks2 = bersihkanTeks(document.getElementById("text2").value, MAX_LEN);
  return { teks1: teks1, teks2: teks2, n: hitungByte(teks1), m: hitungByte(teks2) };
}

async function panggilLCS(teks1, teks2) {
  let res = await fetch("/api/compare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text1: teks1, text2: teks2, mode: modePilih })
  });
  return await res.json();
}

async function bandingkanDuaTeks() {
  let btn = document.getElementById("compareBtn");
  let out = document.getElementById("result");
  let iterEl = document.getElementById("timeIter");
  let recEl = document.getElementById("timeRec");

  btn.disabled = true;
  btn.textContent = "Menghitung...";

  let input = bacaInputTeks();
  let hasilAkhir = null;
  let kurva = [];

  if (input.n < 500 || input.m < 500) {
    btn.textContent = "Menghitung (1/1)...";
    let titik = await panggilLCS(input.teks1, input.teks2);
    kurva.push({
      tahap: 0,
      totalTahap: 1,
      size: 0,
      n: 0,
      m: 0,
      iterTimeMs: titik.iterTimeMs >= 0 ? 0 : -1,
      recTimeMs: titik.recTimeMs >= 0 ? 0 : -1
    });
    kurva.push({
      tahap: 1,
      totalTahap: 1,
      size: Math.max(titik.n, titik.m),
      n: titik.n,
      m: titik.m,
      iterTimeMs: titik.iterTimeMs,
      recTimeMs: titik.recTimeMs
    });
    hasilAkhir = titik;
  } else {
    let totalTahap = input.n >= 1000 && input.m >= 1000 ? 10 : 6;
    for (let tahap = 1; tahap <= totalTahap; tahap++) {
      btn.textContent = "Menghitung (" + tahap + "/" + totalTahap + ")...";
      let panjang1 = Math.floor((input.n * tahap) / totalTahap);
      let panjang2 = Math.floor((input.m * tahap) / totalTahap);
      let titik = await panggilLCS(potongTeks(input.teks1, panjang1), potongTeks(input.teks2, panjang2));

      if (kurva.length > 0) {
        let prev = kurva[kurva.length - 1];
        let anomIter = titik.iterTimeMs >= 0 && prev.iterTimeMs > titik.iterTimeMs;
        let anomRec = titik.recTimeMs >= 0 && prev.recTimeMs > titik.recTimeMs;
        if (anomIter || anomRec) {
          let ulangPrev = await panggilLCS(potongTeks(input.teks1, prev.n), potongTeks(input.teks2, prev.m));
          if (anomIter && ulangPrev.iterTimeMs >= 0 && ulangPrev.iterTimeMs < prev.iterTimeMs) {
            prev.iterTimeMs = ulangPrev.iterTimeMs;
          }
          if (anomRec && ulangPrev.recTimeMs >= 0 && ulangPrev.recTimeMs < prev.recTimeMs) {
            prev.recTimeMs = ulangPrev.recTimeMs;
          }
        }
      }

      kurva.push({
        tahap: tahap,
        totalTahap: totalTahap,
        size: Math.max(titik.n, titik.m),
        n: titik.n,
        m: titik.m,
        iterTimeMs: titik.iterTimeMs,
        recTimeMs: titik.recTimeMs
      });
      hasilAkhir = titik;
    }
  }

  out.textContent = hasilAkhir.similarity.toFixed(1) + "% sama";

  let adaIter = hasilAkhir.iterTimeMs >= 0;
  let adaRec = hasilAkhir.recTimeMs >= 0;
  iterEl.className = "time-box time-normal";
  recEl.className = "time-box time-normal";
  if (adaIter && adaRec && hasilAkhir.iterTimeMs < hasilAkhir.recTimeMs) iterEl.className = "time-box time-fast";
  if (adaIter && adaRec && hasilAkhir.recTimeMs < hasilAkhir.iterTimeMs) recEl.className = "time-box time-fast";

  iterEl.innerHTML = adaIter ? '<span class="time-label">Iteratif:</span><span class="time-val">' + formatWaktu(hasilAkhir.iterTimeMs) + "</span>" : "";
  recEl.innerHTML = adaRec ? '<span class="time-label">Rekursif:</span><span class="time-val">' + formatWaktu(hasilAkhir.recTimeMs) + "</span>" : "";

  historiList.push(hasilAkhir);
  kurvaSekarang = kurva;
  sudahBandingkan = true;
  tampilkanHistori();
  gambarGrafikHistori();

  let barScroll = document.getElementById("barScroll");
  barScroll.scrollLeft = barScroll.scrollWidth;

  if (grafikTerlihat()) {
    tundaAnimasi = false;
    animasiGrafik();
  } else {
    gambarGrafik(1);
    tundaAnimasi = true;
  }
  aturPanahScroll();

  btn.disabled = false;
  btn.textContent = "Bandingkan";
}

function hitungByte(str) {
  return utf8Enc.encode(str).length;
}

function potongTeks(teks, batas) {
  let hasil = teks.slice(0, batas);
  while (hitungByte(hasil) > batas) {
    hasil = hasil.slice(0, -1);
  }
  return hasil;
}

function bersihkanTeks(raw, batas) {
  let teks = raw.trim().replace(/\s+/g, " ");
  return potongTeks(teks, batas);
}

function formatWaktu(ms) {
  if (ms <= 0.00005) return "0 ms";
  if (ms >= 1000) return (ms / 1000).toFixed(2) + " s";
  if (ms < 0.01) return ms.toFixed(4) + " ms";
  if (ms < 1) return ms.toFixed(3) + " ms";
  return ms.toFixed(2) + " ms";
}

const DAFTAR_FILE = [
  { id: "pride_10", judul: "Pride and Prejudice", ukuran: 10 },
  { id: "sherlock_10", judul: "The Adventures of Sherlock Holmes", ukuran: 10 },
  { id: "alice_10", judul: "Alice's Adventures in Wonderland", ukuran: 10 },
  { id: "alice_25", judul: "Alice's Adventures in Wonderland", ukuran: 25 },
  { id: "dracula_25", judul: "Dracula", ukuran: 25 },
  { id: "frankenstein_25", judul: "Frankenstein", ukuran: 25 },
  { id: "magi_50", judul: "The Gift of the Magi", ukuran: 50 },
  { id: "pride_50", judul: "Pride and Prejudice", ukuran: 50 },
  { id: "moby_dick_50", judul: "Moby-Dick", ukuran: 50 },
  { id: "pride_100", judul: "Pride and Prejudice", ukuran: 100 },
  { id: "sherlock_100", judul: "The Adventures of Sherlock Holmes", ukuran: 100 },
  { id: "dorian_gray_100", judul: "The Picture of Dorian Gray", ukuran: 100 },
  { id: "frankenstein_250", judul: "Frankenstein", ukuran: 250 },
  { id: "tale_cities_250", judul: "A Tale of Two Cities", ukuran: 250 },
  { id: "alice_250", judul: "Alice's Adventures in Wonderland", ukuran: 250 },
  { id: "dracula_500", judul: "Dracula", ukuran: 500 },
  { id: "yellow_wallpaper_500", judul: "The Yellow Wallpaper", ukuran: 500 },
  { id: "modest_proposal_500", judul: "A Modest Proposal", ukuran: 500 },
  { id: "pride_1000", judul: "Pride and Prejudice", ukuran: 1000 },
  { id: "sherlock_1000", judul: "The Adventures of Sherlock Holmes", ukuran: 1000 },
  { id: "moby_dick_1000", judul: "Moby-Dick", ukuran: 1000 },
  { id: "pride_3000", judul: "Pride and Prejudice", ukuran: 3000 },
  { id: "dracula_3000", judul: "Dracula", ukuran: 3000 },
  { id: "moby_dick_3000", judul: "Moby-Dick", ukuran: 3000 },
  { id: "frankenstein_5000", judul: "Frankenstein", ukuran: 5000 },
  { id: "magi_5000", judul: "The Gift of the Magi", ukuran: 5000 },
  { id: "yellow_wallpaper_5000", judul: "The Yellow Wallpaper", ukuran: 5000 },
  { id: "teks_x_5000", judul: "Teks X", ukuran: 5000 },
  { id: "teks_y_5000", judul: "Teks Y", ukuran: 5000 },
  { id: "pride_10000", judul: "Pride and Prejudice", ukuran: 10000 },
  { id: "dracula_10000", judul: "Dracula", ukuran: 10000 },
  { id: "moby_dick_10000", judul: "Moby-Dick", ukuran: 10000 },
  { id: "teks_x_10000", judul: "Teks X", ukuran: 10000 },
  { id: "teks_y_10000", judul: "Teks Y", ukuran: 10000 }
];

function formatRibuan(n) {
  return n.toLocaleString("id-ID");
}

function perbaruiKounter(textareaId, countId) {
  let raw = document.getElementById(textareaId).value;
  let bersih = raw.trim().replace(/\s+/g, " ");
  let panjangAsli = hitungByte(bersih);
  let el = document.getElementById(countId);
  if (!el) return;
  if (panjangAsli > MAX_LEN) {
    el.textContent = formatRibuan(panjangAsli) + " / 10.000 karakter (dipotong ke 10.000)";
    el.className = "char-count over";
  } else {
    el.textContent = formatRibuan(panjangAsli) + " / 10.000 karakter";
    el.className = "char-count";
  }
}

function cariBuku(id) {
  for (let i = 0; i < daftarBuku.length; i++) {
    if (daftarBuku[i].id === id) return daftarBuku[i];
  }
  return null;
}

function pasangPanelBuku(boxId, selectId, textareaId, countId, labelSisi) {
  let box = document.getElementById(boxId);
  let selectEl = document.getElementById(selectId);
  let textareaEl = document.getElementById(textareaId);

  selectEl.innerHTML = "";
  selectEl.add(new Option("-- Pilih " + labelSisi + " --", ""));
  for (let i = 0; i < daftarBuku.length; i++) {
    selectEl.add(new Option(daftarBuku[i].title, daftarBuku[i].id));
  }

  selectEl.addEventListener("change", function () {
    let buku = cariBuku(selectEl.value);
    textareaEl.value = buku ? buku.text : "";
    perbaruiKounter(textareaId, countId);
  });

  textareaEl.addEventListener("input", function () {
    selectEl.value = "";
    perbaruiKounter(textareaId, countId);
  });

  box.addEventListener("dragover", function (e) {
    e.preventDefault();
    box.classList.add("dragover");
  });
  box.addEventListener("dragleave", function () {
    box.classList.remove("dragover");
  });
  box.addEventListener("drop", function (e) {
    e.preventDefault();
    box.classList.remove("dragover");
    let reader = new FileReader();
    reader.onload = function () {
      textareaEl.value = reader.result;
      selectEl.value = "";
      perbaruiKounter(textareaId, countId);
    };
    reader.readAsText(e.dataTransfer.files[0]);
  });
}

function isiPasanganBuku(bukuA, bukuB) {
  document.getElementById("select1").value = bukuA.id;
  document.getElementById("text1").value = bukuA.text;
  document.getElementById("select2").value = bukuB.id;
  document.getElementById("text2").value = bukuB.text;
  perbaruiKounter("text1", "count1");
  perbaruiKounter("text2", "count2");
  document.getElementById("result").textContent = "";
  document.getElementById("timeIter").innerHTML = "";
  document.getElementById("timeRec").innerHTML = "";
}

async function muatDaftarBuku() {
  daftarBuku = [];
  for (let i = 0; i < DAFTAR_FILE.length; i++) {
    let item = DAFTAR_FILE[i];
    let res = await fetch("/data/" + item.id + ".txt");
    let teks = await res.text();
    daftarBuku.push({
      id: item.id,
      title: item.judul + " (" + item.ukuran + " karakter)",
      text: teks,
      byteLen: item.ukuran
    });
  }

  pasangPanelBuku("box1", "select1", "text1", "count1", "Buku Kiri");
  pasangPanelBuku("box2", "select2", "text2", "count2", "Buku Kanan");
  perbaruiKounter("text1", "count1");
  perbaruiKounter("text2", "count2");
  gambarGrafik(1);
  gambarGrafikHistori();
}

function tampilkanHistori() {
  let tbody = document.getElementById("historyBody");
  if (historiList.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#a1a1aa; font-family:inherit; padding:24px 8px;">Belum ada perbandingan.</td></tr>';
    return;
  }

  let html = "";
  for (let i = 0; i < historiList.length; i++) {
    let h = historiList[i];
    let adaIter = h.iterTimeMs >= 0;
    let adaRec = h.recTimeMs >= 0;
    let kelasIter = adaIter && adaRec && h.iterTimeMs < h.recTimeMs ? "time-fast" : "time-normal";
    let kelasRec = adaIter && adaRec && h.recTimeMs < h.iterTimeMs ? "time-fast" : "time-normal";
    let teksIter = adaIter ? formatWaktu(h.iterTimeMs) : "-";
    let teksRec = adaRec ? formatWaktu(h.recTimeMs) : "-";
    html +=
      "<tr>" +
        "<td>" + (i + 1) + "</td>" +
        "<td>" + h.n + " vs " + h.m + "</td>" +
        "<td>" + h.similarity.toFixed(1) + "%</td>" +
        '<td class="' + kelasIter + '">' + teksIter + "</td>" +
        '<td class="' + kelasRec + '">' + teksRec + "</td>" +
      "</tr>";
  }
  tbody.innerHTML = html;
}

function grafikTerlihat() {
  let r = document.getElementById("historyChart").getBoundingClientRect();
  return r.top < window.innerHeight && r.bottom > 0;
}

function animasiGrafik() {
  if (animasiId !== null) {
    cancelAnimationFrame(animasiId);
    animasiId = null;
  }
  if (kurvaSekarang.length === 0) {
    gambarGrafik(1);
    return;
  }

  let waktuMulai = null;
  function langkah(sekarang) {
    if (waktuMulai === null) waktuMulai = sekarang;
    let rasio = Math.max(0, Math.min(1, (sekarang - waktuMulai) / 550));
    gambarGrafik(1 - Math.pow(1 - rasio, 3));
    if (rasio < 1) {
      animasiId = requestAnimationFrame(langkah);
    } else {
      animasiId = null;
      gambarGrafik(1);
    }
  }
  gambarGrafik(0);
  animasiId = requestAnimationFrame(langkah);
}

function temaGrafik() {
  if (document.body.classList.contains("dark")) {
    return {
      bg: "#161615",
      grid: "#242422",
      axis: "#484844",
      text: "#8e8d88",
      title: "#b8b7b2",
      iter: "#f2f1ec",
      rec: "#8e8d88",
      dotBg: "#161615"
    };
  }
  return {
    bg: "#ffffff",
    grid: "#f1f1ef",
    axis: "#a1a1aa",
    text: "#71717a",
    title: "#52525b",
    iter: "#0f766e",
    rec: "#d97706",
    dotBg: "#ffffff"
  };
}

function gambarSumbuY(ctx, W, padL, padR, padT, plotH, maxY, tema) {
  ctx.font = "11px Consolas, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= 4; i++) {
    let val = (maxY / 4) * i;
    let y = padT + plotH - (val / maxY) * plotH;
    ctx.strokeStyle = i === 0 ? tema.axis : tema.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();
    ctx.fillStyle = tema.text;
    ctx.fillText(formatWaktu(val), padL - 8, y);
  }
}

function gambarGrafik(progress = 1) {
  let safeProgress = Math.max(0, Math.min(1, progress));
  let tema = temaGrafik();
  let canvas = document.getElementById("historyChart");
  let rect = canvas.parentElement.getBoundingClientRect();
  let dpr = window.devicePixelRatio || 1;
  let W = Math.max(280, Math.floor(rect.width || 420));
  let H = 280;
  canvas.width = W * dpr;
  canvas.height = H * dpr;

  let ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = tema.bg;
  ctx.fillRect(0, 0, W, H);
  titikGrafik = [];

  if (kurvaSekarang.length === 0) {
    ctx.fillStyle = tema.text;
    ctx.font = "13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Grafik muncul setelah membandingkan.", W / 2, H / 2);
    return;
  }

  let padL = 74, padR = 38, padT = 14, padB = 44;
  let plotW = W - padL - padR;
  let plotH = H - padT - padB;
  let xAwal = padL + 26;
  let xLebar = Math.max(40, plotW - 34);

  let maxY = 0;
  for (let i = 0; i < kurvaSekarang.length; i++) {
    let p = kurvaSekarang[i];
    if (p.iterTimeMs > maxY) maxY = p.iterTimeMs;
    if (p.recTimeMs > maxY) maxY = p.recTimeMs;
  }
  maxY = (maxY > 0 ? maxY : 1) * 1.15;

  function posisiY(nilai) {
    return padT + plotH - (nilai / maxY) * plotH;
  }

  gambarSumbuY(ctx, W, padL, padR, padT, plotH, maxY, tema);

  function posisiX(idx) {
    return xAwal + (idx / (kurvaSekarang.length - 1)) * xLebar;
  }

  ctx.fillStyle = tema.text;
  ctx.font = "10px Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let i = 0; i < kurvaSekarang.length; i++) {
    let p = kurvaSekarang[i];
    let label;
    if (p.n !== p.m) {
      label = kurvaSekarang.length >= 8 ? (p.size >= 1000 ? (p.size / 1000).toFixed(p.size % 1000 === 0 ? 0 : 1) + "k" : String(p.size)) : p.n + "×" + p.m;
    } else if (kurvaSekarang.length >= 8 && p.size >= 1000 && p.size % 1000 === 0) {
      label = (p.size / 1000) + "k";
    } else {
      label = String(p.size);
    }
    ctx.fillText(label, posisiX(i), padT + plotH + 8);
    titikGrafik.push({ x: posisiX(i), item: p });
  }

  ctx.fillStyle = tema.title;
  ctx.font = "600 11px Segoe UI, sans-serif";
  ctx.fillText("Ukuran Input (karakter)", xAwal + xLebar / 2, H - 15);

  function hitungSlopesMonoton(pts) {
    let n = pts.length;
    if (n < 2) return [0];
    let dx = [], dy = [], m = [], d = [];
    for (let i = 0; i < n - 1; i++) {
      dx.push(pts[i + 1].x - pts[i].x);
      dy.push(pts[i + 1].y - pts[i].y);
      d.push(dx[i] === 0 ? 0 : dy[i] / dx[i]);
    }
    m.push(d[0]);
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m.push(0);
      else m.push((d[i - 1] + d[i]) / 2);
    }
    m.push(d[n - 2]);
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) {
        m[i] = 0;
        m[i + 1] = 0;
      } else {
        let a = m[i] / d[i], b = m[i + 1] / d[i];
        let s = Math.hypot(a, b);
        if (s > 3) {
          let t = 3 / s;
          m[i] = t * a * d[i];
          m[i + 1] = t * b * d[i];
        }
      }
    }
    return m;
  }

  function gambarGaris(namaField, warna, isiPenuh) {
    let pts = [];
    for (let i = 0; i < kurvaSekarang.length; i++) {
      pts.push({ x: posisiX(i), y: posisiY(kurvaSekarang[i][namaField]) });
    }

    let slopes = hitungSlopesMonoton(pts);
    let maxSeg = (pts.length - 1) * safeProgress;
    let fullIdx = Math.max(0, Math.min(pts.length - 1, Math.floor(maxSeg)));
    let frac = Math.max(0, Math.min(1, maxSeg - fullIdx));

    ctx.strokeStyle = warna;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < fullIdx; i++) {
      let h = pts[i + 1].x - pts[i].x;
      ctx.bezierCurveTo(
        pts[i].x + h / 3, pts[i].y + (slopes[i] * h) / 3,
        pts[i + 1].x - h / 3, pts[i + 1].y - (slopes[i + 1] * h) / 3,
        pts[i + 1].x, pts[i + 1].y
      );
    }
    if (fullIdx < pts.length - 1 && frac > 0) {
      let i = fullIdx;
      let h = pts[i + 1].x - pts[i].x;
      let p0 = pts[i], p3 = pts[i + 1];
      let p1 = { x: p0.x + h / 3, y: p0.y + (slopes[i] * h) / 3 };
      let p2 = { x: p3.x - h / 3, y: p3.y - (slopes[i + 1] * h) / 3 };
      let t = frac, u = 1 - t;
      let q0x = u * p0.x + t * p1.x, q0y = u * p0.y + t * p1.y;
      let q1x = u * p1.x + t * p2.x, q1y = u * p1.y + t * p2.y;
      let q2x = u * p2.x + t * p3.x, q2y = u * p2.y + t * p3.y;
      let r0x = u * q0x + t * q1x, r0y = u * q0y + t * q1y;
      let r1x = u * q1x + t * q2x, r1y = u * q1y + t * q2y;
      let sx = u * r0x + t * r1x, sy = u * r0y + t * r1y;
      ctx.bezierCurveTo(q0x, q0y, r0x, r0y, sx, sy);
    }
    ctx.stroke();

    let batasTitik = safeProgress >= 1 ? pts.length - 1 : fullIdx;
    for (let i = 0; i <= batasTitik; i++) {
      ctx.fillStyle = isiPenuh ? warna : tema.dotBg;
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = warna;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  if (kurvaSekarang[0].recTimeMs >= 0) {
    gambarGaris("recTimeMs", tema.rec, document.body.classList.contains("dark"));
  }
  if (kurvaSekarang[0].iterTimeMs >= 0) {
    gambarGaris("iterTimeMs", tema.iter, false);
  }
}

function gambarGrafikHistori() {
  let tema = temaGrafik();
  let canvas = document.getElementById("historyBarChart");
  let box = document.getElementById("barScroll");
  let dpr = window.devicePixelRatio || 1;
  let padL = 74, padR = 20, padT = 14, padB = 40;
  let groupW = 78;
  let lebarBox = Math.max(280, Math.floor(box.clientWidth || 420));
  let W = Math.max(lebarBox, padL + padR + historiList.length * groupW);
  let H = 244;

  canvas.style.width = W + "px";
  canvas.width = W * dpr;
  canvas.height = H * dpr;

  let ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = tema.bg;
  ctx.fillRect(0, 0, W, H);
  titikBarHistori = [];

  if (historiList.length === 0) {
    ctx.fillStyle = tema.text;
    ctx.font = "13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Belum ada histori perbandingan.", W / 2, H / 2);
    return;
  }

  let plotH = H - padT - padB;
  let maxY = 0;
  for (let i = 0; i < historiList.length; i++) {
    let h = historiList[i];
    if (h.iterTimeMs > maxY) maxY = h.iterTimeMs;
    if (h.recTimeMs > maxY) maxY = h.recTimeMs;
  }
  maxY = (maxY > 0 ? maxY : 1) * 1.15;

  gambarSumbuY(ctx, W, padL, padR, padT, plotH, maxY, tema);

  let barW = 20;
  let gapBar = 5;
  for (let i = 0; i < historiList.length; i++) {
    let h = historiList[i];
    let cx = padL + i * groupW + groupW / 2;
    let adaIter = h.iterTimeMs >= 0;
    let adaRec = h.recTimeMs >= 0;

    if (adaIter && adaRec) {
      let yI = padT + plotH - (h.iterTimeMs / maxY) * plotH;
      let yR = padT + plotH - (h.recTimeMs / maxY) * plotH;
      ctx.fillStyle = tema.iter;
      ctx.fillRect(cx - barW - gapBar / 2, yI, barW, padT + plotH - yI);
      ctx.fillStyle = tema.rec;
      ctx.fillRect(cx + gapBar / 2, yR, barW, padT + plotH - yR);
    } else if (adaIter) {
      let yI = padT + plotH - (h.iterTimeMs / maxY) * plotH;
      ctx.fillStyle = tema.iter;
      ctx.fillRect(cx - barW / 2, yI, barW, padT + plotH - yI);
    } else if (adaRec) {
      let yR = padT + plotH - (h.recTimeMs / maxY) * plotH;
      ctx.fillStyle = tema.rec;
      ctx.fillRect(cx - barW / 2, yR, barW, padT + plotH - yR);
    }

    ctx.fillStyle = tema.title;
    ctx.font = "600 10.5px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("#" + (i + 1), cx, padT + plotH + 6);

    ctx.fillStyle = tema.text;
    ctx.font = "10px Consolas, monospace";
    let label = h.n !== h.m ? h.n + "×" + h.m : String(h.n);
    ctx.fillText(label, cx, padT + plotH + 20);

    titikBarHistori.push({ x: cx, no: i + 1, item: h });
  }
}

function aturPanahScroll() {
  let hint = document.getElementById("scrollHint");
  hint.classList.toggle("show", sudahBandingkan && window.scrollY <= 60);
  if (tundaAnimasi && grafikTerlihat()) {
    tundaAnimasi = false;
    animasiGrafik();
  }
}

let modeBtns = document.querySelectorAll(".mode-btn");
for (let i = 0; i < modeBtns.length; i++) {
  modeBtns[i].addEventListener("click", function () {
    modePilih = this.getAttribute("data-mode");
    for (let j = 0; j < modeBtns.length; j++) {
      modeBtns[j].classList.remove("active");
    }
    this.classList.add("active");
  });
}

document.getElementById("themeBtn").addEventListener("click", function () {
  let gelap = document.body.classList.toggle("dark");
  document.getElementById("themeBtn").textContent = gelap ? "Terang" : "Gelap";
  gambarGrafik(1);
  gambarGrafikHistori();
});

document.getElementById("btnBest").addEventListener("click", function () {
  let buku = cariBuku("pride_10000");
  isiPasanganBuku(buku, buku);
});

document.getElementById("btnAvg").addEventListener("click", function () {
  let pilihan = [];
  for (let i = 0; i < daftarBuku.length; i++) {
    if (daftarBuku[i].byteLen >= 500) pilihan.push(daftarBuku[i]);
  }
  let i1 = Math.floor(Math.random() * pilihan.length);
  let i2 = Math.floor(Math.random() * pilihan.length);
  while (i2 === i1) i2 = Math.floor(Math.random() * pilihan.length);
  isiPasanganBuku(pilihan[i1], pilihan[i2]);
});

document.getElementById("btnWorst").addEventListener("click", function () {
  isiPasanganBuku(cariBuku("teks_x_10000"), cariBuku("teks_y_10000"));
});

document.getElementById("compareBtn").addEventListener("click", bandingkanDuaTeks);

document.getElementById("clearBtn").addEventListener("click", function () {
  historiList = [];
  tampilkanHistori();
  gambarGrafikHistori();
});

document.getElementById("historyChart").addEventListener("mousemove", function (e) {
  let tip = document.getElementById("chartTooltip");
  if (titikGrafik.length === 0) {
    tip.style.display = "none";
    return;
  }
  let rect = e.target.getBoundingClientRect();
  let mx = e.clientX - rect.left;
  let terdekat = null;
  let jarakTerdekat = 36;
  for (let i = 0; i < titikGrafik.length; i++) {
    let d = Math.abs(titikGrafik[i].x - mx);
    if (d < jarakTerdekat) {
      jarakTerdekat = d;
      terdekat = titikGrafik[i];
    }
  }
  if (!terdekat) {
    tip.style.display = "none";
    return;
  }
  let p = terdekat.item;
  let labelUkuran = p.n !== p.m ? p.n + " vs " + p.m + " karakter" : p.size + " karakter";
  let labelTahap = p.tahap ? "Iterasi " + p.tahap + "/" + p.totalTahap + " · " : "";
  let tIter = p.iterTimeMs >= 0 ? formatWaktu(p.iterTimeMs) : "-";
  let tRec = p.recTimeMs >= 0 ? formatWaktu(p.recTimeMs) : "-";
  tip.innerHTML = labelTahap + labelUkuran + "<br>Iteratif : " + tIter + "<br>Rekursif : " + tRec;
  tip.style.display = "block";
  tip.style.left = Math.min(rect.width - tip.offsetWidth - 8, Math.max(8, terdekat.x + 10)) + "px";
  tip.style.top = "30px";
});

document.getElementById("historyChart").addEventListener("mouseleave", function () {
  document.getElementById("chartTooltip").style.display = "none";
});

document.getElementById("historyBarChart").addEventListener("mousemove", function (e) {
  let tip = document.getElementById("barTooltip");
  if (titikBarHistori.length === 0) {
    tip.style.display = "none";
    return;
  }
  let rect = e.target.getBoundingClientRect();
  let mx = e.clientX - rect.left;
  let terdekat = null;
  let jarakTerdekat = 36;
  for (let i = 0; i < titikBarHistori.length; i++) {
    let d = Math.abs(titikBarHistori[i].x - mx);
    if (d < jarakTerdekat) {
      jarakTerdekat = d;
      terdekat = titikBarHistori[i];
    }
  }
  if (!terdekat) {
    tip.style.display = "none";
    return;
  }
  let h = terdekat.item;
  let tIter = h.iterTimeMs >= 0 ? formatWaktu(h.iterTimeMs) : "-";
  let tRec = h.recTimeMs >= 0 ? formatWaktu(h.recTimeMs) : "-";
  tip.innerHTML =
    "#" + terdekat.no + " (" + h.n + " vs " + h.m + " karakter) · " + h.similarity.toFixed(1) + "%<br>" +
    "Iteratif : " + tIter + "<br>" +
    "Rekursif : " + tRec;
  tip.style.display = "block";
  tip.style.left = Math.min(rect.width - tip.offsetWidth - 8, Math.max(8, terdekat.x + 10)) + "px";
  tip.style.top = "20px";
});

document.getElementById("historyBarChart").addEventListener("mouseleave", function () {
  document.getElementById("barTooltip").style.display = "none";
});

document.getElementById("scrollHint").addEventListener("click", function () {
  document.getElementById("belowSection").scrollIntoView({ behavior: "smooth" });
});

window.addEventListener("scroll", aturPanahScroll, { passive: true });
window.addEventListener("resize", function () {
  gambarGrafik(1);
  gambarGrafikHistori();
});
window.addEventListener("beforeunload", function () { navigator.sendBeacon("/api/closing"); });

muatDaftarBuku();
