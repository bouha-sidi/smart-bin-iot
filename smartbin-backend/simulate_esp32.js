// simulate_esp32.js
// Simule un ESP32: envoie des données toutes les 5 secondes vers ton API.

const API_URL = "http://localhost:3000/api/readings"; // serveur local
const BIN_ID = "BIN-001";

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

// Simule un remplissage progressif (0 -> 100)
let fill = 0;

async function send() {
  // Augmente progressivement le niveau
  fill += Math.floor(Math.random() * 6) + 2; // +2..+7
  if (fill > 100) fill = 0;

  // Simule distances (cohérentes)
  // Plus fill est grand, plus distanceInside est petite
  const BIN_EMPTY_CM = 40;
  const BIN_FULL_CM = 8;
  const distanceInsideCm = clamp(
    BIN_EMPTY_CM -
      (fill / 100) * (BIN_EMPTY_CM - BIN_FULL_CM) +
      (Math.random() * 1.5 - 0.75),
    BIN_FULL_CM,
    BIN_EMPTY_CM
  );

  // Simule présence personne (parfois proche)
  const personNear = Math.random() < 0.25; // 25% du temps
  const distanceOutsideCm = personNear
    ? clamp(15 + Math.random() * 10, 5, 30) // proche
    : clamp(60 + Math.random() * 80, 40, 200); // loin

  const payload = {
    binId: BIN_ID,
    fillLevel: fill,
    distanceInsideCm: Number(distanceInsideCm.toFixed(1)),
    distanceOutsideCm: Number(distanceOutsideCm.toFixed(1)),
  };

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    console.log("Sent ✅", payload, "HTTP", res.status);
  } catch (e) {
    console.error("Send error ❌", e.message);
  }
}

console.log("ESP32 Simulator started ✅ sending to:", API_URL);
setInterval(send, 5000);
send();
