"use strict";

// Keep the optional local scripts-13 archive separate from the shared collection.
function stories() {
  const shelf = el("section", "story-shelf");
  const entries = data.stories;
  const shared = s => s.collection === "shorts-66";
  const recent = entries.filter(shared);
  const old = entries.length - recent.length;
  const picks = recent.filter(s => s.pick);
  const cast = new Map(data.cast.map(c => [c.name, c]));
  const dialog = $("detail");
  const path = location.hash.split("/")[1];
  let mode = recent.length ? "new" : "all";
  let visible = [];
  const fold = value => String(value).toLowerCase().replaceAll("ё", "е");

  function portrait(name) {
    const src = cast.get(name)?.portrait;
    if (!src) return null;
    const img = el("img", "story-face");
    img.alt = "";
    img.loading = "lazy";
    img.src = data.offline ? src : root + src;
    img.onerror = () => img.remove();
    return img;
  }

  function show(name, route, ...nodes) {
    $("detail-content").replaceChildren(el("h2", "", name), ...nodes.filter(Boolean));
    dialog.classList.add("story-dialog");
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $("detail-content").scrollTop = 0;
    dialog.setAttribute("aria-label", name);
    history.replaceState(null, "", "#stories" + (route ? "/" + route : ""));
    dialog.onclose = () => {
      dialog.classList.remove("story-dialog");
      dialog.removeAttribute("aria-label");
      if (location.hash.startsWith("#stories/")) history.replaceState(null, "", "#stories");
      dialog.onclose = null;
    };
  }

  function research() {
    const [heading, ...paragraphs] = data.research.trim().split(/\n\s*\n/);
    const article = el("article", "story-research");
    for (const paragraph of paragraphs) {
      if (paragraph.startsWith("## ")) {
        article.append(el("h3", "", paragraph.slice(3)));
        continue;
      }
      const p = el("p");
      let offset = 0;
      for (const match of paragraph.matchAll(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g)) {
        const a = el("a", "", match[1]);
        a.href = match[2];
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        p.append(paragraph.slice(offset, match.index), a);
        offset = match.index + match[0].length;
      }
      p.append(paragraph.slice(offset));
      article.append(p);
    }
    show(heading.replace(/^# /, ""), "research", article);
  }

  function metadata(s) {
    return add(el("div", "meta"), badge(shared(s) ? s.number : "№ " + s.number),
      badge(s.duration + " с"), s.reference && badge(s.reference, "good"),
      s.pick && badge("Выбор №" + s.pick.rank + " · " + s.pick.label, "warn"));
  }

  function openScene(s) {
    const index = visible.indexOf(s);
    const beats = el("div", "story-timeline");
    for (const [i, beat] of (s.beats || []).entries()) {
      const match = beat.match(/^([\d.,]+–[\d.,]+ с)\. (.+)$/);
      const loop = shared(s) && i === s.beats.length - 1;
      const label = loop ? "↻ Петля" : shared(s) && i === s.beats.length - 2 ? "Панчлайн" : "";
      beats.append(add(el("div", loop ? "story-step seam" : "story-step"),
        add(el("div"), el("b", "", match ? match[1] : i + 1), label && el("small", "", label)),
        el("div", "", match ? match[2] : beat)));
    }
    const notes = el("div", "story-notes");
    const sections = [
      ["Почему в отборе", s.pick?.why],
      ["Как работает шутка", s.mechanism],
      ["Визуальный гэг", s.visual_gag],
      ["Саморазбор", s.notes?.join(" ")],
      ["Панчлайн", !shared(s) && s.punchline]
    ];
    for (const [heading, value] of sections) {
      if (value) add(notes, el("h3", "", heading), el("p", "", value));
    }
    const files = el("div", "meta");
    if (s.packet) {
      const download = el("a", "", "Скачать пакет Writers Room ↓");
      download.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(s.packet, null, 2));
      download.download = s.number + ".json";
      files.append(download);
      const md = el("a", "", "Текст сцены · MD ↓");
      const text = ["# " + s.title, s.id + " · v" + s.version + " · " + s.duration + " с · " + formatStatus(s.status),
        s.characters.join(" · "), s.setup, ...s.beats, "## Визуальный гэг", s.visual_gag,
        "## Как работает шутка", s.mechanism, "## Саморазбор", ...s.notes].join("\n\n");
      md.href = "data:text/markdown;charset=utf-8," + encodeURIComponent(text);
      md.download = s.number + ".md";
      files.append(md);
    } else {
      add(files, link(s.source, "repo", "Writers Room · JSON"), link(s.script, "repo", "Текст · MD"));
    }
    const navigate = el("div", "story-pager");
    function step(delta) {
      const item = visible[index + delta];
      if (!item) return;
      const b = button(delta < 0 ? "← Назад" : "Дальше →", () => openScene(item));
      b.title = item.title;
      navigate.append(b);
    }
    step(-1);
    navigate.append(el("span", "small", (index + 1) + " из " + visible.length));
    step(1);
    const doc = !shared(s) && s.text ? add(el("details"), el("summary", "", "Полный документ"), el("pre", "", s.text)) : null;
    show(s.title, shared(s) ? s.number.slice(1) : "", metadata(s),
      el("p", "small", s.category + " · " + (s.characters || []).join(" · ")),
      el("p", "story-question", s.setup), beats, notes, doc,
      el("p", "small", formatStatus(s.status) + " · v" + (s.version || "—") + " · " + s.id), files, navigate);
  }

  function tile(s) {
    const people = s.characters || [];
    const faces = add(el("div", "story-cast"), ...people.map(portrait), el("span", "small", people.join(" · ")));
    const read = button("Читать сценарий →", () => openScene(s));
    read.setAttribute("aria-label", "Читать сценарий «" + s.title + "»");
    const item = card(metadata(s), el("h3", "", s.title), el("p", "", s.hook || s.setup), faces,
      add(el("div", "story-actions"), read, el("span", "small", formatStatus(s.status))));
    if (s.pick) item.classList.add("story-pick");
    return item;
  }

  const intro = add(el("div", "story-intro"), el("div", "eyebrow", "НЕЙРООФИС  /  WRITERS ROOM"),
    el("h1", "", "Сценарная мастерская"),
    el("p", "", recent.length ? recent.length + " новых скетчей с Чатиком. В первом отборе — " +
      picks.length + ". Время предварительное. Номера карточек действуют внутри подборки." : "Сценарии и редакционные версии."),
    data.research && button("Как удержать внимание · исследование ↗", research));
  const banner = add(el("div", "story-banner"), intro, portrait("Чатик"));
  const modes = el("div", "pillnav");
  const search = el("input");
  search.type = "search";
  search.placeholder = "Название, реплика или гэг";
  search.setAttribute("aria-label", "Поиск по сценариям");
  const select = (label, values) => {
    const field = el("select");
    field.setAttribute("aria-label", label);
    field.add(new Option(label, ""));
    for (const v of new Set(values)) field.add(new Option(v, v));
    field.onchange = draw;
    return field;
  };
  const block = select("Все темы", entries.map(s => s.category));
  const who = select("Все герои", entries.flatMap(s => s.characters || []).sort((a,b) => a.localeCompare(b, "ru")));
  function reset() {
    block.value = who.value = search.value = "";
    draw();
  }
  search.oninput = draw;
  const results = el("div");
  function addMode(id, label) {
    const b = button(label, () => { mode = id; reset(); });
    b.dataset.mode = id;
    modes.append(b);
  }
  if (recent.length) {
    addMode("new", "Подборка · " + recent.length);
    addMode("picks", "★ Лучшие · " + picks.length);
    addMode("memes", "Мемы и поводы");
  }
  if (old) {
    addMode("archive", "Архив · " + old);
    addMode("all", "Все · " + entries.length);
  }
  add(shelf, banner, modes, add(el("div", "toolbar"), search, block, who, button("Сбросить", reset)), results);
  view.append(shelf);

  function draw() {
    for (const b of modes.children) b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
    const rawQuery = fold(search.value.trim());
    const q = /^[cс]\d{2}$/.test(rawQuery) ? rawQuery.replace(/^c/, "с") : rawQuery;
    const include = s => mode === "all" || (mode === "archive" ? !shared(s) :
      mode === "picks" ? s.pick : mode === "memes" ? s.reference : shared(s));
    const pool = entries.filter(include);
    for (const option of block.options) {
      option.hidden = !!option.value && !pool.some(s => s.category === option.value);
    }
    visible = pool.filter(s => (!block.value || s.category === block.value) &&
      (!who.value || s.characters?.includes(who.value)) &&
      (!q || fold([s.number,s.title,s.category,s.reference,s.hook,s.setup,s.characters,s.beats,s.punchline,
        s.visual_gag,s.mechanism,s.notes,s.text,s.pick?.why].join(" ")).includes(q)));
    if (mode === "picks") visible.sort((a,b) => a.pick.rank - b.pick.rank);
    const groups = new Map();
    for (const s of visible) {
      const heading = mode === "picks" ? "Для первой читки" : s.category;
      if (!groups.has(heading)) groups.set(heading, []);
      groups.get(heading).push(s);
    }
    results.replaceChildren(el("div", "statusline", visible.length + " из " + pool.length + " сценариев"));
    if (!visible.length) results.append(empty("Совпадений нет. Измените запрос или сбросьте фильтры."));
    for (const [heading, group] of groups) {
      add(results, el("h2", "subhead", heading), grid(group.map(tile)));
    }
  }
  draw();
  const target = recent.find(s => s.number.slice(1) === path);
  if (target) openScene(target);
  if (path === "research" && data.research) research();
}
