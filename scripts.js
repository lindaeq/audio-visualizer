const file = document.getElementById("file"); // file uploader
const audio = document.getElementById("audio"); // you play audio through this
const canvas = document.getElementById("canvas"); // the tag we draw our visualizer to
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas

file.onchange = () => { // makes the function run whenever you upload a file
  if (!file.files.length) return; // only run if a file was selected
  audio.src = URL.createObjectURL(file.files[0]); // turn your audio into usable data for your script
};

let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data

// floating sparkles setup
const sparkles = Array.from({ length: 35 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * canvas.height,
  size: Math.random() * 4 + 2,
  speed: Math.random() * 0.7 + 0.3,
  drift: (Math.random() - 0.5) * 0.4,
  phase: Math.random() * Math.PI * 2
}));

audio.onplay = () => { // upon playing the song
  if (!audioCtx) { // make sure everything is only initialized once
    audioCtx = new AudioContext(); // if the browser-audio connection doesn't exist, create it!
    const source = audioCtx.createMediaElementSource(audio); // audio source
    analyzer = audioCtx.createAnalyser();
    source.connect(analyzer); // connect analyzer to the audio
    analyzer.connect(audioCtx.destination); // send to your speakers
    analyzer.fftSize = 256; // scary fast fourier transform, the math that lets this happen
    analyzer.smoothingTimeConstant = 0.78;
    data = new Uint8Array(analyzer.frequencyBinCount); // array of frequencies!
    draw();
  }
  audioCtx.resume();
};

function drawSparkles(bassBoost) {
  ctx.save();
  for (const s of sparkles) {
    s.y += s.speed + bassBoost * 1.4;
    s.x += s.drift;
    s.phase += 0.06;

    // wrap back to the top when a sparkle falls off the bottom
    if (s.y > canvas.height + 10) {
      s.y = -10;
      s.x = Math.random() * canvas.width;
    }

    const alpha = 0.25 + ((Math.sin(s.phase) + 1) / 2) * 0.65;
    ctx.fillStyle = `rgba(255, 179, 224, ${alpha.toFixed(3)})`;
    ctx.shadowColor = "#ff0088";
    ctx.shadowBlur = 8;

    // draw a cute 4-point y2k star sparkle
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - s.size);
    ctx.quadraticCurveTo(s.x, s.y, s.x + s.size, s.y);
    ctx.quadraticCurveTo(s.x, s.y, s.x, s.y + s.size);
    ctx.quadraticCurveTo(s.x, s.y, s.x - s.size, s.y);
    ctx.quadraticCurveTo(s.x, s.y, s.x, s.y - s.size);
    ctx.fill();
  }
  ctx.restore();
}

function draw() { // define a function called 'draw'
  analyzer.getByteFrequencyData(data);
  ctx.clearRect(0, 0, canvas.width, canvas.height); // clear any other rectangles

  // grab average bass energy so sparkles react subtly to the beat
  const bassBoost = (data[0] + data[1] + data[2]) / (3 * 255);
  drawSparkles(bassBoost);

  // only use the lower half of bins so bars actually reach the right edge
  const usableBins = 64;
  const barWidth = canvas.width / usableBins; // define a bar width
  const midY = canvas.height / 2;
  const segHeight = 4;
  const segGap = 2;
  const step = segHeight + segGap;

  // center line
  ctx.strokeStyle = "rgba(255, 0, 136, 0.35)";
  ctx.beginPath();
  ctx.moveTo(0, midY);
  ctx.lineTo(canvas.width, midY);
  ctx.stroke();

  for (let i = 0; i < usableBins; i++) { // loop through all frequencies in our data
    const height = (data[i] / 255) * (midY - 12);
    const segments = Math.max(1, Math.floor(height / step));
    const x = i * barWidth + 1;
    const w = barWidth - 3;

    // main glowing led bar going up
    ctx.save();
    ctx.shadowColor = "#ff0088";
    ctx.shadowBlur = 12;

    for (let s = 0; s < segments; s++) {
      const y = midY - (s + 1) * step;
      ctx.fillStyle = s === segments - 1 ? "#ff66b3" : "#ff0088";
      ctx.fillRect(x, y, w, segHeight); // create one bar!
    }

    if (segments > 1) {
      ctx.fillStyle = "rgba(255, 51, 153, 0.35)";
      ctx.fillRect(x, midY - (segments + 1) * step, w, segHeight);
    }
    ctx.restore();

    // faded reflection going down
    const refSegments = Math.floor(segments * 0.85);
    for (let s = 0; s < refSegments; s++) {
      const y = midY + s * step + segGap;
      const fade = (1 - s / Math.max(1, refSegments)) * 0.32;
      ctx.fillStyle = `rgba(255, 0, 136, ${fade.toFixed(3)})`;
      ctx.fillRect(x, y, w, segHeight);
    }
  }

  requestAnimationFrame(draw);
}