// Đọc tiếng Anh bằng giọng Google Dịch; nếu không tải được thì dùng giọng có sẵn của trình duyệt.
window.Speech = (() => {
  const MAX = 200; // Google Dịch chỉ nhận tối đa 200 ký tự mỗi lần.
  const audio = new Audio();
  let run = 0;
  let rate = 1;
  let cancel = () => {};

  // Cắt câu dài gần giữa câu, ưu tiên cắt sau dấu câu để nghe tự nhiên.
  function split(text) {
    if (text.length <= MAX) return [text];
    const spots = (re) => [...text.matchAll(re)]
      .map((m) => m.index + m[0].length)
      .filter((i) => i <= MAX && i >= text.length * 0.2);
    const middle = Math.min(text.length / 2, MAX);
    const nearest = (list) => list.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
    const at = nearest(spots(/[,.;:!?]\s/g)) ?? nearest(spots(/\s/g)) ?? MAX;
    return [text.slice(0, at).trim(), ...split(text.slice(at).trim())];
  }

  function google(text) {
    return new Promise((resolve, reject) => {
      cancel = resolve;
      audio.onended = resolve;
      audio.onerror = () => reject(new Error("Không tải được giọng Google"));
      audio.src = "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q="
        + encodeURIComponent(text);
      audio.defaultPlaybackRate = rate;
      audio.playbackRate = rate;
      audio.play().catch(reject);
    });
  }

  function browser(text) {
    return new Promise((resolve, reject) => {
      if (!window.speechSynthesis) return reject(new Error("Trình duyệt không có giọng đọc"));
      cancel = resolve;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = rate;
      const voice = speechSynthesis.getVoices().find((v) => /^en[-_]US/i.test(v.lang));
      if (voice) u.voice = voice;
      u.onend = resolve;
      u.onerror = () => reject(new Error("Trình duyệt không đọc được"));
      speechSynthesis.speak(u);
    });
  }

  function stop() {
    run++;
    audio.onended = audio.onerror = null;
    audio.pause();
    window.speechSynthesis?.cancel();
    cancel();
  }

  async function speak(text, onFallback) {
    stop();
    const mine = run;
    let useBrowser = false;
    for (const part of split(text)) {
      if (!useBrowser) {
        try {
          await google(part);
        } catch {
          if (mine !== run) return;
          useBrowser = true;
          onFallback();
        }
      }
      if (mine !== run) return;
      if (useBrowser) await browser(part);
      if (mine !== run) return;
    }
  }

  function setRate(value) {
    rate = value;
    audio.defaultPlaybackRate = value;
    audio.playbackRate = value;
  }

  return { speak, stop, setRate, split };
})();
