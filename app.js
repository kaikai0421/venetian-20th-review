(function() {
  const STORAGE_KEY = "venetian_20th_asset_review_v2";

  let state = { reviewer: "", items: {} };
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("venetian_20th_asset_review_v1");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state.reviewer = parsed.reviewer || "";
        state.items = parsed.items || {};
      }
    }
  } catch (e) {}

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    updateCounts();
  }

  function getItemState(id) {
    return state.items[id] || { status: "", note: "" };
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__toastT);
    window.__toastT = setTimeout(() => el.classList.remove("show"), 2600);
  }

  const allPlates = [];
  for (const blk of window.LOOKBOOK_DATA.pages) {
    if (blk.type === "group") {
      for (const pl of blk.plates) allPlates.push(pl);
    }
  }

  const root = document.getElementById("appRoot");
  const reviewerInput = document.getElementById("reviewerName");
  reviewerInput.value = state.reviewer;
  reviewerInput.addEventListener("input", () => {
    state.reviewer = reviewerInput.value.trim();
    saveState();
  });

  function escHtml(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[m]);
  }

  const frag = document.createDocumentFragment();
  for (const blk of window.LOOKBOOK_DATA.pages) {
    if (blk.type === "divider") {
      const div = document.createElement("section");
      div.className = "chapter-div";
      div.id = "part-" + blk.part;
      div.dataset.part = blk.part;
      if (blk.bg) div.style.backgroundImage = "url('" + blk.bg + "')";
      div.innerHTML =
        '<div class="cd-num">PART ' + escHtml(blk.part) + '</div>' +
        '<h2 class="cd-en">' + escHtml(blk.en) + '</h2>' +
        '<div class="cd-cn">' + escHtml(blk.cn) + '</div>' +
        '<div class="cd-rule"></div>' +
        '<p class="cd-desc-en">' + escHtml(blk.descEn) + '</p>' +
        '<p class="cd-desc-cn">' + escHtml(blk.descCn) + '</p>';
      frag.appendChild(div);
    } else if (blk.type === "group") {
      const sec = document.createElement("section");
      sec.className = "group-sec" + (blk.dark ? " dark" : "");
      sec.dataset.part = blk.part;
      let htmlStr =
        '<div class="grp-eyebrow">' + escHtml(blk.eyebrow) + '</div>' +
        '<h3 class="grp-en">' + escHtml(blk.titleEn) + '</h3>' +
        '<div class="grp-cn">' + escHtml(blk.titleCn) + '</div>';
      for (const pl of blk.plates) {
        const st = getItemState(pl.id);
        const pillTxt = st.status === "approved" ? "✓ Approved · 认可" : (st.status === "rejected" ? "✗ Revise · 调整" : "");
        htmlStr +=
          '<article class="plate-card" data-id="' + pl.id + '" data-num="' + pl.num + '" data-part="' + pl.part + '" data-ref="' + (pl.referenceOnly ? '1' : '0') + '" data-status="' + st.status + '">' +
            '<div class="plate-media-wrap" data-zoom-id="' + pl.id + '">' +
              '<img class="plate-img ' + (pl.contain ? 'contain' : '') + '"' + (pl.bg ? ' style="background:' + pl.bg + ';"' : '') + ' src="' + pl.img + '" loading="lazy" alt="' + escHtml(pl.capEn) + '" />' +
              '<span class="status-pill">' + pillTxt + '</span>' +
              '<span class="zoom-hint">原图放大</span>' +
            '</div>' +
            '<div class="plate-meta">' +
              (pl.aiFace ? '<div class="ai-face-badge">AI-Generated Face · AI 生成面部</div>' : '') +
              '<div class="pm-top">' +
                '<div class="pm-en">' + escHtml(pl.capEn) + '</div>' +
                '<div class="pm-idx">#' + String(pl.num).padStart(2, '0') + '</div>' +
              '</div>' +
              '<div class="pm-cn">' + escHtml(pl.capCn) + '</div>' +
              (pl.noteEn ? '<div class="pm-note">' + escHtml(pl.noteEn) + '<br/>' + escHtml(pl.noteCn) + '</div>' : '') +
            '</div>' +
            (pl.referenceOnly ? '' : (
            '<div class="review-controls">' +
              '<div class="btn-row">' +
                '<button type="button" class="act-btn btn-approve ' + (st.status === 'approved' ? 'on' : '') + '" data-act="approved" data-id="' + pl.id + '"><span>✓</span><span>Approve · 认可</span></button>' +
                '<button type="button" class="act-btn btn-reject ' + (st.status === 'rejected' ? 'on' : '') + '" data-act="rejected" data-id="' + pl.id + '"><span>✗</span><span>Revise · 调整</span></button>' +
              '</div>' +
              '<textarea class="remark-input ' + (st.note ? 'has-text' : '') + '" data-note-id="' + pl.id + '" rows="1" placeholder="Remarks · 请填写您的修改建议或备注">' + escHtml(st.note) + '</textarea>' +
            '</div>')) +
          '</article>';
      }
      sec.innerHTML = htmlStr;
      frag.appendChild(sec);
    }
  }
  root.appendChild(frag);

  function autoResize(ta) {
    if (!ta.value) {
      ta.style.height = "44px";
      return;
    }
    ta.style.height = "44px";
    ta.style.height = Math.min(180, Math.max(44, ta.scrollHeight + 2)) + "px";
  }
  document.querySelectorAll(".remark-input").forEach(ta => {
    if (ta.value) autoResize(ta);
    let composing = false;
    ta.addEventListener("compositionstart", () => { composing = true; });
    ta.addEventListener("compositionend", () => {
      composing = false;
      autoResize(ta);
      const id = ta.dataset.noteId;
      const cur = getItemState(id);
      state.items[id] = { status: cur.status, note: ta.value };
      ta.classList.toggle("has-text", ta.value.trim().length > 0);
      saveState();
    });
    ta.addEventListener("input", () => {
      const id = ta.dataset.noteId;
      const cur = getItemState(id);
      const val = ta.value;
      state.items[id] = { status: cur.status, note: val };
      ta.classList.toggle("has-text", val.trim().length > 0);
      saveState();
      if (!composing) autoResize(ta);
    });
  });

  root.addEventListener("click", (e) => {
    const btn = e.target.closest(".act-btn");
    if (btn) {
      const id = btn.dataset.id;
      const act = btn.dataset.act;
      const cur = getItemState(id);
      const nextStatus = cur.status === act ? "" : act;
      state.items[id] = { status: nextStatus, note: cur.note };
      const card = btn.closest(".plate-card");
      card.dataset.status = nextStatus;
      card.querySelector(".btn-approve").classList.toggle("on", nextStatus === "approved");
      card.querySelector(".btn-reject").classList.toggle("on", nextStatus === "rejected");
      const pill = card.querySelector(".status-pill");
      pill.textContent = nextStatus === "approved" ? "✓ Approved · 认可" : (nextStatus === "rejected" ? "✗ Revise · 调整" : "");
      saveState();
      applyFilter(currentFilter);
      return;
    }
    const wrap = e.target.closest(".plate-media-wrap");
    if (wrap) {
      const pl = allPlates.find(x => x.id === wrap.dataset.zoomId);
      if (pl) openLightbox(pl);
    }
  });

  // === FULL ORIGINAL-SIZE LIGHTBOX (Default 1:1 Original Pixels + Fit Screen Toggle!) ===
  const lb = document.getElementById("lightbox");
  const lbVp = document.getElementById("lbViewport");
  const lbImg = document.getElementById("lbImg");
  const lbToggle = document.getElementById("lbToggleOrig");
  let origMode = true;

  function applyLbMode() {
    lbVp.classList.toggle("mode-orig", origMode);
    lbToggle.classList.toggle("active", origMode);
    lbToggle.textContent = origMode ? "1:1 原图（切适应屏）" : "适应屏（切 1:1 原图）";
  }

  function openLightbox(pl) {
    origMode = true;
    applyLbMode();
    const resStr = pl.origW && pl.origH ? (pl.origW + " × " + pl.origH + " px") : "Original HD";
    document.getElementById("lbInfo").textContent = "#" + String(pl.num).padStart(2, '0') + " · " + resStr + "（可自由拖动浏览原图）";
    document.getElementById("lbCap").innerHTML = "<strong>" + escHtml(pl.capEn) + "</strong><br/>" + escHtml(pl.capCn);
    lbImg.style.opacity = "0.5";
    lbImg.onload = () => {
      lbImg.style.opacity = "1";
      // Center scroll position nicely when opening at 1:1 original size!
      if (origMode) {
        lbVp.scrollLeft = Math.max(0, (lbImg.naturalWidth - lbVp.clientWidth) / 2);
        lbVp.scrollTop = Math.max(0, (lbImg.naturalHeight - lbVp.clientHeight) / 2);
      }
    };
    lbImg.src = pl.fullImg || pl.img;
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lb.classList.remove("open");
    document.body.style.overflow = "";
  }
  lbToggle.addEventListener("click", () => {
    origMode = !origMode;
    applyLbMode();
    if (origMode) {
      lbVp.scrollLeft = Math.max(0, (lbImg.naturalWidth - lbVp.clientWidth) / 2);
      lbVp.scrollTop = Math.max(0, (lbImg.naturalHeight - lbVp.clientHeight) / 2);
    }
  });
  document.getElementById("lbClose").addEventListener("click", closeLightbox);
  lbVp.addEventListener("click", (e) => { if (e.target === lbVp) closeLightbox(); });

  // === SUBTLE SCROLL READING PROGRESS TRACKER ===
  const progressFill = document.getElementById("progressFill");
  const readPos = document.getElementById("readPos");
  const totalCount = allPlates.length;
  const navChips = Array.from(document.querySelectorAll(".nav-chip"));
  const cardEls = Array.from(document.querySelectorAll(".plate-card"));

  let rafPending = false;
  function updateScrollProgress() {
    rafPending = false;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
    progressFill.style.width = pct.toFixed(1) + "%";

    // Find current plate near top-third of viewport
    const anchorY = window.innerHeight * 0.35;
    let curNum = 1, curPart = "01";
    for (let i = 0; i < cardEls.length; i++) {
      const el = cardEls[i];
      if (el.classList.contains("hidden-by-filter")) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= anchorY) {
        curNum = Number(el.dataset.num) || curNum;
        curPart = el.dataset.part || curPart;
      } else {
        break;
      }
    }
    readPos.textContent = String(curNum).padStart(2, "0") + " / " + totalCount;
    navChips.forEach(c => c.classList.toggle("active", c.dataset.part === curPart));
  }
  window.addEventListener("scroll", () => {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(updateScrollProgress);
    }
  }, { passive: true });
  updateScrollProgress();

  // === FILTER & COUNTS ===
  let currentFilter = "all";
  function updateCounts() {
    let ok = 0, no = 0, cm = 0, pd = 0;
    for (const pl of allPlates) {
      if (pl.referenceOnly) continue;
      const st = getItemState(pl.id);
      if (st.status === "approved") ok++;
      else if (st.status === "rejected") no++;
      else pd++;
      if ((st.note || "").trim()) cm++;
    }
    document.getElementById("statOk").textContent = ok;
    document.getElementById("statNo").textContent = no;
    document.getElementById("statCm").textContent = cm;
    document.getElementById("cntAll").textContent = allPlates.length;
    document.getElementById("cntOkF").textContent = ok;
    document.getElementById("cntNoF").textContent = no;
    document.getElementById("cntCmF").textContent = cm;
    document.getElementById("cntPdF").textContent = pd;
  }

  function applyFilter(flt) {
    currentFilter = flt;
    document.querySelectorAll(".flt-btn").forEach(b => b.classList.toggle("active", b.dataset.filter === flt));
    document.querySelectorAll(".plate-card").forEach(card => {
      const isRef = card.dataset.ref === "1";
      const st = getItemState(card.dataset.id);
      let show = true;
      if (flt === "approved") show = !isRef && st.status === "approved";
      else if (flt === "rejected") show = !isRef && st.status === "rejected";
      else if (flt === "commented") show = !isRef && (st.note || "").trim().length > 0;
      else if (flt === "pending") show = !isRef && !st.status && !(st.note || "").trim();
      card.classList.toggle("hidden-by-filter", !show);
    });
    document.querySelectorAll(".group-sec").forEach(sec => {
      sec.style.display = sec.querySelector(".plate-card:not(.hidden-by-filter)") ? "" : "none";
    });
    updateScrollProgress();
  }
  document.getElementById("filterBar").addEventListener("click", (e) => {
    const b = e.target.closest(".flt-btn");
    if (b) applyFilter(b.dataset.filter);
  });
  updateCounts();

  // === ZERO-CDN NATIVE BINARY PDF 1.4 WRITER (Always Exports Complete All-Plates Deck!) ===
  function buildPdfFromJpegPages(jpegList, pwPt, phPt) {
    const enc = new TextEncoder();
    const chunks = [];
    let offset = 0;
    const offsets = [0];
    function pushStr(s) { const b = enc.encode(s); chunks.push(b); offset += b.length; }
    function pushBytes(b) { chunks.push(b); offset += b.length; }
    function beginObj(num) { offsets[num] = offset; pushStr(num + " 0 obj\n"); }

    pushStr("%PDF-1.4\n");
    chunks.push(new Uint8Array([37, 255, 255, 255, 255, 10]));
    offset += 6;

    const n = jpegList.length;
    beginObj(1);
    pushStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    const kids = [];
    for (let i = 0; i < n; i++) kids.push((5 + i * 3) + " 0 R");
    beginObj(2);
    pushStr("<< /Type /Pages /Kids [ " + kids.join(" ") + " ] /Count " + n + " >>\nendobj\n");

    for (let i = 0; i < n; i++) {
      const jpg = jpegList[i];
      const imgId = 3 + i * 3, contId = 4 + i * 3, pageId = 5 + i * 3;
      beginObj(imgId);
      pushStr("<< /Type /XObject /Subtype /Image /Width " + jpg.w + " /Height " + jpg.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpg.bytes.length + " >>\nstream\n");
      pushBytes(jpg.bytes);
      pushStr("\nendstream\nendobj\n");

      const drawCmd = "q\n" + pwPt + " 0 0 " + phPt + " 0 0 cm\n/Im0 Do\nQ\n";
      beginObj(contId);
      pushStr("<< /Length " + drawCmd.length + " >>\nstream\n" + drawCmd + "endstream\nendobj\n");

      beginObj(pageId);
      pushStr("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pwPt + " " + phPt + "] /Resources << /XObject << /Im0 " + imgId + " 0 R >> >> /Contents " + contId + " 0 R >>\nendobj\n");
    }

    const xrefPos = offset;
    const totalObjs = 2 + n * 3;
    pushStr("xref\n0 " + (totalObjs + 1) + "\n0000000000 65535 f \n");
    for (let id = 1; id <= totalObjs; id++) {
      pushStr(String(offsets[id]).padStart(10, "0") + " 00000 n \n");
    }
    pushStr("trailer\n<< /Size " + (totalObjs + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF");
    return new Blob(chunks, { type: "application/pdf" });
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapText(ctx, text, maxW) {
    const safeMaxW = Math.max(200, Number(maxW) || 900);
    const out = [];
    const paras = String(text || "").replace(/\r\n?/g, "\n").split("\n");
    for (const para of paras) {
      if (!para) { out.push(""); continue; }
      let line = "";
      for (const ch of Array.from(para)) {
        const test = line + ch;
        if (ctx.measureText(test).width > safeMaxW && line.length > 0) {
          out.push(line);
          line = ch;
        } else {
          line = test;
        }
      }
      if (line) out.push(line);
    }
    return out;
  }

  async function canvasToJpegBytes(canvas, quality) {
    const blob = await new Promise(res => canvas.toBlob(res, "image/jpeg", quality || 0.84));
    const buf = await blob.arrayBuffer();
    return { bytes: new Uint8Array(buf), w: canvas.width, h: canvas.height };
  }

  let exporting = false;
  async function exportAllPdfDirect() {
    if (exporting) return;
    exporting = true;

    const overlay = document.getElementById("expOverlay");
    const msgEl = document.getElementById("expMsg");
    const barEl = document.getElementById("expBarIn");
    const wxEl  = document.getElementById("expWxTip");
    const doneBtn = document.getElementById("expDoneBtn");

    overlay.classList.add("open");
    wxEl.style.display = "none";
    doneBtn.style.display = "none";
    barEl.style.width = "3%";
    msgEl.textContent = "Preparing cover & summary... 正在生成封面与汇总页...";

    try {
      const CW = 1120, CH = 1584; // Crisp A4 portrait @ 135dpi -> ~9-12MB fast mobile PDF for all 81 plates!
      const pages = [];
      const logoImg = await loadImage("assets/bluefocus_logo.png");
      const dtStr = new Date().toLocaleString("zh-CN");

      const markedPlates = [];
      let okCnt = 0, noCnt = 0, noteCnt = 0;
      for (const pl of allPlates) {
        const st = getItemState(pl.id);
        if (st.status === "approved") okCnt++;
        if (st.status === "rejected") noCnt++;
        if ((st.note || "").trim()) noteCnt++;
        if (st.status || (st.note || "").trim()) markedPlates.push(pl);
      }

      // Page 1: Executive Feedback Summary Cover
      {
        const cv = document.createElement("canvas");
        cv.width = CW; cv.height = CH;
        const ctx = cv.getContext("2d");

        ctx.fillStyle = "#FAF9F6"; ctx.fillRect(0, 0, CW, CH);
        const grad = ctx.createLinearGradient(0, 0, CW, 360);
        grad.addColorStop(0, "#1E8C8D"); grad.addColorStop(0.6, "#3FA6A9"); grad.addColorStop(1, "#72C3CA");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, CW, 350);

        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, CW, 68);
        ctx.fillStyle = "#6B747D"; ctx.font = "600 18px Helvetica Neue, Arial, sans-serif";
        ctx.fillText("CLIENT ASSET REVIEW FEEDBACK REPORT", 50, 42);
        if (logoImg) {
          const lh = 26, lw = logoImg.width * (lh / logoImg.height);
          ctx.drawImage(logoImg, CW - 50 - lw, 21, lw, lh);
        }

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 50px Georgia, Didot, serif"; ctx.fillText("THE VENETIAN MACAO", 50, 160);
        ctx.font = "italic 28px Georgia, Didot, serif"; ctx.fillText("20th Anniversary · Visual Asset Feedback", 50, 206);
        ctx.font = "500 23px PingFang SC, Hiragino Sans GB, sans-serif"; ctx.fillText("澳门威尼斯人二十周年短片 · 完整视觉资产审阅反馈单", 50, 256);
        ctx.font = "400 19px PingFang SC, Helvetica Neue, sans-serif"; ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.fillText("Reviewer 审阅人：" + (state.reviewer || "Client / 客户") + "     ｜     Date 日期：" + dtStr, 50, 308);

        const kpis = [
          { label: "APPROVED · 认可 (✓)", val: String(okCnt), col: "#16794F", bg: "#E8F6EF" },
          { label: "REVISE · 调整 (✗)",   val: String(noCnt), col: "#B9382C", bg: "#FCECEB" },
          { label: "REMARKS · 备注数",     val: String(noteCnt), col: "#9A752F", bg: "#F6EFE0" },
          { label: "TOTAL · 全册收录",     val: String(allPlates.length), col: "#1E8C8D", bg: "#E9F5F5" }
        ];
        const cardW = (CW - 100 - 42) / 4;
        kpis.forEach((k, idx) => {
          const x = 50 + idx * (cardW + 14), y = 390;
          ctx.fillStyle = k.bg; ctx.fillRect(x, y, cardW, 118);
          ctx.fillStyle = k.col; ctx.fillRect(x, y, 5, 118);
          ctx.font = "700 40px Georgia, serif"; ctx.fillText(k.val, x + 20, y + 58);
          ctx.font = "600 16px PingFang SC, Helvetica Neue, sans-serif"; ctx.fillText(k.label, x + 20, y + 94);
        });

        ctx.fillStyle = "#181A1E"; ctx.font = "700 23px Georgia, PingFang SC, sans-serif";
        ctx.fillText("HIGHLIGHTED FEEDBACK · 已标记与备注汇总", 50, 570);
        ctx.fillStyle = "#DFDAD0"; ctx.fillRect(50, 586, CW - 100, 2);

        let ly = 626;
        if (markedPlates.length === 0) {
          ctx.fillStyle = "#7D838E"; ctx.font = "400 19px PingFang SC, sans-serif";
          ctx.fillText("本次审阅未单独标注勾叉或文字备注，以下附全册 88 张完整图鉴。", 50, ly);
        } else {
          const maxList = Math.min(markedPlates.length, 20);
          for (let i = 0; i < maxList; i++) {
            const pl = markedPlates[i];
            const st = getItemState(pl.id);
            const badge = st.status === "approved" ? "✓ 认可" : (st.status === "rejected" ? "✗ 调整" : "✎ 备注");
            const bCol = st.status === "approved" ? "#16794F" : (st.status === "rejected" ? "#B9382C" : "#9A752F");
            ctx.fillStyle = bCol; ctx.font = "700 18px PingFang SC, sans-serif"; ctx.fillText(badge, 50, ly);
            ctx.fillStyle = "#181A1E"; ctx.font = "600 18px PingFang SC, Helvetica Neue, sans-serif";
            ctx.fillText(("#" + String(pl.num).padStart(2,'0') + " " + (pl.capCn || pl.capEn)).slice(0, 30), 144, ly);
            if ((st.note || "").trim()) {
              ctx.fillStyle = "#626872"; ctx.font = "400 17px PingFang SC, sans-serif";
              ctx.fillText("备注：" + st.note.trim().replace(/\s+/g, " ").slice(0, 26), 600, ly);
            }
            ly += 42;
          }
          if (markedPlates.length > maxList) {
            ctx.fillStyle = "#6E747E"; ctx.font = "400 17px PingFang SC, sans-serif";
            ctx.fillText("... 其余 " + (markedPlates.length - maxList) + " 项意见详见后续全册详情页", 50, ly + 6);
          }
        }

        ctx.fillStyle = "#8C929C"; ctx.font = "400 15px Helvetica Neue, sans-serif";
        ctx.fillText("THE VENETIAN MACAO · 20TH ANNIVERSARY ASSET REVIEW", 50, CH - 34);
        ctx.fillText("01", CW - 76, CH - 34);
        pages.push(await canvasToJpegBytes(cv, 0.85));
      }

      // Detail Pages (ALL 81 plates, 2 per A4 page = 41 detail pages)
      const perPage = 2;
      const totalDetailPages = Math.ceil(allPlates.length / perPage);
      for (let p = 0; p < totalDetailPages; p++) {
        const pct = Math.round(5 + ((p + 1) / totalDetailPages) * 88);
        barEl.style.width = pct + "%";
        msgEl.textContent = "Rendering " + (p + 1) + " / " + totalDetailPages + " ... 正在渲染全部 88 张资产（" + pct + "%）";

        const chunk = allPlates.slice(p * perPage, (p + 1) * perPage);
        const cv = document.createElement("canvas");
        cv.width = CW; cv.height = CH;
        const ctx = cv.getContext("2d");

        ctx.fillStyle = "#FAF9F6"; ctx.fillRect(0, 0, CW, CH);
        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, CW, 66);
        ctx.fillStyle = "#E6E1D6"; ctx.fillRect(0, 66, CW, 2);
        ctx.fillStyle = "#1E8C8D"; ctx.font = "700 18px Georgia, serif";
        ctx.fillText("COMPLETE VISUAL ASSET REVIEW · 全册资产审阅详情", 50, 41);
        if (logoImg) {
          const lh = 25, lw = logoImg.width * (lh / logoImg.height);
          ctx.drawImage(logoImg, CW - 50 - lw, 20, lw, lh);
        }

        for (let j = 0; j < chunk.length; j++) {
          const pl = chunk[j];
          const st = getItemState(pl.id);
          const topY = 92 + j * 714;

          ctx.fillStyle = "#FFFFFF"; ctx.fillRect(50, topY, CW - 100, 688);
          ctx.strokeStyle = st.status === "approved" ? "#16794F" : (st.status === "rejected" ? "#B9382C" : "#E6E1D6");
          ctx.lineWidth = st.status ? 3 : 1.5;
          ctx.strokeRect(50, topY, CW - 100, 688);

          ctx.fillStyle = "#1E8C8D"; ctx.font = "700 16px Georgia, PingFang SC, sans-serif";
          ctx.fillText("#" + String(pl.num).padStart(2,'0') + "  ·  " + (pl.eyebrow || ("PART " + pl.part)) + "  ·  " + (pl.groupCn || pl.groupEn), 74, topY + 34);

          ctx.fillStyle = "#181A1E"; ctx.font = "700 22px Helvetica Neue, PingFang SC, sans-serif";
          ctx.fillText(pl.capEn, 74, topY + 66);
          ctx.fillStyle = "#6B717B"; ctx.font = "400 18px PingFang SC, sans-serif";
          ctx.fillText(pl.capCn, 74, topY + 94);

          const badgeTxt = pl.referenceOnly ? "IDENTITY · 五官基准" : (st.status === "approved" ? "✓ APPROVED · 认可" : (st.status === "rejected" ? "✗ REVISE · 调整" : "PENDING · 未标"));
          const badgeBg  = pl.referenceOnly ? "#1E8C8D" : (st.status === "approved" ? "#16794F" : (st.status === "rejected" ? "#B9382C" : "#9A9EA6"));
          ctx.fillStyle = badgeBg; ctx.fillRect(CW - 50 - 216, topY + 20, 194, 42);
          ctx.fillStyle = "#FFFFFF"; ctx.font = "700 18px PingFang SC, Helvetica Neue, sans-serif";
          ctx.fillText(badgeTxt, CW - 50 - 202, topY + 47);

          const imgX = 74, imgY = topY + 112, imgW = CW - 148, imgH = 408;
          ctx.fillStyle = pl.bg || (pl.contain ? "#7A787B" : "#EAE7E0");
          ctx.fillRect(imgX, imgY, imgW, imgH);
          const im = await loadImage(pl.img);
          if (im) {
            const s = pl.contain ? Math.min(imgW / im.width, imgH / im.height) : Math.max(imgW / im.width, imgH / im.height);
            const dw = im.width * s, dh = im.height * s;
            ctx.save(); ctx.beginPath(); ctx.rect(imgX, imgY, imgW, imgH); ctx.clip();
            ctx.drawImage(im, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
            ctx.restore();
          }

          if (!pl.referenceOnly) {
            const boxY = imgY + imgH + 16, boxH = 132;
            const hasNote = (st.note || "").trim().length > 0;
            ctx.fillStyle = hasNote ? "#FFFDF5" : "#F7F6F2"; ctx.fillRect(74, boxY, imgW, boxH);
            ctx.fillStyle = hasNote ? "#B68F48" : "#D6D1C6"; ctx.fillRect(74, boxY, 5, boxH);
            ctx.fillStyle = hasNote ? "#8C6825" : "#8A909A"; ctx.font = "700 16px PingFang SC, Helvetica Neue, sans-serif";
            ctx.fillText("CLIENT REMARKS · 审阅备注：", 94, boxY + 28);

            ctx.fillStyle = hasNote ? "#181A1E" : "#9AA0AA"; ctx.font = "400 20px PingFang SC, Helvetica Neue, sans-serif";
            const wrapped = wrapText(ctx, hasNote ? st.note.trim() : "（无文字备注 / No remarks）", imgW - 36).slice(0, 3);
            wrapped.forEach((ln, li) => ctx.fillText(ln, 94, boxY + 60 + li * 28));
          } else {
            ctx.fillStyle = "#7D838E"; ctx.font = "400 18px PingFang SC, Helvetica Neue, sans-serif";
            ctx.fillText("Cast facial & body proportion reference plate · 人物五官与体型基准参考图", 74, imgY + imgH + 54);
          }
        }

        ctx.fillStyle = "#8C929C"; ctx.font = "400 15px Helvetica Neue, sans-serif";
        ctx.fillText("THE VENETIAN MACAO · 20TH REVIEW (" + (state.reviewer || "Client") + ")", 50, CH - 30);
        ctx.fillText(String(p + 2).padStart(2, "0"), CW - 76, CH - 30);
        pages.push(await canvasToJpegBytes(cv, 0.80));
      }

      barEl.style.width = "98%";
      msgEl.textContent = "Packaging complete PDF... 正在打包完整 PDF...";
      const pdfBlob = buildPdfFromJpegPages(pages, 595.28, 841.89);
      const ts = new Date().toISOString().slice(0, 10);
      const safeName = (state.reviewer || "Client").replace(/[^\w\u4e00-\u9fa5-]/g, "");
      const fname = "Venetian20th_FullReview_" + safeName + "_" + ts + ".pdf";

      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement("a");
      a.href = url; a.download = fname;
      document.body.appendChild(a); a.click();
      setTimeout(() => { document.body.removeChild(a); }, 800);

      barEl.style.width = "100%";
      msgEl.textContent = "✓ Ready · 已导出 " + fname + " (" + (pdfBlob.size / (1024 * 1024)).toFixed(1) + " MB)";
      doneBtn.style.display = "block";
      if (/MicroMessenger/i.test(navigator.userAgent)) {
        wxEl.style.display = "block";
        window.open(url, "_blank");
      }
      showToast("完整 PDF 反馈报告已生成 ✓");
    } catch (err) {
      msgEl.textContent = "Export error: " + String(err);
      doneBtn.style.display = "block";
    } finally {
      exporting = false;
    }
  }

  document.getElementById("btnDirectExport").addEventListener("click", exportAllPdfDirect);
  document.getElementById("btnFooterExport").addEventListener("click", exportAllPdfDirect);
  document.getElementById("expDoneBtn").addEventListener("click", () => {
    document.getElementById("expOverlay").classList.remove("open");
  });
})();
