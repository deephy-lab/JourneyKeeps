(function () {
  "use strict";

  /* ============ 状态 ============ */
  var canvas = document.getElementById("ticket");
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  var tickets = [];
  var editingId = null;
  var nextId = 1;
  var MAX_TICKETS = 100;
  var storageKey = "railmemo.rail.v1";
  var initialized = false, storageTimer = null, storageFailed = false;
  var lastDeleted = null, exporting = false, recoveryDraft = null, assetListTimer = null;

  var TRAIN_TEMPLATES = {
    cr450af: {
      code: "CR450AF", family: "CR450新一代", speed: "400 km/h",
      primary: "#c52d3d", accent: "#253a48", window: "#152936",
      shape: "arrow450", cab: "blade", stripe: "lowline", windowStart: 655
    },
    cr450bf: {
      code: "CR450BF", family: "CR450新一代", speed: "400 km/h",
      primary: "#bd2638", accent: "#293946", window: "#142733",
      shape: "eagle450", cab: "mask", stripe: "lowline", windowStart: 585
    },
    cr400af: {
      code: "CR400AF", family: "复兴号", speed: "350 km/h",
      primary: "#c6233e", accent: "#d8a34e", window: "#243b50",
      shape: "af", cab: "blade", stripe: "flame", windowStart: 555
    },
    cr400afz: {
      code: "CR400AF-Z", family: "复兴号智能", speed: "350 km/h",
      primary: "#c9203f", accent: "#e6b15a", window: "#273d55",
      shape: "afsmart", cab: "blade", stripe: "flame", windowStart: 535
    },
    cr400bf: {
      code: "CR400BF", family: "复兴号", speed: "350 km/h",
      primary: "#b72f4d", accent: "#c79d4a", window: "#293e52",
      shape: "bf", cab: "mask", stripe: "wave", windowStart: 485
    },
    cr400bfz: {
      code: "CR400BF-Z", family: "复兴号智能", speed: "350 km/h",
      primary: "#bd3654", accent: "#c9a34e", window: "#2d4157",
      shape: "bfsmart", cab: "mask", stripe: "wave", windowStart: 470
    },
    cr300af: {
      code: "CR300AF", family: "复兴号", speed: "250 km/h",
      primary: "#d23c3c", accent: "#315f8d", window: "#29465f",
      shape: "cr300af", cab: "blade", stripe: "split", windowStart: 455
    },
    cr300bf: {
      code: "CR300BF", family: "复兴号", speed: "250 km/h",
      primary: "#217fa9", accent: "#e6b83f", window: "#28506b",
      shape: "cr300bf", cab: "mask", stripe: "wave", windowStart: 405
    },
    crh380a: {
      code: "CRH380A", family: "和谐号高速", speed: "380 km/h",
      primary: "#2477b3", accent: "#72afd2", window: "#264c69",
      shape: "crh380a", cab: "wide", stripe: "single", windowStart: 635
    },
    crh380b: {
      code: "CRH380B", family: "和谐号高速", speed: "380 km/h",
      primary: "#1f619b", accent: "#73a8c8", window: "#233e57",
      shape: "velaro", cab: "mask", stripe: "single", windowStart: 430
    },
    crh380cl: {
      code: "CRH380CL", family: "和谐号高速", speed: "380 km/h",
      primary: "#246da6", accent: "#79abc9", window: "#223f58",
      shape: "highcab", cab: "wide", stripe: "single", windowStart: 410
    },
    crh380d: {
      code: "CRH380D", family: "和谐号高速", speed: "380 km/h",
      primary: "#256eaa", accent: "#7eb7d7", window: "#243e53",
      shape: "zefiro", cab: "mask", stripe: "single", windowStart: 480
    },
    crh1a: {
      code: "CRH1A", family: "和谐号经典", speed: "250 km/h",
      primary: "#3478a9", accent: "#9bc1d5", window: "#29475b",
      shape: "boxy", cab: "flat", stripe: "single", windowStart: 300
    },
    crh1e: {
      code: "CRH1E", family: "和谐号卧铺", speed: "250 km/h",
      primary: "#2c6c9e", accent: "#93b8ce", window: "#263f52",
      shape: "boxylong", cab: "flat", stripe: "single", windowStart: 320
    },
    crh2a: {
      code: "CRH2A", family: "和谐号经典", speed: "250 km/h",
      primary: "#3987bb", accent: "#8bc1dc", window: "#2b536c",
      shape: "classic", cab: "wide", stripe: "single", windowStart: 350
    },
    crh2g: {
      code: "CRH2G", family: "和谐号高寒", speed: "250 km/h",
      primary: "#2f79ad", accent: "#d79a3a", window: "#294e66",
      shape: "classiccold", cab: "wide", stripe: "cold", windowStart: 360
    },
    crh3c: {
      code: "CRH3C", family: "和谐号高速", speed: "350 km/h",
      primary: "#236da5", accent: "#7fb1cf", window: "#223d54",
      shape: "velaro", cab: "mask", stripe: "single", windowStart: 420
    },
    crh5a: {
      code: "CRH5A", family: "和谐号高寒", speed: "250 km/h",
      primary: "#2d679e", accent: "#86abc7", window: "#29465e",
      shape: "flat", cab: "flat", stripe: "single", windowStart: 315
    },
    crh6a: {
      code: "CRH6A", family: "城际动车组", speed: "200 km/h",
      primary: "#287ab0", accent: "#e28b2d", window: "#263f50",
      shape: "commuter", cab: "mask", stripe: "commuter", windowStart: 330, doors: 3
    },
    crh6f: {
      code: "CRH6F", family: "城际动车组", speed: "160 km/h",
      primary: "#286fa3", accent: "#e39a35", window: "#263e50",
      shape: "commuterflat", cab: "flat", stripe: "commuter", windowStart: 300, doors: 3
    },
    cr200ja: {
      code: "CR200J1-A", family: "复兴号动集", speed: "160 km/h",
      primary: "#1b7058", accent: "#d6ae48", window: "#263e3d",
      shape: "powera", cab: "flat", stripe: "double", windowStart: 300
    },
    cr200j: {
      code: "CR200J1-C", family: "复兴号动集", speed: "160 km/h",
      primary: "#19705f", accent: "#d8ad48", window: "#283d46",
      shape: "powerc", cab: "mask", stripe: "double", windowStart: 310
    },
    cr220j: {
      code: "CR220J1", family: "复兴号动集", speed: "200 km/h",
      primary: "#51aabc", accent: "#dceff1", window: "#244653",
      shape: "power220", cab: "blade", stripe: "mint", windowStart: 420
    }
  };
  /* 火车票底图统一使用 images/train 提供的实拍图：23 种车型按列车家族映射到 9 张图片。
     photoY 用于 cover 裁切时的纵向取景（这些图片中列车位于画面中部）。 */
  var TRAIN_BACKGROUND = {
    cr450af: ["CR400AF", .53], cr450bf: ["CR400BF", .53],
    cr400af: ["CR400AF", .53], cr400afz: ["CR400AF", .53],
    cr400bf: ["CR400BF", .53], cr400bfz: ["CR400BF", .53],
    cr300af: ["CR300AF", .53], cr300bf: ["CR300BF", .53],
    crh380a: ["CRH2", .56], crh380b: ["CRH3", .56], crh380cl: ["CRH3", .56], crh380d: ["CRH1", .53],
    crh1a: ["CRH1", .53], crh1e: ["CRH1", .53],
    crh2a: ["CRH2", .56], crh2g: ["CRH2", .56],
    crh3c: ["CRH3", .56], crh5a: ["CRH5", .53],
    crh6a: ["CRH2", .56], crh6f: ["CRH2", .56],
    cr200ja: ["CR200J", .53], cr200j: ["CR200J", .53], cr220j: ["CR200J", .53]
  };
  Object.keys(TRAIN_TEMPLATES).forEach(function (key) {
    TRAIN_TEMPLATES[key].image = "assets/images/rail/trains/" + TRAIN_BACKGROUND[key][0] + ".jpeg";
    TRAIN_TEMPLATES[key].photoY = TRAIN_BACKGROUND[key][1];
  });
  /* 目前仅开放前两款 CR450 车型；其余车型在模板选择器中置灰为“暂不开放”，不能选用，
     旧收藏或导入数据若使用未开放车型，绘制与保存时回退到默认开放车型。 */
  var OPEN_TRAIN_TEMPLATES = { cr450af: true, cr450bf: true };
  var trainImageCache = {};

  var FIELDS = ["fromStation","fromPinyin","toStation","toPinyin","trainNo","price",
                "date","time","coach","seat","seatClass","name","idNo","topRight","ticketNo","sellPlace","trainTemplate"];
  var DEFAULTS = {
    ticketNo: "D010570",
    fromStation: "北京南",  fromPinyin: "Beijing South",
    toStation: "天津",      toPinyin: "Tianjin",
    trainNo: "C2241", price: "54.5", time: "11:44",
    coach: "03", seat: "04F", seatClass: "二等座",
    name: "旅行者", idNo: "",
    topRight: "候车:A4A5", sellPlace: "", trainTemplate: "cr450af"
  };
  function isTrainTemplateOpen(key) {
    return !!(TRAIN_TEMPLATES[key] && OPEN_TRAIN_TEMPLATES[key]);
  }
  function resolveTrainTemplate(key) {
    return isTrainTemplateOpen(key) ? key : DEFAULTS.trainTemplate;
  }

  /* ============ 绘制/格式化辅助 ============ */
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function pad2(v) { return String(v).padStart(2, "0"); }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function autoTicketNo(d) {
    var h = hashStr((d.trainNo || "") + (d.date || "") + (d.coach || "") + (d.seat || "") + (d.name || ""));
    return "P" + String(100000 + (h % 900000));
  }
  function formatDate(ds) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ds);
    if (!m) return ds;
    return m[1] + "年" + m[2] + "月" + m[3] + "日";
  }
  function maskId(id) {
    if (!id || id.length < 6) return id || "";
    return id.slice(0, 3) + "*".repeat(id.length - 7) + id.slice(-4);
  }
  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  var TICKET_FONT = "'Alibaba PuHuiTi 3 55 Regular','Microsoft YaHei',Arial,sans-serif";
  var STATION_FONT = "'OPPOSans-Medium','Microsoft YaHei',Arial,sans-serif";
  var ticketBackgroundImage = new Image();
  var ticketQrImage = new Image();
  var ticketBackgroundLayer = document.createElement("canvas");
  ticketBackgroundLayer.width = 1810;
  ticketBackgroundLayer.height = 1140;
  var ticketBackgroundReady = false;
  ticketBackgroundImage.onload = prepareTicketBackground;
  ticketQrImage.onload = refreshTicketAssets;
  ticketBackgroundImage.src = "assets/images/rail/ticket-background.png";
  ticketQrImage.src = "assets/images/rail/qrcode.png";

  function prepareTicketBackground() {
    var bg = ticketBackgroundLayer.getContext("2d");
    bg.clearRect(0, 0, 1810, 1140);
    bg.fillStyle = "#CDD5DE";
    bg.fillRect(0, 0, 1810, 1140);
    bg.drawImage(ticketBackgroundImage, 0, 0, 1810, 1140);
    ticketBackgroundReady = true;
    refreshTicketAssets();
  }
  function refreshTicketAssets() {
    if (!canvas) return;
    renderPreview();
    renderList();
  }
  function stationOffset(name) {
    var len = (name || "").length;
    if (len >= 6) return 300;
    if (len >= 5) return 220;
    if (len >= 4) return 150;
    if (len >= 3) return 90;
    if (len >= 2) return 50;
    return 0;
  }
  function englishOffset(label) {
    var len = (label || "").length;
    if (len >= 25) return 80;
    if (len >= 20) return 60;
    if (len >= 15) return 40;
    if (len >= 12) return 20;
    return 0;
  }
  function drawSpacedText(c, text, x, y, spacing) {
    var cursor = x;
    String(text || "").split("").forEach(function (char) {
      c.fillText(char, cursor, y);
      cursor += c.measureText(char).width + spacing;
    });
  }

  function trainBodyPath(c, shape) {
    c.beginPath();
    if (shape === "arrow450") {
      c.moveTo(18, 322);
      c.bezierCurveTo(92, 250, 325, 138, 655, 92);
      c.bezierCurveTo(900, 66, 1205, 93, 1472, 126);
    } else if (shape === "eagle450") {
      c.moveTo(28, 329);
      c.bezierCurveTo(22, 276, 158, 176, 390, 115);
      c.bezierCurveTo(630, 62, 1010, 82, 1472, 126);
    } else if (shape === "af" || shape === "afsmart") {
      c.moveTo(34, 325);
      c.bezierCurveTo(92, 242, 280, 130, shape === "afsmart" ? 540 : 565, 92);
      c.bezierCurveTo(850, 68, 1185, 97, 1468, 130);
    } else if (shape === "bf" || shape === "bfsmart") {
      c.moveTo(50, 333);
      c.bezierCurveTo(18, 277, 118, 178, shape === "bfsmart" ? 285 : 305, 121);
      c.bezierCurveTo(480, 67, 820, 76, 1468, 132);
    } else if (shape === "crh380a") {
      c.moveTo(25, 320);
      c.bezierCurveTo(86, 248, 302, 154, 650, 103);
      c.bezierCurveTo(945, 72, 1228, 101, 1468, 133);
    } else if (shape === "velaro") {
      c.moveTo(68, 340);
      c.bezierCurveTo(8, 286, 62, 190, 224, 130);
      c.bezierCurveTo(410, 69, 765, 77, 1468, 132);
    } else if (shape === "highcab") {
      c.moveTo(78, 344);
      c.bezierCurveTo(25, 300, 65, 178, 210, 116);
      c.bezierCurveTo(392, 63, 762, 74, 1468, 131);
    } else if (shape === "zefiro") {
      c.moveTo(36, 334);
      c.bezierCurveTo(58, 257, 218, 168, 465, 116);
      c.bezierCurveTo(680, 72, 1005, 83, 1468, 132);
    } else if (shape === "cr300af") {
      c.moveTo(46, 337);
      c.bezierCurveTo(56, 269, 182, 175, 382, 117);
      c.bezierCurveTo(570, 73, 850, 83, 1468, 132);
    } else if (shape === "cr300bf") {
      c.moveTo(70, 341);
      c.bezierCurveTo(18, 286, 70, 196, 230, 137);
      c.bezierCurveTo(410, 73, 760, 78, 1468, 132);
    } else if (shape === "classic") {
      c.moveTo(72, 342);
      c.bezierCurveTo(26, 292, 64, 218, 190, 158);
      c.bezierCurveTo(335, 92, 650, 83, 1468, 132);
    } else if (shape === "classiccold") {
      c.moveTo(74, 342);
      c.bezierCurveTo(28, 293, 70, 208, 205, 148);
      c.bezierCurveTo(360, 87, 675, 84, 1468, 132);
    } else if (shape === "flat") {
      c.moveTo(105, 346);
      c.bezierCurveTo(55, 315, 52, 225, 148, 164);
      c.lineTo(310, 106);
      c.bezierCurveTo(570, 78, 920, 91, 1468, 132);
    } else if (shape === "boxy" || shape === "boxylong") {
      c.moveTo(112, 348);
      c.bezierCurveTo(65, 323, 62, 210, 148, 148);
      c.lineTo(shape === "boxylong" ? 330 : 300, 102);
      c.bezierCurveTo(575, 81, 945, 93, 1468, 132);
    } else if (shape === "commuter") {
      c.moveTo(92, 346);
      c.bezierCurveTo(48, 312, 58, 203, 172, 142);
      c.bezierCurveTo(320, 91, 650, 85, 1468, 132);
    } else if (shape === "commuterflat") {
      c.moveTo(116, 348);
      c.bezierCurveTo(72, 321, 64, 211, 150, 151);
      c.lineTo(300, 111);
      c.bezierCurveTo(555, 87, 930, 94, 1468, 132);
    } else if (shape === "powera") {
      c.moveTo(104, 350);
      c.bezierCurveTo(65, 321, 60, 178, 142, 119);
      c.lineTo(296, 88);
      c.bezierCurveTo(560, 79, 960, 96, 1468, 132);
    } else if (shape === "powerc") {
      c.moveTo(80, 345);
      c.bezierCurveTo(42, 303, 70, 174, 182, 115);
      c.bezierCurveTo(345, 73, 690, 80, 1468, 132);
    } else if (shape === "power220") {
      c.moveTo(45, 333);
      c.bezierCurveTo(78, 258, 245, 164, 492, 110);
      c.bezierCurveTo(725, 71, 1050, 86, 1468, 132);
    } else {
      c.moveTo(90, 348);
      c.bezierCurveTo(52, 315, 54, 176, 132, 120);
      c.lineTo(292, 88);
      c.bezierCurveTo(590, 80, 965, 98, 1468, 132);
    }
    c.lineTo(1480, 326);
    c.bezierCurveTo(1120, 348, 720, 354, 360, 368);
    c.bezierCurveTo(190, 375, 78, 361, 35, 315);
    c.closePath();
  }

  function drawCabWindow(c, template) {
    var cab = template.cab || "wide";
    c.fillStyle = template.window;
    c.beginPath();
    if (cab === "blade") {
      c.moveTo(118, 252);
      c.bezierCurveTo(240, 165, 382, 116, 535, 112);
      c.lineTo(570, 176);
      c.bezierCurveTo(414, 170, 255, 205, 118, 280);
    } else if (cab === "mask") {
      c.moveTo(112, 260);
      c.bezierCurveTo(198, 177, 325, 124, 454, 117);
      c.quadraticCurveTo(510, 125, 530, 178);
      c.bezierCurveTo(385, 172, 233, 214, 112, 288);
    } else if (cab === "flat") {
      c.moveTo(132, 188);
      c.lineTo(300, 122);
      c.lineTo(334, 207);
      c.lineTo(164, 242);
    } else {
      c.moveTo(128, 226);
      c.quadraticCurveTo(225, 146, 372, 122);
      c.lineTo(416, 203);
      c.quadraticCurveTo(260, 207, 128, 263);
    }
    c.closePath();
    c.fill();

    c.fillStyle = "rgba(243,249,252,.64)";
    if (cab === "mask") {
      c.beginPath(); c.ellipse(150, 278, 22, 7, -.42, 0, Math.PI * 2); c.fill();
    } else {
      c.beginPath(); c.ellipse(128, 296, 18, 6, -.28, 0, Math.PI * 2); c.fill();
    }
  }

  function drawTrainGraphic(c, x, y, width, height, template, opacity, showLabel) {
    var sx = width / 1500, sy = height / 440;
    var isGreenPower = template.shape === "powera" || template.shape === "powerc";
    var isCR450 = template.shape === "arrow450" || template.shape === "eagle450";
    c.save();
    c.translate(x, y);
    c.scale(sx, sy);
    c.globalAlpha = opacity == null ? 1 : opacity;

    c.strokeStyle = "rgba(62,82,96,.24)";
    c.lineWidth = 7;
    c.beginPath(); c.moveTo(5, 388); c.lineTo(1495, 350); c.stroke();
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(5, 414); c.lineTo(1495, 372); c.stroke();

    trainBodyPath(c, template.shape);
    var bodyGradient = c.createLinearGradient(0, 80, 0, 370);
    if (isGreenPower) {
      bodyGradient.addColorStop(0, "#3d806b");
      bodyGradient.addColorStop(.46, "#2c725d");
      bodyGradient.addColorStop(1, "#174c40");
    } else if (isCR450) {
      bodyGradient.addColorStop(0, "#f4f6f7");
      bodyGradient.addColorStop(.5, "#e4e9ec");
      bodyGradient.addColorStop(1, "#aebbc2");
    } else {
      bodyGradient.addColorStop(0, "#f8fafb");
      bodyGradient.addColorStop(.5, "#eef2f4");
      bodyGradient.addColorStop(1, "#bcc7ce");
    }
    c.fillStyle = bodyGradient;
    c.fill();

    c.save();
    trainBodyPath(c, template.shape);
    c.clip();

    var windowStart = template.windowStart || 420;
    var windowY = isGreenPower ? 143 : (isCR450 ? 143 : 150);
    var windowHeight = isCR450 ? 70 : 82;
    var windowWidth = Math.max(350, 1425 - windowStart);
    roundRectPath(c, windowStart, windowY, windowWidth, windowHeight, isCR450 ? 18 : 24);
    c.fillStyle = template.window;
    c.fill();

    c.strokeStyle = template.primary;
    c.lineCap = "round";
    c.lineWidth = template.stripe === "double" ? 22 : 18;
    c.beginPath();
    c.moveTo(isGreenPower ? 105 : 95, 274);
    c.bezierCurveTo(480, 244, 930, 262, 1490, 278);
    c.stroke();

    if (template.stripe === "lowline") {
      c.strokeStyle = template.accent;
      c.lineWidth = 13;
      c.beginPath(); c.moveTo(205, 259); c.bezierCurveTo(510, 224, 920, 238, 1490, 254); c.stroke();
      c.strokeStyle = template.primary;
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(132, 293); c.bezierCurveTo(475, 259, 955, 275, 1490, 287); c.stroke();
    } else if (template.stripe === "flame" || template.stripe === "split") {
      c.strokeStyle = template.accent;
      c.lineWidth = 9;
      c.beginPath(); c.moveTo(170, 294); c.bezierCurveTo(370, 198, 560, 198, 770, 254); c.stroke();
      c.strokeStyle = template.primary;
      c.lineWidth = 11;
      c.beginPath(); c.moveTo(215, 310); c.bezierCurveTo(410, 235, 580, 235, 820, 276); c.stroke();
    } else if (template.stripe === "wave") {
      c.strokeStyle = template.accent;
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(125, 295); c.bezierCurveTo(380, 210, 585, 315, 850, 254); c.bezierCurveTo(1060, 210, 1240, 264, 1480, 250); c.stroke();
    } else if (template.stripe === "double") {
      c.strokeStyle = template.accent;
      c.lineWidth = 7;
      c.beginPath(); c.moveTo(100, 306); c.lineTo(1490, 308); c.stroke();
    } else if (template.stripe === "cold") {
      c.strokeStyle = template.accent;
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(115, 287); c.bezierCurveTo(520, 251, 985, 272, 1490, 286); c.stroke();
      c.strokeStyle = template.primary;
      c.lineWidth = 13;
      c.beginPath(); c.moveTo(122, 307); c.lineTo(1490, 315); c.stroke();
    } else if (template.stripe === "commuter") {
      c.strokeStyle = template.primary;
      c.lineWidth = 13;
      c.beginPath(); c.moveTo(104, 281); c.lineTo(1490, 287); c.stroke();
      c.strokeStyle = template.accent;
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(112, 303); c.lineTo(1490, 309); c.stroke();
    } else if (template.stripe === "mint") {
      c.strokeStyle = template.primary;
      c.lineWidth = 28;
      c.beginPath(); c.moveTo(104, 278); c.bezierCurveTo(520, 247, 960, 265, 1490, 282); c.stroke();
      c.strokeStyle = "rgba(255,255,255,.88)";
      c.lineWidth = 7;
      c.beginPath(); c.moveTo(150, 293); c.lineTo(1490, 302); c.stroke();
    } else {
      c.strokeStyle = template.accent;
      c.lineWidth = 6;
      c.beginPath(); c.moveTo(115, 294); c.bezierCurveTo(510, 272, 990, 288, 1490, 300); c.stroke();
    }

    c.strokeStyle = "rgba(255,255,255,.42)";
    c.lineWidth = 3;
    for (var wx = windowStart + 48; wx < 1400; wx += 82) {
      c.beginPath(); c.moveTo(wx, windowY + 7); c.lineTo(wx, windowY + windowHeight - 7); c.stroke();
    }

    if (template.doors) {
      c.strokeStyle = "rgba(60,83,94,.44)";
      c.lineWidth = 4;
      [610, 930, 1240].slice(0, template.doors).forEach(function (doorX) {
        roundRectPath(c, doorX, 136, 72, 185, 8);
        c.stroke();
        c.fillStyle = "rgba(255,255,255,.18)";
        c.fill();
      });
    }
    c.restore();

    trainBodyPath(c, template.shape);
    c.strokeStyle = "rgba(51,76,94,.45)";
    c.lineWidth = 4;
    c.stroke();

    drawCabWindow(c, template);

    c.fillStyle = "rgba(34,50,60,.3)";
    roundRectPath(c, 315, 323, 1050, 31, 13);
    c.fill();
    c.fillStyle = "rgba(61,77,86,.36)";
    [620, 780, 1020, 1180].forEach(function (boxX) {
      roundRectPath(c, boxX, 324, 108, 24, 5); c.fill();
    });

    c.fillStyle = "rgba(54,68,78,.7)";
    [455, 875, 1270].forEach(function (wheelX) {
      c.beginPath(); c.ellipse(wheelX, 350, 52, 35, -.04, 0, Math.PI * 2); c.fill();
      c.fillStyle = "rgba(205,215,220,.75)";
      c.beginPath(); c.ellipse(wheelX, 350, 25, 17, -.04, 0, Math.PI * 2); c.fill();
      c.fillStyle = "rgba(54,68,78,.7)";
    });

    if (showLabel) {
      c.font = "700 43px Inter,'Microsoft YaHei',Arial,sans-serif";
      c.fillStyle = isGreenPower ? template.accent : template.primary;
      c.textAlign = "right";
      c.textBaseline = "top";
      c.fillText(template.code, 1140, 286);
    }
    c.restore();
  }

  function drawImageCover(c, img, x, y, width, height, focusX, focusY) {
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    var boxRatio = width / height;
    var imageRatio = iw / ih;
    var sx = 0, sy = 0, sw = iw, sh = ih;
    if (imageRatio > boxRatio) {
      sw = ih * boxRatio;
      sx = (iw - sw) * Math.max(0, Math.min(1, focusX == null ? .5 : focusX));
    } else {
      sh = iw / boxRatio;
      sy = (ih - sh) * Math.max(0, Math.min(1, focusY == null ? .68 : focusY));
    }
    c.drawImage(img, sx, sy, sw, sh, x, y, width, height);
  }

  function getTrainImage(templateKey) {
    var record = trainImageCache[templateKey];
    return record && record.state === "ready" ? record.image : null;
  }

  function ensureTrainImage(templateKey) {
    var template = TRAIN_TEMPLATES[templateKey];
    if (!template || !template.image || trainImageCache[templateKey]) return;
    var record = { state: "loading", image: null, promise: null };
    trainImageCache[templateKey] = record;
    var img = new Image();
    var finish;
    record.promise = new Promise(function (resolve) { finish = resolve; });
    img.decoding = "async";
    img.onload = function () {
      record.state = "ready";
      record.image = img;
      redrawTrainTemplateThumb(templateKey);
      if (document.getElementById("trainTemplate").value === templateKey) renderPreview();
      if (initialized && tickets.some(function (ticket) { return ticket.trainTemplate === templateKey; })) {
        clearTimeout(assetListTimer);
        assetListTimer = setTimeout(renderList, 80);
      }
      finish();
    };
    img.onerror = function () {
      record.state = "error";
      redrawTrainTemplateThumb(templateKey);
      finish();
    };
    img.src = template.image;
  }

  function drawTrainPhotoBackground(c, template, img) {
    var x = 0, y = 360, width = 1810, height = 658;
    c.save();
    c.globalAlpha = .36;
    c.filter = "grayscale(14%) saturate(74%) contrast(88%) brightness(1.12)";
    drawImageCover(c, img, x, y, width, height, template.photoX == null ? .5 : template.photoX, template.photoY == null ? .68 : template.photoY);
    c.filter = "none";
    c.globalAlpha = 1;

    var topWash = c.createLinearGradient(0, y, 0, y + height);
    topWash.addColorStop(0, "rgba(226,233,237,.94)");
    topWash.addColorStop(.28, "rgba(226,233,237,.68)");
    topWash.addColorStop(.63, "rgba(231,237,240,.32)");
    topWash.addColorStop(1, "rgba(236,240,242,.10)");
    c.fillStyle = topWash;
    c.fillRect(x, y, width, height);

    var sideWash = c.createLinearGradient(x, 0, x + width, 0);
    sideWash.addColorStop(0, "rgba(237,241,243,.10)");
    sideWash.addColorStop(.63, "rgba(237,241,243,.04)");
    sideWash.addColorStop(1, "rgba(237,241,243,.52)");
    c.fillStyle = sideWash;
    c.fillRect(x, y, width, height);

    c.font = "700 38px Inter,'Microsoft YaHei',Arial,sans-serif";
    c.fillStyle = "rgba(46,68,82,.30)";
    c.textAlign = "right";
    c.textBaseline = "alphabetic";
    c.fillText(template.code, 1420, 940);
    c.restore();
  }

  function drawTrainTemplateThumb(button, template, templateKey) {
    var thumb = button && button.querySelector("canvas");
    if (!thumb || !template) return;
    var tc = thumb.getContext("2d");
    tc.clearRect(0, 0, thumb.width, thumb.height);
    var bg = tc.createLinearGradient(0, 0, 0, thumb.height);
    bg.addColorStop(0, "#eef3f6");
    bg.addColorStop(1, "#dce5e9");
    tc.fillStyle = bg;
    tc.fillRect(0, 0, thumb.width, thumb.height);

    var photo = getTrainImage(templateKey);
    if (photo) {
      tc.save();
      tc.filter = "saturate(82%) contrast(90%) brightness(1.06)";
      drawImageCover(tc, photo, 3, 3, thumb.width - 6, thumb.height - 6, template.photoX == null ? .5 : template.photoX, template.photoY == null ? .68 : template.photoY);
      tc.filter = "none";
      var wash = tc.createLinearGradient(0, 0, 0, thumb.height);
      wash.addColorStop(0, "rgba(244,247,248,.06)");
      wash.addColorStop(1, "rgba(228,235,238,.20)");
      tc.fillStyle = wash;
      tc.fillRect(3, 3, thumb.width - 6, thumb.height - 6);
      tc.restore();
    } else {
      drawTrainGraphic(tc, 7, 9, 286, 82, template, .96, false);
      ensureTrainImage(templateKey);
    }
  }

  function redrawTrainTemplateThumb(templateKey) {
    var button = document.querySelector('.train-template-item[data-train-template="' + templateKey + '"]');
    if (button) drawTrainTemplateThumb(button, TRAIN_TEMPLATES[templateKey], templateKey);
  }

  function drawTrainTemplateLayer(c, templateKey) {
    templateKey = resolveTrainTemplate(templateKey);
    var template = TRAIN_TEMPLATES[templateKey];
    var photo = getTrainImage(templateKey);
    c.save();
    var mask = c.createLinearGradient(0, 360, 0, 1018);
    mask.addColorStop(0, "rgba(224,229,232,.98)");
    mask.addColorStop(.55, "rgba(211,221,226,.98)");
    mask.addColorStop(1, "rgba(230,235,237,.98)");
    c.fillStyle = mask;
    c.fillRect(0, 360, 1810, 658);
    var glow = c.createRadialGradient(875, 590, 40, 875, 590, 870);
    glow.addColorStop(0, "rgba(255,255,255,.48)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = glow;
    c.fillRect(0, 360, 1810, 658);
    if (photo) {
      drawTrainPhotoBackground(c, template, photo);
    } else {
      drawTrainGraphic(c, 185, 470, 1450, 430, template, .34, true);
      ensureTrainImage(templateKey);
    }
    c.restore();
  }

  function renderTrainTemplateCards(query) {
    var list = document.getElementById("trainTemplateList");
    var countBadge = document.getElementById("trainTemplateCount");
    var result = document.getElementById("trainTemplateResult");
    if (!list) return;
    var normalized = String(query || "").trim().toLowerCase();
    var keys = Object.keys(TRAIN_TEMPLATES);
    var visibleKeys = keys.filter(function (key) {
      var t = TRAIN_TEMPLATES[key];
      return !normalized || (t.code + " " + t.family + " " + t.speed).toLowerCase().indexOf(normalized) >= 0;
    });
    var openCount = keys.filter(isTrainTemplateOpen).length;
    countBadge.textContent = "开放 " + openCount + " / " + keys.length + " 种";
    result.textContent = normalized ? "找到 " + visibleKeys.length + " 种" : "共 " + keys.length + " 种";
    list.innerHTML = "";
    if (!visibleKeys.length) {
      var empty = document.createElement("div");
      empty.className = "train-template-empty";
      empty.textContent = "没有找到匹配的火车模板";
      list.appendChild(empty);
      return;
    }
    var activeKey = document.getElementById("trainTemplate").value || DEFAULTS.trainTemplate;
    visibleKeys.forEach(function (key) {
      var t = TRAIN_TEMPLATES[key];
      var button = document.createElement("button");
      var open = isTrainTemplateOpen(key);
      var active = open && key === activeKey;
      button.className = "train-template-item" + (active ? " active" : "");
      button.type = "button";
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", active ? "true" : "false");
      button.dataset.trainTemplate = key;
      if (!open) {
        button.setAttribute("aria-disabled", "true");
        button.title = t.code + " 暂不开放";
      }

      var visual = document.createElement("div");
      visual.className = "train-template-visual";
      var thumb = document.createElement("canvas");
      thumb.width = 300; thumb.height = 96;
      visual.appendChild(thumb);
      if (!open) {
        var locked = document.createElement("span");
        locked.className = "train-template-locked";
        locked.textContent = "暂不开放";
        visual.appendChild(locked);
      }

      var name = document.createElement("div");
      name.className = "train-template-name";
      name.textContent = t.code;
      var meta = document.createElement("div");
      meta.className = "train-template-code";
      meta.textContent = t.family + " · " + t.speed;
      button.appendChild(visual);
      button.appendChild(name);
      button.appendChild(meta);
      list.appendChild(button);
    });
    renderTrainTemplateThumbs();
  }

  function syncTrainTemplateUi(templateKey) {
    var key = resolveTrainTemplate(templateKey);
    document.getElementById("trainTemplate").value = key;
    var caption = document.getElementById("railTemplateCaption");
    if (caption) caption.textContent = TRAIN_TEMPLATES[key].code + " · " + TRAIN_TEMPLATES[key].family + " · " + TRAIN_TEMPLATES[key].speed;
    document.querySelectorAll(".train-template-item").forEach(function (button) {
      var active = button.dataset.trainTemplate === key;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });
    return key;
  }

  function renderTrainTemplateThumbs() {
    document.querySelectorAll(".train-template-item").forEach(function (button) {
      var templateKey = button.dataset.trainTemplate;
      drawTrainTemplateThumb(button, TRAIN_TEMPLATES[templateKey], templateKey);
    });
  }

  /* ============ 绘制车票（可切换动车组模板） ============ */
  function drawTicket(c, w, h, d) {
    d = d || {};
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    c.save();
    roundRectPath(c, 0, 0, w, h, 48);
    c.clip();
    c.globalAlpha = 0.74;
    if (ticketBackgroundReady) c.drawImage(ticketBackgroundLayer, 0, 0, w, h);
    else {
      c.fillStyle = "#CDD5DE";
      c.fillRect(0, 0, w, h);
    }
    c.globalAlpha = 1;
    drawTrainTemplateLayer(c, d.trainTemplate || "cr400bfz");

    var INK = "#000000";
    var tno = d.ticketNo || autoTicketNo(d);
    c.textAlign = "left";
    c.textBaseline = "top";
    c.fillStyle = "#FF8497";
    c.font = "80px " + TICKET_FONT;
    c.fillText(tno, 100, 60);

    var fromName = d.fromStation || "出发站";
    var toName = d.toStation || "到达站";
    var fromShift = -Math.floor(stationOffset(fromName) / 2);
    var toShift = stationOffset(toName);
    c.fillStyle = INK;
    c.font = "500 100px " + STATION_FONT;
    c.fillText(fromName, 280 + fromShift, 190);
    var fromW = c.measureText(fromName).width;
    c.font = "500 80px " + STATION_FONT;
    c.fillText("站", 280 + fromShift + fromW + 10, 200);

    c.font = "500 100px " + STATION_FONT;
    var toW = c.measureText(toName).width;
    c.font = "500 80px " + STATION_FONT;
    var toCharW = c.measureText("站").width;
    var arrivalRight = 1430 + toShift;
    var toX = arrivalRight - toW - 10 - toCharW;
    c.font = "500 100px " + STATION_FONT;
    c.fillText(toName, toX, 190);
    c.font = "500 80px " + STATION_FONT;
    c.fillText("站", toX + toW + 10, 200);

    c.fillRect(780, 310, 250, 10);
    c.beginPath();
    c.moveTo(1035, 307);
    c.lineTo(1020, 299);
    c.lineTo(1020, 315);
    c.closePath();
    c.fill();

    c.font = "60px " + TICKET_FONT;
    c.textAlign = "center";
    c.fillText(d.trainNo || "----", 905, 220);

    c.font = "50px " + TICKET_FONT;
    var fromSub = d.fromEn || d.fromPinyin || "";
    var toSub = d.toEn || d.toPinyin || "";
    c.fillText(fromSub, 430 - englishOffset(fromSub), 310);
    c.textAlign = "right";
    c.fillText(toSub, 1430 + englishOffset(toSub), 310);
    c.textAlign = "left";

    c.font = "50px " + TICKET_FONT;
    c.fillStyle = INK;
    var dtText = (d.date ? formatDate(d.date) : "____年__月__日") + " " + (d.time || "--:--") + "开";
    c.fillText(dtText, 110, 420);
    var coachSeat = (d.coach || "--") + "车" + (d.seat || "--") + "号";
    c.fillText(coachSeat, 1270, 420);

    var price = String(d.price || "0");
    c.fillText("¥", 110, 510);
    c.fillText(price, 150, 510);
    var unitX = 148;
    String(price).split("").forEach(function (char) { unitX += char === "." ? 15 : 30; });
    c.fillText("元", unitX, 510);

    c.font = "40px " + TICKET_FONT;
    c.fillText(d.seatClass || "二等座", 1380, 490);
    c.fillText("仅供收藏纪念不可用于报销", 100, 670);

    c.font = "50px " + TICKET_FONT;
    c.fillText(d.name || "", 580, 740);

    c.font = "40px monospace";
    drawSpacedText(c, maskId(d.idNo || ""), 100, 750, 2);

    c.setLineDash([15, 10]);
    c.strokeStyle = INK;
    c.lineWidth = 5;
    roundRectPath(c, 152.5, 832.5, 1155, 155, 7.5);
    c.stroke();
    c.setLineDash([]);

    c.fillStyle = INK;
    c.font = "40px " + TICKET_FONT;
    c.fillText("买票请到12306 发货请到95306", 470, 850);
    c.fillText("中国铁路祝您旅途愉快", 550, 910);

    if (ticketQrImage.complete && ticketQrImage.naturalWidth) {
      c.drawImage(ticketQrImage, 1380, 800, 200, 200);
    }
    c.strokeStyle = "#cccccc";
    c.lineWidth = 2;
    c.strokeRect(1380, 800, 200, 200);

    c.fillStyle = "#D6BBBA";
    c.fillRect(0, 1020, w, 120);
    // 参考模板底部原有网址文字；按需求不绘制。
    c.restore();
  }

  /* ============ 表单 ↔ 数据 ============ */
  function getFormData() {
    var d = {};
    FIELDS.forEach(function (f) {
      var el = document.getElementById(f);
      if (!el) return;
      if (el.type === "checkbox") d[f] = el.checked;
      else d[f] = (el.value || "").trim();
    });
    d.showNet = document.getElementById("showNet").value === "1";
    return d;
  }
  function setFormData(d) {
    if (!d || typeof d !== "object" || Array.isArray(d)) return;
    FIELDS.forEach(function (f) {
      var el = document.getElementById(f);
      if (el && d[f] != null) el.value = d[f];
    });
    if (d && d.trainTemplate) syncTrainTemplateUi(d.trainTemplate);
  }
  function findTicket(id) { return tickets.find(function (t) { return t.id === id; }); }

  function renderPreview() {
    drawTicket(ctx, W, H, getFormData());
    publishChange();
    clearTimeout(storageTimer);
    if (initialized) storageTimer = setTimeout(persistState, 180);
  }
  function notice(message) {
    document.dispatchEvent(new CustomEvent("memo:notice", { detail: { mode: "rail", message: message } }));
  }
  function publishChange() {
    var button = document.getElementById("btnAddToList");
    if (button) button.textContent = editingId != null ? "保存修改" : "收藏这张车票";
    document.dispatchEvent(new CustomEvent("memo:change", { detail: { mode: "rail", count: tickets.length, editing: editingId != null } }));
  }
  function persistState() {
    if (!initialized) return;
    try {
      if (recoveryDraft !== null) { localStorage.setItem(storageKey + ".recovery", recoveryDraft); recoveryDraft = null; }
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, draft: getFormData(), tickets: tickets, editingId: editingId }));
      storageFailed = false;
    } catch (error) {
      if (!storageFailed) notice("车票草稿暂时无法保存到此浏览器，请及时导出 JSON 备份。");
      storageFailed = true;
    }
  }
  function validateTicket(source) {
    if (!source || typeof source !== "object" || Array.isArray(source)) return "每条车票必须是 JSON 对象";
    for (var i = 0; i < FIELDS.length; i++) {
      var value = source[FIELDS[i]];
      if (value != null && (typeof value === "object" || typeof value === "boolean")) return "字段内容应为文字或数字";
      if (value != null && String(value).length > 120) return "单个字段不能超过 120 个字符";
    }
    var required = { fromStation: "出发站", toStation: "到达站", date: "出发日期", trainNo: "车次" };
    for (var key in required) if (!String(source[key] || "").trim()) return "请填写" + required[key];
    if (String(source.fromStation).trim() === String(source.toStation).trim()) return "出发站与到达站不能相同";
    var date = String(source.date).trim();
    var parsed = new Date(date + "T12:00:00");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(parsed.getTime()) || parsed.getFullYear() !== +date.slice(0, 4) || parsed.getMonth() + 1 !== +date.slice(5, 7) || parsed.getDate() !== +date.slice(8, 10)) return "请填写有效日期";
    if (!/^[A-Z]?\d{1,5}[A-Z]?$/i.test(String(source.trainNo).trim())) return "车次格式不正确，例如 G1 或 C2241";
    if (source.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(source.time)) return "发车时间格式应为 HH:mm";
    if (source.price != null && String(source.price).trim() !== "" && (!Number.isFinite(Number(source.price)) || Number(source.price) < 0)) return "票价必须是有效的非负数";
    return "";
  }
  function normalizeTicket(source) {
    var result = {};
    FIELDS.forEach(function (key) { result[key] = source[key] == null ? "" : String(source[key]).trim(); });
    result.trainNo = result.trainNo.toUpperCase();
    result.trainTemplate = resolveTrainTemplate(result.trainTemplate);
    result.showNet = source.showNet !== false;
    return result;
  }
  function restoreState() {
    try {
      var raw = localStorage.getItem(storageKey);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (!saved || saved.version !== 1 || !Array.isArray(saved.tickets)) throw new Error("invalid draft");
      tickets = saved.tickets.slice(0, MAX_TICKETS).filter(function (item) { return !validateTicket(item); }).map(function (item) {
        var result = normalizeTicket(item); result.id = nextId++; return result;
      });
      if (saved.draft && typeof saved.draft === "object" && !Array.isArray(saved.draft)) setFormData(saved.draft);
      var previousIndex = saved.tickets.findIndex(function (item) { return item && item.id === saved.editingId; });
      if (previousIndex >= 0 && previousIndex < tickets.length && saved.tickets.slice(0, previousIndex + 1).every(function (item) { return !validateTicket(item); })) editingId = tickets[previousIndex].id;
    } catch (error) {
      recoveryDraft = raw || null;
      setTimeout(function () { notice("未能完整恢复车票草稿，已从默认内容开始；原始记录会保留为恢复副本。"); }, 0);
    }
  }
  function newDraft() {
    editingId = null;
    renderList(); renderPreview();
  }
  function undoDelete() {
    if (!lastDeleted || tickets.length >= MAX_TICKETS) return false;
    tickets.splice(Math.min(lastDeleted.index, tickets.length), 0, lastDeleted.ticket);
    lastDeleted = null;
    renderList();
    setListStatus("已恢复刚刚删除的车票。");
    return true;
  }
  function renderTicketToCanvas(d) {
    var c = document.createElement("canvas");
    c.width = 1810; c.height = 1140;
    drawTicket(c.getContext("2d"), 1810, 1140, d);
    return c;
  }

  /* ============ 批量导出数据 ============ */
  function safeName(r, used) {
    var clean = function (s) { return (s || "").replace(/[\\/:*?"<>|]/g, "").trim(); };
    var base = clean(r.date || "未知日期") + "-" + clean(r.fromStation || "出发") + "-" + clean(r.toStation || "到达");
    var name = base, n = 2;
    while (used[name]) { name = base + "(" + n + ")"; n++; }
    used[name] = true;
    return name + ".png";
  }
  function renderList() {
    publishChange();
    persistState();
    var wrap = document.getElementById("ticketList");
    document.getElementById("btnExportImgCount").textContent = "(" + tickets.length + ")";
    document.getElementById("btnExportPdfCount").textContent = "(" + tickets.length + ")";
    document.getElementById("btnExportImg").disabled = !tickets.length || exporting;
    document.getElementById("btnExportPdf").disabled = !tickets.length || exporting;
    if (!wrap) return;
    if (!tickets.length) {
      wrap.innerHTML =
        '<div class="empty">' +
        '<div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg></div>' +
        '<div class="empty-title">暂无批量导出数据</div>' +
        '<div class="empty-desc">填写车票信息后点击“加入批量导出”</div>' +
        '</div>';
      return;
    }
    wrap.className = "ticket-list";
    wrap.innerHTML = "";
    tickets.forEach(function (t) {
      var item = document.createElement("div");
      item.className = "ticket-item" + (t.id === editingId ? " editing" : "");
      var thumb = document.createElement("canvas");
      thumb.width = 540; thumb.height = 340;
      thumb.style.width = "100%";
      var tctx = thumb.getContext("2d");
      tctx.save();
      tctx.scale(thumb.width / 1810, thumb.height / 1140);
      drawTicket(tctx, 1810, 1140, t);
      tctx.restore();
      item.appendChild(thumb);

      var info = document.createElement("div");
      info.className = "ti-info";
      var sub = (t.trainNo || "----") + " · " + (t.date || "") + " " + (t.time || "") + " · " + (t.coach || "") + "车" + (t.seat || "");
      info.innerHTML = '<div class="ti-title">' + esc(t.fromStation || "出发站") + " → " + esc(t.toStation || "到达站") + '</div>' +
                       '<div class="ti-sub">' + esc(sub) + '</div>';
      item.appendChild(info);

      var btns = document.createElement("div");
      btns.className = "ti-actions";
      btns.appendChild(mkBtn("编辑", "btn btn-ghost btn-sm", function () { editTicket(t.id); }));
      btns.appendChild(mkBtn("下载", "btn btn-light-brand btn-sm", function () { downloadOne(t); }));
      btns.appendChild(mkBtn("↑", "btn btn-ghost btn-sm", function () { moveTicket(t.id, -1); }));
      btns.appendChild(mkBtn("↓", "btn btn-ghost btn-sm", function () { moveTicket(t.id, 1); }));
      btns.appendChild(mkBtn("删除", "btn btn-ghost btn-sm", function () { deleteTicket(t.id); }));
      item.appendChild(btns);
      wrap.appendChild(item);
    });
  }
  function mkBtn(text, cls, fn) {
    var b = document.createElement("button");
    b.type = "button";
    if (text === "↑" || text === "↓") b.setAttribute("aria-label", text === "↑" ? "上移车票" : "下移车票");
    b.className = cls; b.textContent = text;
    b.addEventListener("click", fn);
    return b;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function addToList() {
    var d = getFormData();
    var error = validateTicket(d);
    if (error) { setListStatus(error); return false; }
    var index = tickets.findIndex(function (ticket) { return ticket.id === editingId; });
    if (index < 0 && tickets.length >= MAX_TICKETS) { setListStatus("最多收藏 100 张车票，请先删除部分记录。"); return false; }
    d = normalizeTicket(d);
    d.id = index >= 0 ? editingId : nextId++;
    if (index >= 0) tickets[index] = d;
    else tickets.push(d);
    editingId = null;
    renderList(); renderPreview();
    setListStatus(index >= 0 ? "已保存车票修改。" : "已收藏车票（共 " + tickets.length + " 张）。");
    return true;
  }
  function editTicket(id) {
    var ticket = findTicket(id);
    if (!ticket) return;
    editingId = id;
    setFormData(normalizeTicket(ticket));
    renderPreview(); renderList();
    switchTab("form");
  }
  function deleteTicket(id) {
    var index = tickets.findIndex(function (ticket) { return ticket.id === id; });
    if (index < 0) return;
    lastDeleted = { ticket: tickets[index], index: index };
    tickets = tickets.filter(function (t) { return t.id !== id; });
    if (editingId === id) editingId = null;
    renderList(); renderPreview();
    setListStatus("已删除车票，可点击撤销恢复。");
  }
  function moveTicket(id, dir) {
    var i = tickets.findIndex(function (t) { return t.id === id; });
    var j = i + dir;
    if (i < 0 || j < 0 || j >= tickets.length) return;
    var tmp = tickets[i]; tickets[i] = tickets[j]; tickets[j] = tmp;
    renderList();
  }
  function setListStatus(msg) {
    var el = document.getElementById("listStatus");
    el.textContent = msg || "";
    el.style.display = msg ? "" : "none";
    if (msg) notice(msg);
  }

  /* ============ 导出 ============ */
  function downloadBlob(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  }
  function waitForImage(image) {
    return new Promise(function (resolve) {
      if (image.complete) { resolve(); return; }
      var timer = setTimeout(done, 10000);
      function done() { clearTimeout(timer); image.removeEventListener("load", done); image.removeEventListener("error", done); resolve(); }
      image.addEventListener("load", done, { once: true });
      image.addEventListener("error", done, { once: true });
    });
  }
  async function prepareExport(items) {
    await Promise.all([waitForImage(ticketBackgroundImage), waitForImage(ticketQrImage)]);
    var keys = Array.from(new Set(items.map(function (item) { return item.trainTemplate || DEFAULTS.trainTemplate; })));
    await Promise.all(keys.map(function (key) {
      ensureTrainImage(key);
      var record = trainImageCache[key];
      return record ? Promise.race([record.promise, new Promise(function (resolve) { setTimeout(resolve, 10000); })]) : Promise.resolve();
    }));
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  }
  function ticketBlob(data) {
    return new Promise(function (resolve, reject) {
      try { renderTicketToCanvas(data).toBlob(function (blob) { if (blob) resolve(blob); else reject(new Error("图片生成失败")); }, "image/png"); }
      catch (error) { reject(error); }
    });
  }
  async function downloadOne(d) {
    var data = Object.assign({}, d);
    var error = validateTicket(data);
    if (error) { setListStatus(error); return false; }
    try {
      await prepareExport([data]);
      downloadBlob(await ticketBlob(data), safeName(data, {}));
      setListStatus("已下载当前车票图片。");
      return true;
    } catch (error) { setListStatus("图片导出失败：" + error.message); return false; }
  }
  // "导出图片" 单按钮适配：优先写入 Gen 文件夹（File System Access API），不支持时打包 ZIP 下载
  async function exportImages() {
    if (!tickets.length) { setListStatus("请先加入需要批量导出的车票。"); return; }
    if (exporting) return;
    exporting = true; renderList();
    var snapshot = tickets.map(function (ticket) { return Object.assign({}, ticket); });
    try {
      var dir = window.showDirectoryPicker ? await window.showDirectoryPicker({ mode: "readwrite" }) : null;
      if (!dir && typeof JSZip === "undefined") throw new Error("ZIP 组件未加载，请联网刷新后重试");
      await prepareExport(snapshot);
      var zip = dir ? null : new JSZip(), used = {};
      for (var i = 0; i < snapshot.length; i++) {
        var name = safeName(snapshot[i], used), blob = await ticketBlob(snapshot[i]);
        if (dir) {
          var file = await dir.getFileHandle(name, { create: true });
          var stream = await file.createWritable();
          try { await stream.write(blob); await stream.close(); }
          catch (error) { try { await stream.abort(); } catch (ignored) {} throw error; }
        } else zip.file(name, blob);
      }
      if (zip) downloadBlob(await zip.generateAsync({ type: "blob" }), "车票_" + snapshot.length + "张.zip");
      setListStatus("已导出 " + snapshot.length + " 张车票" + (dir ? "到所选文件夹。" : "为 ZIP。"));
    } catch (error) { setListStatus(error.name === "AbortError" ? "已取消导出。" : "导出失败：" + error.message); }
    finally { exporting = false; renderList(); }
  }
  async function exportPdf() {
    if (!tickets.length) { setListStatus("请先加入需要批量导出的车票。"); return; }
    if (exporting) return;
    exporting = true; renderList();
    var snapshot = tickets.map(function (ticket) { return Object.assign({}, ticket); });
    try {
      await prepareExport(snapshot);
      var area = document.getElementById("printArea"); area.innerHTML = "";
      await Promise.all(snapshot.map(async function (ticket) {
        var img = document.createElement("img"); img.src = renderTicketToCanvas(ticket).toDataURL("image/png"); area.appendChild(img);
        if (img.decode) await img.decode(); else await waitForImage(img);
      }));
      setListStatus("请在打印目标中选择“另存为 PDF”。");
      window.print();
    } catch (error) { setListStatus("PDF 准备失败：" + error.message); }
    finally { exporting = false; renderList(); }
  }

  /* ============ JSON 编辑 ============ */
  function setJsonHint(msg) {
    var el = document.getElementById("jsonHint");
    el.textContent = msg || "";
    if (msg) notice(msg);
  }
  function applyJSON() {
    var txt = document.getElementById("jsonArea").value.trim();
    if (!txt) { setJsonHint("请先粘贴 JSON 内容。"); return; }
    var arr;
    try { arr = JSON.parse(txt); } catch (e) { setJsonHint("JSON 解析失败：" + e.message); return; }
    if (!Array.isArray(arr)) arr = [arr];
    if (arr.length > MAX_TICKETS) { setJsonHint("每次最多导入 100 张车票，请拆分后重试。"); return; }
    var added = 0, skipped = 0, firstError = "";
    arr.forEach(function (o) {
      var error = validateTicket(o);
      if (error || tickets.length >= MAX_TICKETS) { skipped++; firstError = firstError || error || "收藏夹已满（100 张）"; return; }
      var d = normalizeTicket(o);
      d.id = nextId++;
      tickets.push(d); added++;
    });
    renderList(); renderPreview();
    setJsonHint("已收藏 " + added + " 张车票。" + (skipped ? "未加入 " + skipped + " 张：" + firstError + "。原 JSON 已保留。" : ""));
  }
  function copyJSON() {
    var arr = (tickets.length ? tickets : [getFormData()]).map(function (t) {
      var o = {};
      FIELDS.forEach(function (f) { if (t[f]) o[f] = t[f]; });
      o.showNet = true;
      return o;
    });
    document.getElementById("jsonArea").value = JSON.stringify(arr, null, 2);
    setJsonHint("已将批量导出数据复制为 JSON（" + arr.length + " 张）。");
    switchTab("json");
  }
  function fillExample() {
    document.getElementById("jsonArea").value = JSON.stringify([
      { fromStation: "北京南", toStation: "上海虹桥", fromPinyin: "Beijing South", toPinyin: "Shanghai Hongqiao",
        trainNo: "G1", date: todayStr(), time: "09:00", coach: "05", seat: "12F", seatClass: "商务座", price: "1748" },
      { fromStation: "杭州东", toStation: "南京南", fromPinyin: "Hangzhou East", toPinyin: "Nanjing South",
        trainNo: "G7605", date: todayStr(), time: "18:32", coach: "08", seat: "03D", seatClass: "一等座", price: "117.5" }
    ], null, 2);
    setJsonHint("已填入示例 JSON，点击「应用」试试。");
  }

  /* ============ 批量识别 ============ */
  var COLS = ["date","fromStation","toStation","trainNo","time","coach","seat","seatClass","price"];
  var batchRows = [];

  function parseDateDigits(dg) {
    var i = dg.search(/20\d{2}/);
    if (i < 0 || dg.length - i < 8) return "";
    var y = dg.slice(i, i + 4), rest = dg.slice(i + 4);
    var mo = rest.slice(0, 2);
    if (+mo < 1 || +mo > 12) { rest = rest.slice(1); mo = rest.slice(0, 2); }
    if (+mo < 1 || +mo > 12) return "";
    rest = rest.slice(2);
    var bestDay = "", bestLeft = 99;
    for (var j = 0; j + 2 <= Math.min(rest.length, 5); j++) {
      var dd = rest.slice(j, j + 2);
      if (+dd >= 1 && +dd <= 31) {
        var leftOver = rest.length - (j + 2);
        if (leftOver < bestLeft) { bestDay = dd; bestLeft = leftOver; }
      }
    }
    return bestDay ? y + "-" + mo + "-" + bestDay : "";
  }
  function parseOCRResult(data) {
    var r = { date:"", fromStation:"", toStation:"", trainNo:"", time:"",
              coach:"", seat:"", seatClass:"", price:"", topRight:"", ticketNo:"", name:"", idNo:"" };
    var lines = (data && data.lines) || [];
    var all = lines.map(function (l) { return l.text; }).join("\n") || (data && data.text) || "";
    var flat = all.replace(/\s+/g, ""), m;
    m = flat.match(/([A-Z]\d{6})/); if (m) r.ticketNo = m[1];
    m = all.match(/(\d{1,2})\s*[:：]\s*(\d{2})/); if (m) r.time = pad2(m[1]) + ":" + m[2];
    var dateLine = lines.find(function (l) { return /\d{1,2}\s*[:：]\s*\d{2}/.test(l.text); });
    if (dateLine) {
      var beforeTime = dateLine.text.split(/\d{1,2}\s*[:：]\s*\d{2}/)[0];
      r.date = parseDateDigits(beforeTime.replace(/\D/g, ""));
    }
    if (!r.date) { m = flat.match(/20\d{2}/); if (m) r.date = parseDateDigits(flat.slice(m.index)); }
    var cm = flat.match(/(\d{1,2})\s*[车和車串举丰]\s*(\d{1,2}\s*[A-Fa-f]?)/);
    if (!cm) {
      var openIdx = flat.search(/开/);
      if (openIdx >= 0) cm = flat.slice(openIdx, openIdx + 30).match(/(\d{1,2}).{1,3}?(\d{1,2}[A-Fa-f])/);
    }
    if (cm) { r.coach = pad2(cm[1]); r.seat = cm[2].replace(/\s+/g, "").toUpperCase(); }
    m = flat.match(/(商务座|特等座|一等座|二等座|高级软卧|软卧|硬卧|软座|硬座|无座)/);
    if (m) r.seatClass = m[1];
    m = flat.match(/[¥￥]?(\d+\.\d{1,2})/); if (m) r.price = m[1];
    m = flat.match(/([GDCZTK]\d{1,5})/); if (m) r.trainNo = m[1];
    var bestLine = null, bestH = 0;
    lines.forEach(function (l) {
      var zh = (l.text.match(/[一-龥]/g) || []).length;
      var hgt = l.bbox ? (l.bbox.y1 - l.bbox.y0) : 0;
      if (zh >= 2 && hgt > bestH) { bestH = hgt; bestLine = l; }
    });
    if (bestLine) {
      var lineFlat = bestLine.text.replace(/\s+/g, "");
      var tnM = lineFlat.match(/([GDCZTK]\d{1,5})/);
      var clean = function (s) {
        s = s.replace(/[^一-龥]/g, "").replace(/站$/, "");
        if (s.length >= 3) { var mid = s.slice(1, -1); if (/[人一]/.test(mid)) s = s[0] + mid.replace(/[人一]/g, "") + s[s.length - 1]; }
        return s;
      };
      if (tnM) {
        if (!r.trainNo) r.trainNo = tnM[1];
        var from = clean(lineFlat.slice(0, tnM.index));
        var to = clean(lineFlat.slice(tnM.index + tnM[1].length));
        if (from && !/(候车|检票)/.test(from)) r.fromStation = from;
        if (to) r.toStation = to;
      } else {
        var segs = (lineFlat.match(/[一-龥]{2,}/g) || [])
          .filter(function (s) { return !/(候车|检票|限乘|座|元|开|售|铁路|旅途|愉快|买票|发货|中国)/.test(s); })
          .map(function (s) { return s.replace(/站$/, ""); });
        if (segs.length >= 2) { r.fromStation = segs[0]; r.toStation = segs[segs.length - 1]; }
        else if (segs.length === 1) { r.fromStation = segs[0]; }
      }
    }
    m = flat.match(/(候车[:：][A-Za-z0-9]+|检票口[:：]?[A-Za-z0-9]+)/);
    if (m) r.topRight = m[1].replace("：", ":");
    return r;
  }
  function rowCompleteness(r) {
    return ["date","fromStation","toStation","trainNo"].filter(function (k) { return !r[k]; });
  }
  function renderTable() {
    var table = document.getElementById("resultTable");
    var tbody = table.querySelector("tbody");
    tbody.innerHTML = "";
    batchRows.forEach(function (r, i) {
      var tr = document.createElement("tr");
      var tdFile = document.createElement("td");
      tdFile.className = "file-cell"; tdFile.title = r.fileName; tdFile.textContent = r.fileName;
      tr.appendChild(tdFile);
      COLS.forEach(function (k) {
        var td = document.createElement("td");
        var inp = document.createElement("input");
        inp.className = "field-input";
        inp.value = r[k] || ""; inp.dataset.row = i; inp.dataset.key = k;
        inp.style.width = (k === "date" ? "92px" : k === "seatClass" ? "70px" : "60px");
        inp.setAttribute("aria-label", (r.fileName || "第 " + (i + 1) + " 张") + " " + k);
        inp.addEventListener("input", function () {
          batchRows[i][k] = inp.value;
          var error = validateTicket(batchRows[i]);
          tdStatus.textContent = error || "✔ 完整";
          tdStatus.className = error ? "status-warn" : "status-ok";
        });
        td.appendChild(inp); tr.appendChild(td);
      });
      var tdStatus = document.createElement("td");
      var error = r.ocrError || validateTicket(r);
      tdStatus.textContent = error || "✔ 完整";
      tdStatus.className = error ? "status-warn" : "status-ok";
      tr.appendChild(tdStatus);
      tbody.appendChild(tr);
    });
    table.style.display = batchRows.length ? "" : "none";
    document.getElementById("ocrActions").style.display = batchRows.length ? "" : "none";
  }
  function setProgress(msg) { document.getElementById("batchProgress").textContent = msg; }
  async function preprocessImage(file) {
    var bmp = await createImageBitmap(file);
    var scale = Math.min(2, 3000 / Math.max(bmp.width, bmp.height), Math.sqrt(6000000 / (bmp.width * bmp.height)));
    var off = document.createElement("canvas");
    off.width = Math.max(1, Math.round(bmp.width * scale)); off.height = Math.max(1, Math.round(bmp.height * scale));
    var c = off.getContext("2d");
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
    c.drawImage(bmp, 0, 0, off.width, off.height);
    if (bmp.close) bmp.close();
    var img = c.getImageData(0, 0, off.width, off.height);
    var px = img.data;
    for (var i = 0; i < px.length; i += 4) {
      var g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      g = Math.max(0, Math.min(255, (g - 128) * 1.3 + 128));
      px[i] = px[i + 1] = px[i + 2] = g;
    }
    c.putImageData(img, 0, 0);
    return off;
  }

  /* ============ Tab 切换 ============ */
  function switchTab(name) {
    document.querySelectorAll(".tab").forEach(function (b) {
      var active = b.dataset.tab === name;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    document.getElementById("tab-form").style.display = name === "form" ? "" : "none";
    document.getElementById("tab-json").style.display = name === "json" ? "" : "none";
    document.getElementById("tab-ocr").style.display = name === "ocr" ? "" : "none";
  }
  document.querySelectorAll(".tab").forEach(function (b) {
    b.addEventListener("click", function () { switchTab(b.dataset.tab); });
  });

  /* ============ 绑定事件 ============ */
  FIELDS.forEach(function (f) {
    var el = document.getElementById(f);
    if (el) { el.addEventListener("input", renderPreview); el.addEventListener("change", renderPreview); }
  });
  document.getElementById("trainTemplateList").addEventListener("click", function (event) {
    var button = event.target.closest(".train-template-item");
    if (!button || !event.currentTarget.contains(button)) return;
    if (!isTrainTemplateOpen(button.dataset.trainTemplate)) {
      setListStatus(TRAIN_TEMPLATES[button.dataset.trainTemplate].code + " 暂不开放，目前可选用 CR450AF 与 CR450BF。");
      return;
    }
    syncTrainTemplateUi(button.dataset.trainTemplate);
    renderPreview();
    setListStatus("已切换为 " + TRAIN_TEMPLATES[button.dataset.trainTemplate].code + " 火车模板。");
  });
  document.getElementById("trainTemplateSearch").addEventListener("input", function (event) {
    renderTrainTemplateCards(event.target.value);
  });
  document.getElementById("btnQuickFill").addEventListener("click", function () {
    Object.keys(DEFAULTS).forEach(function (k) { var el = document.getElementById(k); if (el) el.value = DEFAULTS[k]; });
    document.getElementById("date").value = todayStr();
    document.getElementById("time").value = DEFAULTS.time;
    syncTrainTemplateUi(DEFAULTS.trainTemplate);
    editingId = null; renderPreview(); renderList();
    setListStatus("已填入快速示例（北京南 → 天津 C2241）。");
  });

  document.getElementById("btnAddToList").addEventListener("click", addToList);
  document.getElementById("btnExportImg").addEventListener("click", exportImages);
  document.getElementById("btnExportPdf").addEventListener("click", exportPdf);
  document.getElementById("btnApplyJSON").addEventListener("click", applyJSON);
  document.getElementById("btnCopyJSON").addEventListener("click", copyJSON);
  document.getElementById("btnExample").addEventListener("click", fillExample);

  document.getElementById("btnAddList").addEventListener("click", function () {
    if (!batchRows.length) return;
    var added = 0, remaining = [];
    batchRows.forEach(function (r) {
      if (validateTicket(r) || tickets.length >= MAX_TICKETS) { remaining.push(r); return; }
      var d = normalizeTicket(r);
      d.id = nextId++;
      tickets.push(d); added++;
    });
    batchRows = remaining; renderTable(); renderList(); renderPreview();
    setListStatus("已收藏识别结果中的 " + added + " 张车票。" + (remaining.length ? "仍有 " + remaining.length + " 张待补充或等待收藏空间，已保留。" : ""));
  });

  document.getElementById("btnRecognize").addEventListener("click", async function () {
    var files = Array.from(document.getElementById("batchFiles").files || []);
    if (!files.length) { setProgress("请先选择车票照片(可多选)。"); return; }
    if (files.length > MAX_TICKETS) { setProgress("每次最多识别 100 张图片。"); return; }
    if (typeof Tesseract === "undefined") { setProgress("识别引擎加载失败(需联网),请刷新重试。"); return; }
    var btn = document.getElementById("btnRecognize");
    btn.disabled = true; batchRows = []; renderTable();
    var worker = null;
    try {
      setProgress("正在加载中文识别引擎(首次约需几十秒)…");
      worker = await Tesseract.createWorker(["chi_sim", "eng"]);
      for (var i = 0; i < files.length; i++) {
        var f = files[i];
        setProgress("正在识别 " + (i + 1) + "/" + files.length + "：" + f.name + " …");
        try {
          var prepared = await preprocessImage(f);
          var res = await worker.recognize(prepared);
          var parsed = parseOCRResult(res.data);
          parsed.fileName = f.name;
          batchRows.push(parsed);
        } catch (e) {
          batchRows.push({ fileName: f.name, date:"", fromStation:"", toStation:"", trainNo:"", time:"", coach:"", seat:"", seatClass:"", price:"", ocrError: "识别失败，请手动补充：" + (e.message || "图片无法读取") });
        }
        renderTable();
      }
      setProgress("识别完成，共 " + batchRows.length + " 张。核对后可「全部加入批量导出」。");
    } catch (e) {
      setProgress("识别引擎初始化失败：" + (e && e.message ? e.message : e));
    } finally {
      if (worker) { try { await worker.terminate(); } catch (e) {} }
      btn.disabled = false;
    }
  });

  /* ============ 初始化 ============ */
  document.getElementById("date").value = todayStr();
  document.getElementById("time").value = "10:42";
  Object.keys(DEFAULTS).forEach(function (k) { var el = document.getElementById(k); if (el && el.value === "") el.value = DEFAULTS[k]; });
  restoreState();
  initialized = true;
  renderTrainTemplateCards("");
  syncTrainTemplateUi(document.getElementById("trainTemplate").value);
  renderPreview();
  renderList();
  window.addEventListener("beforeunload", persistState);
  window.MemoRail = {
    getData: getFormData,
    setData: function (data) { setFormData(data); renderPreview(); },
    getTickets: function () { return tickets.map(function (ticket) { return Object.assign({}, ticket); }); },
    save: addToList,
    newDraft: newDraft,
    undoDelete: undoDelete,
    download: function () { return downloadOne(getFormData()); },
    render: renderPreview
  };
})();
