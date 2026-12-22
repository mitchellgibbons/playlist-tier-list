const TIERS = [
  { label: "S", color: "#ff7f7f" },
  { label: "A", color: "#ffbf7f" },
  { label: "B", color: "#ffdf7f" },
  { label: "C", color: "#bfff7f" },
  { label: "D", color: "#7fbfff" },
];

const board = document.getElementById("board");
const pool = document.getElementById("pool");
const status = document.getElementById("status");
let selected = null;

// Build tier rows
for (const tier of TIERS) {
  const row = document.createElement("div");
  row.className = "tier-row";
  row.innerHTML = `<div class="tier-label" style="background:${tier.color}">${tier.label}</div>`;
  const items = document.createElement("div");
  items.className = "row-items";
  items.dataset.tier = tier.label;
  row.appendChild(items);
  board.appendChild(row);
}

// Drag and drop + tap-to-place on every drop zone
for (const zone of document.querySelectorAll(".row-items")) {
  zone.addEventListener("dragover", (e) => {
    e.preventDefault();
    zone.classList.add("drag-over");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.classList.remove("drag-over");
    const tile = document.getElementById(e.dataTransfer.getData("text/plain"));
    if (tile) zone.appendChild(tile);
    save();
  });
  zone.addEventListener("click", (e) => {
    if (selected && e.target === zone) {
      zone.appendChild(selected);
      select(null);
      save();
    }
  });
}

function select(tile) {
  if (selected) selected.classList.remove("selected");
  selected = tile;
  if (selected) selected.classList.add("selected");
}

function makeTile(song) {
  const tile = document.createElement("div");
  tile.className = "tile";
  tile.id = "tile-" + song.id;
  tile.draggable = true;
  tile.dataset.song = JSON.stringify(song);
  tile.title = `${song.title} - ${song.artist}`;
  tile.innerHTML = `<img src="${song.art}" alt="" crossorigin="anonymous"><span>${song.title}</span>`;

  tile.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", tile.id);
  });
  tile.addEventListener("click", () => {
    select(selected === tile ? null : tile);
    play(song);
  });
  return tile;
}

function play(song) {
  const player = document.getElementById("player");
  document.getElementById("player-art").src = song.art;
  document.getElementById("player-title").textContent = song.title;
  document.getElementById("player-artist").textContent = song.artist;
  const audio = document.getElementById("player-audio");
  audio.src = song.preview || "";
  player.hidden = false;
  if (song.preview) audio.play().catch(() => {});
}
document.getElementById("player-close").onclick = () => {
  document.getElementById("player").hidden = true;
  document.getElementById("player-audio").pause();
};

// Import playlist
document.getElementById("import-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const url = document.getElementById("playlist-url").value.trim();
  status.textContent = "Loading...";
  try {
    const res = await fetch("/api/playlist?url=" + encodeURIComponent(url));
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load that playlist.");
    pool.innerHTML = "";
    for (const song of data.songs) pool.appendChild(makeTile(song));
    status.textContent = `Loaded ${data.songs.length} songs from "${data.name}".`;
    save();
  } catch (err) {
    status.textContent = err.message;
  }
});

// Save board in the browser
function save() {
  const state = {};
  for (const zone of document.querySelectorAll(".row-items")) {
    const key = zone.dataset.tier || "pool";
    state[key] = [...zone.children].map((t) => JSON.parse(t.dataset.song));
  }
  localStorage.setItem("playlist-tier-list", JSON.stringify(state));
}

function load() {
  try {
    const state = JSON.parse(localStorage.getItem("playlist-tier-list"));
    if (!state) return;
    for (const zone of document.querySelectorAll(".row-items")) {
      const songs = state[zone.dataset.tier || "pool"] || [];
      for (const song of songs) zone.appendChild(makeTile(song));
    }
  } catch {}
}
load();

// Reset: move everything back to the pool
document.getElementById("reset").onclick = () => {
  for (const tile of document.querySelectorAll(".tile")) pool.appendChild(tile);
  save();
};

// Download board as PNG (drawn on canvas, no libraries)
document.getElementById("download").onclick = async () => {
  const rows = [...document.querySelectorAll(".tier-row")];
  const tileSize = 84, labelWidth = 72, gap = 4;
  const perRow = 10;
  const width = labelWidth + perRow * (tileSize + gap) + gap;

  let height = 0;
  const rowHeights = rows.map((row) => {
    const count = row.querySelector(".row-items").children.length;
    const lines = Math.max(1, Math.ceil(count / perRow));
    const h = lines * (tileSize + gap) + gap;
    height += h;
    return h;
  });

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#121212";
  ctx.fillRect(0, 0, width, height);

  let y = 0;
  for (let i = 0; i < rows.length; i++) {
    const label = rows[i].querySelector(".tier-label");
    ctx.fillStyle = label.style.background;
    ctx.fillRect(0, y, labelWidth, rowHeights[i]);
    ctx.fillStyle = "#000";
    ctx.font = "800 28px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label.textContent, labelWidth / 2, y + rowHeights[i] / 2);

    const tiles = [...rows[i].querySelectorAll(".tile")];
    for (let j = 0; j < tiles.length; j++) {
      const img = tiles[j].querySelector("img");
      const x = labelWidth + gap + (j % perRow) * (tileSize + gap);
      const ty = y + gap + Math.floor(j / perRow) * (tileSize + gap);
      try { ctx.drawImage(img, x, ty, tileSize, tileSize); } catch {}
    }
    y += rowHeights[i];
  }

  // Show the image so it can be saved on any device (iOS blocks direct downloads)
  const win = window.open("", "_blank");
  win.document.write(`<title>Tier list</title><p>Long-press or right-click to save.</p><img src="${canvas.toDataURL("image/png")}" style="max-width:100%">`);
};
