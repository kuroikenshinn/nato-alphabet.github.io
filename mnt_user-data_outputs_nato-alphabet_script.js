(() => {
  const $ = id => document.getElementById(id);
  const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("");
  const W = ["Alfa","Bravo","Charlie","Delta","Echo","Foxtrot","Golf","Hotel","India","Juliett","Kilo","Lima","Mike","November","Oscar","Papa","Quebec","Romeo","Sierra","Tango","Uniform","Victor","Whiskey","X-ray","Yankee","Zulu","Zero","One","Two","Three","Four","Five","Six","Seven","Eight","Niner"];
  const P = ["AL FAH","BRAH VOH","CHAR LEE","DELL TAH","ECK OH","FOKS TROT","GOLF","HOH TELL","IN DEE AH","JEW LEE ETT","KEY LOH","LEE MAH","MIKE","NO VEM BER","OSS CAH","PAH PAH","KEH BECK","ROW ME OH","SEE AIR RAH","TANG GO","YOU NEE FORM","VIK TAH","WISS KEY","ECKS RAY","YANG KEY","ZOO LOO","ZEE RO","WUN","TOO","TREE","FOW ER","FIFE","SIX","SEV EN","AIT","NIN ER"];
  const SAY = {0:"Zero",1:"Wun",2:"Too",3:"Tree",4:"Fower",5:"Fife",6:"Six",7:"Seven",8:"Ait",9:"Niner"};
  const PRO = [
    ["ROGER","Mesajı aldım, anladım"], ["WILCO","Anlaşıldı, uygulayacağım"], ["OVER","Bitti, cevap bekliyorum"],
    ["OUT","Bitti, cevap beklemiyorum"], ["SAY AGAIN","Tekrar et"], ["I SAY AGAIN","Tekrar ediyorum"],
    ["AFFIRMATIVE","Evet, doğru"], ["NEGATIVE","Hayır, yanlış"], ["STAND BY","Bekle"],
    ["RADIO CHECK","Ses kontrolü, beni nasıl duyuyorsun?"], ["LOUD AND CLEAR","Seni net duyuyorum"],
    ["WAIT, OUT","Bekle, sonra ben çağıracağım"], ["MAYDAY","Hayati tehlike, acil yardım"], ["PAN-PAN","Acil durum, hayati tehlike yok"]
  ];

  const ENC = {}, DEC = {};
  L.forEach((c, i) => {
    ENC[c] = W[i];
    DEC[W[i].toUpperCase().replace(/[^A-Z]/g, "")] = c;
  });
  DEC.ALPHA = "A"; DEC.JULIET = "J"; DEC.XRAY = "X"; DEC.NINE = "9"; DEC.ZERO = "0";
  ["ONE","TWO","THREE","FOUR","FIVE","SIX","SEVEN","EIGHT"].forEach((n, i) => { DEC[n] = String(i + 1); });
  DEC.WUN = "1"; DEC.TOO = "2"; DEC.TREE = "3"; DEC.FOWER = "4"; DEC.FIFE = "5"; DEC.AIT = "8"; DEC.NINER = "9";
  const TR = { "Ç": "C", "Ğ": "G", "İ": "I", "Ö": "O", "Ş": "S", "Ü": "U" };

  function encode(t) {
    t = t.replace(/ı/g, "I").toUpperCase().replace(/[ÇĞİÖŞÜ]/g, c => TR[c]);
    return t.split(/\s+/).filter(Boolean)
      .map(w => Array.from(w).map(c => ENC[c]).filter(Boolean).join(" "))
      .filter(Boolean).join(" / ");
  }
  function decode(s) {
    return s.replace(/\//g, " / ").trim().split(/\s+/).filter(Boolean).map(tok => {
      if (tok === "/") return " ";
      if (/^[0-9]$/.test(tok)) return tok;
      return DEC[tok.toUpperCase().replace(/[^A-Z]/g, "")] || "?";
    }).join("").replace(/ +/g, " ").trim();
  }

  // Ses
  const synth = window.speechSynthesis;
  function speak(txt) {
    if (!synth || !txt) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = "en-US"; u.rate = 0.8;
    synth.speak(u);
  }
  function speakable(natoText) {
    return natoText.split(" / ").map(w => w.split(" ").map(x => {
      const i = W.indexOf(x);
      return i >= 26 ? SAY[i - 26] || x : x;
    }).join(", ")).join(". ");
  }

  // Çevirici
  $("text").addEventListener("input", e => { $("nato").value = encode(e.target.value); });
  $("nato").addEventListener("input", e => { $("text").value = decode(e.target.value); });
  $("speak").addEventListener("click", () => speak(speakable($("nato").value)));
  $("stop").addEventListener("click", () => { if (synth) synth.cancel(); });
  $("clear").addEventListener("click", () => { if (synth) synth.cancel(); $("text").value = ""; $("nato").value = ""; });
  $("copy").addEventListener("click", () => {
    const b = $("copy"), v = $("nato").value;
    const done = () => { b.textContent = "Kopyalandı"; setTimeout(() => { b.textContent = "Kopyala"; }, 1200); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, () => $("nato").select());
    else { $("nato").select(); document.execCommand("copy"); done(); }
  });

  // Tablo
  L.forEach((c, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = "<b></b><span></span><small></small>";
    b.children[0].textContent = c;
    b.children[1].textContent = W[i];
    b.children[2].textContent = P[i];
    b.addEventListener("click", () => speak(i >= 26 ? SAY[c] : W[i]));
    $("table").appendChild(b);
  });
  PRO.forEach(([a, b]) => {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = a; dd.textContent = b;
    $("pro").append(dt, dd);
  });

  // Sekmeler
  const views = { Conv: "viewConv", Ref: "viewRef", Quiz: "viewQuiz" };
  function tab(name) {
    if (synth) synth.cancel();
    Object.keys(views).forEach(k => {
      $(views[k]).hidden = k !== name;
      $("tab" + k).setAttribute("aria-selected", String(k === name));
    });
    if (name === "Quiz" && !cur) nextQ();
  }
  Object.keys(views).forEach(k => $("tab" + k).addEventListener("click", () => tab(k)));

  // Test
  let cur = null, answered = false;
  let score = { ok: 0, total: 0, streak: 0, best: 0 };
  try { score.best = Number(localStorage.getItem("nato-best")) || 0; } catch (e) {}
  const rnd = n => Math.floor(Math.random() * n);

  function showScore() {
    $("score").textContent = "Doğru " + score.ok + "/" + score.total + "   Seri " + score.streak + "   En iyi seri " + score.best;
  }
  function nextQ() {
    const n = $("digits").checked ? 36 : 26;
    const i = rnd(n);
    const m = $("mode").value === "mix" ? (rnd(2) ? "l2w" : "w2l") : $("mode").value;
    const set = new Set([i]);
    while (set.size < 4) set.add(rnd(n));
    const opts = Array.from(set).sort(() => Math.random() - 0.5);
    cur = { i, m, opts };
    answered = false;
    $("q").textContent = m === "l2w" ? L[i] : W[i];
    const box = $("opts");
    box.innerHTML = "";
    opts.forEach(o => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = m === "l2w" ? W[o] : L[o];
      b.addEventListener("click", () => answer(b, o));
      box.appendChild(b);
    });
    showScore();
  }
  function answer(btn, o) {
    if (answered) return;
    answered = true;
    score.total++;
    const ok = o === cur.i;
    if (ok) {
      score.ok++; score.streak++;
      if (score.streak > score.best) {
        score.best = score.streak;
        try { localStorage.setItem("nato-best", String(score.best)); } catch (e) {}
      }
    } else score.streak = 0;
    Array.from($("opts").children).forEach((b, k) => {
      b.disabled = true;
      if (cur.opts[k] === cur.i) b.classList.add("right");
    });
    if (!ok) btn.classList.add("wrong");
    showScore();
  }
  $("next").addEventListener("click", nextQ);
  $("mode").addEventListener("change", nextQ);
  $("digits").addEventListener("change", nextQ);
  $("say").addEventListener("click", () => { if (cur) speak(cur.i >= 26 ? SAY[L[cur.i]] : W[cur.i]); });
  showScore();
})();
