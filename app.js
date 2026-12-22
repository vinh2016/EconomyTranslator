(() => {
  const menu = document.getElementById("menu");
  const list = document.getElementById("list");
  const notice = document.getElementById("notice");
  const speed = document.getElementById("speed");
  const ICONS = `
    <svg class="speak" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>
    <svg class="stop" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v10H7z"/></svg>`;
  let playing = null;

  function mark(row) {
    if (playing) {
      playing.classList.remove("playing");
      playing.querySelector("button").setAttribute("aria-label", "Đọc tiếng Anh");
    }
    playing = row;
    if (row) {
      row.classList.add("playing");
      row.querySelector("button").setAttribute("aria-label", "Dừng đọc");
    }
  }

  async function toggle(row, text) {
    if (playing === row) {
      Speech.stop();
      mark(null);
      return;
    }
    mark(row);
    notice.textContent = "";
    try {
      await Speech.speak(text, () => {
        notice.textContent = "Không tải được giọng Google, đang dùng giọng của trình duyệt.";
      });
    } catch {
      if (playing === row) notice.textContent = "Không đọc được câu này. Hãy kiểm tra mạng rồi bấm lại.";
    }
    if (playing === row) mark(null);
  }

  function line(className, lang, text) {
    const p = document.createElement("p");
    p.className = className;
    p.lang = lang;
    p.textContent = text;
    return p;
  }

  function show() {
    const section = SECTIONS.find((s) => "#" + s.id === location.hash) ?? SECTIONS[0];
    Speech.stop();
    mark(null);
    notice.textContent = "";
    document.body.dataset.section = section.id;
    for (const a of menu.children) {
      if (a.hash === "#" + section.id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    list.className = section.id === "tu-vung" ? "words" : "";
    list.replaceChildren(...section.items.map((item, i) => {
      const row = document.createElement("li");
      const num = document.createElement("span");
      num.className = "num";
      num.textContent = i + 1;
      const text = document.createElement("div");
      text.append(line("en", "en", item.en), line("vi", "vi", item.vi));
      const button = document.createElement("button");
      button.type = "button";
      button.className = "play";
      button.setAttribute("aria-label", "Đọc tiếng Anh");
      button.innerHTML = ICONS;
      button.onclick = () => toggle(row, item.en);
      row.append(num, text, button);
      return row;
    }));
    scrollTo(0, 0);
  }

  // Nút lên đầu trang chỉ hiện khi đã cuộn xuống.
  const toTop = document.getElementById("to-top");
  const updateToTop = () => { toTop.hidden = scrollY < 300; };
  addEventListener("scroll", updateToTop, { passive: true });
  toTop.onclick = () => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  };

  for (const s of SECTIONS) {
    const a = document.createElement("a");
    a.href = "#" + s.id;
    a.dataset.section = s.id;
    a.textContent = s.name;
    menu.append(a);
  }
  speed.onchange = () => Speech.setRate(Number(speed.value));
  Speech.setRate(Number(speed.value));
  addEventListener("hashchange", show);
  show();
})();
