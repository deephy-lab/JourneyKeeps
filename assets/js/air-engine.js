(function () {
  "use strict";

  var AIRLINES = {};
  window.JourneyAviationData.airlines.forEach(function (item) { AIRLINES[item.id] = item; });
  var airlineSelect = document.getElementById('airAirline');
  airlineSelect.replaceChildren();
  [['domestic','中国内地'],['regional','港澳台地区'],['international','国际航司']].forEach(function (region) {
    var group = document.createElement('optgroup'); group.label = region[1];
    Object.keys(AIRLINES).filter(function (key) { return AIRLINES[key].region === region[0]; }).forEach(function (key) {
      var option = document.createElement('option'); option.value = key;
      option.textContent = AIRLINES[key].nameZh + ' · ' + AIRLINES[key].code;
      group.appendChild(option);
    });
    airlineSelect.appendChild(group);
  });

  var AIR_FIELD_IDS = [
    "airAirline", "airFlightNo", "airFromCity", "airFromCode", "airToCity", "airToCode",
    "airDate", "airDeparture", "airBoarding", "airGate", "airTerminal", "airSeat",
    "airCabin", "airPassenger", "airMemoNo", "airAircraft", "airPhotoStyle", "airGroup", "airSequence"
  ];
  var airCanvas = document.getElementById("airTicket");
  var airCtx = airCanvas.getContext("2d");
  var AIR_DATA_KEYS = [
    "airline", "flightNo", "fromCity", "fromCode", "toCity", "toCode", "date",
    "departure", "boarding", "gate", "terminal", "seat", "cabin", "passenger", "memoNo", "aircraft", "photoStyle", "group", "sequence"
  ];
  var AIR_INPUT_MAP = {
    airline: "airAirline", flightNo: "airFlightNo", fromCity: "airFromCity", fromCode: "airFromCode",
    toCity: "airToCity", toCode: "airToCode", date: "airDate", departure: "airDeparture",
    boarding: "airBoarding", gate: "airGate", terminal: "airTerminal", seat: "airSeat",
    cabin: "airCabin", passenger: "airPassenger", memoNo: "airMemoNo", aircraft: "airAircraft", photoStyle: "airPhotoStyle", group: "airGroup", sequence: "airSequence"
  };
  var airTickets = [];
  var airEditingId = null;
  var airNextId = 1;
  var airBatchRows = [];
  var AIR_MAX_TICKETS = 100, airStorageKey = "railmemo.air.v1";
  var airInitialized = false, airStorageTimer = null, airStorageFailed = false;
  var airLastDeleted = null, airExporting = false, airRecoveryDraft = null;

  function airToday() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function airCompactDate(value) {
    return (value || airToday()).replace(/-/g, "");
  }
  function airDisplayDate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
    return m ? m[1] + "." + m[2] + "." + m[3] : (value || "----.--.--");
  }
  function airGet(id) {
    var el = document.getElementById(id);
    return (el && el.value ? el.value : "").trim();
  }
  function airData() {
    return {
      airline: airGet("airAirline") || "airchina",
      flightNo: airGet("airFlightNo").toUpperCase(),
      fromCity: airGet("airFromCity"),
      fromCode: airGet("airFromCode").toUpperCase(),
      toCity: airGet("airToCity"),
      toCode: airGet("airToCode").toUpperCase(),
      date: airGet("airDate"),
      departure: airGet("airDeparture"),
      boarding: airGet("airBoarding"),
      gate: airGet("airGate").toUpperCase(),
      terminal: airGet("airTerminal").toUpperCase(),
      seat: airGet("airSeat").toUpperCase(),
      cabin: airGet("airCabin"),
      passenger: airGet("airPassenger"),
      memoNo: airGet("airMemoNo"),
      aircraft: window.MemoAircraftPhotos.normalize(airGet("airAircraft")),
      photoStyle: ["wash", "photo", "none"].indexOf(airGet("airPhotoStyle")) >= 0 ? airGet("airPhotoStyle") : "wash",
      group: airGet("airGroup"), sequence: airGet("airSequence")
    };
  }
  function airDrawTicket(targetCanvas, sourceData) {
    var d = sourceData || airData(), theme = AIRLINES[d.airline] || AIRLINES.airchina;
    window.MemoBoardingRenderer.draw(targetCanvas, d, theme);
    if (targetCanvas === airCanvas) {
      document.getElementById('airThemeBadge').textContent = theme.nameZh + ' · ' + (theme.layout.versionLabel || '票样参考版');
      var note = document.getElementById('airlineTemplateNote'), reference = theme.reference || {};
      if (note) note.textContent = '参考票样：' + (theme.layout.versionLabel || theme.nameZh) + '；' + [reference.airport, reference.date].filter(Boolean).join(' · ') + '。';
    }
    return targetCanvas;
  }
  function airRender() {
    var theme = AIRLINES[airData().airline] || AIRLINES.airchina, dimensions = window.MemoBoardingRenderer.size(theme);
    if (airCanvas.width !== dimensions.width) airCanvas.width = dimensions.width;
    if (airCanvas.height !== dimensions.height) airCanvas.height = dimensions.height;
    airCanvas.classList.toggle('portrait-ticket', dimensions.height > dimensions.width);
    var sizeLabel = document.getElementById('airPreviewSize');
    if (sizeLabel) sizeLabel.textContent = dimensions.width + ' × ' + dimensions.height + ' px · PNG';
    airDrawTicket(airCanvas, airData());
    airPublishChange();
    clearTimeout(airStorageTimer);
    if (airInitialized) airStorageTimer = setTimeout(airPersistState, 180);
  }
  function airNotice(message) {
    document.dispatchEvent(new CustomEvent("memo:notice", { detail: { mode: "air", message: message } }));
  }
  function airPublishChange() {
    var button = document.getElementById("btnAirAddToList");
    if (button) button.textContent = airEditingId != null ? "保存修改" : "收藏这张机票";
    document.dispatchEvent(new CustomEvent("memo:change", { detail: { mode: "air", count: airTickets.length, editing: airEditingId != null } }));
  }
  function airPersistState() {
    if (!airInitialized) return;
    try {
      if (airRecoveryDraft !== null) { localStorage.setItem(airStorageKey + ".recovery", airRecoveryDraft); airRecoveryDraft = null; }
      localStorage.setItem(airStorageKey, JSON.stringify({ version: 1, draft: airData(), tickets: airTickets, editingId: airEditingId }));
      airStorageFailed = false;
    } catch (error) {
      if (!airStorageFailed) airNotice("机票草稿暂时无法保存到此浏览器，请及时导出 JSON 备份。");
      airStorageFailed = true;
    }
  }
  function airValidate(source) {
    if (!source || typeof source !== "object" || Array.isArray(source)) return "每条机票必须是 JSON 对象";
    for (var i = 0; i < AIR_DATA_KEYS.length; i++) {
      var value = source[AIR_DATA_KEYS[i]];
      if (value != null && (typeof value === "object" || typeof value === "boolean")) return "字段内容应为文字或数字";
      if (value != null && String(value).length > 120) return "单个字段不能超过 120 个字符";
    }
    var required = { fromCode: "出发机场代码", toCode: "到达机场代码", date: "出发日期", flightNo: "航班号" };
    for (var key in required) if (!String(source[key] || "").trim()) return "请填写" + required[key];
    if (!/^[A-Z]{3}$/i.test(String(source.fromCode).trim()) || !/^[A-Z]{3}$/i.test(String(source.toCode).trim())) return "机场代码应为 3 个英文字母，例如 PEK";
    if (String(source.fromCode).trim().toUpperCase() === String(source.toCode).trim().toUpperCase()) return "出发机场与到达机场不能相同";
    var date = String(source.date).trim(), parsed = new Date(date + "T12:00:00");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(parsed.getTime()) || parsed.getFullYear() !== +date.slice(0, 4) || parsed.getMonth() + 1 !== +date.slice(5, 7) || parsed.getDate() !== +date.slice(8, 10)) return "请填写有效日期";
    if (!/^(?:[A-Z][A-Z0-9]|[0-9][A-Z])\d{1,4}[A-Z]?$/i.test(String(source.flightNo).trim())) return "航班号格式不正确，例如 CA1501";
    if ((source.departure && !/^([01]\d|2[0-3]):[0-5]\d$/.test(source.departure)) || (source.boarding && !/^([01]\d|2[0-3]):[0-5]\d$/.test(source.boarding))) return "时间格式应为 HH:mm";
    return "";
  }
  function airRestoreState() {
    try {
      var raw = localStorage.getItem(airStorageKey);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (!saved || saved.version !== 1 || !Array.isArray(saved.tickets)) throw new Error("invalid draft");
      airTickets = saved.tickets.slice(0, AIR_MAX_TICKETS).filter(function (item) { return !airValidate(item); }).map(function (item) {
        var result = airNormalizeData(item); result.id = airNextId++; return result;
      });
      if (saved.draft && typeof saved.draft === "object" && !Array.isArray(saved.draft)) airSetData(saved.draft);
      var previousIndex = saved.tickets.findIndex(function (item) { return item && item.id === saved.editingId; });
      if (previousIndex >= 0 && previousIndex < airTickets.length && saved.tickets.slice(0, previousIndex + 1).every(function (item) { return !airValidate(item); })) airEditingId = airTickets[previousIndex].id;
    } catch (error) {
      airRecoveryDraft = raw || null;
      setTimeout(function () { airNotice("未能完整恢复机票草稿，已从默认内容开始；原始记录会保留为恢复副本。"); }, 0);
    }
  }
  function airNewDraft() {
    airEditingId = null;
    airRenderList(); airRender();
  }
  function airUndoDelete() {
    if (!airLastDeleted || airTickets.length >= AIR_MAX_TICKETS) return false;
    airTickets.splice(Math.min(airLastDeleted.index, airTickets.length), 0, airLastDeleted.ticket);
    airLastDeleted = null;
    airRenderList();
    airSetListStatus("已恢复刚刚删除的机票。");
    return true;
  }
  function airSetDefaults() {
    airEditingId = null;
    document.getElementById("airAirline").value = "airchina";
    document.getElementById("airFlightNo").value = AIRLINES.airchina.sample;
    document.getElementById("airFromCity").value = "北京";
    document.getElementById("airFromCode").value = "PEK";
    document.getElementById("airToCity").value = "上海";
    document.getElementById("airToCode").value = "SHA";
    document.getElementById("airDate").value = airToday();
    document.getElementById("airDeparture").value = "08:30";
    document.getElementById("airBoarding").value = "07:50";
    document.getElementById("airGate").value = "C12";
    document.getElementById("airTerminal").value = "T3";
    document.getElementById("airSeat").value = "12A";
    document.getElementById("airCabin").selectedIndex = 0;
    document.getElementById("airPassenger").value = "旅行者";
    document.getElementById("airMemoNo").value = "AM-" + airCompactDate(airToday());
    document.getElementById("airAircraft").value = window.MemoAircraftPhotos.defaultId;
    document.getElementById("airPhotoStyle").value = "wash";
    document.getElementById("airGroup").value = "3";
    document.getElementById("airSequence").value = "018";
    airRender();
    if (airInitialized) airRenderList();
  }
  function airAirlineKeyFromCode(code) {
    var normalized = String(code || "").toUpperCase();
    return Object.keys(AIRLINES).find(function (key) { return AIRLINES[key].code === normalized; }) || "airchina";
  }
  function airNormalizeData(source) {
    var input = source || {};
    var d = {};
    AIR_DATA_KEYS.forEach(function (key) {
      if (input[key] != null) d[key] = String(input[key]).trim();
    });
    if (!AIRLINES[d.airline]) {
      var prefix = String(d.flightNo || "").toUpperCase().slice(0, 2);
      d.airline = airAirlineKeyFromCode(prefix || d.airline);
    }
    d.flightNo = String(d.flightNo || "").toUpperCase();
    d.fromCode = String(d.fromCode || "").toUpperCase();
    d.toCode = String(d.toCode || "").toUpperCase();
    d.gate = String(d.gate || "").toUpperCase();
    d.terminal = String(d.terminal || "").toUpperCase();
    d.seat = String(d.seat || "").toUpperCase();
    d.passenger = d.passenger || "旅行者";
    d.cabin = d.cabin || "经济舱 ECONOMY";
    d.date = d.date || "";
    d.memoNo = d.memoNo || "AM-" + airCompactDate(d.date);
    d.aircraft = window.MemoAircraftPhotos.normalize(d.aircraft);
    d.photoStyle = ["wash", "photo", "none"].indexOf(d.photoStyle) >= 0 ? d.photoStyle : "wash";
    return d;
  }
  function airSetData(source) {
    if (!source || typeof source !== "object" || Array.isArray(source)) return;
    var d = airNormalizeData(Object.assign({}, airData(), source));
    AIR_DATA_KEYS.forEach(function (key) {
      var el = document.getElementById(AIR_INPUT_MAP[key]);
      if (el && d[key] != null) el.value = d[key];
    });
    airRender();
  }
  function airEscape(value) {
    return String(value == null ? "" : value).replace(/[&<>"]/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char];
    });
  }
  function airSetListStatus(message) {
    var el = document.getElementById("airListStatus");
    el.textContent = message || "";
    el.style.display = message ? "" : "none";
    if (message) airNotice(message);
  }
  function airMakeButton(text, className, handler) {
    var button = document.createElement("button");
    button.type = "button";
    if (text === "↑" || text === "↓") button.setAttribute("aria-label", text === "↑" ? "上移机票" : "下移机票");
    button.className = className;
    button.textContent = text;
    button.addEventListener("click", handler);
    return button;
  }
  function airRenderToCanvas(d) {
    d = airNormalizeData(d);
    var target = document.createElement("canvas");
    var dimensions = window.MemoBoardingRenderer.size(AIRLINES[d.airline] || AIRLINES.airchina);
    target.width = dimensions.width;
    target.height = dimensions.height;
    return airDrawTicket(target, d);
  }
  function airRenderList() {
    airPublishChange();
    airPersistState();
    var wrap = document.getElementById("airTicketList");
    var count = airTickets.length;
    document.getElementById("btnAirExportImgCount").textContent = "(" + count + ")";
    document.getElementById("btnAirExportPdfCount").textContent = "(" + count + ")";
    document.getElementById("btnAirExportImg").disabled = !count || airExporting;
    document.getElementById("btnAirExportPdf").disabled = !count || airExporting;
    if (!wrap) return;
    if (!count) {
      wrap.className = "";
      wrap.innerHTML =
        '<div class="empty">' +
        '<div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"/><path d="M5 8h14l2 4-2 4H5l-2-4z"/></svg></div>' +
        '<div class="empty-title">暂无批量导出数据</div>' +
        '<div class="empty-desc">填写航班信息后点击“加入批量导出”</div>' +
        '</div>';
      return;
    }
    wrap.className = "ticket-list";
    wrap.innerHTML = "";
    airTickets.forEach(function (ticket) {
      var theme = AIRLINES[ticket.airline] || AIRLINES.airchina;
      var item = document.createElement("div");
      item.className = "ticket-item air-ticket-item" + (ticket.id === airEditingId ? " editing" : "");
      var thumb = document.createElement("canvas"), dimensions = window.MemoBoardingRenderer.size(theme); thumb.width = Math.round(240 * dimensions.width / dimensions.height); thumb.height = 240;
      thumb.style.aspectRatio = dimensions.width + '/' + dimensions.height;
      if (dimensions.height > dimensions.width) thumb.style.maxWidth = '180px';
      airDrawTicket(thumb, ticket);
      thumb.style.width = "100%";
      item.appendChild(thumb);
      var info = document.createElement("div");
      info.className = "ti-info";
      info.innerHTML =
        '<div class="ti-title">' + airEscape(ticket.fromCode || "ORG") + " → " + airEscape(ticket.toCode || "DST") + " · " + airEscape(theme.nameZh) + '</div>' +
        '<div class="ti-sub">' + airEscape(ticket.flightNo) + " · " + airEscape(ticket.date) + " " + airEscape(ticket.departure) + " · " + airEscape(ticket.passenger) + "</div>";
      item.appendChild(info);
      var actions = document.createElement("div");
      actions.className = "ti-actions";
      actions.appendChild(airMakeButton("编辑", "btn btn-ghost btn-sm", function () { airEditTicket(ticket.id); }));
      actions.appendChild(airMakeButton("下载", "btn btn-light-brand btn-sm", function () { airDownloadData(ticket); }));
      actions.appendChild(airMakeButton("↑", "btn btn-ghost btn-sm", function () { airMoveTicket(ticket.id, -1); }));
      actions.appendChild(airMakeButton("↓", "btn btn-ghost btn-sm", function () { airMoveTicket(ticket.id, 1); }));
      actions.appendChild(airMakeButton("删除", "btn btn-ghost btn-sm", function () { airDeleteTicket(ticket.id); }));
      item.appendChild(actions);
      wrap.appendChild(item);
    });
  }
  function airAddToList() {
    var source = airData(), error = airValidate(source);
    if (error) { airSetListStatus(error); return false; }
    var index = airTickets.findIndex(function (ticket) { return ticket.id === airEditingId; });
    if (index < 0 && airTickets.length >= AIR_MAX_TICKETS) { airSetListStatus("最多收藏 100 张机票，请先删除部分记录。"); return false; }
    var d = airNormalizeData(source);
    d.id = index >= 0 ? airEditingId : airNextId++;
    if (index >= 0) airTickets[index] = d;
    else airTickets.push(d);
    airEditingId = null;
    airRenderList();
    airRender();
    airSetListStatus(index >= 0 ? "已保存机票修改。" : "已收藏机票（共 " + airTickets.length + " 张）。");
    return true;
  }
  function airEditTicket(id) {
    var ticket = airTickets.find(function (item) { return item.id === id; });
    if (!ticket) return;
    airEditingId = id;
    AIR_DATA_KEYS.forEach(function (key) { document.getElementById(AIR_INPUT_MAP[key]).value = ""; });
    airSetData(ticket);
    airRenderList();
    airSwitchTab("form");
    window.scrollTo({ top: document.getElementById("airPage").offsetTop, behavior: "smooth" });
  }
  function airDeleteTicket(id) {
    var index = airTickets.findIndex(function (ticket) { return ticket.id === id; });
    if (index < 0) return;
    airLastDeleted = { ticket: airTickets[index], index: index };
    airTickets = airTickets.filter(function (item) { return item.id !== id; });
    if (airEditingId === id) airEditingId = null;
    airRenderList();
    airRender();
    airSetListStatus("已删除机票，可点击撤销恢复。");
  }
  function airMoveTicket(id, direction) {
    var from = airTickets.findIndex(function (item) { return item.id === id; });
    var to = from + direction;
    if (from < 0 || to < 0 || to >= airTickets.length) return;
    var swap = airTickets[from];
    airTickets[from] = airTickets[to];
    airTickets[to] = swap;
    airRenderList();
  }
  function airSafePart(value) {
    return String(value || "").replace(/[\\/:*?"<>|]/g, "").trim();
  }
  function airFileName(d, suffix) {
    return "AirMemo_" + airSafePart(d.flightNo || "Flight") + "_" +
      airSafePart(d.fromCode || "ORG") + "-" + airSafePart(d.toCode || "DST") +
      (suffix ? "_" + suffix : "") + ".png";
  }
  function airDownloadBlob(blob, name) {
    var anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(blob);
    anchor.download = name;
    anchor.click();
    setTimeout(function () { URL.revokeObjectURL(anchor.href); }, 3000);
  }
  async function airTicketBlob(data) {
    await window.MemoAircraftPhotos.prepare([data]);
    return new Promise(function (resolve, reject) {
      try { airRenderToCanvas(data).toBlob(function (blob) { if (blob) resolve(blob); else reject(new Error("图片生成失败")); }, "image/png"); }
      catch (error) { reject(error); }
    });
  }
  async function airDownloadData(data) {
    var source = Object.assign({}, data), error = airValidate(source);
    if (error) { airSetListStatus(error); return false; }
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      var d = airNormalizeData(source);
      airDownloadBlob(await airTicketBlob(d), airFileName(d));
      airSetListStatus("已下载当前机票图片。");
      return true;
    } catch (error) { airSetListStatus("图片导出失败：" + error.message); return false; }
  }
  function airDownload() {
    return airDownloadData(airData());
  }
  async function airExportImages() {
    if (!airTickets.length) { airSetListStatus("请先加入需要批量导出的机票。"); return; }
    if (airExporting) return;
    airExporting = true; airRenderList();
    var snapshot = airTickets.map(function (ticket) { return Object.assign({}, ticket); });
    try {
      var dir = window.showDirectoryPicker ? await window.showDirectoryPicker({ mode: "readwrite" }) : null;
      if (!dir && typeof JSZip === "undefined") throw new Error("ZIP 组件未加载，请联网刷新后重试");
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      var zip = dir ? null : new JSZip();
      await window.MemoAircraftPhotos.prepare(snapshot);
      for (var i = 0; i < snapshot.length; i++) {
        var fileName = airFileName(snapshot[i], String(i + 1).padStart(2, "0"));
        var blob = await airTicketBlob(snapshot[i]);
        if (dir) {
          var fileHandle = await dir.getFileHandle(fileName, { create: true });
          var stream = await fileHandle.createWritable();
          try { await stream.write(blob); await stream.close(); }
          catch (error) { try { await stream.abort(); } catch (ignored) {} throw error; }
        } else zip.file(fileName, blob);
      }
      if (zip) airDownloadBlob(await zip.generateAsync({ type: "blob" }), "AirMemo_" + snapshot.length + "张.zip");
      airSetListStatus("已导出 " + snapshot.length + " 张机票" + (dir ? "到所选文件夹。" : "为 ZIP。"));
    } catch (error) { airSetListStatus(error.name === "AbortError" ? "已取消导出。" : "导出失败：" + error.message); }
    finally { airExporting = false; airRenderList(); }
  }
  async function airExportPdf() {
    if (!airTickets.length) { airSetListStatus("请先加入需要批量导出的机票。"); return; }
    if (airExporting) return;
    airExporting = true; airRenderList();
    var snapshot = airTickets.map(function (ticket) { return Object.assign({}, ticket); });
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      await window.MemoAircraftPhotos.prepare(snapshot);
      var area = document.getElementById("printArea"); area.innerHTML = "";
      await Promise.all(snapshot.map(async function (ticket) {
        var image = document.createElement("img"); image.src = airRenderToCanvas(ticket).toDataURL("image/png"); area.appendChild(image);
        if (image.decode) await image.decode();
        else if (!image.complete) await new Promise(function (resolve, reject) { image.onload = resolve; image.onerror = function () { reject(new Error("打印图片无法加载")); }; });
      }));
      airSetListStatus("请在打印目标中选择“另存为 PDF”。");
      window.print();
    } catch (error) { airSetListStatus("PDF 准备失败：" + error.message); }
    finally { airExporting = false; airRenderList(); }
  }
  function airSwitchTab(name) {
    document.querySelectorAll(".air-tab").forEach(function (button) {
      var active = button.dataset.airTab === name;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.getElementById("air-tab-form").style.display = name === "form" ? "" : "none";
    document.getElementById("air-tab-json").style.display = name === "json" ? "" : "none";
    document.getElementById("air-tab-ocr").style.display = name === "ocr" ? "" : "none";
  }
  function airSetJsonHint(message) {
    document.getElementById("airJsonHint").textContent = message || "";
    if (message) airNotice(message);
  }
  function airApplyJSON() {
    var text = document.getElementById("airJsonArea").value.trim();
    if (!text) { airSetJsonHint("请先粘贴 JSON 内容。"); return; }
    var parsed;
    try { parsed = JSON.parse(text); } catch (error) {
      airSetJsonHint("JSON 解析失败：" + error.message);
      return;
    }
    var items = Array.isArray(parsed) ? parsed : [parsed];
    if (items.length > AIR_MAX_TICKETS) { airSetJsonHint("每次最多导入 100 张机票，请拆分后重试。"); return; }
    var added = 0, skipped = 0, firstError = "";
    items.forEach(function (item) {
      var error = airValidate(item);
      if (error || airTickets.length >= AIR_MAX_TICKETS) { skipped++; firstError = firstError || error || "收藏夹已满（100 张）"; return; }
      var d = airNormalizeData(item);
      d.id = airNextId++;
      airTickets.push(d);
      added++;
    });
    airRenderList();
    airSetJsonHint("已收藏 " + added + " 张机票。" + (skipped ? "未加入 " + skipped + " 张：" + firstError + "。原 JSON 已保留。" : ""));
  }
  function airCopyJSON() {
    var source = airTickets.length ? airTickets : [airNormalizeData(airData())];
    var clean = source.map(function (ticket) {
      var result = {};
      AIR_DATA_KEYS.forEach(function (key) { if (ticket[key]) result[key] = ticket[key]; });
      return result;
    });
    document.getElementById("airJsonArea").value = JSON.stringify(clean, null, 2);
    airSetJsonHint("已生成 " + clean.length + " 张机票的 JSON。");
    airSwitchTab("json");
  }
  function airFillJSONExample() {
    document.getElementById("airJsonArea").value = JSON.stringify([
      {
        airline: "airchina", flightNo: "CA1501", fromCity: "北京", fromCode: "PEK",
        toCity: "上海", toCode: "SHA", date: airToday(), departure: "08:30",
        boarding: "07:50", gate: "C12", terminal: "T3", seat: "12A",
        cabin: "经济舱 ECONOMY", passenger: "旅行者", memoNo: "AM-" + airCompactDate(airToday())
      },
      {
        airline: "spring", flightNo: "9C8801", fromCity: "上海", fromCode: "PVG",
        toCity: "广州", toCode: "CAN", date: airToday(), departure: "14:20",
        boarding: "13:40", gate: "H18", terminal: "T2", seat: "18F",
        cabin: "经济舱 ECONOMY", passenger: "旅行者", memoNo: "AM-" + airCompactDate(airToday()) + "-02"
      }
    ], null, 2);
    airSetJsonHint("已填入示例 JSON，点击“应用”即可加入批量导出。");
  }
  function airParseDate(text) {
    var match = String(text || "").match(/(20\d{2})[.\-/年](\d{1,2})[.\-/月](\d{1,2})/);
    return match ? match[1] + "-" + String(match[2]).padStart(2, "0") + "-" + String(match[3]).padStart(2, "0") : "";
  }
  function airParseOCRResult(data) {
    var raw = (data && data.text) || "";
    var upper = raw.toUpperCase().replace(/\s+/g, " ");
    var result = {
      airline: "airchina", flightNo: "", date: "", fromCode: "", toCode: "",
      departure: "", boarding: "", gate: "", terminal: "", seat: "", passenger: "",
      cabin: "经济舱 ECONOMY", fromCity: "", toCity: "", memoNo: ""
    };
    var airlineCodes = Object.keys(AIRLINES).map(function(key) { return AIRLINES[key].code; }).join("|");
    var flight = upper.match(new RegExp("\\b(" + airlineCodes + ")\\s*[- ]?(\\d{1,4})\\b"));
    if (flight) {
      result.airline = airAirlineKeyFromCode(flight[1]);
      result.flightNo = flight[1] + flight[2];
    }
    result.date = airParseDate(raw);
    var from = upper.match(/\bFROM\s*[:：]?\s*([A-Z]{3})\b/);
    var to = upper.match(/\bTO\s*[:：]?\s*([A-Z]{3})\b/);
    if (from) result.fromCode = from[1];
    if (to) result.toCode = to[1];
    if (!result.fromCode || !result.toCode) {
      var excluded = { AIR:1, CHN:1, THE:1, GATE:1, SEAT:1, NAME:1, FROM:1, TO:1, BOARDING:1 };
      var codes = (upper.match(/\b[A-Z]{3}\b/g) || []).filter(function (code, index, all) {
        return !excluded[code] && all.indexOf(code) === index;
      });
      if (!result.fromCode && codes[0]) result.fromCode = codes[0];
      if (!result.toCode && codes[1]) result.toCode = codes[1];
    }
    var times = upper.match(/\b(?:[01]?\d|2[0-3])[:：][0-5]\d\b/g) || [];
    if (times[0]) result.departure = times[0].replace("：", ":").padStart(5, "0");
    if (times[1]) result.boarding = times[1].replace("：", ":").padStart(5, "0");
    var gate = upper.match(/\bGATE\s*[:：]?\s*([A-Z0-9]{1,5})\b/);
    var terminal = upper.match(/\b(?:TERMINAL|TERM)\s*[:：]?\s*([A-Z0-9]{1,4})\b/);
    var seat = upper.match(/\bSEAT\s*[:：]?\s*(\d{1,3}[A-Z])\b/);
    var passenger = raw.match(/(?:PASSENGER|NAME|旅客|姓名)\s*[:：]?\s*([A-Za-z][A-Za-z /.-]{2,30})/i);
    if (gate) result.gate = gate[1];
    if (terminal) result.terminal = terminal[1];
    if (seat) result.seat = seat[1];
    if (passenger) result.passenger = passenger[1].trim();
    result.memoNo = "AM-" + airCompactDate(result.date || airToday());
    return result;
  }
  var AIR_BATCH_COLS = ["airline", "flightNo", "date", "fromCode", "toCode", "departure", "gate", "seat", "passenger"];
  function airRenderBatchTable() {
    var table = document.getElementById("airResultTable");
    var body = table.querySelector("tbody");
    body.innerHTML = "";
    airBatchRows.forEach(function (row, rowIndex) {
      var tr = document.createElement("tr");
      var fileCell = document.createElement("td");
      fileCell.className = "file-cell";
      fileCell.title = row.fileName || "";
      fileCell.textContent = row.fileName || "";
      tr.appendChild(fileCell);
      AIR_BATCH_COLS.forEach(function (key) {
        var td = document.createElement("td");
        var input;
        if (key === "airline") {
          input = document.createElement("select");
          Object.keys(AIRLINES).forEach(function (airlineKey) {
            var option = document.createElement("option");
            option.value = airlineKey;
            option.textContent = AIRLINES[airlineKey].code;
            input.appendChild(option);
          });
          input.value = row[key] || "airchina";
        } else {
          input = document.createElement("input");
          input.value = row[key] || "";
        }
        input.className = "field-input";
        input.setAttribute("aria-label", (row.fileName || "第 " + (rowIndex + 1) + " 张") + " " + key);
        function updateRow() {
          airBatchRows[rowIndex][key] = input.value;
          var error = airValidate(airBatchRows[rowIndex]);
          status.textContent = error || "✔ 完整";
          status.className = error ? "status-warn" : "status-ok";
        }
        input.addEventListener("input", updateRow);
        input.addEventListener("change", updateRow);
        td.appendChild(input);
        tr.appendChild(td);
      });
      var error = row.ocrError || airValidate(row);
      var status = document.createElement("td");
      status.textContent = error || "✔ 完整";
      status.className = error ? "status-warn" : "status-ok";
      tr.appendChild(status);
      body.appendChild(tr);
    });
    table.style.display = airBatchRows.length ? "" : "none";
    document.getElementById("airOcrActions").style.display = airBatchRows.length ? "" : "none";
  }
  async function airPreprocessImage(file) {
    var bitmap = await createImageBitmap(file);
    var scale = Math.min(2, 3000 / Math.max(bitmap.width, bitmap.height), Math.sqrt(6000000 / (bitmap.width * bitmap.height)));
    var canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    var c = canvas.getContext("2d");
    c.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    if (bitmap.close) bitmap.close();
    return canvas;
  }
  async function airRecognizeFiles() {
    var files = Array.from(document.getElementById("airBatchFiles").files || []);
    var progress = document.getElementById("airBatchProgress");
    if (!files.length) { progress.textContent = "请先选择机票或登机牌图片（可多选）。"; return; }
    if (files.length > AIR_MAX_TICKETS) { progress.textContent = "每次最多识别 100 张图片。"; return; }
    if (typeof Tesseract === "undefined") { progress.textContent = "识别引擎加载失败，请联网刷新后重试。"; return; }
    var button = document.getElementById("btnAirRecognize");
    button.disabled = true;
    airBatchRows = [];
    airRenderBatchTable();
    var worker = null;
    try {
      progress.textContent = "正在加载中英文识别引擎…";
      worker = await Tesseract.createWorker(["chi_sim", "eng"]);
      for (var i = 0; i < files.length; i++) {
        progress.textContent = "正在识别 " + (i + 1) + "/" + files.length + "：" + files[i].name;
        try {
          var prepared = await airPreprocessImage(files[i]);
          var recognized = await worker.recognize(prepared);
          var parsed = airParseOCRResult(recognized.data);
          parsed.fileName = files[i].name;
          airBatchRows.push(parsed);
        } catch (error) {
          var fallback = { ocrError: "识别失败，请手动补充：" + (error.message || "图片无法读取") };
          fallback.fileName = files[i].name;
          airBatchRows.push(fallback);
        }
        airRenderBatchTable();
      }
      progress.textContent = "识别完成，共 " + airBatchRows.length + " 张。请核对后加入批量导出。";
    } catch (error) {
      progress.textContent = "识别引擎初始化失败：" + (error && error.message ? error.message : error);
    } finally {
      if (worker) { try { await worker.terminate(); } catch (error) {} }
      button.disabled = false;
    }
  }
  function airAddRecognized() {
    var added = 0, remaining = [];
    airBatchRows.forEach(function (row) {
      if (airValidate(row) || airTickets.length >= AIR_MAX_TICKETS) { remaining.push(row); return; }
      var d = airNormalizeData(row);
      d.id = airNextId++;
      airTickets.push(d);
      added++;
    });
    airBatchRows = remaining;
    airRenderBatchTable();
    airRenderList();
    airSetListStatus("已收藏识别结果中的 " + added + " 张机票。" + (remaining.length ? "仍有 " + remaining.length + " 张待补充或等待收藏空间，已保留。" : ""));
  }
  function setAppMode(mode) {
    var isAir = mode === "air";
    document.getElementById("railPage").hidden = isAir;
    document.getElementById("airPage").hidden = !isAir;
    document.getElementById("appBrand").textContent = isAir ? "AirMemo" : "RailMemo";
    document.getElementById("appSubtitle").textContent = isAir ? "本地纪念机票生成 · 不可用于出行" : "本地车票生成 · 仅供参考";
    document.querySelectorAll(".mode-btn").forEach(function (button) {
      var active = button.dataset.mode === mode;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });
    if (isAir) airRender();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll(".mode-btn").forEach(function (button) {
    button.addEventListener("click", function () { setAppMode(button.dataset.mode); });
  });
  AIR_FIELD_IDS.forEach(function (id) {
    var field = document.getElementById(id);
    if (field) {
      field.addEventListener("input", airRender);
      field.addEventListener("change", airRender);
    }
  });
  document.getElementById("airAirline").addEventListener("change", function () {
    var theme = AIRLINES[this.value] || AIRLINES.airchina;
    document.getElementById("airFlightNo").value = theme.sample;
    airRender();
  });
  document.querySelectorAll(".air-tab").forEach(function (button) {
    button.addEventListener("click", function () { airSwitchTab(button.dataset.airTab); });
  });
  document.getElementById("btnAirQuickFill").addEventListener("click", airSetDefaults);
  document.getElementById("btnAirReset").addEventListener("click", airSetDefaults);
  document.getElementById("btnAirDownload").addEventListener("click", airDownload);
  document.getElementById("btnAirAddToList").addEventListener("click", airAddToList);
  document.getElementById("btnAirExportImg").addEventListener("click", airExportImages);
  document.getElementById("btnAirExportPdf").addEventListener("click", airExportPdf);
  document.getElementById("btnAirApplyJSON").addEventListener("click", airApplyJSON);
  document.getElementById("btnAirCopyJSON").addEventListener("click", airCopyJSON);
  document.getElementById("btnAirExampleJSON").addEventListener("click", airFillJSONExample);
  document.getElementById("btnAirRecognize").addEventListener("click", airRecognizeFiles);
  document.getElementById("btnAirAddRecognized").addEventListener("click", airAddRecognized);

  var photoRefreshTimer;
  document.addEventListener('memo:aircraft-photo', function(event) {
    if (event.detail.id === airData().aircraft) airRender();
    if (airTickets.some(function(ticket) { return ticket.aircraft === event.detail.id; })) {
      clearTimeout(photoRefreshTimer); photoRefreshTimer = setTimeout(airRenderList, 60);
    }
  });
  airSetDefaults();
  airRestoreState();
  airInitialized = true;
  airRender();
  airRenderList();
  window.addEventListener("beforeunload", airPersistState);
  window.MemoAir = {
    getData: airData,
    setData: airSetData,
    getTickets: function () { return airTickets.map(function (ticket) { return Object.assign({}, ticket); }); },
    save: airAddToList,
    newDraft: airNewDraft,
    undoDelete: airUndoDelete,
    download: airDownload,
    render: airRender,
    renderToCanvas: airRenderToCanvas,
    prepare: function(items) { return window.MemoAircraftPhotos.prepare(items || [airData()]); },
    getAirlines: function() { return window.JourneyAviationData.airlines; }
  };
})();
