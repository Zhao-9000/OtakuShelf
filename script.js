let shelf = JSON.parse(localStorage.getItem("otakuShelf")) || [];

function renderShelf() {
  const shelfDiv = document.getElementById("shelf");
  const selectedFilter = document.getElementById("filter").value;
  shelfDiv.innerHTML = "";

  shelf.forEach((anime, index) => {
    if (selectedFilter !== "All" && anime.status !== selectedFilter) return;

    const card = document.createElement("div");
    card.className = "card";

 card.innerHTML = `
  <h3>${anime.title}</h3>
  <small>Status: 
    <select onchange="updateStatus(${index}, this.value)">
      <option value="Sedang Ditonton" ${anime.status === "Sedang Ditonton" ? "selected" : ""}>Sedang Ditonton</option>
      <option value="Selesai" ${anime.status === "Selesai" ? "selected" : ""}>Selesai</option>
      <option value="Rencana" ${anime.status === "Rencana" ? "selected" : ""}>Rencana</option>
    </select>
  </small>

  <p><strong>Progres:</strong> ${anime.episodeWatched || 0} / ${anime.totalEpisodes || "?"} episode</p>
  <button onclick="increaseEpisode(${index})">📺 +1 Episode</button>

  <p>${anime.synopsis || ''}</p>
  ${anime.image ? `<img src="${anime.image}" style="width:100%; border-radius:6px; margin-top:10px;">` : ''}
  
  <p style="margin-top:10px;">
  <a href="${anime.url}" target="_blank" style="margin-right:10px;">🌐 MyAnimeList</a>
  <a href="https://www.bilibili.tv/id/search-result?q=${encodeURIComponent(anime.title)}" target="_blank">🎥 Cari di Bilibili</a>
</p>
  
  ${anime.bookmarkLink ? `
  <p>
    <a href="${anime.bookmarkLink}" target="_blank">▶️ Lanjutkan Nonton</a>
  </p>
` : ''}

<button onclick="editBookmark(${index})">🔖 Atur Bookmark Episode</button>

  ${anime.bookmarkLinks && Object.keys(anime.bookmarkLinks).length > 0 ? `
  <div style="margin-top: 10px;">
    <strong>📌 Bookmark per Situs:</strong>
    <ul>
      ${Object.entries(anime.bookmarkLinks).map(([situs, link]) => `
        <li>
          <a href="${link}" target="_blank">${situs}</a>
          <button onclick="deleteBookmark(${index}, '${situs}')">❌</button>
        </li>
      `).join("")}
    </ul>
  </div>
` : ''}

<button onclick="editBookmarkPerSitus(${index})">🔖 Tambah/Atur Bookmark Situs</button>

  <span class="delete-btn" onclick="deleteAnime(${index})">❌</span>
`;
    shelfDiv.appendChild(card);
  });
}

function updateStatus(index, newStatus) {
  shelf[index].status = newStatus;
  localStorage.setItem("otakuShelf", JSON.stringify(shelf));
  renderShelf();
}

function deleteAnime(index) {
  if (confirm("Hapus dari rak?")) {
    shelf.splice(index, 1);
    localStorage.setItem("otakuShelf", JSON.stringify(shelf));
    renderShelf();
  }
}

function exportData() {
  const blob = new Blob([JSON.stringify(shelf, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "otakuShelf_export.json";
  link.click();
  URL.revokeObjectURL(url);
}

// =============== JIKAN API SEARCH ================
let timeout = null;

function searchAnime() {
  const query = document.getElementById("search").value;
  const resultsDiv = document.getElementById("search-results");
  resultsDiv.innerHTML = "";

  clearTimeout(timeout);
  if (!query) return;

  timeout = setTimeout(() => {
    fetch(`https://api.jikan.moe/v4/anime?q=${query}&limit=5`)
      .then((res) => res.json())
      .then((data) => {
        resultsDiv.innerHTML = "";
        data.data.forEach((anime) => {
          const card = document.createElement("div");
          card.className = "search-card";

          card.innerHTML = `
            <img src="${anime.images.jpg.image_url}" alt="${anime.title}" />
            <div class="search-info">
              <h4>${anime.title}</h4>
              <p>${anime.synopsis || "Tidak ada sinopsis"}</p>
              <button onclick='addToShelf(${JSON.stringify({
  title: anime.title,
  image: anime.images.jpg.image_url,
  synopsis: anime.synopsis || "",
  status: "Rencana",
  url: anime.url  // 🆕 Tambahkan URL resmi dari MyAnimeList
}).replace(/'/g, "\\'")})
'>➕ Tambah ke Rak</button>
            </div>
          `;
          resultsDiv.appendChild(card);
        });
      });
  }, 500);
}

function addToShelf(anime) {
  const totalEpisodes = prompt(`Masukkan total episode untuk "${anime.title}":`, "12");
  if (isNaN(totalEpisodes) || totalEpisodes <= 0) {
    alert("Jumlah episode tidak valid!");
    return;
  }

  anime.totalEpisodes = parseInt(totalEpisodes);
  anime.episodeWatched = 0;
  anime.bookmarkLinks = {}; // 🆕 Tambahkan properti bookmark per situs

  shelf.push(anime);
  localStorage.setItem("otakuShelf", JSON.stringify(shelf));
  document.getElementById("search").value = "";
  document.getElementById("search-results").innerHTML = "";
  renderShelf();
}


// ============ Dark Mode =============
function toggleTheme() {
  document.body.classList.toggle("dark");
  localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
}

function applySavedTheme() {
  const saved = localStorage.getItem("theme");
  if (saved === "dark") {
    document.body.classList.add("dark");
  }
}

applySavedTheme();
renderShelf();

function increaseEpisode(index) {
  if (!shelf[index].totalEpisodes) {
    alert("Anime ini belum memiliki data total episode.");
    return;
  }

  if (shelf[index].episodeWatched < shelf[index].totalEpisodes) {
    shelf[index].episodeWatched += 1;

    // Tandai selesai otomatis jika episode penuh
    if (shelf[index].episodeWatched === shelf[index].totalEpisodes) {
      shelf[index].status = "Selesai";
    }

    localStorage.setItem("otakuShelf", JSON.stringify(shelf));
    renderShelf();
  } else {
    alert("Sudah mencapai total episode.");
  }
}

function editBookmark(index) {
  const current = shelf[index].bookmarkLink || "";
  const link = prompt("Tempelkan link episode terakhir:", current);
  if (link) {
    shelf[index].bookmarkLink = link;
    localStorage.setItem("otakuShelf", JSON.stringify(shelf));
    renderShelf();
  }
}

function editBookmarkPerSitus(index) {
  const situs = prompt("Nama situs? (misal: Bilibili, YouTube, iQIYI)");
  if (!situs) return;

  const current = shelf[index].bookmarkLinks?.[situs] || "";
  const link = prompt(`Masukkan link untuk ${situs}:`, current);

  if (link) {
    if (!shelf[index].bookmarkLinks) shelf[index].bookmarkLinks = {};
    shelf[index].bookmarkLinks[situs] = link;

    localStorage.setItem("otakuShelf", JSON.stringify(shelf));
    renderShelf();
  }
}

function deleteBookmark(index, situs) {
  if (confirm(`Hapus bookmark untuk ${situs}?`)) {
    delete shelf[index].bookmarkLinks[situs];
    localStorage.setItem("otakuShelf", JSON.stringify(shelf));
    renderShelf();
  }
}
