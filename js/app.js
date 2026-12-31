var currentDay = "sunday";
/* On-device saving (Ahmad: «رجّع الحفظ على الجهاز»): the counts and
   statistics, the visitor's own adhkar and reading progress,
   the settings and the prayer place are kept in this browser on this
   device, so closing the page no longer wipes them. They leave
   the device only if the participant chooses Google sign-in in
   the settings, and then only as the istighfar summary described
   there. Every read and write is guarded — where storage is
   refused (private mode, some in-app browsers) the page simply works
   for the visit, exactly as it did without saving */
var DEVICE_STORE_KEY = "istighfar-hasan-basri-device-v1";
var deviceState = (function(){
  try {
    var parsed = JSON.parse(window.localStorage.getItem(DEVICE_STORE_KEY) || "{}");
    return (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      ? parsed : {};
  } catch(e){ return {}; }
})();
/* الصوتيات أُلغيت بطلب احمد (2026-12-28): مواضع الاستماع
   المحفوظة من بناء سابق تُحذف ولا ترجع */
delete deviceState.listenPositions;
/* التاريخ الرئيسي وتعديل التاريخ الهجري أُلغيا بطلب
   احمد 2026-12-28، وقيمتاهما المحفوظتان من بناء سابق
   تُحذفان حتى لا يبقى أثر خفي بلا خيار يرجّعه */
delete deviceState.datePrimary;
delete deviceState.hijriOffset;
/* فصل بيانات الحسابات على نفس الجهاز: قبل هذا كان مخزن
   الجهاز واحداً مشتركاً، فالدخول بحساب ثانٍ يدمج عدّ
   الحساب الأول وهدفيه وإنجازه في حساب الثاني ويزامنه
   له، والخروج يبقيه للزائر ولمن يدخل بعده. الآن لكل
   حساب (uid) نسخته المستقلة، وللزائر نسخته وحدها؛
   التبديل يحفظ نسخة الحالي ويفتح نسخة الهدف أو نسخة
   فارغة لحساب جديد، فلا تُنسب بيانات الزائر ولا حساب
   سابق لأي حساب. البيانات القديمة غير موسومة المالك
   لا تُنسب لأحد ولا تظهر إحصائيةً للزائر: عند أول
   فتح بهذا البناء تُصفَّر إحصائيات نسخة الزائر غير
   الموسومة مرة واحدة وتُوسم، فما يعمله الزائر بعدها
   وهو زائر يبقى له وحده ولا ينتقل لأي حساب */
var ACCOUNT_GUEST_OWNER = "guest";
var ACCOUNT_STATE_KEYS = ["readState", "readStateDates",
  "wirdHistory", "dailyWirdDoneDates", "latifMorningDates",
  "latifEveningDates", "tasbihState", "wirdLatif",
  "deckBookmarks", "cloudSettings", "cloudRestoreNotice",
  "countersResetAppliedAt", "countersResetAppliedV",
  "participantAutoSync", "theme", "color", "readMode",
  "daysLayout", "prayerCardMode", "prayerTimeStrip",
  "prayerMethod", "asrFactor", "prayerOffsets", "timeFormat",
  "countdownSeconds", "prayerQibla", "prayerCountdownSize",
  "homeLayout", "homeLayoutVersion", "homeIconsUnified",
  "bodySize"];
function accountOwnerKey(uid){
  return uid ? "uid:" + String(uid) : ACCOUNT_GUEST_OWNER;
}
function validAccountOwner(owner){
  return owner === ACCOUNT_GUEST_OWNER ||
    (typeof owner === "string" && owner.indexOf("uid:") === 0 &&
     owner.length > 4 && owner.length < 200);
}
function cloneAccountValue(value){
  if (value === undefined) return undefined;
  try { return JSON.parse(JSON.stringify(value)); }
  catch(e){ return undefined; }
}
function captureAccountSnapshot(source){
  var snapshot = {};
  ACCOUNT_STATE_KEYS.forEach(function(key){
    if (source && source[key] !== undefined){
      var value = cloneAccountValue(source[key]);
      if (value !== undefined) snapshot[key] = value;
    }
  });
  return snapshot;
}
var accountStates = (function(){
  var raw = deviceState.accountStates;
  var clean = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw))
    Object.keys(raw).forEach(function(owner){
      if (validAccountOwner(owner) && raw[owner] &&
          typeof raw[owner] === "object" &&
          !Array.isArray(raw[owner]))
        clean[owner] = captureAccountSnapshot(raw[owner]);
    });
  return clean;
})();
var activeAccountOwner =
  validAccountOwner(deviceState.activeAccountOwner)
    ? deviceState.activeAccountOwner : ACCOUNT_GUEST_OWNER;
/* إحصائيات وتقدّم نسخة الزائر؛ إعدادات الشكل والصلاة
   ليست إحصائية فلا تُمسّ بالتصفير */
var GUEST_STAT_KEYS = ["readState", "readStateDates",
  "wirdHistory", "dailyWirdDoneDates", "latifMorningDates",
  "latifEveningDates", "tasbihState", "wirdLatif",
  "deckBookmarks", "cloudSettings", "cloudRestoreNotice",
  "participantAutoSync"];
function clearGuestStats(){
  if (!accountStates[ACCOUNT_GUEST_OWNER])
    accountStates[ACCOUNT_GUEST_OWNER] = {};
  GUEST_STAT_KEYS.forEach(function(key){
    delete accountStates[ACCOUNT_GUEST_OWNER][key];
  });
}
if (!Object.keys(accountStates).length){
  /* مخزن قديم بلا مالك: إعداداته فقط، وإحصائياته
     المدمجة لا تظهر للزائر ولا لأي حساب */
  accountStates[ACCOUNT_GUEST_OWNER] =
    captureAccountSnapshot(deviceState);
  clearGuestStats();
  activeAccountOwner = ACCOUNT_GUEST_OWNER;
}
/* نسخة زائر بلا وسم: قد تكون البيانات المدمجة القديمة
   التي نُسبت للزائر عند فصل الحسابات، فتُصفَّر مرة
   واحدة؛ الوسم يحفظ ما يعمله الزائر بعدها كما هو */
if (deviceState.guestStatsVersion !== 2){
  clearGuestStats();
  deviceState.guestStatsVersion = 2;
}
if (!accountStates[ACCOUNT_GUEST_OWNER])
  accountStates[ACCOUNT_GUEST_OWNER] = {};
/* نسخة مالك مفقودة تبدأ فارغة، لا من بيانات قديمة
   غير موسومة المالك على الجهاز */
if (!accountStates[activeAccountOwner])
  accountStates[activeAccountOwner] = {};
ACCOUNT_STATE_KEYS.forEach(function(key){
  delete deviceState[key];
  if (accountStates[activeAccountOwner][key] !== undefined)
    deviceState[key] =
      cloneAccountValue(accountStates[activeAccountOwner][key]);
});
deviceState.accountStates = accountStates;
deviceState.activeAccountOwner = activeAccountOwner;
var accountOwnerSwitching = false;
var accountOwnerSyncSuppressed = false;
var accountOwnerDiscardUid = "";
function switchAccountOwner(uid){
  var target = accountOwnerKey(uid);
  if (target === activeAccountOwner) return false;
  accountOwnerSyncSuppressed = true;
  if (accountOwnerDiscardUid &&
      activeAccountOwner === accountOwnerKey(accountOwnerDiscardUid)){
    delete accountStates[activeAccountOwner];
  } else {
    saveDeviceState();
  }
  activeAccountOwner = target;
  if (!accountStates[target]) accountStates[target] = {};
  ACCOUNT_STATE_KEYS.forEach(function(key){
    delete deviceState[key];
    if (accountStates[target][key] !== undefined)
      deviceState[key] = cloneAccountValue(accountStates[target][key]);
  });
  deviceState.accountStates = accountStates;
  deviceState.activeAccountOwner = activeAccountOwner;
  /* true: لا تلتقط متغيرات الحساب السابق العامة فوق نسخة الهدف */
  saveDeviceState(true);
  /* بعد كتابة نسخة الهدف لا يجوز أن يكتب pagehide متغيرات
     الحساب السابق فوقها أثناء إعادة الفتح */
  accountOwnerSwitching = true;
  try {
    var storedOwner = JSON.parse(window.localStorage.getItem(
      DEVICE_STORE_KEY) || "{}").activeAccountOwner;
    if (storedOwner !== target) return true;
  } catch(e){ return true; }
  window.location.reload();
  return true;
}
function storedObject(name){
  var value = deviceState[name];
  return (value && typeof value === "object" && !Array.isArray(value))
    ? value : {};
}
function saveDeviceState(skipGlobalCapture){
  if (accountOwnerSwitching) return;
  try {
    var snapshot = {};
    Object.keys(deviceState).forEach(function(key){
      snapshot[key] = deviceState[key];
    });
    if (skipGlobalCapture !== true){
      if (typeof readState !== "undefined" && readState)
        snapshot.readState = readState;
      if (typeof readStateDates !== "undefined" && readStateDates)
        snapshot.readStateDates = readStateDates;
      if (typeof wirdHistory !== "undefined" && wirdHistory)
        snapshot.wirdHistory = wirdHistory;
      if (typeof dailyWirdDoneDates !== "undefined")
        snapshot.dailyWirdDoneDates = dailyWirdDoneDates;
      if (typeof latifMorningDates !== "undefined")
        snapshot.latifMorningDates = latifMorningDates;
      if (typeof latifEveningDates !== "undefined")
        snapshot.latifEveningDates = latifEveningDates;
      if (typeof tasbihState !== "undefined" && tasbihState)
        snapshot.tasbihState = tasbihState;
    }
    /* Only a place the visitor actually has (chosen or detected) is
       saved; the Makkah waiting default must not stop the automatic
       lookup on the next open */
    if (typeof prayerPlace !== "undefined" && prayerPlace && prayerPlace.chosen)
      snapshot.prayerPlace = prayerPlace;
    if (skipGlobalCapture !== true &&
        typeof bodySize === "number" && isFinite(bodySize))
      snapshot.bodySize = bodySize;
    deviceState = snapshot;
    /* أثناء تخصيص الرئيسية التغيير معاينة فقط: أي حفظ
       آخر على الجهاز (إغلاق الصفحة مثلاً) يكتب الترتيب
       وشكل الصلاة كما كانا قبل التخصيص، فلا يُحفظ
       التخصيص الجديد إلا بضغطة «تم» وحدها */
    var toStore = snapshot;
    if (typeof homeEditPreview !== "undefined" && homeEditPreview){
      toStore = {};
      Object.keys(snapshot).forEach(function(key){
        toStore[key] = snapshot[key];
      });
      if (homeEditPreview.storedLayout === undefined)
        delete toStore.homeLayout;
      else toStore.homeLayout = homeEditPreview.storedLayout;
      if (homeEditPreview.storedPrayerMode === undefined)
        delete toStore.prayerCardMode;
      else toStore.prayerCardMode =
        homeEditPreview.storedPrayerMode;
    }
    accountStates[activeAccountOwner] =
      captureAccountSnapshot(toStore);
    toStore.accountStates = accountStates;
    toStore.activeAccountOwner = activeAccountOwner;
    snapshot.accountStates = accountStates;
    snapshot.activeAccountOwner = activeAccountOwner;
    window.localStorage.setItem(DEVICE_STORE_KEY, JSON.stringify(toStore));
  } catch(e){}
  /* إن كان المشارك داخلاً بحسابه، أي تغيير في عدّه أو ورده
     يجدول مزامنة هادئة بعد توقفه؛ الدالة نفسها تتأكد أن
     أرقام الاستغفار تغيّرت فعلاً قبل أي قراءة أو كتابة */
  if (!accountOwnerSyncSuppressed &&
      window.__scheduleParticipantSync)
    window.__scheduleParticipantSync();
}
window.addEventListener("pagehide", saveDeviceState);
document.addEventListener("visibilitychange", function(){
  if (document.hidden) saveDeviceState();
});
/* Reading position, saved on the device: which istighfars of each day
   were marked read, so leaving mid-wird and coming back — even after
   closing the page — offers «أكمل من حيث وقفت». Marks older than a
   week are dropped, so last Sunday's reading never greets this
   Sunday already done */
/* تواريخ إنجاز الورد اليومي واللطيف صباحاً/مساءً بصيغة
   ISO (YYYY-MM-DD)، محفوظة على الجهاز وتُزامَن بحقولها
   الواضحة نفسها: dailyWirdDoneDates وlatifMorningDates
   وlatifEveningDates */
function isoDateKey(d){
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" +
    pad(d.getDate());
}
function normalizeIsoDateKey(key){
  var parts = String(key || "").split("-");
  if (parts.length !== 3) return "";
  var date = new Date(+parts[0], +parts[1] - 1, +parts[2]);
  if (date.getFullYear() !== +parts[0] ||
      date.getMonth() !== +parts[1] - 1 ||
      date.getDate() !== +parts[2]) return "";
  return isoDateKey(date);
}
function cleanDoneDates(raw){
  var seen = {}, clean = [];
  (Array.isArray(raw) ? raw : []).forEach(function(key){
    var iso = normalizeIsoDateKey(key);
    if (iso && !seen[iso]){ seen[iso] = true; clean.push(iso); }
  });
  return clean.sort().slice(-400);
}
function markDoneDate(list, iso, done){
  iso = normalizeIsoDateKey(iso);
  if (!iso) return false;
  var at = list.indexOf(iso);
  if (done && at === -1){
    list.push(iso); list.sort();
    while (list.length > 400) list.shift();
    return true;
  }
  if (!done && at !== -1){ list.splice(at, 1); return true; }
  return false;
}
function requestImmediateParticipantSync(){
  if (window.__syncParticipantNow) window.__syncParticipantNow();
}
var dailyWirdDoneDates = cleanDoneDates(deviceState.dailyWirdDoneDates);
var latifMorningDates = cleanDoneDates(deviceState.latifMorningDates);
var latifEveningDates = cleanDoneDates(deviceState.latifEveningDates);
var readStateDates = {};
var readState = (function(){
  var saved = storedObject("readState");
  var savedDates = storedObject("readStateDates");
  var clean = {};
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  Object.keys(WIRDS).forEach(function(day){
    var marks = saved[day];
    var when = String(savedDates[day] || "").split("-");
    if (!Array.isArray(marks) || when.length !== 3) return;
    var markedOn = new Date(+when[0], +when[1] - 1, +when[2]);
    var ageDays = Math.round((today - markedOn) / 86400000);
    if (!(ageDays >= 0 && ageDays <= 6)) return;
    clean[day] = WIRDS[day].map(function(_, i){ return marks[i] === true; });
    readStateDates[day] = savedDates[day];
  });
  return clean;
})();
function readingDateKey(d){
  return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
}
function freshReading(count){
  var fresh = [];
  for (var i = 0; i < count; i++) fresh.push(false);
  return fresh;
}
function updateReadingBar(){
  var duas = WIRDS[currentDay];
  var read = (readState[currentDay] || []).filter(Boolean).length;
  var bar = document.getElementById("readingBar");
  if (!bar) return;
  bar.hidden = read === 0 || read === duas.length;
  document.getElementById("readingText").textContent =
    "قرأت " + read + " من " + duas.length;
  document.getElementById("readingFill").style.width =
    Math.round(read / duas.length * 100) + "%";
}
var toastTimer = null;

function showToast(msg){
  var t = document.getElementById("toast");
  document.getElementById("toastText").textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ t.classList.remove("show"); }, 2000);
}

var CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

/* Copy one istighfar's text alone (the «نسخ» pill on each wird
   card): the clipboard API where the browser allows it, a hidden
   textarea where it does not (in-app browsers) */
function copyDuaText(text, btn, msg){
  function done(){
    if (btn){
      var label = btn.querySelector(".btn-copy-label");
      btn.classList.add("copied");
      if (label) label.textContent = "نُسخ ✓";
      setTimeout(function(){
        btn.classList.remove("copied");
        if (label) label.textContent = "نسخ";
      }, 1700);
    }
    showToast(msg || "نُسخ هذا الاستغفار، الصقه أين تحب");
  }
  function fallback(){
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      if (ok) done();
      else showToast("تعذّر النسخ هنا — حدّد النص وانسخه يدوياً");
    } catch(e){
      showToast("تعذّر النسخ هنا — حدّد النص وانسخه يدوياً");
    }
  }
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(fallback);
  } else {
    fallback();
  }
}

function updateComplete(){
  var duas = WIRDS[currentDay];
  var read = (readState[currentDay] || []).filter(Boolean).length;
  /* بطاقة إتمام واحدة فقط (احمد: «تكرار في الورد اللطيف
     واليومية»): «قرأته كله» نفسها ترتاح «أتممته» عند
     الإتمام، بلا بطاقة ثانية تحتها تكرر نفس الجملة */
  var readAll = document.getElementById("readAll");
  if (readAll){
    var allRead = read === duas.length;
    readAll.classList.toggle("done", allRead);
    document.getElementById("readAllBtn").disabled = allRead;
    document.getElementById("readAllLabel").textContent =
      allRead ? "أتممته" : "قرأته كله";
    document.getElementById("readAllText").innerHTML = allRead
      ? "بارك الله فيك، أتممت ورد يوم " + DAY_NAMES[currentDay] +
        "<small>تقبّل الله منكم، وجعل لكم من كلِّ ضيقٍ مخرجاً، " +
        "ومن كلِّ همٍّ فرجاً، ورزقكم من حيث لا تحتسبون</small>"
      : "وصلت إلى آخر الورد؟" +
        "<small>إن قرأته كاملاً، اضغط الزر ليُحسب ورد يوم " +
        DAY_NAMES[currentDay] + " تاماً</small>";
  }
  /* Part read, part remaining: a gentle notice that the wird is not
     complete yet, however many are left — even one */
  var incomplete = document.getElementById("incomplete");
  if (incomplete){
    var left = duas.length - read;
    incomplete.classList.toggle("show", read > 0 && left > 0);
    if (read > 0 && left > 0){
      document.getElementById("incompleteText").textContent =
        "لم يكتمل ورد يوم " + DAY_NAMES[currentDay] + " بعد — باقي " +
        (left === 1 ? "استغفار واحد" : left === 2 ? "استغفاران"
          : left + " استغفارات") +
        ". أكمله من حيث وقفت.";
    }
  }
}

/* ---------- Completion screen ----------
   After the last card of either wird: a full green moment with
   «التالي لك». It appears only on the
   transition into completion, never when opening a wird that
   was already finished, and the phone's back closes it first */
var completionOpen = false;
var completionHistory = false;
var completionContext = null;
function completionNextFor(kind){
  if (kind === "wird" && typeof adhkarDoneCount === "function" &&
      typeof adhkarPeriodNow === "function"){
    var period = adhkarPeriodNow();
    var progress = adhkarDoneCount(period);
    if (progress.done < progress.total){
      return {
        type: "adhkar",
        title: "الورد اللطيف " +
          (period === "morning" ? "صباحاً" : "مساءً"),
        sub: progress.done > 0
          ? "أتممت " + progress.done + " من " + progress.total +
            " — أكمل من حيث وقفت"
          : "للإمام الحداد — من كتاب الخلاصة",
        icon: period === "morning"
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.2v2.4M12 19.4v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.2 12h2.4M19.4 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"/></svg>'
          : '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>'
      };
    }
  }
  if (kind === "adhkar" && typeof wirdProgressToday === "function"){
    var wp = wirdProgressToday();
    if (!wp.done){
      return {
        type: "wird",
        title: "ورد يوم " + DAY_NAMES[wp.day],
        sub: wp.read > 0
          ? "قرأت " + wp.read + " من " + wp.total +
            " — أكمل من حيث وقفت"
          : "استغفارات سيدي حسن البصري",
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6c-1.8-1.6-4.2-2.2-7-2v13c2.8-.2 5.2.4 7 2 1.8-1.6 4.2-2.2 7-2V4c-2.8-.2-5.2.4-7 2Z"/><path d="M12 6v13"/></svg>'
      };
    }
  }
  var dhikr = (typeof tasbihState !== "undefined" && tasbihState)
    ? tasbihState.dhikr : "أستغفر الله";
  return {
    type: "tasbih",
    title: "المسبحة",
    sub: "ذكرك الحالي: " + dhikr,
    icon: '<svg aria-hidden="true"><use href="#icon-tasbih"/></svg>'
  };
}
function closeCompletionUI(){
  var screen = document.getElementById("completionScreen");
  if (screen) screen.hidden = true;
  completionOpen = false;
  completionHistory = false;
  document.body.classList.remove("sheet-open");
}
function closeCompletion(){
  if (!completionOpen) return;
  if (completionHistory && history.state && history.state.completion){
    completionHistory = false;
    history.back(); /* popstate closes the screen, staying put */
  } else {
    closeCompletionUI();
  }
}
function showCompletion(context){
  if (completionOpen || !context) return;
  var screen = document.getElementById("completionScreen");
  if (!screen) return;
  if (typeof stopDeckAuto === "function") stopDeckAuto();
  completionContext = context;
  if (context.kind === "wird"){
    document.getElementById("completionTopTitle").textContent =
      "ورد يوم " + DAY_NAMES[context.day];
    document.getElementById("completionTitle").textContent =
      "أتممت ورد يوم " + DAY_NAMES[context.day];
    document.getElementById("completionSub").textContent =
      "تقبّل الله منك، وجعل لك من كلِّ ضيقٍ مخرجاً";
    document.getElementById("completionReturn").textContent =
      "العودة إلى الاستغفارات";
  } else {
    document.getElementById("completionTopTitle").textContent =
      "الورد اللطيف " +
      (context.period === "morning" ? "صباحاً" : "مساءً");
    document.getElementById("completionTitle").textContent =
      "أتممت الورد اللطيف " +
      (context.period === "morning" ? "صباحاً" : "مساءً");
    document.getElementById("completionSub").textContent =
      "تقبّل الله منك، وحفظك الله في يومك وليلك";
    document.getElementById("completionReturn").textContent =
      "العودة إلى الرئيسية";
  }
  var next = completionNextFor(context.kind);
  context.nextType = next.type;
  document.getElementById("completionNextIcon").innerHTML = next.icon;
  document.getElementById("completionNextTitle").textContent = next.title;
  document.getElementById("completionNextSub").textContent = next.sub;
  document.getElementById("completionStart").setAttribute("aria-label",
    "ابدأ التالي لك: " + next.title);
  /* الصف الثاني مثل صورة احمد: المسبحة دائماً بجانب التالي،
     فإن كان التالي هو المسبحة نفسها حلّت إحصائيتي مكانها */
  var second = next.type !== "tasbih" ? {
    type: "tasbih", title: "المسبحة", sub: "سبّح في أي وقت",
    button: "ابدأ",
    icon: '<svg aria-hidden="true"><use href="#icon-tasbih"/></svg>'
  } : {
    type: "stats", title: "إحصائيتي",
    sub: "تقدّمك ومداومتك يوماً بيوم", button: "عرض",
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>'
  };
  context.secondType = second.type;
  document.getElementById("completionSecondIcon").innerHTML =
    second.icon;
  document.getElementById("completionSecondTitle").textContent =
    second.title;
  document.getElementById("completionSecondSub").textContent =
    second.sub;
  var secondStart = document.getElementById("completionSecondStart");
  secondStart.textContent = second.button;
  secondStart.setAttribute("aria-label",
    second.button + " " + second.title);
  screen.hidden = false;
  screen.scrollTop = 0;
  completionOpen = true;
  document.body.classList.add("sheet-open");
  try {
    history.pushState({view: currentView, day: currentDay,
      completion: true}, "");
    completionHistory = true;
  } catch(e){ completionHistory = false; }
  document.getElementById("completionStart").focus();
}
function scheduleCompletion(context, delay){
  setTimeout(function(){
    if (context.kind === "wird"){
      if (currentView !== "day" || currentDay !== context.day) return;
      if (!(readState[context.day] || []).every(Boolean)) return;
    } else {
      if (currentView !== "adhkar" ||
          adhkarViewPeriod !== context.period) return;
      if (adhkarDoneCount(context.period).done !== context.total) return;
    }
    showCompletion(context);
  }, delay || 0);
}
document.getElementById("completionStart")
  .addEventListener("click", function(){
    var context = completionContext;
    if (!context) return;
    closeCompletionUI();
    if (context.nextType === "adhkar") pushView("adhkar");
    else if (context.nextType === "wird" &&
        typeof todayDayKey === "function") openDay(todayDayKey());
    else pushView("tasbih");
  });
document.getElementById("completionSecondStart")
  .addEventListener("click", function(){
    var context = completionContext;
    if (!context) return;
    closeCompletionUI();
    pushView(context.secondType === "stats" ? "stats" : "tasbih");
  });
document.getElementById("completionClose")
  .addEventListener("click", function(){ closeCompletion(); });
document.getElementById("completionReturn")
  .addEventListener("click", function(){
    var context = completionContext;
    if (!context) return;
    closeCompletionUI();
    if (context.kind === "wird") pushView("istighfar");
    else pushView("home");
  });
document.getElementById("completionAgain")
  .addEventListener("click", function(){
    var context = completionContext;
    if (!context) return;
    closeCompletionUI();
    if (context.kind === "wird"){
      if (readMode === "cards"){
        wirdDeckGo(0, -1);
        ensureDeckVisible("grid");
      } else {
        document.getElementById("grid")
          .scrollIntoView({behavior: "smooth", block: "start"});
      }
    } else if (readMode === "cards"){
      adhkarDeckGo(0, -1);
      ensureDeckVisible("adhkarList");
    } else {
      document.getElementById("adhkarList")
        .scrollIntoView({behavior: "smooth", block: "start"});
    }
  });
document.addEventListener("keydown", function(e){
  if (e.key === "Escape" && completionOpen) closeCompletion();
});

/* «بطاقة بطاقة» (Ahmad: «بطاقات يمين ويسار واذا ضغطت قراته
   ينتقل للي بعده مباشرة مع امكانية اذا احتجت يرجع او
   يتقدم»): one shared, device-saved choice for the daily wird
   and the الورد اللطيف — cards by default, the full list one
   tap away, so the change is never imposed on a participant.
   From the adhkar video Ahmad chose (2026-12-26: «1 2 4»):
   a vertical swipe slides the next card up over this one,
   tapping the card itself counts its repeats down to
   «اكتملت» and moves on alone, a thin progress line with the
   count stays at the top, and one bottom toolbar carries
   تلقائي / حجم الخط / المصدر / حفظ / مشاركة. From his second
   adhkar video the same night («خلينا نشتغلهم بنفس الثيم
   الخاص بنا»): progress dots (no numbers — احمد: «ما يحتاج الارقام شيلها») above the card, finished
   ones green with a tick, tapping one jumps to its card; a
   big round «اضغط للعدّ» button under the card with
   السابق/التالي at its sides; and «اكتملت ✓» on the card
   itself once its repeats are done — all in our green and
   gold. The merit-under-the-card idea waits for verified
   texts from Ahmad, so nothing was invented for it */
var readMode = deviceState.readMode === "list" ? "list" : "cards";
var wirdDeckIndex = 0;
var adhkarDeckIndex = 0;
var deckAnim = {wird: 0, adhkar: 0}; /* 1 next, -1 back, 0 still */
var deckAdvanceTimers = {wird: null, adhkar: null};
var deckAuto = {kind: null, timer: null};
var deckBookmarks = (function(){
  var saved = storedObject("deckBookmarks");
  function clean(list){
    return Array.isArray(list) ? list.filter(function(key){
      return typeof key === "string" && key.length < 40;
    }) : [];
  }
  return {wird: clean(saved.wird), adhkar: clean(saved.adhkar)};
})();

function deckListId(kind){ return kind === "wird" ? "grid" : "adhkarList"; }
function deckIndexOf(kind){
  return kind === "wird" ? wirdDeckIndex : adhkarDeckIndex;
}
function deckToolbar(kind){
  return document.querySelector('[data-deck-tools="' + kind + '"]');
}
function deckCurrentCard(kind){
  var list = document.getElementById(deckListId(kind));
  return list ? list.children[deckIndexOf(kind)] : null;
}
function deckBookmarkKey(kind, index){
  if (kind === "wird") return currentDay + ":" + index;
  var period = (typeof adhkarViewPeriod !== "undefined" &&
    adhkarViewPeriod) ? adhkarViewPeriod : "morning";
  return period + ":" + index;
}
function deckIsBookmarked(kind, index){
  return deckBookmarks[kind].indexOf(deckBookmarkKey(kind, index)) !== -1;
}
function syncDeckBookmarks(kind){
  var list = document.getElementById(deckListId(kind));
  if (!list) return;
  for (var i = 0; i < list.children.length; i++)
    list.children[i].classList.toggle("is-saved",
      deckIsBookmarked(kind, i));
}
function paintDeckChip(card){
  var chip = card.querySelector(".deck-repeat-chip");
  if (!chip) return;
  var remaining = Number(card.dataset.remaining || 0);
  var repeat = Number(card.dataset.repeat || 1);
  chip.classList.toggle("is-complete", remaining <= 0);
  /* Ahmad, 2026-12-27: «الاستغفارات ما تحتاج "مرة واحدة"
     لانه ورد الاستغفار اليومي كل بطاقة واحدة فقط مش مثل
     الورد اللطيف» — a daily-wird card is read once by its
     nature, so its chip stays hidden until «اكتملت ✓»; the
     الورد اللطيف keeps «مرة واحدة» beside its repeated
     adhkar, where the count is real information */
  var dailyWird = !!(card.closest && card.closest("#grid"));
  chip.hidden = dailyWird && remaining > 0;
  chip.textContent = remaining <= 0 ? "اكتملت ✓"
    : repeat <= 1 ? "مرة واحدة"
    : remaining === 1 ? "باقي مرة واحدة"
    : remaining === 2 ? "باقي مرتين"
    : "باقي " + remaining + " مرات";
}
function closeDeckPop(kind){
  var bar = deckToolbar(kind);
  if (!bar) return;
  var pop = bar.querySelector("[data-deck-pop]");
  if (pop){ pop.hidden = true; pop.removeAttribute("data-open-tool"); }
  bar.querySelectorAll('[data-deck-tool="font"],[data-deck-tool="source"]')
    .forEach(function(btn){ btn.setAttribute("aria-expanded", "false"); });
}
function syncDeckToolbar(kind){
  var bar = deckToolbar(kind);
  if (!bar) return;
  var list = document.getElementById(deckListId(kind));
  var on = readMode === "cards" && list && list.children.length > 0;
  bar.hidden = !on;
  if (!on) bar.classList.remove("is-docked");
  else {
    var rect = list.getBoundingClientRect();
    if (rect.bottom > 76 && rect.top < window.innerHeight - 190)
      bar.classList.add("is-docked");
  }
  var autoBtn = bar.querySelector('[data-deck-tool="auto"]');
  if (autoBtn){
    var autoOn = deckAuto.kind === kind;
    autoBtn.setAttribute("aria-pressed", autoOn ? "true" : "false");
    autoBtn.setAttribute("aria-label",
      autoOn ? "إيقاف العدّ التلقائي" : "العدّ التلقائي");
  }
  var saveBtn = bar.querySelector('[data-deck-tool="save"]');
  if (saveBtn){
    var saved = on && deckIsBookmarked(kind, deckIndexOf(kind));
    saveBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    saveBtn.setAttribute("aria-label", saved
      ? (kind === "wird" ? "إلغاء حفظ هذه الفقرة" : "إلغاء حفظ هذا الذكر")
      : (kind === "wird" ? "حفظ هذه الفقرة" : "حفظ هذا الذكر"));
  }
}
function stopDeckAuto(){
  clearTimeout(deckAuto.timer);
  deckAuto.timer = null;
  if (!deckAuto.kind) return;
  deckAuto.kind = null;
  syncDeckToolbar("wird");
  syncDeckToolbar("adhkar");
}
function deckAutoDelay(kind){
  var card = deckCurrentCard(kind);
  if (!card) return 3000;
  if (Number(card.dataset.remaining || 0) <= 0) return 900;
  var dua = card.querySelector(".dua");
  var len = dua ? dua.textContent.length : 40;
  if (kind === "wird")
    return Math.max(6500, Math.min(18000, len * 42));
  return Math.max(1900, Math.min(7000, len * 30));
}
function scheduleDeckAuto(){
  clearTimeout(deckAuto.timer);
  deckAuto.timer = null;
  var kind = deckAuto.kind;
  if (!kind || readMode !== "cards") return;
  var view = typeof currentView !== "undefined" ? currentView : "";
  if ((kind === "wird" && view !== "day") ||
      (kind === "adhkar" && view !== "adhkar")){
    stopDeckAuto();
    return;
  }
  deckAuto.timer = setTimeout(function(){
    deckAuto.timer = null;
    if (deckAuto.kind !== kind) return;
    deckTapCount(kind, {auto: true});
    if (deckAuto.kind === kind) scheduleDeckAuto();
  }, deckAutoDelay(kind));
}
document.addEventListener("visibilitychange", function(){
  if (document.hidden) stopDeckAuto();
});

function paintDeck(listId, barId, countId, fillId, prevId, nextId,
    cardsBtnId, listBtnId, viewId, index, noun, anim){
  var list = document.getElementById(listId);
  var bar = document.getElementById(barId);
  if (!list || !bar) return index;
  var kind = listId === "grid" ? "wird" : "adhkar";
  var cards = list.children;
  var total = cards.length;
  var on = readMode === "cards" && total > 0;
  if (!on && deckAuto.kind === kind) stopDeckAuto();
  if (total > 0)
    index = Math.max(0, Math.min(total - 1, index));
  list.classList.toggle("deck-on", on);
  bar.classList.toggle("list-mode", !on);
  document.getElementById(viewId).classList.toggle("deck-cards", on);
  document.getElementById(cardsBtnId)
    .setAttribute("aria-pressed", readMode === "cards" ? "true" : "false");
  document.getElementById(listBtnId)
    .setAttribute("aria-pressed", readMode === "list" ? "true" : "false");
  for (var i = 0; i < total; i++){
    var current = on && i === index;
    cards[i].classList.toggle("deck-current", current);
    cards[i].classList.remove("deck-from-next", "deck-from-prev",
      "deck-peek", "deck-peek-next", "deck-peek-prev");
    cards[i].style.transform = "";
    cards[i].style.transition = "";
    cards[i].style.opacity = "";
    if (current && anim)
      cards[i].classList.add(anim > 0 ? "deck-from-next" : "deck-from-prev");
    if (on){
      cards[i].setAttribute("aria-hidden", current ? "false" : "true");
      cards[i].tabIndex = current ? 0 : -1;
      if (current)
        cards[i].setAttribute("aria-description",
          "اضغط البطاقة للعدّ، واسحب لفوق للتالي ولتحت للسابق");
      else cards[i].removeAttribute("aria-description");
    } else {
      cards[i].removeAttribute("aria-hidden");
      cards[i].removeAttribute("tabindex");
      cards[i].removeAttribute("aria-description");
    }
    paintDeckChip(cards[i]);
  }
  if (total > 0){
    var countBtn = document.getElementById(countId);
    countBtn.textContent = (index + 1) + " / " + total;
    /* The count taps back to the first card; on the first card
       it taps through to the last instead */
    var countLabel = noun === "الذكر"
      ? (index <= 0 ? "الذهاب إلى الذكر الأخير" : "الرجوع إلى الذكر الأول")
      : (index <= 0 ? "الذهاب إلى الفقرة الأخيرة" : "الرجوع إلى الفقرة الأولى");
    countBtn.setAttribute("aria-label", countLabel);
    countBtn.title = countLabel;
    document.getElementById(fillId).style.width =
      Math.round((index + 1) / total * 100) + "%";
    document.getElementById(prevId).disabled = index <= 0;
    document.getElementById(nextId).disabled = index >= total - 1;
  }
  syncDeckBookmarks(kind);
  closeDeckPop(kind);
  syncDeckToolbar(kind);
  paintDeckExtras(kind, cards, index, on, noun);
  scheduleDeckAuto();
  return index;
}
/* The big round count button under the card (the adhkar video,
   in our theme). Above the card there is nothing now: Ahmad
   2026-12-29 «ما يحتاج الارقام شيلها» took the numbers off the
   progress circles, then «ولا نقط» took the dots themselves —
   no strip above the card at all; السابق/التالي, the arrows
   and swipe still move between cards. The count button shows
   what remains of the current card inside a gold ring that
   fills as it is counted, and rests as «اكتملت ✓» at zero */
function paintDeckExtras(kind, cards, index, on, noun){
  var btn = document.getElementById(kind + "CountBtn");
  if (!btn) return;
  var total = cards.length;
  var card = cards[index];
  if (!card) return;
  var left = Number(card.dataset.remaining || 0);
  var times = Number(card.dataset.repeat || 1);
  var pct = times > 0
    ? Math.round((times - Math.max(0, left)) / times * 100) : 0;
  btn.style.setProperty("--pct", String(pct));
  btn.classList.toggle("is-complete", left <= 0);
  if (kind === "wird"){
    /* «قرأته» العريضة تحت: كل فقرة مرة واحدة، فلا عدد
       عليها — صحّ بحلقة ذهبية، وبعدها «اكتملت» */
    document.getElementById(kind + "CountNum").textContent = "✓";
    document.getElementById(kind + "CountLabel").textContent =
      left <= 0 ? "اكتملت — التالية" : "قرأته";
    btn.setAttribute("aria-label", left <= 0
      ? "اكتملت — اضغط للانتقال إلى الفقرة التالية"
      : "قرأته — الانتقال إلى الفقرة التالية");
  } else {
    document.getElementById(kind + "CountNum").textContent =
      left <= 0 ? "✓" : String(left);
    document.getElementById(kind + "CountLabel").textContent =
      left <= 0 ? "اكتملت" : "اضغط للعدّ";
    btn.setAttribute("aria-label", left <= 0
      ? "اكتملت — اضغط للانتقال إلى التالية"
      : "اضغط للعدّ — باقي " + left + " من " + times);
  }
  document.getElementById(kind + "CountPrev").disabled = index <= 0;
  document.getElementById(kind + "CountNext").disabled =
    index >= total - 1;
}
function applyWirdDeck(){
  wirdDeckIndex = paintDeck("grid", "wirdDeckBar", "wirdDeckCount",
    "wirdDeckFill", "wirdDeckPrev", "wirdDeckNext", "wirdModeCards",
    "wirdModeList", "view-day", wirdDeckIndex, "الفقرة", deckAnim.wird);
  deckAnim.wird = 0;
  /* «قرأته كله» shows at the last card, or once the wird is done;
     in the full list it rests at the end as before */
  var total = WIRDS[currentDay] ? WIRDS[currentDay].length : 0;
  var allRead = total > 0 &&
    (readState[currentDay] || []).filter(Boolean).length === total;
  var readAll = document.getElementById("readAll");
  if (readAll)
    readAll.style.display =
      (readMode === "list" || allRead || wirdDeckIndex >= total - 1)
        ? "" : "none";
}
function applyAdhkarDeck(){
  adhkarDeckIndex = paintDeck("adhkarList", "adhkarDeckBar",
    "adhkarDeckCount", "adhkarDeckFill", "adhkarDeckPrev",
    "adhkarDeckNext", "adhkarModeCards", "adhkarModeList",
    "view-adhkar", adhkarDeckIndex, "الذكر", deckAnim.adhkar);
  deckAnim.adhkar = 0;
  var total = document.getElementById("adhkarList").children.length;
  var progress = (typeof adhkarDoneCount === "function")
    ? adhkarDoneCount(adhkarViewPeriod) : {done: 0, total: total};
  var readAll = document.getElementById("adhkarReadAll");
  if (readAll)
    readAll.style.display =
      (readMode === "list" || progress.done === progress.total ||
        adhkarDeckIndex >= total - 1) ? "" : "none";
}
function setReadMode(mode){
  if (readMode === mode) return;
  if (mode === "list") stopDeckAuto();
  readMode = mode;
  deviceState.readMode = mode;
  saveDeviceState();
  applyWirdDeck();
  applyAdhkarDeck();
  if (mode === "cards" && typeof currentView !== "undefined"){
    if (currentView === "day") ensureDeckVisible("grid");
    else if (currentView === "adhkar") ensureDeckVisible("adhkarList");
  }
}
/* The card is most of the screen (Ahmad, 2026-12-27): whenever
   a wird opens in card mode, a card is tapped, or the reader
   steps to another card, the page settles so the tools bar
   rests whole at the top and the whole
   card, count button under it, is in front of him, instead
   of starting halfway down under the title. A card already
   sitting there is left exactly where it is */
function ensureDeckVisible(listId){
  var list = document.getElementById(listId);
  if (!list || readMode !== "cards") return;
  var view = list.closest ? list.closest(".view") : null;
  if (view && view.hidden) return;
  var kind = listId === "grid" ? "wird" : "adhkar";
  var bar = document.getElementById(kind + "DeckBar");
  var head = view ? view.querySelector(
    kind === "wird" ? ".page-head" : ".adhkar-head") : null;
  var rect = list.getBoundingClientRect();
  /* The title with its tools stays whole above the card —
     never a clipped sliver at the top */
  var desired = head
    ? Math.round(rect.top - head.getBoundingClientRect().top) + 8
    : bar
      ? Math.round(rect.top - bar.getBoundingClientRect().top) + 10
      : 22;
  if (rect.top <= desired + 60 && rect.top >= -8) return;
  var reduce = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({
    top: Math.max(0, window.scrollY + rect.top - desired),
    behavior: reduce ? "auto" : "smooth"
  });
}
function wirdDeckGo(index, anim, keepAuto){
  clearTimeout(deckAdvanceTimers.wird);
  if (!keepAuto) stopDeckAuto();
  deckAnim.wird = anim || 0;
  wirdDeckIndex = index;
  applyWirdDeck();
  ensureDeckVisible("grid");
}
function adhkarDeckGo(index, anim, keepAuto){
  clearTimeout(deckAdvanceTimers.adhkar);
  if (!keepAuto) stopDeckAuto();
  deckAnim.adhkar = anim || 0;
  adhkarDeckIndex = index;
  applyAdhkarDeck();
  ensureDeckVisible("adhkarList");
}

/* Tap-to-count, daily wird: one tap on the card marks it read,
   «اكتمل» shows for a breath, then the next unread card slides
   in. Tapping an already-read card steps to the next unread
   one and never un-reads anything */
function completeWirdCard(i, delay){
  var key = currentDay;
  var duas = WIRDS[key];
  if (!duas || !readState[key] || readState[key][i]) return false;
  readState[key][i] = true;
  readStateDates[key] = readingDateKey(new Date());
  var card = document.getElementById("grid").children[i];
  if (card){
    card.classList.add("read", "deck-complete-flash");
    card.dataset.remaining = "0";
    paintDeckChip(card);
    var btn = card.querySelector(".btn-read");
    if (btn) btn.setAttribute("aria-pressed", "true");
    setTimeout(function(){ card.classList.remove("deck-complete-flash"); }, 520);
  }
  if (typeof recordWirdHistory === "function") recordWirdHistory(key);
  saveDeviceState();
  updateComplete();
  updateReadingBar();
  if (typeof renderDailyIstighfar === "function") renderDailyIstighfar();
  if (readState[key].every(Boolean))
    scheduleCompletion({kind: "wird", day: key, total: duas.length},
      Math.max(420, delay || 0));
  if (readMode !== "cards"){
    applyWirdDeck();
    if (readState[key].every(Boolean))
      document.getElementById("readAll")
        .scrollIntoView({behavior: "smooth", block: "center"});
    return true;
  }
  clearTimeout(deckAdvanceTimers.wird);
  deckAdvanceTimers.wird = setTimeout(function(){
    if (readMode !== "cards" || currentDay !== key ||
        wirdDeckIndex !== i) return;
    if (readState[key].every(Boolean)){
      stopDeckAuto();
      applyWirdDeck();
      document.getElementById("readAll")
        .scrollIntoView({behavior: "smooth", block: "center"});
      return;
    }
    var next = -1;
    for (var j = i + 1; j < duas.length; j++)
      if (!readState[key][j]){ next = j; break; }
    if (next === -1)
      for (var k = 0; k < i; k++)
        if (!readState[key][k]){ next = k; break; }
    if (next !== -1){
      wirdDeckGo(next, next > i ? 1 : -1, true);
      ensureDeckVisible("grid");
    } else applyWirdDeck();
  }, delay || 0);
  return true;
}

/* Tap-to-count, الورد اللطيف: each tap on the card counts one
   repeat down in the chip; at zero «اكتمل» flashes and the
   next unfinished dhikr arrives alone. The list's own button
   still resets a finished dhikr, exactly as before */
function countAdhkarCard(pos, delay, opts){
  opts = opts || {};
  var period = adhkarViewPeriod;
  var items = adhkarItems(period);
  var entry = items[pos];
  if (!entry) return false;
  var fresh = adhkarState(period);
  var current = Math.min(entry.item.repeat, fresh[entry.index] || 0);
  if (current >= entry.item.repeat && !opts.all){
    if (opts.fromButton){
      fresh[entry.index] = 0;
      saveAdhkarState(period, fresh);
      renderAdhkar();
      renderAdhkarEntry();
      return true;
    }
    var nextDone = -1;
    for (var j = pos + 1; j < items.length; j++)
      if ((fresh[items[j].index] || 0) < items[j].item.repeat){
        nextDone = j; break;
      }
    if (nextDone === -1)
      for (var k = 0; k < pos; k++)
        if ((fresh[items[k].index] || 0) < items[k].item.repeat){
          nextDone = k; break;
        }
    if (nextDone !== -1){
      adhkarDeckGo(nextDone, nextDone > pos ? 1 : -1, !!opts.auto);
      ensureDeckVisible("adhkarList");
    } else if (pos < items.length - 1){
      /* Rereading a finished wird: tapping steps through it
         again without erasing its completion */
      adhkarDeckGo(pos + 1, 1, !!opts.auto);
      ensureDeckVisible("adhkarList");
    } else {
      /* آخر بطاقة في إعادة قراءة ورد مكتمل: شاشة الإتمام
         نفسها، لا رسالة صغيرة (طلب احمد 2026-12-27) */
      stopDeckAuto();
      showCompletion({
        kind: "adhkar", period: period, total: items.length,
        repeats: items.reduce(function(sum, e){
          return sum + e.item.repeat;
        }, 0), reread: true
      });
    }
    return false;
  }
  fresh[entry.index] = opts.all ? entry.item.repeat : current + 1;
  saveAdhkarState(period, fresh);
  var completed = fresh[entry.index] >= entry.item.repeat;
  renderAdhkar();
  renderAdhkarEntry();
  var card = document.getElementById("adhkarList").children[pos];
  if (card && completed){
    card.classList.add("deck-complete-flash");
    setTimeout(function(){ card.classList.remove("deck-complete-flash"); }, 520);
  }
  if (opts.focus && card){
    try { card.focus({preventScroll: true}); } catch(e){ card.focus(); }
  }
  if (completed && adhkarDoneCount(period).done === items.length){
    scheduleCompletion({
      kind: "adhkar", period: period, total: items.length,
      repeats: items.reduce(function(sum, e){
        return sum + e.item.repeat;
      }, 0)
    }, Math.max(420, delay || 0));
  }
  if (!completed) return true;
  if (readMode !== "cards"){
    if (adhkarDoneCount(period).done === items.length)
      document.getElementById("adhkarReadAll")
        .scrollIntoView({behavior: "smooth", block: "center"});
    return true;
  }
  clearTimeout(deckAdvanceTimers.adhkar);
  deckAdvanceTimers.adhkar = setTimeout(function(){
    if (readMode !== "cards" || adhkarViewPeriod !== period ||
        adhkarDeckIndex !== pos) return;
    if (adhkarDoneCount(period).done === items.length){
      stopDeckAuto();
      applyAdhkarDeck();
      document.getElementById("adhkarReadAll")
        .scrollIntoView({behavior: "smooth", block: "center"});
      return;
    }
    var counts = adhkarState(period);
    var next = -1;
    for (var j = pos + 1; j < items.length; j++)
      if ((counts[items[j].index] || 0) < items[j].item.repeat){
        next = j; break;
      }
    if (next === -1)
      for (var k = 0; k < pos; k++)
        if ((counts[items[k].index] || 0) < items[k].item.repeat){
          next = k; break;
        }
    if (next !== -1){
      adhkarDeckGo(next, next > pos ? 1 : -1, true);
      ensureDeckVisible("adhkarList");
    } else applyAdhkarDeck();
  }, delay || 0);
  return true;
}

function deckTapCount(kind, opts){
  opts = opts || {};
  if (readMode !== "cards") return;
  if (!opts.auto) stopDeckAuto();
  /* Tapping a card that starts too low on the screen brings
     the whole card up in front of the reader as it counts */
  ensureDeckVisible(deckListId(kind));
  if (kind === "adhkar"){
    countAdhkarCard(adhkarDeckIndex, 420, opts);
    return;
  }
  var i = wirdDeckIndex;
  if (!(readState[currentDay] || [])[i]){
    completeWirdCard(i, 420);
    return;
  }
  var duas = WIRDS[currentDay] || [];
  var next = -1;
  for (var j = i + 1; j < duas.length; j++)
    if (!readState[currentDay][j]){ next = j; break; }
  if (next === -1)
    for (var k = 0; k < i; k++)
      if (!readState[currentDay][k]){ next = k; break; }
  if (next !== -1){
    wirdDeckGo(next, next > i ? 1 : -1, !!opts.auto);
    ensureDeckVisible("grid");
  } else if (i < duas.length - 1){
    /* Rereading a finished wird steps through it again
       without un-reading anything */
    wirdDeckGo(i + 1, 1, !!opts.auto);
    ensureDeckVisible("grid");
  } else {
    /* آخر بطاقة في إعادة قراءة ورد مكتمل: شاشة الإتمام
       نفسها، لا رسالة صغيرة (طلب احمد 2026-12-27) */
    stopDeckAuto();
    showCompletion({kind: "wird", day: currentDay,
      total: duas.length, reread: true});
  }
}

/* The bottom toolbar: تلقائي counts at reading pace, حجم الخط
   opens a small أ− / أ+ popover, المصدر names where this card
   comes from, حفظ bookmarks it on the device, and مشاركة
   shares this one card alone */
function deckSourceText(kind){
  if (kind === "wird")
    return "المصدر: استغفارات سيدي حسن البصري — ورد يوم " +
      DAY_NAMES[currentDay] + "، بوصية سيدي الشيخ عون القدومي";
  return "المصدر: الورد اللطيف للإمام الحداد — من كتاب الخلاصة (" +
    (adhkarViewPeriod === "morning" ? "صباحاً" : "مساءً") + ")";
}
function deckShareCurrent(kind){
  if (kind === "wird"){
    var dua = (WIRDS[currentDay] || [])[wirdDeckIndex];
    if (!dua) return;
    shareText("استغفار من ورد يوم " + DAY_NAMES[currentDay],
      dua + "\n\n— من استغفارات سيدي حسن البصري، ورد يوم " +
      DAY_NAMES[currentDay]);
    return;
  }
  var period = adhkarViewPeriod;
  var entry = adhkarItems(period)[adhkarDeckIndex];
  if (!entry) return;
  var item = entry.item;
  var lines = [];
  if (item.title) lines.push(item.title);
  lines.push(item[period] || item.text);
  if (item.repeat > 1)
    lines.push("تُقال " + item.repeat + " مرات");
  lines.push("— من الورد اللطيف للإمام الحداد، من كتاب الخلاصة (" +
    (period === "morning" ? "صباحاً" : "مساءً") + ")");
  shareText("من الورد اللطيف للإمام الحداد", lines.join("\n\n"));
}
function openDeckPop(kind, tool, btn){
  var bar = deckToolbar(kind);
  var pop = bar.querySelector("[data-deck-pop]");
  if (!pop.hidden && pop.getAttribute("data-open-tool") === tool){
    closeDeckPop(kind);
    return;
  }
  closeDeckPop(kind);
  pop.setAttribute("data-open-tool", tool);
  btn.setAttribute("aria-expanded", "true");
  if (tool === "source"){
    pop.textContent = deckSourceText(kind);
  } else {
    pop.innerHTML = '<div class="deck-font-ctl">' +
      '<button type="button" data-font-step="-1" aria-label="تصغير الخط">أ−</button>' +
      '<span class="deck-font-value" data-font-value></span>' +
      '<button type="button" data-font-step="1" aria-label="تكبير الخط">أ+</button>' +
      "</div>";
    var value = pop.querySelector("[data-font-value]");
    function paintValue(){
      var settings = document.getElementById("settingsFontValue");
      value.textContent = settings ? settings.textContent : "";
    }
    paintValue();
    pop.querySelectorAll("[data-font-step]").forEach(function(stepBtn){
      stepBtn.addEventListener("click", function(){
        var up = stepBtn.getAttribute("data-font-step") === "1";
        var target = document.getElementById(kind === "wird"
          ? (up ? "fontUp" : "fontDown")
          : (up ? "adhkarFontUp" : "adhkarFontDown"));
        if (target) target.click();
        paintValue();
      });
    });
  }
  pop.hidden = false;
}
document.querySelectorAll("[data-deck-tools]").forEach(function(bar){
  var kind = bar.getAttribute("data-deck-tools");
  bar.querySelectorAll("[data-deck-tool]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var tool = btn.getAttribute("data-deck-tool");
      if (tool === "auto"){
        if (deckAuto.kind === kind){
          stopDeckAuto();
          showToast("أُوقف التلقائي");
        } else {
          deckAuto.kind = kind;
          syncDeckToolbar("wird");
          syncDeckToolbar("adhkar");
          scheduleDeckAuto();
          showToast("بدأ التلقائي — يُحسب كل ذكر بعد وقت قراءته");
        }
      } else if (tool === "font" || tool === "source"){
        openDeckPop(kind, tool, btn);
      } else if (tool === "save"){
        var index = deckIndexOf(kind);
        var key = deckBookmarkKey(kind, index);
        var at = deckBookmarks[kind].indexOf(key);
        if (at === -1){
          deckBookmarks[kind].push(key);
          showToast(kind === "wird"
            ? "حُفظت هذه الفقرة على جهازك"
            : "حُفظ هذا الذكر على جهازك");
        } else {
          deckBookmarks[kind].splice(at, 1);
          showToast("أُلغي الحفظ");
        }
        deviceState.deckBookmarks = deckBookmarks;
        saveDeviceState();
        syncDeckBookmarks(kind);
        syncDeckToolbar(kind);
      } else if (tool === "share"){
        stopDeckAuto();
        deckShareCurrent(kind);
      }
    });
  });
});
document.addEventListener("click", function(e){
  if (e.target && e.target.closest &&
      e.target.closest("[data-deck-tools]")) return;
  /* The font popover drives the top bar's own أ+ / أ− buttons,
     whose synthetic click must not close the popover */
  if (e.target && ["fontUp", "fontDown", "adhkarFontUp",
      "adhkarFontDown"].indexOf(e.target.id) !== -1) return;
  closeDeckPop("wird");
  closeDeckPop("adhkar");
});
document.addEventListener("keydown", function(e){
  if (e.key === "Escape"){
    closeDeckPop("wird");
    closeDeckPop("adhkar");
  }
});

/* Dock the bottom toolbar only while its card is on screen:
   before the reader scrolls to the card it rests beneath it,
   never floating over the hadith or the player */
if ("IntersectionObserver" in window){
  ["wird", "adhkar"].forEach(function(kind){
    var list = document.getElementById(deckListId(kind));
    var bar = deckToolbar(kind);
    if (!list || !bar) return;
    new IntersectionObserver(function(entries){
      bar.classList.toggle("is-docked",
        entries[0].isIntersecting && readMode === "cards");
      /* Auto-counting only while the card is being watched */
      if (!entries[0].isIntersecting && deckAuto.kind === kind)
        stopDeckAuto();
    }, {rootMargin: "-76px 0px -190px 0px"}).observe(list);
  });
}

/* Vertical swipe on the card itself: drag up and the next card
   slides in from below, drag down and the previous returns
   from above, following the finger the whole way. A short
   still tap counts instead. The page-wide swipe-back leaves
   the deck alone (see its exclusions) */
function deckVerticalSwipe(listId, kind){
  var list = document.getElementById(listId);
  if (!list) return;
  var drag = null;
  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clearDrag(d){
    list.classList.remove("deck-dragging");
    if (d.card){
      d.card.style.transform = "";
      d.card.style.transition = "";
      d.card.style.opacity = "";
    }
    if (d.neighbor){
      d.neighbor.classList.remove("deck-peek", "deck-peek-next",
        "deck-peek-prev");
      d.neighbor.style.transform = "";
      d.neighbor.style.transition = "";
      d.neighbor.style.opacity = "";
    }
  }
  function setNeighbor(d, step){
    if (d.neighbor){
      d.neighbor.classList.remove("deck-peek", "deck-peek-next",
        "deck-peek-prev");
      d.neighbor.style.transform = "";
      d.neighbor.style.opacity = "";
    }
    d.step = step;
    d.neighbor = list.children[deckIndexOf(kind) + step] || null;
    if (d.neighbor)
      d.neighbor.classList.add("deck-peek",
        step > 0 ? "deck-peek-next" : "deck-peek-prev");
  }
  list.addEventListener("pointerdown", function(e){
    if (readMode !== "cards" || !e.isPrimary ||
        (e.pointerType === "mouse" && e.button !== 0)) return;
    if (e.target && e.target.closest &&
        e.target.closest("button,a,input,select,textarea")) return;
    var card = e.target && e.target.closest
      ? e.target.closest(".deck-current") : null;
    if (!card) return;
    /* النص الأطول من بطاقته يُمرَّر داخلها بإصبع
       القارئ، فلا سحب ولا عدّ يخطفانه منه */
    var duaEl = e.target.closest ? e.target.closest(".dua") : null;
    if (duaEl && duaEl.scrollHeight > duaEl.clientHeight + 4)
      return;
    drag = {
      id: e.pointerId, card: card, neighbor: null, step: 0,
      startX: e.clientX, startY: e.clientY, startT: Date.now(),
      dy: 0, dragging: false, height: card.offsetHeight
    };
    try { list.setPointerCapture(e.pointerId); } catch(err){}
  });
  list.addEventListener("pointermove", function(e){
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.startX;
    var dy = e.clientY - drag.startY;
    if (!drag.dragging){
      if (Math.abs(dy) < 9) return;
      if (Math.abs(dy) < Math.abs(dx) * 1.12){
        drag = null;
        return;
      }
      drag.dragging = true;
      stopDeckAuto();
      clearTimeout(deckAdvanceTimers[kind]);
      list.classList.add("deck-dragging");
      setNeighbor(drag, dy < 0 ? 1 : -1);
    }
    e.preventDefault();
    drag.dy = dy;
    if (Math.abs(dy) > 18 && (dy < 0 ? 1 : -1) !== drag.step)
      setNeighbor(drag, dy < 0 ? 1 : -1);
    var shown = drag.neighbor ? dy : dy * 0.28;
    drag.card.style.transition = "none";
    drag.card.style.transform = "translateY(" + shown + "px)";
    if (drag.neighbor){
      drag.neighbor.style.transition = "none";
      drag.neighbor.style.transform = "translateY(" + dy + "px)";
      drag.neighbor.style.opacity =
        String(Math.min(1, 0.55 + Math.abs(dy) / 220));
    }
  });
  function endDrag(e, cancelled){
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    var dx = e.clientX - d.startX;
    var dy = e.clientY - d.startY;
    if (!d.dragging){
      if (!cancelled && Math.abs(dx) < 10 && Math.abs(dy) < 10 &&
          Date.now() - d.startT < 700){
        suppressClickUntil = Date.now() + 450;
        var rect = d.card.getBoundingClientRect();
        var pulse = document.createElement("span");
        pulse.className = "deck-tap-pulse";
        pulse.style.left = (e.clientX - rect.left) + "px";
        pulse.style.top = (e.clientY - rect.top) + "px";
        d.card.appendChild(pulse);
        setTimeout(function(){ pulse.remove(); }, 500);
        if (navigator.vibrate){
          try { navigator.vibrate(8); } catch(err){}
        }
        deckTapCount(kind, {});
      }
      return;
    }
    suppressClickUntil = Date.now() + 450;
    var velocity = dy / Math.max(1, Date.now() - d.startT);
    var shouldGo = !cancelled && !!d.neighbor &&
      (Math.abs(dy) > 56 ||
        (Math.abs(dy) > 28 && Math.abs(velocity) > 0.45));
    var targetY = shouldGo ? -d.step * (d.height + 14) : 0;
    var duration = reduceMotion ? 0 : 240;
    d.card.style.transition = "transform " + duration + "ms ease";
    d.card.style.transform = "translateY(" + targetY + "px)";
    if (d.neighbor){
      d.neighbor.style.transition =
        "transform " + duration + "ms ease, opacity " + duration + "ms ease";
      d.neighbor.style.transform = "translateY(" + targetY + "px)";
      d.neighbor.style.opacity = shouldGo ? "1" : "0.55";
    }
    setTimeout(function(){
      var step = d.step;
      clearDrag(d);
      if (shouldGo){
        if (kind === "wird") wirdDeckGo(wirdDeckIndex + step, 0);
        else adhkarDeckGo(adhkarDeckIndex + step, 0);
      }
    }, duration);
  }
  list.addEventListener("pointerup", function(e){ endDrag(e, false); });
  list.addEventListener("pointercancel", function(e){ endDrag(e, true); });
  list.addEventListener("keydown", function(e){
    if (readMode !== "cards") return;
    if (e.target && e.target.closest &&
        e.target.closest("button,a,input,select,textarea")) return;
    if (!e.target.classList ||
        !e.target.classList.contains("deck-current")) return;
    var total = list.children.length;
    var index = deckIndexOf(kind);
    if (e.key === "ArrowDown" || e.key === "PageDown"){
      e.preventDefault();
      if (index < total - 1){
        if (kind === "wird") wirdDeckGo(index + 1, 1);
        else adhkarDeckGo(index + 1, 1);
      }
    } else if (e.key === "ArrowUp" || e.key === "PageUp"){
      e.preventDefault();
      if (index > 0){
        if (kind === "wird") wirdDeckGo(index - 1, -1);
        else adhkarDeckGo(index - 1, -1);
      }
    } else if (e.key === "Enter" || e.key === " "){
      e.preventDefault();
      deckTapCount(kind, {focus: true});
    }
  });
}
document.getElementById("wirdModeCards")
  .addEventListener("click", function(){ setReadMode("cards"); });
document.getElementById("wirdModeList")
  .addEventListener("click", function(){ setReadMode("list"); });
document.getElementById("adhkarModeCards")
  .addEventListener("click", function(){ setReadMode("cards"); });
document.getElementById("adhkarModeList")
  .addEventListener("click", function(){ setReadMode("list"); });
document.getElementById("wirdDeckPrev")
  .addEventListener("click", function(){
    wirdDeckGo(wirdDeckIndex - 1, -1);
  });
document.getElementById("wirdDeckNext")
  .addEventListener("click", function(){
    wirdDeckGo(wirdDeckIndex + 1, 1);
  });
document.getElementById("adhkarDeckPrev")
  .addEventListener("click", function(){
    adhkarDeckGo(adhkarDeckIndex - 1, -1);
  });
document.getElementById("adhkarDeckNext")
  .addEventListener("click", function(){
    adhkarDeckGo(adhkarDeckIndex + 1, 1);
  });
/* Tapping the count («10 / 10») returns to the first card in one
   tap instead of stepping back card by card; on the first card
   the same tap jumps to the last. Reading marks never change */
document.getElementById("wirdDeckCount")
  .addEventListener("click", function(){
    var total = document.getElementById("grid").children.length;
    if (total <= 1) return;
    if (wirdDeckIndex <= 0) wirdDeckGo(total - 1, 1);
    else wirdDeckGo(0, -1);
  });
document.getElementById("adhkarDeckCount")
  .addEventListener("click", function(){
    var total = document.getElementById("adhkarList").children.length;
    if (total <= 1) return;
    if (adhkarDeckIndex <= 0) adhkarDeckGo(total - 1, 1);
    else adhkarDeckGo(0, -1);
  });
/* The big round count button counts exactly like tapping the
   card itself — same completion, same move to the next card —
   and its side circles step back and forth without un-reading */
["wird", "adhkar"].forEach(function(kind){
  var btn = document.getElementById(kind + "CountBtn");
  btn.addEventListener("click", function(){
    btn.classList.remove("dcb-pulse");
    void btn.offsetWidth;
    btn.classList.add("dcb-pulse");
    if (navigator.vibrate){
      try { navigator.vibrate(8); } catch(err){}
    }
    deckTapCount(kind, {});
  });
  document.getElementById(kind + "CountPrev")
    .addEventListener("click", function(){
      if (kind === "wird") wirdDeckGo(wirdDeckIndex - 1, -1);
      else adhkarDeckGo(adhkarDeckIndex - 1, -1);
    });
  document.getElementById(kind + "CountNext")
    .addEventListener("click", function(){
      if (kind === "wird") wirdDeckGo(wirdDeckIndex + 1, 1);
      else adhkarDeckGo(adhkarDeckIndex + 1, 1);
    });
});
deckVerticalSwipe("grid", "wird");
deckVerticalSwipe("adhkarList", "adhkar");
/* A returning visitor who chose the full list sees that choice on
   both bars from the first paint of either wird */
if (readMode === "list"){
  ["wird", "adhkar"].forEach(function(prefix){
    document.getElementById(prefix + "DeckBar").classList.add("list-mode");
    document.getElementById(prefix + "ModeCards")
      .setAttribute("aria-pressed", "false");
    document.getElementById(prefix + "ModeList")
      .setAttribute("aria-pressed", "true");
  });
}

/* Light / dark theme: default light, with the choice saved on the
   device (the head script applies it before first paint). The
   floating menu's switch and the settings segmented control stay
   in sync */
var themeToggle = document.getElementById("themeToggle");
function syncThemeUI(){
  /* CSS shows the gold sun in dark mode, the green moon in light mode */
  var dark = document.documentElement.getAttribute("data-theme") === "dark";
  themeToggle.setAttribute("aria-checked", dark ? "true" : "false");
  themeToggle.setAttribute("aria-label", dark ? "التبديل إلى الوضع الفاتح" : "التبديل إلى الوضع الداكن");
  themeToggle.setAttribute("title", dark ? "الوضع الفاتح" : "الوضع الداكن");
  var themeLabel = document.getElementById("themeToggleLabel");
  if (themeLabel) themeLabel.textContent = dark ? "الوضع الفاتح" : "الوضع الداكن";
  var color = document.documentElement.getAttribute("data-color");
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content",
    dark ? "#0e1913" :
    color === "night" ? "#0e3a5f" :
    color === "sand" ? "#6e4215" : "#ffffff");
  /* The colour picker: داكن shows pressed while dark is on,
     otherwise the chosen colour does */
  document.querySelectorAll("[data-color-option]").forEach(function(btn){
    var value = btn.getAttribute("data-color-option");
    var pressed = dark ? value === "dark" :
      value === (color || "green");
    btn.setAttribute("aria-pressed", pressed ? "true" : "false");
  });
  var lightBtn = document.getElementById("themeLightBtn");
  var darkBtn = document.getElementById("themeDarkBtn");
  if (lightBtn) lightBtn.setAttribute("aria-pressed", dark ? "false" : "true");
  if (darkBtn) darkBtn.setAttribute("aria-pressed", dark ? "true" : "false");
}
function setTheme(dark){
  if (dark) document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
  deviceState.theme = dark ? "dark" : "light";
  saveDeviceState();
  syncThemeUI();
}
/* Colour beside dark: picking a colour leaves dark and applies
   it; picking داكن turns dark on and keeps the colour underneath,
   so the gear switch brings the colour back */
function setColor(value){
  if (value === "dark"){
    setTheme(true);
    return;
  }
  if (value === "night" || value === "sand")
    document.documentElement.setAttribute("data-color", value);
  else
    document.documentElement.removeAttribute("data-color");
  deviceState.color = value;
  deviceState.theme = "light";
  document.documentElement.removeAttribute("data-theme");
  saveDeviceState();
  syncThemeUI();
}
document.querySelectorAll("[data-color-option]").forEach(function(btn){
  btn.addEventListener("click", function(){
    setColor(btn.getAttribute("data-color-option"));
  });
});

/* Sharing, fixed properly (Ahmad: «لا زبط ما تطنش», then «زر
   المشاركة لسا في مشاكل» — no copy button as a workaround). What
   actually breaks on his Android, inside the app's own browser:
   the phone's share sheet is refused (navigator.share exists but
   rejects, sometimes synchronously), and WhatsApp/Telegram links
   loaded inside the page frame are blocked by those sites. So on
   Android the button opens our own share sheet directly — every
   option a real sending route with the text ready-made, the https
   ones opening outside the frame (target="_blank" in the markup)
   so WhatsApp/Telegram themselves receive it. Elsewhere the
   phone's sheet is tried first and any refusal falls back to ours;
   only a slow AbortError counts as the visitor cancelling, a fast
   one is the device refusing. Copy lives on each wird card
   alone («نسخ» for a single paragraph), not in this sheet */
var PAGE_URL = "https://muse.ai/s/stgfrt-sydy-hsn-lbsry-zy6xsq95xpoxyd/MtWn0geTL1YdWtjFbPWr_jvOCstEw5ITaO5JmTMd1uw";
var shareSheetOpen = false;
var shareSheetHistory = false;
var sharePayload = null; /* what «أخرى» hands to the phone */
function closeShareSheetUI(){
  document.getElementById("shareSheet").hidden = true;
  document.body.classList.remove("sheet-open");
  shareSheetOpen = false;
}
function closeShareSheet(){
  if (!shareSheetOpen) return;
  if (shareSheetHistory && history.state && history.state.shareSheet){
    shareSheetHistory = false;
    history.back(); /* popstate closes the sheet UI */
  } else {
    closeShareSheetUI();
  }
}
function openShareSheet(title, text, url){
  var full = url ? text + "\n" + url : text;
  var longText = full.length > 1200;
  var enc = encodeURIComponent;
  var ua = navigator.userAgent || "";
  sharePayload = {title: title, text: text, url: url || "", full: full};
  var hint = document.getElementById("shareHint");
  hint.hidden = !longText;
  if (longText){
    hint.textContent = "النص طويل، فنسخناه كاملاً على جهازك حتى لا ينقص أو يتشوّه. اختر التطبيق ثم الصق النص قبل الإرسال، فيصل كاملاً برسالة واحدة.";
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(full).catch(function(){});
    try {
      var copyBox = document.createElement("textarea");
      copyBox.value = full; copyBox.style.position = "fixed";
      copyBox.style.opacity = "0"; document.body.appendChild(copyBox);
      copyBox.select(); document.execCommand("copy"); copyBox.remove();
    } catch(e){}
  }
  /* Short heading in the sheet («ورد يوم الثلاثاء»); the full title
     still travels as the mail subject */
  document.getElementById("shareSheetTitle").textContent =
    title.split(" — ")[0];
  document.getElementById("sharePreview").textContent = full;
  /* WhatsApp's own share endpoint (wa.me needs a phone number) */
  document.getElementById("shareWhatsApp").href =
    "https://api.whatsapp.com/send?text=" + enc(longText
      ? title + "\n" + (url || "") +
        "\n\nالنص الكامل منسوخ على جهازك — الصقه هنا قبل الإرسال."
      : full);
  /* Telegram through the app itself, never t.me: the share page
     died inside the app's browser with ERR_CONNECTION_CLOSED on
     Ahmad's phone («وعند الضغط على تيليغرام» — the error page).
     tg://msg hands the full ready text to the Telegram app's own
     chat picker, the same way sms: and mailto: hand over theirs */
  document.getElementById("shareTelegram").href =
    "tg://msg?text=" + enc(longText
      ? title + "\n" + (url || "") +
        "\n\nالنص الكامل منسوخ على جهازك — الصقه هنا قبل الإرسال."
      : full);
  /* iOS wants sms:&body=, Android sms:?body= */
  document.getElementById("shareSms").href =
    (/iPhone|iPad|iPod/i.test(ua) ? "sms:&body=" : "sms:?body=") +
    enc(longText ? title + "\n" + (url || "") : full);
  document.getElementById("shareMail").href =
    "mailto:?subject=" + enc(title) + "&body=" + enc(full);
  /* The extra apps behind «تطبيقات أخرى»: https routes only.
     Facebook takes the link with the text as its quote; X and
     Threads have short post limits, so they carry the title and
     the link (the page link when the wird itself has none) */
  document.getElementById("shareFacebook").href =
    "https://www.facebook.com/sharer/sharer.php?u=" +
    enc(url || PAGE_URL) + "&quote=" + enc(text);
  document.getElementById("shareX").href =
    "https://twitter.com/intent/tweet?text=" + enc(title) +
    "&url=" + enc(url || PAGE_URL);
  document.getElementById("shareThreads").href =
    "https://www.threads.net/intent/post?text=" +
    enc(title + "\n" + (url || PAGE_URL));
  /* Every opening starts folded: «تطبيقات أخرى» visible, the
     extra apps behind it hidden until it is tapped */
  document.querySelectorAll(".share-extra").forEach(function(row){
    row.hidden = true;
  });
  document.getElementById("shareOther").hidden = false;
  /* «أخرى» is a button, never a link, and never an Android intent
     address: as a top-level link, and again inside a hidden frame,
     the app's browser showed Ahmad the raw intent text instead of
     an app list («مشكلتي لما اضغط على تطبيقات اخرى بيعطي اللي في
     الصورة»). Tapping it asks the phone for its own app list (see
     the handler below); a refusal unfolds the extra apps above —
     no page of raw address, ever */
  document.getElementById("shareSheet").hidden = false;
  document.body.classList.add("sheet-open");
  shareSheetOpen = true;
  try {
    history.pushState({view: currentView, day: currentDay, shareSheet: true}, "");
    shareSheetHistory = true;
  } catch(e){ shareSheetHistory = false; }
  try {
    document.getElementById("shareSheetClose")
      .focus({preventScroll: true});
  } catch(e){}
}
function shareText(title, text, url){
  /* النص الطويل لا يمرّ بمشاركة الهاتف الأصلية: التطبيق
     المستقبِل (واتساب عند احمد) يقصّه رغم نجاح المشاركة
     ظاهرياً، فلا يمكن كشف النقص. قائمتنا تنسخه كاملاً
     ويُلصق برسالة واحدة بلا قصّ ولا � */
  var fullLength = (text || "").length + (url ? url.length + 2 : 0);
  if (fullLength > 1200 || !navigator.share){
    openShareSheet(title, text, url);
    return;
  }
  var fullText = url ? text + "\n\n" + url : text;
  var data = fullText.length > 1200
    ? {text: fullText}
    : {title: title, text: text};
  if (url && fullText.length <= 1200) data.url = url;
  var canNative = false;
  try {
    canNative = !navigator.canShare || navigator.canShare(data);
  } catch(e){ canNative = false; }
  if (!canNative){
    openShareSheet(title, text, url);
    return;
  }
  var started = Date.now();
  try {
    var attempt = navigator.share(data);
    if (attempt && attempt.catch) attempt.catch(function(err){
      /* A cancel takes a human moment; an instant AbortError is
         the device refusing, so the app routes open instead */
      if (err && err.name === "AbortError" &&
          Date.now() - started > 1000) return;
      openShareSheet(title, text, url);
    });
  } catch(e){
    openShareSheet(title, text, url); /* refused synchronously */
  }
}
document.getElementById("shareSheetClose")
  .addEventListener("click", closeShareSheet);
document.getElementById("shareSheetBackdrop")
  .addEventListener("click", closeShareSheet);
document.addEventListener("keydown", function(e){
  if (e.key === "Escape" && shareSheetOpen) closeShareSheet();
});
/* Choosing an app closes the sheet and drops its history step, so
   coming back from WhatsApp/Telegram lands on the page itself.
   «أخرى» is the exception: it stays until the phone answers */
function finishShareChoice(){
  closeShareSheetUI();
  if (shareSheetHistory){
    shareSheetHistory = false;
    try {
      history.replaceState({view: currentView, day: currentDay}, "");
    } catch(e){}
  }
}
document.querySelectorAll(".share-option").forEach(function(option){
  if (option.id === "shareOther") return;
  option.addEventListener("click", finishShareChoice);
});
/* «أخرى» (Ahmad: «بدي يستخدم مشاركة على تطبيقات اخرى»):
   the last row of the list. First the phone's own app list is
   asked for from the tap itself, with each payload shape in turn
   — title/text/link, then one text with the link inside, then
   title with the full text — because some browsers refuse one
   combination and accept another. No Android intent address is
   ever tried, in any frame: the app's browser does not hand it to
   the system chooser, it shows Ahmad the raw intent text as a
   page («مشكلتي لما اضغط على تطبيقات اخرى بيعطي اللي في
   الصورة»). A slow AbortError is the visitor closing the phone's
   list themselves, so nothing else fires then. If the phone's
   list is refused outright, the extra named apps unfold in this
   same list — Facebook, X, Threads — each a real https route
   carrying the ready text, and «تطبيقات أخرى» itself steps aside
   for them */
document.getElementById("shareOther").addEventListener("click", function(){
  var hint = document.getElementById("shareHint");
  if (!sharePayload){
    hint.hidden = false;
    return;
  }
  hint.hidden = true;
  var payload = sharePayload;
  var settled = false;
  function opened(){
    if (settled) return;
    settled = true;
    finishShareChoice();
  }
  function refused(){
    if (settled) return;
    settled = true;
    /* The phone's list is refused here: unfold the extra apps in
       this list instead of navigating anywhere */
    document.querySelectorAll(".share-extra").forEach(function(row){
      row.hidden = false;
    });
    document.getElementById("shareOther").hidden = true;
    var first = document.querySelector(".share-extra");
    if (first) first.scrollIntoView({block: "nearest"});
  }
  var variants = [];
  var first = {title: payload.title, text: payload.text};
  if (payload.url) first.url = payload.url;
  variants.push(first);
  variants.push({text: payload.full});
  variants.push({title: payload.title, text: payload.full});
  function tryVariant(i){
    if (settled) return;
    if (!navigator.share || i >= variants.length){
      refused();
      return;
    }
    var started = Date.now();
    try {
      var attempt = navigator.share(variants[i]);
      if (attempt && attempt.then) attempt.then(opened, function(err){
        if (err && err.name === "AbortError" &&
            Date.now() - started > 1000){
          settled = true; /* the visitor closed the phone's list */
          return;
        }
        tryVariant(i + 1);
      });
      else opened();
    } catch(e){
      tryVariant(i + 1); /* refused synchronously: next shape */
    }
  }
  tryVariant(0);
});

document.getElementById("shareCopy").addEventListener("click", function(){
  if (!sharePayload) return;
  var text = sharePayload.full;
  function done(){
    finishShareChoice();
    if (typeof showToast === "function") showToast("نُسخ النص — الصقه أين تشاء");
  }
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done, function(){ fallback(); });
  } else fallback();
  function fallback(){
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch(e){}
    ta.remove(); done();
  }
});
/* النص الطويل في بطاقة بطاقة: خط أصغر على قدر طوله،
   وما زاد يمرَّر داخل البطاقة نفسها فلا يخرج حرف
   ولا تنتقل البطاقة أثناء القراءة */
function fitDeckText(){
  document.querySelectorAll(
    ".deck-on .deck-current .dua").forEach(function(dua){
    var len = (dua.textContent || "").trim().length;
    dua.style.fontSize = len > 460 ? "1rem"
      : len > 340 ? "1.08rem"
      : len > 240 ? "1.16rem" : "";
    dua.style.lineHeight = len > 240 ? "1.95" : "";
  });
}
["grid", "adhkarList"].forEach(function(id){
  var el = document.getElementById(id);
  if (el && window.MutationObserver)
    new MutationObserver(fitDeckText).observe(el,
      {childList: true, subtree: true,
       attributes: true, attributeFilter: ["class"]});
});
window.addEventListener("resize", fitDeckText);

/* Share the page itself: its public link with a short invitation,
   ready to send to anyone */
function sharePage(){
  /* One suitable message, link included once: the share sheet gets
     the words and the link separately, so apps do not duplicate it */
  var text = "🌿 استغفارات سيدي حسن البصري\n" +
    "ورد الاستغفار اليومي لأيام الأسبوع، بوصية الشيخ عون القدومي.\n" +
    "شاركها مع من تحب، فالدالُّ على الخير كفاعله، وتقبّل الله منكم.";
  shareText("استغفارات سيدي حسن البصري", text, SITE_URL);
}
document.getElementById("sharePageBtn").addEventListener("click", sharePage);
/* بطاقة المشاركة بالإعدادات: QR ثابت لرابط الموقع الثابت
   (بياناته مضمّنة، بلا مكتبة)، ونسخ الرابط، وزر مشاركة
   واحد يفتح قائمة الهاتف — بلا أزرار تطبيقات محددة */
var SITE_URL = "https://aladamcom.github.io/istighfar/";
var SITE_QR = [
"11111110010010101001101111111",
"10000010011001011000001000001",
"10111010101110010000001011101",
"10111010110111010101001011101",
"10111010101001001011101011101",
"10000010111001110110001000001",
"11111110101010101010101111111",
"00000000100000101010100000000",
"10111110011010010110101111100",
"00110001000001001111111110001",
"00010110010011110100110010000",
"01111100001101010010000111010",
"11001011011000100101000001100",
"10111001110000001111111110001",
"00011111001100011010101111100",
"01001100101110101001100010010",
"10101011010100010100000001100",
"10110000000111101111111110101",
"10010111000101111100010010100",
"10010001000111010001101100010",
"10011010111010100111111110111",
"00000000101000001110100011111",
"11111110011100010101101011100",
"10000010101100111000100010011",
"10111010110010011100111110100",
"10111010111001101111000001111",
"10111010100100011011111111110",
"10000010000111000000101111010",
"11111110100111111101001010100"
];
function drawSiteQr(ctx, x, y, size){
  var n = SITE_QR.length, quiet = 2, cell = size / (n + quiet * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = "#0b3d2c";
  for (var r = 0; r < n; r++)
    for (var c = 0; c < n; c++)
      if (SITE_QR[r].charAt(c) === "1")
        ctx.fillRect(x + (c + quiet) * cell, y + (r + quiet) * cell,
          Math.ceil(cell), Math.ceil(cell));
}
(function(){
  var canvas = document.getElementById("shareQrCanvas");
  if (canvas) drawSiteQr(canvas.getContext("2d"), 0, 0, canvas.width);
  var copyBtn = document.getElementById("shareCopyLinkBtn");
  if (copyBtn) copyBtn.addEventListener("click", function(){
    var done = function(){
      copyBtn.textContent = "نُسخ ✓";
      setTimeout(function(){ copyBtn.textContent = "انسخ الرابط"; }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(SITE_URL).then(done, done);
    else done();
  });
})();

themeToggle.addEventListener("click", function(){
  setTheme(document.documentElement.getAttribute("data-theme") !== "dark");
});
/* The light/dark choice lives in the floating menu switch alone;
   the old settings buttons are gone, so nothing here may assume
   they exist — a missing button must never stop the rest of the
   page (location, statistics, verse) from running */
if (deviceState.color === "night" || deviceState.color === "sand")
  document.documentElement.setAttribute("data-color", deviceState.color);
if (deviceState.theme === "dark")
  document.documentElement.setAttribute("data-theme", "dark");
else if (!deviceState.theme && !deviceState.color &&
         window.matchMedia &&
         window.matchMedia("(prefers-color-scheme: dark)").matches)
  document.documentElement.setAttribute("data-theme", "dark");
syncThemeUI();

/* Floating gear menu (low on the left): rises with the dark-mode switch, home
   customization, the settings page and the important links. It gets its own history step, so the
   phone's back button (and anywhere-swipe) closes it first, staying
   on the same page — like the sheets. Tapping outside or Escape
   closes it too; the dark switch keeps it open so the change shows */
var fabOpen = false;
var fabHistory = false;
/* The gear itself never moves: no shrinking on scroll, no growing on
   touch, no idle tuck-away — it stays one fixed 40px button beside
   the player's button, and only its menu opens and closes */
function closeFabUI(){
  document.getElementById("fabMenu").hidden = true;
  document.getElementById("fabWrap").classList.remove("open");
  document.getElementById("fabBtn").setAttribute("aria-expanded", "false");
  fabOpen = false;
}
function closeFab(){
  if (!fabOpen) return;
  if (fabHistory && history.state && history.state.fab){
    fabHistory = false;
    history.back(); /* popstate closes the menu UI */
  } else {
    closeFabUI();
  }
}
function openFab(){
  document.getElementById("fabMenu").hidden = false;
  document.getElementById("fabWrap").classList.add("open");
  document.getElementById("fabBtn").setAttribute("aria-expanded", "true");
  fabOpen = true;
  try {
    history.pushState({view: currentView, day: currentDay, fab: true}, "");
    fabHistory = true;
  } catch(e){ fabHistory = false; }
}
document.getElementById("fabBtn").addEventListener("click", function(){
  if (fabOpen) closeFab(); else openFab();
});
document.getElementById("fabSettings").addEventListener("click", function(){
  closeFabUI();
  fabHistory = false;
  openSection("settings");
});
/* «إحصائيتي» also lives in the main options, not only under
   «سبّح واستغفر» on the home screen */
document.getElementById("fabStats").addEventListener("click", function(){
  closeFabUI();
  fabHistory = false;
  openProfileStats();
});
document.querySelectorAll("#fabMenu a").forEach(function(link){
  link.addEventListener("click", function(){
    closeFabUI();
    fabHistory = false;
  });
});
document.addEventListener("click", function(e){
  if (!fabOpen) return;
  if (e.target && e.target.closest && e.target.closest("#fabWrap")) return;
  closeFab();
});
document.addEventListener("keydown", function(e){
  if (e.key === "Escape" && fabOpen){
    closeFab();
    document.getElementById("fabBtn").focus();
  }
});

function renderDay(key){
  currentDay = key;
  var duas = WIRDS[key];
  if (!readState[key]) readState[key] = freshReading(duas.length);
  document.getElementById("dayTitle").textContent = "ورد يوم " + DAY_NAMES[key];
  var dayShape = document.getElementById("dayTitleShape");
  if (dayShape) dayShape.setAttribute("data-day", key);
  var todayBadge = document.getElementById("dayTodayBadge");
  if (todayBadge) todayBadge.hidden =
    key !== ["sunday","monday","tuesday","wednesday","thursday",
      "friday","saturday"][new Date().getDay()];
  document.getElementById("view-day").setAttribute("aria-label", "ورد يوم " + DAY_NAMES[key]);
  document.getElementById("grid").setAttribute("aria-label", "استغفارات ورد يوم " + DAY_NAMES[key]);
  var grid = document.getElementById("grid");
  grid.innerHTML = "";
  duas.forEach(function(dua, i){
    var card = document.createElement("article");
    card.className = "card" + (readState[key][i] ? " read" : "");
    card.dataset.repeat = "1";
    card.dataset.remaining = readState[key][i] ? "0" : "1";
    var chip = document.createElement("span");
    chip.className = "deck-repeat-chip";
    chip.setAttribute("aria-live", "polite");
    var head = document.createElement("div");
    head.className = "card-head";
    head.innerHTML = '<span class="diamond" aria-hidden="true"><svg aria-hidden="true"><use href="#icon-tasbih"/></svg></span><span class="done-mark">تمّت قراءته ✓</span>';
    var p = document.createElement("p");
    p.className = "dua";
    p.textContent = dua;
    var foot = document.createElement("div");
    foot.className = "card-foot";
    var readBtn = document.createElement("button");
    readBtn.type = "button";
    readBtn.className = "btn-read";
    readBtn.setAttribute("aria-pressed", readState[key][i] ? "true" : "false");
    readBtn.innerHTML = '<span class="read-ring" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6.5 9.5 17 4.5 12"/></svg></span><span class="btn-read-label">قرأته</span>';
    readBtn.addEventListener("click", function(){
      if (!readState[key][i]){
        /* Same completion as tapping the card itself: «اكتمل»
           flashes, then the next unread paragraph arrives */
        completeWirdCard(i, 420);
        return;
      }
      readState[key][i] = false;
      readStateDates[key] = readingDateKey(new Date());
      card.classList.remove("read");
      card.dataset.remaining = "1";
      paintDeckChip(card);
      readBtn.setAttribute("aria-pressed", "false");
      if (typeof recordWirdHistory === "function") recordWirdHistory(key);
      saveDeviceState();
      updateComplete();
      updateReadingBar();
      applyWirdDeck();
    });
    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn-copy";
    copyBtn.setAttribute("aria-label", "نسخ هذا الاستغفار وحده");
    copyBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/></svg><span class="btn-copy-label">نسخ</span>';
    copyBtn.addEventListener("click", function(){
      copyDuaText(dua, copyBtn);
    });
    foot.appendChild(readBtn);
    foot.appendChild(copyBtn);
    card.appendChild(chip);
    card.appendChild(head);
    card.appendChild(p);
    card.appendChild(foot);
    grid.appendChild(card);
  });
  /* Opening a day lands on its first unread card, so a wird left
     midway resumes where it stopped; a finished wird rests on its
     last card beside «أتممته» */
  wirdDeckIndex = duas.length - 1;
  for (var r = 0; r < duas.length; r++)
    if (!readState[key][r]){ wirdDeckIndex = r; break; }
  updateComplete();
  updateReadingBar();
  applyWirdDeck();
}
document.getElementById("readingResume").addEventListener("click", function(){
  var cards = document.querySelectorAll("#grid .card");
  for (var i = 0; i < cards.length; i++){
    if (!(readState[currentDay] || [])[i]){
      if (readMode === "cards"){
        wirdDeckGo(i, 1);
        ensureDeckVisible("grid");
      } else {
        cards[i].scrollIntoView({behavior: "smooth", block: "center"});
      }
      break;
    }
  }
});
/* «قرأته كله»: one gentle tap at the end of the wird marks every
   card read in place — no re-render, so the player and the scroll
   position are left exactly as they are */
document.getElementById("readAllBtn").addEventListener("click", function(){
  var key = currentDay;
  if (!readState[key] || readState[key].every(Boolean)) return;
  readState[key] = readState[key].map(function(){ return true; });
  readStateDates[key] = readingDateKey(new Date());
  document.querySelectorAll("#grid .card").forEach(function(card){
    card.classList.add("read");
    card.dataset.remaining = "0";
    paintDeckChip(card);
    var btn = card.querySelector(".btn-read");
    if (btn) btn.setAttribute("aria-pressed", "true");
  });
  if (typeof recordWirdHistory === "function") recordWirdHistory(key);
  saveDeviceState();
  updateComplete();
  updateReadingBar();
  if (typeof renderDailyIstighfar === "function") renderDailyIstighfar();
  applyWirdDeck();
  document.getElementById("readAll")
    .scrollIntoView({behavior: "smooth", block: "center"});
  scheduleCompletion({kind: "wird", day: key,
    total: WIRDS[key].length}, 420);
});

/* نصوص الورد للمشاركة حرفياً كما سلّمها احمد في
   wird-texts/{saturday..friday}.txt، برابط الموقع بآخرها،
   مضمّنة كما هي دون تغيير حرف */
function wirdText(dayKey){
  return WIRD_SHARE_TEXTS[dayKey || currentDay] || "";
}
/* زر مشاركة واحد مباشر: صورة الورد الحالي بهوية الصفحة
   وQR والرابط، ومعها نص الورد حرفياً إن دعم الجهاز
   مشاركة ملف ونص معاً، وإلا الصورة وحدها. بلا قائمة
   وبلا نسخ/لصق وبلا أزرار تطبيقات */
document.getElementById("shareWird")
  .addEventListener("click", function(){ shareWirdImageFile(this); });
document.getElementById("shareWirdTop")
  .addEventListener("click", function(){ shareWirdImageFile(this); });

/* مشاركة الورد صورة (أعيد تصميمها بطلب احمد: «الصورة مش
   مناسبة بدها اعادة تصميم وبنفس الخط ويكون الرابط برضو
   qr والترويسة للصفحة»): ترويسة الصفحة بأيقونة المجموعة،
   خط Cairo نفسه، فقرات حرفياً، ورابط + QR أسفلها */
function wrapCanvasText(ctx, text, maxWidth){
  var words = String(text).split(/\s+/).filter(Boolean);
  var lines = [], line = "";
  words.forEach(function(word){
    var test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line){
      lines.push(line); line = word;
    } else line = test;
  });
  if (line) lines.push(line);
  return lines;
}
function roundRectPath(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function buildWirdImageBlob(){
  var day = currentDay;
  var paras = (WIRDS[day] || []).slice(0, 3);
  var iconImg = document.querySelector(".hero-icon img");
  var fontsReady = (document.fonts && document.fonts.load)
    ? Promise.all([
        document.fonts.load("800 60px Cairo"),
        document.fonts.load("700 44px Cairo"),
        document.fonts.load("600 40px Cairo")
      ]).catch(function(){})
    : Promise.resolve();
  var iconReady = new Promise(function(resolve){
    if (!iconImg || !iconImg.src){ resolve(null); return; }
    var img = new Image();
    img.onload = function(){ resolve(img); };
    img.onerror = function(){ resolve(null); };
    img.src = iconImg.src;
  });
  return Promise.all([fontsReady, iconReady]).then(function(res){
    var icon = res[1];
    var W = 1080, pad = 76, inner = W - pad * 2;
    var measure = document.createElement("canvas").getContext("2d");
    measure.font = "600 43px Cairo, sans-serif";
    var paraLines = paras.map(function(t){
      return wrapCanvasText(measure, t, inner - 96);
    });
    var lineH = 72, paraGap = 52;
    var bodyH = paraLines.reduce(function(sum, lines){
      return sum + lines.length * lineH + paraGap;
    }, 0);
    var headerH = 352, footerH = 330;
    var H = headerH + 56 + bodyH + footerH;
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    /* الخلفية وإطار ذهبي رفيع */
    ctx.fillStyle = "#fdf8ec"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#c19a4b"; ctx.lineWidth = 3;
    roundRectPath(ctx, 26, 26, W - 52, H - 52, 36); ctx.stroke();
    /* الترويسة: أخضر الصفحة مع أيقونة المجموعة دائرة */
    var grad = ctx.createLinearGradient(0, 0, W, headerH);
    grad.addColorStop(0, "#0b5a43"); grad.addColorStop(1, "#084734");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(26, 62); ctx.arcTo(26, 26, 62, 26, 36);
    ctx.lineTo(W - 62, 26); ctx.arcTo(W - 26, 26, W - 26, 62, 36);
    ctx.lineTo(W - 26, headerH); ctx.lineTo(26, headerH);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c19a4b"; ctx.fillRect(26, headerH, W - 52, 7);
    ctx.direction = "rtl"; ctx.textAlign = "center";
    var iconR = 74, iconCx = W / 2, iconCy = 122;
    if (icon){
      ctx.save();
      ctx.beginPath(); ctx.arc(iconCx, iconCy, iconR, 0, Math.PI * 2);
      ctx.clip();
      var scale = Math.max(iconR * 2 / icon.width, iconR * 2 / icon.height);
      var iw = icon.width * scale, ih = icon.height * scale;
      ctx.drawImage(icon, iconCx - iw / 2, iconCy - ih / 2, iw, ih);
      ctx.restore();
      ctx.strokeStyle = "#c19a4b"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(iconCx, iconCy, iconR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 56px Cairo, sans-serif";
    ctx.fillText("استغفارات سيدي حسن البصري", W / 2, 280);
    ctx.fillStyle = "#ffe9b8";
    ctx.font = "700 36px Cairo, sans-serif";
    ctx.fillText("ورد يوم " + DAY_NAMES[day] +
      "، بوصية سيدي الشيخ عون القدومي", W / 2, 330);
    /* الفقرات مرقّمة بدوائر ذهبية */
    var y = headerH + 56;
    paraLines.forEach(function(lines, idx){
      ctx.fillStyle = "#c19a4b";
      ctx.beginPath();
      ctx.arc(W - pad - 26, y + 34, 27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
      ctx.font = "800 34px Cairo, sans-serif";
      ctx.fillText(String(idx + 1), W - pad - 26, y + 47);
      ctx.fillStyle = "#17352a"; ctx.textAlign = "right";
      ctx.font = "600 43px Cairo, sans-serif";
      lines.forEach(function(line){
        y += lineH;
        ctx.fillText(line, W - pad - 76, y);
      });
      y += paraGap;
    });
    /* التذييل: بطاقة بيضاء فيها QR والرابط */
    var fy = H - footerH + 36;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#e3d9b8"; ctx.lineWidth = 2;
    roundRectPath(ctx, pad, fy, inner, footerH - 92, 28);
    ctx.fill(); ctx.stroke();
    var qrSize = 196;
    drawSiteQr(ctx, pad + 34, fy + 21, qrSize);
    ctx.textAlign = "right"; ctx.direction = "rtl";
    ctx.fillStyle = "#084734";
    ctx.font = "800 42px Cairo, sans-serif";
    ctx.fillText("الورد كاملاً على الموقع", W - pad - 36, fy + 86);
    ctx.fillStyle = "#6b8578";
    ctx.font = "600 33px Cairo, sans-serif";
    ctx.fillText("امسح الرمز بكاميرا هاتفك", W - pad - 36, fy + 140);
    ctx.direction = "ltr"; ctx.textAlign = "right";
    ctx.fillStyle = "#0b5a43";
    ctx.font = "700 36px Cairo, sans-serif";
    ctx.fillText("aladamcom.github.io/istighfar", W - pad - 36, fy + 200);
    return new Promise(function(resolve, reject){
      canvas.toBlob(function(blob){
        if (blob) resolve(blob); else reject(new Error("no blob"));
      }, "image/png");
    });
  });
}
function shareWirdImageFile(btn){
  if (btn) btn.disabled = true;
  return buildWirdImageBlob().then(function(blob){
    var file = new File([blob],
      "wird-" + currentDay + ".png", { type: "image/png" });
    var title = "ورد يوم " + DAY_NAMES[currentDay] +
      " — استغفارات سيدي حسن البصري";
    var text = wirdText(currentDay);
    if (navigator.share && navigator.canShare &&
        navigator.canShare({ files: [file], text: text })){
      return navigator.share({ files: [file], title: title,
        text: text });
    }
    if (navigator.share && navigator.canShare &&
        navigator.canShare({ files: [file] })){
      return navigator.share({ files: [file], title: title });
    }
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
    return null;
  }).catch(function(){}).then(function(){
    if (btn) btn.disabled = false;
  });
}
/* معاينة صورة الورد ببطاقة المشاركة بالإعدادات: أول ضغطة
   تعرضها، والثانية تشاركها من قائمة الهاتف */
(function(){
  var btn = document.getElementById("shareWirdPreviewBtn");
  var img = document.getElementById("shareWirdPreview");
  var label = document.getElementById("shareWirdPreviewLabel");
  if (!btn || !img) return;
  var shown = false;
  btn.addEventListener("click", function(){
    if (shown){ shareWirdImageFile(btn); return; }
    btn.disabled = true;
    if (label) label.textContent = "جارٍ تجهيز الصورة…";
    buildWirdImageBlob().then(function(blob){
      img.src = URL.createObjectURL(blob);
      img.hidden = false; shown = true;
      if (label) label.textContent = "شارك صورة الورد";
    }).catch(function(){
      if (label) label.textContent = "عرض صورة ورد اليوم";
    }).then(function(){ btn.disabled = false; });
  });
})();

/* تثبيت الموقع كتطبيق: service worker خفيف، الشبكة أولاً
   للصفحة حتى لا تصل نسخة قديمة، والحفظ على الجهاز كما هو */
if ("serviceWorker" in navigator &&
    /^https?:$/.test(window.location.protocol)){
  window.addEventListener("load", function(){
    navigator.serviceWorker.register("sw.js").catch(function(){});
  });
}

document.getElementById("copyWirdTop").addEventListener("click", function(){
  var dua = (WIRDS[currentDay] || [])[wirdDeckIndex];
  if (dua) copyDuaText(dua, this);
});

/* Font size for both wirds (the daily wird and الورد اللطيف share
   one size), saved on the device and adjustable from either wird's
   bar and from settings alike */
var bodySize = (typeof deviceState.bodySize === "number" &&
    isFinite(deviceState.bodySize)) ? deviceState.bodySize : 1.22;
function setBodySize(v){
  bodySize = Math.min(1.6, Math.max(1.02, v));
  document.documentElement.style.setProperty("--body-size", bodySize.toFixed(2) + "rem");
  var fontValue = document.getElementById("settingsFontValue");
  if (fontValue)
    fontValue.textContent = Math.round(bodySize / 1.22 * 100) + "٪";
  saveDeviceState();
}
setBodySize(bodySize);
/* The wird tools strip under the day name: zoom and share icons
   act directly, with no panel taking space. The same size lives
   under «المظهر» in settings, with its percentage shown */
document.getElementById("fontUp").addEventListener("click", function(){ setBodySize(bodySize + 0.09); });
document.getElementById("fontDown").addEventListener("click", function(){ setBodySize(bodySize - 0.09); });
document.getElementById("adhkarFontUp").addEventListener("click", function(){ setBodySize(bodySize + 0.09); });
document.getElementById("adhkarFontDown").addEventListener("click", function(){ setBodySize(bodySize - 0.09); });
document.getElementById("settingsFontUp").addEventListener("click", function(){ setBodySize(bodySize + 0.09); });
document.getElementById("settingsFontDown").addEventListener("click", function(){ setBodySize(bodySize - 0.09); });

/* Navigation: bottom-bar sections (home / istighfar / tasbih)
   with one-step-back sub-views (a day's wird from the istighfar
   list or today's CTA, settings, statistics, qibla, prayer
   details). The phone's own back button and anywhere-swipe both
   step back inside the page */

var currentView = "home";
var suppressClickUntil = 0;
var viewHooks = {}; /* sections register onShow callbacks below */
var SECTION_TITLES = {
  home: "استغفارات سيدي حسن البصري",
  istighfar: "الاستغفارات — استغفارات سيدي حسن البصري",
  tasbih: "المسبحة — استغفارات سيدي حسن البصري",
  settings: "الإعدادات — استغفارات سيدي حسن البصري",
  stats: "إحصائيتي — استغفارات سيدي حسن البصري",
  profile: "ملفي الشخصي — استغفارات سيدي حسن البصري",
  leaderboard: "لوحة المنافسة — استغفارات سيدي حسن البصري",
  sheikh: "الشيخ عون القدومي — استغفارات سيدي حسن البصري",
  article: "مقالات الشيخ عون — استغفارات سيدي حسن البصري",
  messages: "رسالة للأدمن — استغفارات سيدي حسن البصري",
  qibla: "القبلة — استغفارات سيدي حسن البصري",
  prayer: "أوقات الصلاة — استغفارات سيدي حسن البصري",
  adhkar: "الورد اللطيف للإمام الحداد — استغفارات سيدي حسن البصري"
};
var VIEW_SECTION = {
  home: "home", istighfar: "istighfar", day: "istighfar",
  tasbih: "tasbih", settings: "settings",
  stats: "settings", profile: "settings",
  leaderboard: "home", qibla: "home",
  sheikh: "home", article: "home", messages: "settings",
  adhkar: "home", prayer: "home"
};


function showView(view, opts){
  opts = opts || {};
  if (typeof completionOpen !== "undefined" && completionOpen)
    closeCompletionUI();
  if (typeof fabOpen !== "undefined" && fabOpen){ closeFabUI(); fabHistory = false; }
  /* Auto-counting belongs to the card on screen; leaving the
     wird always stops it */
  if (typeof stopDeckAuto === "function") stopDeckAuto();
  currentView = view;
  document.body.classList.toggle("view-tasbih-active", view === "tasbih");
  ["home", "istighfar", "day", "tasbih", "settings", "profile", "stats", "leaderboard", "sheikh", "article", "messages", "qibla", "adhkar", "prayer"].forEach(function(v){
    document.getElementById("view-" + v).hidden = v !== view;
  });
  if (view === "day"){
    renderDay(opts.day || currentDay);
    document.title = "ورد يوم " + DAY_NAMES[currentDay] + " — استغفارات سيدي حسن البصري";
  } else {
    document.title = SECTION_TITLES[view] || SECTION_TITLES.home;
  }
  /* Bottom tabs: highlight the section this view belongs to */
  var section = VIEW_SECTION[view] || "home";
  document.querySelectorAll(".bottom-tab").forEach(function(tab){
    if (tab.getAttribute("data-section") === section){
      tab.setAttribute("aria-current", "page");
    } else {
      tab.removeAttribute("aria-current");
    }
  });
  /* لا صف رجوع فوق الشريط (احمد 2026-12-28): الرئيسية
     والاستغفارات والمسبحة بالشريط نفسه، والرجوع خطوة واحدة
     بزر الهاتف والسحب من أي مكان */
  if (viewHooks[view]) viewHooks[view](opts);
  /* Auto-count runs only inside the tasbih: leaving pauses it (and
     releases the screen wake lock), returning resumes it if enabled */
  if (typeof refreshAuto === "function") refreshAuto();
  if (!opts.keepScroll) window.scrollTo(0, 0);
  /* Opening a wird in card mode lands on the card itself,
     filling most of the screen, not on the title above it */
  if (!opts.keepScroll && typeof readMode !== "undefined" &&
      readMode === "cards" && (view === "day" || view === "adhkar")){
    var deckList = view === "day" ? "grid" : "adhkarList";
    requestAnimationFrame(function(){ ensureDeckVisible(deckList); });
  }
  if (typeof updateScrollCue === "function") updateScrollCue();
}

function pushView(view, opts){
  opts = opts || {};
  showView(view, opts);
  try {
    history.pushState({view: view, day: opts.day || null}, "");
  } catch(e){}
}

function openProfileStats(){
  if (currentView !== "profile") pushView("profile");
  pushView("stats");
}
function openSection(section){
  if (currentView === section){
    window.scrollTo({top: 0, behavior: "smooth"});
    return;
  }
  pushView(section);
}

function openDay(key){
  pushView("day", {day: key});
}

function goBackOneStep(){
  if (typeof completionOpen !== "undefined" && completionOpen){
    history.back();
    return;
  }
  if (typeof shareSheetOpen !== "undefined" && shareSheetOpen){
    history.back();
    return;
  }
  if (typeof fabOpen !== "undefined" && fabOpen){
    history.back();
    return;
  }
  if (typeof tasbihSettingsOpen !== "undefined" && tasbihSettingsOpen){
    history.back();
    return;
  }
  if (typeof dhikrSheetOpen !== "undefined" && dhikrSheetOpen){
    history.back();
    return;
  }
  if (currentView === "home") return;
  if (history.state && history.state.view){
    history.back();
  } else if (currentView === "day"){
    showView("istighfar");
  } else {
    showView("home");
  }
}

document.querySelectorAll(".bottom-tab").forEach(function(tab){
  tab.addEventListener("click", function(){
    openSection(tab.getAttribute("data-section"));
  });
});

document.querySelectorAll(".day-card").forEach(function(card){
  card.addEventListener("click", function(){
    openDay(card.getAttribute("data-day"));
  });
});

/* شكل بطاقات الأيام: المشترك يختار قائمة أو شبكة، ويُحفظ
   اختياره على جهازه فيرجع له كما تركه */
(function(){
  var nav = document.getElementById("daysNav");
  var toolbar = document.getElementById("daysToolbar");
  var listBtn = document.getElementById("daysLayoutList");
  var gridBtn = document.getElementById("daysLayoutGrid");
  if (!nav || !listBtn || !gridBtn) return;
  function applyDaysLayout(mode, save){
    var list = mode === "list";
    nav.classList.toggle("is-list", list);
    if (toolbar) toolbar.classList.toggle("is-list", list);
    listBtn.setAttribute("aria-pressed", list ? "true" : "false");
    gridBtn.setAttribute("aria-pressed", list ? "false" : "true");
    if (save){
      deviceState.daysLayout = list ? "list" : "grid";
      saveDeviceState();
    }
  }
  listBtn.addEventListener("click", function(){ applyDaysLayout("list", true); });
  gridBtn.addEventListener("click", function(){ applyDaysLayout("grid", true); });
  applyDaysLayout(deviceState.daysLayout === "list" ? "list" : "grid", false);
})();

/* Today's wird: CTA label + today badge on its card (Sunday = 0) */
(function(){
  var keys = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
  var todayKey = keys[new Date().getDay()];
  document.getElementById("startTodayLabel").textContent = "ابدأ وردك";
  document.getElementById("startToday").addEventListener("click", function(){
    var done = typeof wirdProgressToday === "function" &&
      wirdProgressToday().done;
    openDay(todayKey);
    if (done && readMode === "cards"){
      /* «اقرأه مرة أخرى» starts at the first card, without
         erasing today's completion */
      wirdDeckGo(0, -1);
      setTimeout(function(){ ensureDeckVisible("grid"); }, 60);
    }
  });
  document.querySelectorAll(".day-card").forEach(function(card){
    card.classList.remove("featured");
    if (card.getAttribute("data-day") === todayKey){
      card.classList.add("today", "featured");
      card.setAttribute("aria-label",
        "ورد اليوم، يوم " + DAY_NAMES[todayKey] + " — ابدأ وردك");
      var kicker = card.querySelector(".day-kicker");
      if (kicker) kicker.textContent = "وردك اليوم";
      /* Today leads the week; the other six fill the grid evenly */
      card.parentNode.insertBefore(card, card.parentNode.firstChild);
    }
  });
})();

/* زر البيت بجانب عنوان الورد بكامل الشاشة (الشريط السفلي
   مخفي هناك): ضغطة واحدة للرئيسية، مثل تبويبها بالشريط */
document.querySelectorAll(".deck-home-btn").forEach(function(btn){
  btn.addEventListener("click", function(){ openSection("home"); });
});



window.addEventListener("popstate", function(e){
  var st = e.state;
  /* Stepping back from the completion screen closes it first */
  if (typeof completionOpen !== "undefined" && completionOpen &&
      (!st || !st.completion)){
    completionHistory = false;
    closeCompletionUI();
    return;
  }
  /* Stepping back from the share sheet closes it, staying put */
  if (typeof shareSheetOpen !== "undefined" && shareSheetOpen &&
      (!st || !st.shareSheet)){
    shareSheetHistory = false;
    closeShareSheetUI();
    return;
  }
  /* Stepping back from the floating menu closes it, staying put */
  if (typeof fabOpen !== "undefined" && fabOpen && (!st || !st.fab)){
    fabHistory = false;
    closeFabUI();
    return;
  }
  /* Stepping back from the auto-count settings closes it, staying in the tasbih */
  if (typeof tasbihSettingsOpen !== "undefined" && tasbihSettingsOpen &&
      (!st || !st.tasbihSettings)){
    tasbihSettingsHistory = false;
    closeTasbihSettingsUI();
    return;
  }
  /* Stepping back from the dhikr sheet closes it, staying in the tasbih */
  if (typeof dhikrSheetOpen !== "undefined" && dhikrSheetOpen &&
      (!st || !st.dhikrSheet)){
    dhikrSheetHistory = false;
    closeDhikrSheetUI();
    return;
  }
  if (st && st.view === "day" && WIRDS[st.day]){
    showView("day", {day: st.day});
  } else if (st && SECTION_TITLES[st.view]){
    showView(st.view);
  } else {
    showView("home");
  }
});

/* Anywhere horizontal swipe = back one step */
var touchStartX = null, touchStartY = null, touchStartT = 0;
document.addEventListener("touchstart", function(e){
  if (e.touches.length !== 1){ touchStartX = null; return; }
  /* Tapping the tasbih, typing in search or stepping through a
     card deck («بطاقة بطاقة») must not swipe back */
  if (e.target && e.target.closest && e.target.closest(
      "#tasbihTap, #tasbihTools, #tasbihSettingsBtn, #dhikrSheet, #tasbihSettingsSheet, #fabWrap, .deck-on, input, textarea, select")){
    touchStartX = null; return;
  }
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
  touchStartT = Date.now();
}, {passive: true});
document.addEventListener("touchend", function(e){
  if (touchStartX === null) return;
  if (currentView === "home" &&
      !(typeof fabOpen !== "undefined" && fabOpen) &&
      !(typeof shareSheetOpen !== "undefined" && shareSheetOpen)){
    touchStartX = null; return;
  }
  var t = e.changedTouches[0];
  var dx = t.clientX - touchStartX;
  var dy = t.clientY - touchStartY;
  touchStartX = null;
  if (Math.abs(dx) > 80 && Math.abs(dy) < 60 && Date.now() - touchStartT < 700){
    suppressClickUntil = Date.now() + 400;
    goBackOneStep();
  }
}, {passive: true});
document.addEventListener("click", function(e){
  if (Date.now() < suppressClickUntil){ e.preventDefault(); e.stopPropagation(); }
}, true);

/* ---------- Hijri date + Ramadan countdown ----------
   From the visitor's own local date via the Intl Islamic (Umm al-Qura)
   calendar; the note on the card says it may differ by a day with the
   moon sighting in their country */
var HIJRI_MONTHS = ["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة",
  "رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"];
var WEEKDAYS = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
var hijriFmt = null;
try {
  hijriFmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn",
    {day: "numeric", month: "numeric", year: "numeric"});
  hijriFmt.format(new Date());
} catch(e){
  try {
    hijriFmt = new Intl.DateTimeFormat("en-u-ca-islamic-nu-latn",
      {day: "numeric", month: "numeric", year: "numeric"});
    hijriFmt.format(new Date());
  } catch(e2){ hijriFmt = null; }
}
function hijriParts(date){
  var parts = {};
  hijriFmt.formatToParts(date).forEach(function(p){
    if (p.type === "day" || p.type === "month" || p.type === "year"){
      parts[p.type] = parseInt(p.value, 10);
    }
  });
  return parts;
}
var ramadanTarget = null;
var calendarDayKey = "";
function hijriOffsetDays(){
  /* تعديل التاريخ الهجري ملغى (احمد 2026-12-28):
     التاريخ كما هو دائماً بلا إزاحة */
  return 0;
}
function renderCalendar(){
  var card = document.getElementById("calendarCard");
  if (!hijriFmt){ card.hidden = true; return; }
  var now = new Date();
  /* التاريخ الهجري كبيراً والميلادي تحته دائماً،
     والتاريخان ظاهران في بطاقة اليوم والورد */
  var shifted = now;
  calendarDayKey = now.getFullYear() + "-" + now.getMonth() + "-" +
    now.getDate();
  var hp = hijriParts(shifted);
  document.getElementById("dateWeekday").textContent = WEEKDAYS[now.getDay()];
  document.getElementById("dateNote").textContent =
    hp.month === 9 ? "شهر رمضان"
    : [1, 7, 11, 12].indexOf(hp.month) >= 0 ? "شهر حرام" : "";
  var gregText = "";
  try {
    gregText = new Intl.DateTimeFormat("ar-u-nu-latn",
      {day: "numeric", month: "long", year: "numeric"}).format(now);
  } catch(e){}
  document.getElementById("dateDay").textContent = hp.day;
  document.getElementById("dateMonth").textContent =
    HIJRI_MONTHS[hp.month - 1];
  document.getElementById("dateYear").textContent = hp.year + " هـ";
  document.getElementById("gregDate").textContent = gregText;
  if (hp.month === 9){
    /* Inside Ramadan: greet and show the day instead of counting down */
    document.getElementById("ramadanText").innerHTML =
      "رمضان مبارك — اليوم <b>" + hp.day + "</b> من رمضان";
    ramadanTarget = null;
    return;
  }
  ramadanTarget = null;
  var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (var i = 1; i <= 400; i++){
    var d = new Date(start.getTime() + i * 86400000);
    var p = hijriParts(new Date(d.getTime() +
      hijriOffsetDays() * 86400000));
    if (p.month === 9 && p.day === 1){ ramadanTarget = d.getTime(); break; }
  }
}
var lastRamadanText = "";
function updateRamadan(){
  if (!hijriFmt) return;
  var now = new Date();
  var key = now.getFullYear() + "-" + now.getMonth() + "-" +
    now.getDate();
  if (key !== calendarDayKey) renderCalendar();
  if (!ramadanTarget) return;
  var diff = ramadanTarget - now.getTime();
  if (diff <= 0){ renderCalendar(); return; }
  var s = Math.floor(diff / 1000);
  var days = Math.floor(s / 86400);
  var hours = Math.floor((s % 86400) / 3600);
  var mins = Math.floor((s % 3600) / 60);
  var secs = s % 60;
  var showSecs = deviceState.countdownSeconds !== "hide";
  var text = days + "|" + hours + "|" + mins + "|" +
    (showSecs ? secs : "x");
  if (text === lastRamadanText) return;
  lastRamadanText = text;
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  var dayWord = days === 1 ? "يوم واحد" : days === 2 ? "يومان"
    : days <= 10 ? days + " أيام" : days + " يوماً";
  document.getElementById("ramadanText").innerHTML =
    "باقي على رمضان: <b>" + dayWord + "</b> و<b>" +
    pad(hours) + ":" + pad(mins) +
    (showSecs ? ":" + pad(secs) : "") + "</b>" +
    " <span class=\"ramadan-dua\">بلّغنا الله وإياكم</span>";
}

/* ---------- Prayer times, computed on the device ----------
   Solar calculation, Asr shadow factor 1, method by place: Saudi Arabia
   uses Umm al-Qura (Fajr 18.5°, Isha 90 min after Maghrib, 120 in
   Ramadan), Kuwait uses Fajr 18° / Isha 17.5°, elsewhere 18° / 17.5°.
   On each open, the page asks for the visitor's location
   automatically and shows their own city's times. Precise geolocation
   is often blocked inside phone WebViews/share pages, so if it fails,
   an approximate IP-based city (no key, CORS-open services) is used
   next, and Makkah is only the last fallback while waiting or if
   both fail. The place is saved on the device, so the automatic
   lookup (and its permission prompt) runs only until a place is
   known, and never raises a popup toast (Ahmad: «ليش كل شوي
   بيطلعلي»). «موقعي تلقائياً» in settings refreshes it by hand
   whenever the visitor wants, e.g. after travelling */
var PRAYERS = [
  {name: "الفجر", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 17a5.5 5.5 0 0 1 11 0"/><path d="M12 7V4.2M5.7 10.3 3.9 8.5M18.3 10.3l1.8-1.8M3 20.5h18"/></svg>'},
  {name: "الشروق", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 17a5.5 5.5 0 0 1 11 0"/><path d="M12 6V3M9.8 4.8 12 2.6l2.2 2.2M3 20.5h18"/></svg>'},
  {name: "الظهر", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></svg>'},
  {name: "العصر", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="3.6"/><path d="M12 3v1.6M5.8 5.8l1.1 1.1M18.2 5.8l-1.1 1.1M6 17h12M3 20.5h18"/></svg>'},
  {name: "المغرب", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 16a5.5 5.5 0 0 1 11 0"/><path d="M12 2.6v3.2M9.8 3.8 12 6l2.2-2.2M3 20.5h18"/></svg>'},
  {name: "العشاء", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.5 15.5A8 8 0 1 1 8.5 4.5a6.4 6.4 0 0 0 11 11Z"/><path fill="currentColor" d="M18.6 3.4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"/></svg>'}
];
var MAKKAH = {lat: 21.4225, lng: 39.8262, tz: 3, tzName: "Asia/Riyadh",
              label: "مكة المكرمة، السعودية", chosen: false,
              method: "ummalqura", source: "default"};
/* Manual city picker: geolocation is often refused inside the phone
   WebView/iframe, so choosing a city by hand is the primary path.
   Coordinates are city-centre approximations (prayer times move by
   seconds); tzName keeps each city's own clock, incl. daylight saving */
var CITIES = [
  ["مكة المكرمة","السعودية",21.4225,39.8262,"Asia/Riyadh"],
  ["المدينة المنورة","السعودية",24.468,39.614,"Asia/Riyadh"],
  ["مدينة الكويت","الكويت",29.376,47.977,"Asia/Kuwait"],
  ["حولي","الكويت",29.333,48.028,"Asia/Kuwait"],
  ["السالمية","الكويت",29.339,48.077,"Asia/Kuwait"],
  ["الفروانية","الكويت",29.277,47.958,"Asia/Kuwait"],
  ["خيطان","الكويت",29.304,47.969,"Asia/Kuwait"],
  ["جليب الشيوخ","الكويت",29.266,47.921,"Asia/Kuwait"],
  ["صباح السالم","الكويت",29.252,48.062,"Asia/Kuwait"],
  ["مبارك الكبير","الكويت",29.222,48.070,"Asia/Kuwait"],
  ["الجهراء","الكويت",29.337,47.658,"Asia/Kuwait"],
  ["الأحمدي","الكويت",29.076,48.083,"Asia/Kuwait"],
  ["الفحيحيل","الكويت",29.083,48.136,"Asia/Kuwait"],
  ["المهبولة","الكويت",29.137,48.126,"Asia/Kuwait"],
  ["المنقف","الكويت",29.097,48.127,"Asia/Kuwait"],
  ["صباح الأحمد","الكويت",28.760,48.380,"Asia/Kuwait"],
  ["الوفرة","الكويت",28.560,48.060,"Asia/Kuwait"],
  ["العبدلي","الكويت",30.050,47.650,"Asia/Kuwait"],
  ["عمّان","الأردن",31.954,35.934,"Asia/Amman"],
  ["إربد","الأردن",32.556,35.846,"Asia/Amman"],
  ["الزرقاء","الأردن",32.072,36.088,"Asia/Amman"],
  ["العقبة","الأردن",29.532,35.006,"Asia/Amman"],
  ["السلط","الأردن",32.039,35.727,"Asia/Amman"],
  ["مادبا","الأردن",31.717,35.794,"Asia/Amman"],
  ["الكرك","الأردن",31.185,35.705,"Asia/Amman"],
  ["معان","الأردن",30.194,35.734,"Asia/Amman"],
  ["جرش","الأردن",32.274,35.896,"Asia/Amman"],
  ["عجلون","الأردن",32.333,35.752,"Asia/Amman"],
  ["المفرق","الأردن",32.343,36.208,"Asia/Amman"],
  ["الطفيلة","الأردن",30.837,35.604,"Asia/Amman"],
  ["الرياض","السعودية",24.714,46.675,"Asia/Riyadh"],
  ["جدة","السعودية",21.486,39.192,"Asia/Riyadh"],
  ["الدمام","السعودية",26.420,50.088,"Asia/Riyadh"],
  ["الخبر","السعودية",26.218,50.197,"Asia/Riyadh"],
  ["الطائف","السعودية",21.270,40.415,"Asia/Riyadh"],
  ["تبوك","السعودية",28.384,36.566,"Asia/Riyadh"],
  ["أبها","السعودية",18.216,42.505,"Asia/Riyadh"],
  ["خميس مشيط","السعودية",18.300,42.733,"Asia/Riyadh"],
  ["حائل","السعودية",27.511,41.720,"Asia/Riyadh"],
  ["بريدة","السعودية",26.326,43.975,"Asia/Riyadh"],
  ["الهفوف","السعودية",25.364,49.587,"Asia/Riyadh"],
  ["ينبع","السعودية",24.089,38.061,"Asia/Riyadh"],
  ["جازان","السعودية",16.889,42.551,"Asia/Riyadh"],
  ["نجران","السعودية",17.493,44.127,"Asia/Riyadh"],
  ["الجبيل","السعودية",27.010,49.658,"Asia/Riyadh"],
  ["حفر الباطن","السعودية",28.433,45.960,"Asia/Riyadh"],
  ["القاهرة","مصر",30.045,31.236,"Africa/Cairo"],
  ["الجيزة","مصر",30.013,31.209,"Africa/Cairo"],
  ["الإسكندرية","مصر",31.200,29.919,"Africa/Cairo"],
  ["المنصورة","مصر",31.037,31.382,"Africa/Cairo"],
  ["طنطا","مصر",30.786,31.000,"Africa/Cairo"],
  ["الزقازيق","مصر",30.588,31.502,"Africa/Cairo"],
  ["الإسماعيلية","مصر",30.596,32.272,"Africa/Cairo"],
  ["بورسعيد","مصر",31.265,32.302,"Africa/Cairo"],
  ["السويس","مصر",29.966,32.550,"Africa/Cairo"],
  ["دمياط","مصر",31.418,31.814,"Africa/Cairo"],
  ["الفيوم","مصر",29.309,30.841,"Africa/Cairo"],
  ["بني سويف","مصر",29.066,31.099,"Africa/Cairo"],
  ["المنيا","مصر",28.110,30.750,"Africa/Cairo"],
  ["أسيوط","مصر",27.181,31.184,"Africa/Cairo"],
  ["سوهاج","مصر",26.557,31.694,"Africa/Cairo"],
  ["قنا","مصر",26.164,32.716,"Africa/Cairo"],
  ["الأقصر","مصر",25.688,32.640,"Africa/Cairo"],
  ["أسوان","مصر",24.089,32.899,"Africa/Cairo"],
  ["دبي","الإمارات",25.205,55.271,"Asia/Dubai"],
  ["أبوظبي","الإمارات",24.453,54.377,"Asia/Dubai"],
  ["الشارقة","الإمارات",25.347,55.420,"Asia/Dubai"],
  ["عجمان","الإمارات",25.406,55.513,"Asia/Dubai"],
  ["العين","الإمارات",24.208,55.744,"Asia/Dubai"],
  ["رأس الخيمة","الإمارات",25.790,55.943,"Asia/Dubai"],
  ["الفجيرة","الإمارات",25.129,56.341,"Asia/Dubai"],
  ["الدوحة","قطر",25.286,51.534,"Asia/Qatar"],
  ["الريان","قطر",25.292,51.424,"Asia/Qatar"],
  ["الوكرة","قطر",25.165,51.603,"Asia/Qatar"],
  ["المنامة","البحرين",26.228,50.586,"Asia/Bahrain"],
  ["المحرق","البحرين",26.257,50.612,"Asia/Bahrain"],
  ["مسقط","عُمان",23.588,58.406,"Asia/Muscat"],
  ["صلالة","عُمان",17.015,54.093,"Asia/Muscat"],
  ["صحار","عُمان",24.347,56.708,"Asia/Muscat"],
  ["نزوى","عُمان",22.933,57.531,"Asia/Muscat"],
  ["بغداد","العراق",33.315,44.366,"Asia/Baghdad"],
  ["البصرة","العراق",30.509,47.783,"Asia/Baghdad"],
  ["الموصل","العراق",36.345,43.145,"Asia/Baghdad"],
  ["أربيل","العراق",36.191,44.010,"Asia/Baghdad"],
  ["النجف","العراق",31.995,44.314,"Asia/Baghdad"],
  ["كربلاء","العراق",32.616,44.024,"Asia/Baghdad"],
  ["كركوك","العراق",35.468,44.392,"Asia/Baghdad"],
  ["دمشق","سوريا",33.514,36.277,"Asia/Damascus"],
  ["حلب","سوريا",36.202,37.134,"Asia/Damascus"],
  ["حمص","سوريا",34.733,36.710,"Asia/Damascus"],
  ["اللاذقية","سوريا",35.531,35.790,"Asia/Damascus"],
  ["حماة","سوريا",35.131,36.757,"Asia/Damascus"],
  ["إدلب","سوريا",35.931,36.634,"Asia/Damascus"],
  ["درعا","سوريا",32.621,36.102,"Asia/Damascus"],
  ["بيروت","لبنان",33.894,35.501,"Asia/Beirut"],
  ["طرابلس","لبنان",34.437,35.833,"Asia/Beirut"],
  ["صيدا","لبنان",33.557,35.373,"Asia/Beirut"],
  ["القدس","فلسطين",31.768,35.214,"Asia/Hebron"],
  ["غزة","فلسطين",31.501,34.467,"Asia/Gaza"],
  ["رام الله","فلسطين",31.903,35.203,"Asia/Hebron"],
  ["نابلس","فلسطين",32.221,35.254,"Asia/Hebron"],
  ["الخليل","فلسطين",31.532,35.099,"Asia/Hebron"],
  ["جنين","فلسطين",32.461,35.300,"Asia/Hebron"],
  ["صنعاء","اليمن",15.369,44.191,"Asia/Aden"],
  ["عدن","اليمن",12.785,45.018,"Asia/Aden"],
  ["تعز","اليمن",13.579,44.020,"Asia/Aden"],
  ["الحديدة","اليمن",14.798,42.954,"Asia/Aden"],
  ["طرابلس","ليبيا",32.897,13.193,"Africa/Tripoli"],
  ["بنغازي","ليبيا",32.117,20.068,"Africa/Tripoli"],
  ["مصراتة","ليبيا",32.375,15.093,"Africa/Tripoli"],
  ["تونس","تونس",36.807,10.181,"Africa/Tunis"],
  ["صفاقس","تونس",34.740,10.760,"Africa/Tunis"],
  ["سوسة","تونس",35.825,10.608,"Africa/Tunis"],
  ["الجزائر","الجزائر",36.737,3.086,"Africa/Algiers"],
  ["وهران","الجزائر",35.697,-0.634,"Africa/Algiers"],
  ["قسنطينة","الجزائر",36.365,6.615,"Africa/Algiers"],
  ["الرباط","المغرب",34.020,-6.841,"Africa/Casablanca"],
  ["الدار البيضاء","المغرب",33.573,-7.590,"Africa/Casablanca"],
  ["مراكش","المغرب",31.630,-7.993,"Africa/Casablanca"],
  ["فاس","المغرب",34.018,-5.007,"Africa/Casablanca"],
  ["طنجة","المغرب",35.759,-5.834,"Africa/Casablanca"],
  ["أكادير","المغرب",30.428,-9.598,"Africa/Casablanca"],
  ["الخرطوم","السودان",15.501,32.559,"Africa/Khartoum"],
  ["بورتسودان","السودان",19.616,37.217,"Africa/Khartoum"],
  ["إسطنبول","تركيا",41.008,28.978,"Europe/Istanbul"],
  ["أنقرة","تركيا",39.933,32.860,"Europe/Istanbul"],
  ["إزمير","تركيا",38.423,27.143,"Europe/Istanbul"],
  ["أنطاليا","تركيا",36.897,30.714,"Europe/Istanbul"],
  ["بورصة","تركيا",40.183,29.067,"Europe/Istanbul"],
  ["غازي عنتاب","تركيا",37.067,37.383,"Europe/Istanbul"],
  ["لندن","بريطانيا",51.507,-0.128,"Europe/London"],
  ["برلين","ألمانيا",52.520,13.405,"Europe/Berlin"],
  ["باريس","فرنسا",48.857,2.352,"Europe/Paris"],
  ["مدريد","إسبانيا",40.417,-3.704,"Europe/Madrid"],
  ["روما","إيطاليا",41.903,12.496,"Europe/Rome"],
  ["أمستردام","هولندا",52.367,4.904,"Europe/Amsterdam"],
  ["ستوكهولم","السويد",59.330,18.069,"Europe/Stockholm"],
  ["تورونتو","كندا",43.653,-79.383,"America/Toronto"],
  ["نيويورك","أمريكا",40.713,-74.006,"America/New_York"],
  ["شيكاغو","أمريكا",41.878,-87.630,"America/Chicago"],
  ["هيوستن","أمريكا",29.760,-95.370,"America/Chicago"],
  ["لوس أنجلوس","أمريكا",34.052,-118.244,"America/Los_Angeles"],
  ["سيدني","أستراليا",-33.869,151.209,"Australia/Sydney"],
  ["كوالالمبور","ماليزيا",3.139,101.687,"Asia/Kuala_Lumpur"],
  ["جاكرتا","إندونيسيا",-6.209,106.846,"Asia/Jakarta"]
];
/* Which calculation method a place follows: by country/timezone first,
   then by rough coordinates (Kuwait and Saudi bounding boxes) */
function methodForPlace(lat, lng, tzName, country){
  if (country === "السعودية" || tzName === "Asia/Riyadh") return "ummalqura";
  if (country === "الكويت" || tzName === "Asia/Kuwait") return "kuwait";
  /* A known country/timezone that is neither Saudi nor Kuwait settles
     it: neighbouring cities (Amman, Doha, Dubai…) are standard, never
     Umm al-Qura just for falling inside a rough coordinate box */
  if (country || tzName) return "standard";
  if (lat >= 28.5 && lat <= 30.1 && lng >= 46.5 && lng <= 48.5) return "kuwait";
  if (lat >= 16 && lat <= 32.2 && lng >= 34.5 && lng <= 55.7) return "ummalqura";
  return "standard";
}
function methodText(method){
  var spec = (typeof PRAYER_METHODS !== "undefined" &&
    PRAYER_METHODS[method]) || null;
  return spec ? spec.label : "بزاويتي الفجر 18° والعشاء 17.5°";
}
/* One short line under the location choices — no long explanation */
function placeNote(prefix, place){
  return prefix + " · " + methodText(effectivePrayerMethod()) +
    " · قد تختلف دقيقة أو دقيقتين عن تقويم بلدك.";
}
/* Nearest listed city to a detected position, so the page can name the
   visitor's city (e.g. الفروانية، الكويت) instead of just "موقعك الحالي".
   Beyond 50 km no name is claimed */
function nearestCity(lat, lng){
  var best = null, bestKm = Infinity;
  var rad = Math.PI / 180;
  CITIES.forEach(function(city){
    var dLat = (city[2] - lat) * rad, dLng = (city[3] - lng) * rad;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat * rad) * Math.cos(city[2] * rad) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    var km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (km < bestKm){ bestKm = km; best = city; }
  });
  return bestKm <= 50 ? best : null;
}
var prayerPlace = (function(){
  var saved = deviceState.prayerPlace;
  if (saved && saved.chosen && isFinite(saved.lat) && isFinite(saved.lng) &&
      typeof saved.label === "string" && saved.label){
    return {
      lat: +saved.lat, lng: +saved.lng,
      tz: isFinite(saved.tz) ? +saved.tz : null,
      tzName: typeof saved.tzName === "string" ? saved.tzName : null,
      label: saved.label.slice(0, 80), chosen: true,
      method: ["ummalqura", "kuwait", "standard"].indexOf(saved.method) !== -1
        ? saved.method : "standard",
      source: typeof saved.source === "string" ? saved.source : "saved"
    };
  }
  return MAKKAH;
})();
function tzOffsetHours(tzName, y, m, d){
  try {
    var utcNoon = Date.UTC(y, m - 1, d, 12, 0, 0);
    var parts = {};
    new Intl.DateTimeFormat("en-US", {
      timeZone: tzName, hour12: false, year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit"
    }).formatToParts(new Date(utcNoon)).forEach(function(part){
      parts[part.type] = parseInt(part.value, 10);
    });
    var asUTC = Date.UTC(parts.year, parts.month - 1, parts.day,
      parts.hour % 24, parts.minute, parts.second);
    return (asUTC - utcNoon) / 3600000;
  } catch(e){ return 3; }
}
function tzTodayParts(tzName){
  var parts = {};
  new Intl.DateTimeFormat("en-US", {
    timeZone: tzName, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date()).forEach(function(part){
    parts[part.type] = parseInt(part.value, 10);
  });
  return {y: parts.year, m: parts.month, d: parts.day};
}

function sunPosition(jd){
  var D = jd - 2451545.0;
  var g = (357.529 + 0.98560028 * D) % 360 * Math.PI / 180;
  var q = (280.459 + 0.98564736 * D) % 360;
  var L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) % 360 * Math.PI / 180;
  var e = (23.439 - 0.00000036 * D) * Math.PI / 180;
  var RA = (Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) * 180 / Math.PI / 15) % 24;
  if (RA < 0) RA += 24;
  var decl = Math.asin(Math.sin(e) * Math.sin(L)) * 180 / Math.PI;
  var eqt = q / 15 - RA;
  if (eqt > 12) eqt -= 24;
  if (eqt < -12) eqt += 24;
  return {decl: decl, eqt: eqt};
}
function julianDay(y, m, d){
  if (m <= 2){ y -= 1; m += 12; }
  var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}
function hourAngle(depression, lat, decl){
  var rad = Math.PI / 180;
  var cosH = (-Math.sin(depression * rad) - Math.sin(lat * rad) * Math.sin(decl * rad)) /
             (Math.cos(lat * rad) * Math.cos(decl * rad));
  cosH = Math.max(-1, Math.min(1, cosH));
  return Math.acos(cosH) / rad / 15;
}
function isRamadanDay(y, m, d){
  try {
    var month = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      timeZone: "UTC", month: "numeric"
    }).format(new Date(Date.UTC(y, m - 1, d, 12)));
    return parseInt(month, 10) === 9;
  } catch(e){ return false; }
}
/* تخصيص أكثر في أوقات الصلاة: طريقة الحساب بيد الزائر
   (تلقائياً حسب مكانه كما كانت، أو طريقة يختارها)، ومذهب
   العصر، وتعديل الدقائق لكل صلاة على حدة */
var PRAYER_METHODS = {
  ummalqura: {fajr: 18.5, ishaMinutes: 90, ramadanMinutes: 120,
    label: "بطريقة أم القرى"},
  kuwait:    {fajr: 18, isha: 17.5, label: "بطريقة الكويت"},
  standard:  {fajr: 18, isha: 17.5,
    label: "بالطريقة الافتراضية (الفجر 18° والعشاء 17.5°)"},
  mwl:       {fajr: 18, isha: 17, label: "بطريقة رابطة العالم الإسلامي"},
  egypt:     {fajr: 19.5, isha: 17.5, label: "بطريقة الهيئة المصرية"},
  turkey:    {fajr: 18, isha: 17, label: "بطريقة ديانت تركيا"},
  dubai:     {fajr: 18.2, isha: 18.2, label: "بطريقة دبي"},
  qatar:     {fajr: 18, ishaMinutes: 90, label: "بطريقة قطر"},
  morocco:   {fajr: 19, isha: 17, label: "بطريقة المغرب"},
  isna:      {fajr: 15, isha: 15, label: "بطريقة أمريكا الشمالية ISNA"}
};
function effectivePrayerMethod(){
  var chosen = deviceState.prayerMethod;
  if (chosen && chosen !== "auto" && PRAYER_METHODS[chosen])
    return chosen;
  return PRAYER_METHODS[prayerPlace.method]
    ? prayerPlace.method : "standard";
}
function asrShadowFactor(){
  return Number(deviceState.asrFactor) === 2 ? 2 : 1;
}
function prayerOffsetMinutes(index){
  var offsets = storedObject("prayerOffsets");
  var n = Math.floor(Number(offsets[index]));
  return isFinite(n) ? Math.max(-60, Math.min(60, n)) : 0;
}
function prayerTimesFor(y, m, d, lat, lng, tz, method){
  var jd = julianDay(y, m, d) - lng / (15 * 24);
  var sp = sunPosition(jd + 0.5);
  var noon = 12 + tz - lng / 15 - sp.eqt;
  var asrAlt = Math.atan(1 / (asrShadowFactor() +
    Math.tan(Math.abs(lat - sp.decl) * Math.PI / 180))) * 180 / Math.PI;
  var maghrib = noon + hourAngle(0.833, lat, sp.decl);
  var spec = PRAYER_METHODS[method] || PRAYER_METHODS.standard;
  /* Umm al-Qura (and Qatar) Isha is a fixed interval after
     Maghrib, not an angle: 90 minutes, and 120 in Ramadan
     for Umm al-Qura. The rest use their Isha angle */
  var isha = spec.ishaMinutes
    ? maghrib + ((spec.ramadanMinutes && isRamadanDay(y, m, d))
        ? spec.ramadanMinutes : spec.ishaMinutes) / 60
    : noon + hourAngle(spec.isha, lat, sp.decl);
  return [
    noon - hourAngle(spec.fajr, lat, sp.decl), /* Fajr */
    noon - hourAngle(0.833, lat, sp.decl),     /* Sunrise */
    noon,                                      /* Dhuhr */
    noon + hourAngle(-asrAlt, lat, sp.decl),   /* Asr */
    maghrib,                                   /* Maghrib */
    isha                                       /* Isha */
  ].map(function(hours, i){
    return hours + prayerOffsetMinutes(i) / 60;
  });
}
function placeDateParts(offsetDays){
  if (prayerPlace.tzName){
    var base = tzTodayParts(prayerPlace.tzName);
    var shifted = new Date(Date.UTC(base.y, base.m - 1, base.d + offsetDays));
    return {y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1,
            d: shifted.getUTCDate()};
  }
  if (prayerPlace.tz !== null){
    var t = new Date(Date.now() + offsetDays * 86400000 + prayerPlace.tz * 3600000);
    return {y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate()};
  }
  var now = new Date();
  var local = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  return {y: local.getFullYear(), m: local.getMonth() + 1, d: local.getDate()};
}
function prayerEpoch(parts, hours){
  if (prayerPlace.tzName){
    var offset = tzOffsetHours(prayerPlace.tzName, parts.y, parts.m, parts.d);
    return Date.UTC(parts.y, parts.m - 1, parts.d) + (hours - offset) * 3600000;
  }
  if (prayerPlace.tz !== null){
    return Date.UTC(parts.y, parts.m - 1, parts.d) + (hours - prayerPlace.tz) * 3600000;
  }
  return new Date(parts.y, parts.m - 1, parts.d).getTime() + hours * 3600000;
}
function formatPrayerTime(hours){
  var mins = Math.round(hours * 60) % 1440;
  if (mins < 0) mins += 1440;
  var h24 = Math.floor(mins / 60), mm = mins % 60;
  var mmText = (mm < 10 ? "0" : "") + mm;
  if (deviceState.timeFormat === "24")
    return (h24 < 10 ? "0" : "") + h24 + ":" + mmText;
  var suffix = h24 < 12 ? "ص" : "م";
  var h12 = h24 % 12;
  if (h12 === 0) h12 = 12;
  return h12 + ":" + mmText + " <small>" + suffix + "</small>";
}
function todayPrayerHours(index){
  if (typeof prayerEvents === "undefined" || !prayerEvents.length)
    return null;
  var seen = 0;
  for (var i = 0; i < prayerEvents.length; i++){
    if (prayerEvents[i].index !== index || prayerEvents[i].tomorrow)
      continue;
    seen++;
    if (index === 5 && seen === 1) continue;
    return prayerEvents[i].hours;
  }
  return null;
}
/* Today's epoch for one prayer (0 Fajr … 4 Maghrib … 5 Isha),
   from the same computed day the prayer card shows */
function todayPrayerEpoch(index){
  if (typeof prayerEvents === "undefined" || !prayerEvents.length)
    return null;
  var seen = 0;
  for (var i = 0; i < prayerEvents.length; i++){
    if (prayerEvents[i].index !== index || prayerEvents[i].tomorrow)
      continue;
    seen++;
    /* Isha appears twice (yesterday's first, for the progress
       line); today's is the second */
    if (index === 5 && seen === 1) continue;
    return prayerEvents[i].epoch;
  }
  return null;
}

var prayerItemEls = [], prayerTimeEls = [], prayerEvents = [], prayerDayKey = "";
(function buildPrayerGrid(){
  var grid = document.getElementById("prayerGrid");
  PRAYERS.forEach(function(p){
    var item = document.createElement("div");
    item.className = "prayer-item";
    item.innerHTML =
      '<span class="prayer-item-head">' +
        '<span class="prayer-name">' + p.name + '</span>' +
        '<span class="prayer-icon">' + p.icon + '</span>' +
      '</span>' +
      '<span class="prayer-time">--:--</span>';
    grid.appendChild(item);
    prayerItemEls.push(item);
    prayerTimeEls.push(item.querySelector(".prayer-time"));
  });
})();

/* ضغطة بطاقة الصلاة تفتح صفحة تفاصيلها (احمد: «لما يضغط
   على أوقات الصلاة ينتقل على صفحة فيها تفاصيل أكثر»)،
   وأزرارها الداخلية — المكان والقبلة وزر التخصيص
   ولوحته — تبقى لمهامها وحدها */
function openPrayerDetails(){
  if (typeof homeEditing !== "undefined" && homeEditing) return;
  if (typeof closePrayerCustomPanel === "function" &&
      prayerCustomPanelOpen()){
    closePrayerCustomPanel();
    return;
  }
  pushView("prayer");
}
(function prayerCardTap(){
  var toggle = document.getElementById("prayerNext");
  if (toggle) toggle.addEventListener("click", openPrayerDetails);
  var card = document.querySelector(".prayer-card");
  if (!card) return;
  /* زر «كل الصلوات» أسفل البطاقة يفتح أوقاتها الستة
     داخلها ويخفيها، والبطاقة تطول وتقصر معه من
     خانتها، وضغطة البطاقة نفسها تبقى للتفاصيل */
  var allBtn = document.getElementById("prayerAllBtn");
  if (allBtn) allBtn.addEventListener("click", function(){
    if (typeof homeEditing !== "undefined" && homeEditing) return;
    var wrap = document.getElementById("prayerTimesWrap");
    if (!wrap) return;
    var open = !wrap.classList.contains("open");
    wrap.classList.toggle("open", open);
    card.classList.toggle("times-open", open);
    allBtn.setAttribute("aria-expanded", open ? "true" : "false");
    allBtn.setAttribute("aria-label",
      open ? "إخفاء كل الصلوات" : "عرض كل الصلوات");
    if (typeof layoutHome === "function") layoutHome(true);
  });
  card.addEventListener("click", function(event){
    if (event.target.closest &&
        event.target.closest(
          "button, select, input, a, .prayer-custom-panel"))
      return;
    openPrayerDetails();
  });
})();
function prayerDayKeyNow(){
  var today = placeDateParts(0);
  return today.y + "-" + today.m + "-" + today.d + "|" +
    prayerPlace.lat + "," + prayerPlace.lng + "|" +
    effectivePrayerMethod() + "|" + asrShadowFactor() + "|" +
    JSON.stringify(storedObject("prayerOffsets")) + "|" +
    (deviceState.timeFormat === "24" ? "24" : "12");
}
function computePrayerDay(){
  var today = placeDateParts(0);
  var method = effectivePrayerMethod();
  prayerDayKey = prayerDayKeyNow();
  var tz = prayerPlace.tzName
    ? tzOffsetHours(prayerPlace.tzName, today.y, today.m, today.d)
    : prayerPlace.tz !== null ? prayerPlace.tz
    : -new Date(today.y, today.m - 1, today.d, 12).getTimezoneOffset() / 60;
  var times = prayerTimesFor(today.y, today.m, today.d,
    prayerPlace.lat, prayerPlace.lng, tz, method);
  prayerEvents = times.map(function(hours, i){
    prayerTimeEls[i].innerHTML = formatPrayerTime(hours);
    return {index: i, name: PRAYERS[i].name, hours: hours,
      epoch: prayerEpoch(today, hours), tomorrow: false};
  });
  var tomorrow = placeDateParts(1);
  var tzTomorrow = prayerPlace.tzName
    ? tzOffsetHours(prayerPlace.tzName, tomorrow.y, tomorrow.m, tomorrow.d)
    : prayerPlace.tz !== null ? prayerPlace.tz
    : -new Date(tomorrow.y, tomorrow.m - 1, tomorrow.d, 12).getTimezoneOffset() / 60;
  var fajrTomorrow = prayerTimesFor(tomorrow.y, tomorrow.m, tomorrow.d,
    prayerPlace.lat, prayerPlace.lng, tzTomorrow, method)[0];
  prayerEvents.push({index: 0, name: "الفجر", hours: fajrTomorrow,
    epoch: prayerEpoch(tomorrow, fajrTomorrow), tomorrow: true});
  /* Yesterday's Isha, so the progress line also has a start
     before Fajr */
  var yesterday = placeDateParts(-1);
  var tzYesterday = prayerPlace.tzName
    ? tzOffsetHours(prayerPlace.tzName, yesterday.y, yesterday.m, yesterday.d)
    : prayerPlace.tz !== null ? prayerPlace.tz
    : -new Date(yesterday.y, yesterday.m - 1, yesterday.d, 12).getTimezoneOffset() / 60;
  var ishaYesterday = prayerTimesFor(yesterday.y, yesterday.m, yesterday.d,
    prayerPlace.lat, prayerPlace.lng, tzYesterday, method)[5];
  prayerEvents.unshift({index: 5, name: "العشاء", hours: ishaYesterday,
    epoch: prayerEpoch(yesterday, ishaYesterday), tomorrow: false});
}
function syncPlaceUI(note){
  document.getElementById("prayerPlace").textContent = prayerPlace.label;
  document.getElementById("settingsPlace").textContent = prayerPlace.label;
  if (typeof updatePrayerPlaceCycle === "function")
    updatePrayerPlaceCycle();
  if (typeof qiblaReady !== "undefined" && qiblaReady) renderQibla();
  document.querySelectorAll(".city-item").forEach(function(item){
    var selected = item.getAttribute("data-label") === prayerPlace.label;
    item.classList.toggle("selected", selected);
    item.setAttribute("aria-selected", selected ? "true" : "false");
  });
  if (note !== undefined){
    document.getElementById("settingsPlaceNote").textContent = note;
  }
}
/* جهة «شريط الوقت» الأخرى: اسم المنطقة وحده.
   التاريخ انشال من بطاقة الصلاة بطلب احمد
   2026-12-28 لأنه موجود في بطاقة اليوم والورد،
   فلا يتكرر في بطاقتين */
var prayerStripMetaKey = "";
function renderPrayerStripMeta(){
  var placeEl = document.getElementById("prayerStripPlace");
  if (!placeEl) return;
  if (prayerPlace.label === prayerStripMetaKey) return;
  prayerStripMetaKey = prayerPlace.label;
  placeEl.textContent =
    prayerPlace.label.split("،")[0].split(",")[0].trim();
}
function updatePrayer(){
  if (prayerDayKeyNow() !== prayerDayKey) computePrayerDay();
  if (typeof prayerStripOn === "function" && prayerStripOn())
    renderPrayerStripMeta();
  var now = Date.now();
  var next = null, prev = null;
  for (var i = 0; i < prayerEvents.length; i++){
    if (prayerEvents[i].epoch > now){ next = prayerEvents[i]; break; }
    prev = prayerEvents[i];
  }
  if (!next){ computePrayerDay(); return; }
  /* «غداً» rides on the small label, not the big line, so the
     prayer name and its time always fit on one clear line */
  document.getElementById("nextPrayerKicker").textContent =
    "باقي: " + next.name + (next.tomorrow ? " غداً" : "");
  /* The sign inside the frame is the next prayer's own icon —
     the same one its box carries in the six times below
     (Ahmad: «الايقونة داخل المربع تكون نفس اشارة الصلاة اللي
     تحت»). No name-and-time line: he crossed «الفجر • 5:15 ص»
     out, so the name rides on the kicker alone */
  var iconEl = document.getElementById("nextPrayerIcon");
  if (iconEl.getAttribute("data-prayer") !== String(next.index)){
    iconEl.setAttribute("data-prayer", String(next.index));
    iconEl.innerHTML = PRAYERS[next.index].icon;
  }
  var s = Math.max(0, Math.floor((next.epoch - now) / 1000));
  /* The remaining time as the number alone — no words line
     («الوقت المتبقي خلي فقط الرقم»): a big digital countdown
     in our
     own teal-and-gold theme, after Ahmad's reference («باقي:
     الفجر 2:08:59» — «مع الشريط», «استفيد منها على الثيم
     الخاص بنا»): its layout, our colours */
  var ch = Math.floor(s / 3600), cm = Math.floor((s % 3600) / 60),
      cs = s % 60;
  document.getElementById("nextPrayerCountdown").textContent =
    deviceState.countdownSeconds === "hide"
      ? ch + ":" + (cm < 10 ? "0" : "") + cm
      : ch + ":" + (cm < 10 ? "0" : "") + cm + ":" +
        (cs < 10 ? "0" : "") + cs;
  var pct = 0;
  if (prev && next.epoch > prev.epoch){
    pct = (now - prev.epoch) / (next.epoch - prev.epoch) * 100;
    pct = Math.max(0, Math.min(100, pct));
  }
  document.getElementById("prayerProgressFill").style.width =
    pct.toFixed(2) + "%";
  prayerItemEls.forEach(function(el, i){
    el.classList.toggle("next", i === next.index);
  });
  if (currentView === "prayer")
    renderPrayerDetails(next, prev, now, pct);
}
/* صفحة تفاصيل الصلاة: القادمة وعدّادها، أوقات اليوم
   بحالتها (مضت/القادمة)، والموقع والطريقة والمذهب
   والقبلة — كلها من نفس حساب البطاقة فلا رقم يختلف */
var prayerDetailRowEls = [];
(function buildPrayerDetailList(){
  var list = document.getElementById("prayerDetailList");
  if (!list) return;
  PRAYERS.forEach(function(prayer){
    var row = document.createElement("div");
    row.className = "prayer-detail-row";
    row.innerHTML =
      '<span class="prayer-detail-icon" aria-hidden="true">' +
        prayer.icon + '</span>' +
      '<span class="prayer-detail-name">' + prayer.name + '</span>' +
      '<span class="prayer-detail-status"></span>' +
      '<span class="prayer-detail-time">--:--</span>';
    list.appendChild(row);
    prayerDetailRowEls.push({
      row: row,
      status: row.querySelector(".prayer-detail-status"),
      time: row.querySelector(".prayer-detail-time")
    });
  });
})();
function renderPrayerDetails(next, prev, now, pct){
  if (!next || !prayerDetailRowEls.length) return;
  document.getElementById("prayerDetailPlace").textContent =
    prayerPlace.label;
  document.getElementById("prayerDetailNextName").textContent =
    next.name + (next.tomorrow ? " غداً" : "");
  document.getElementById("prayerDetailNextTime").innerHTML =
    formatPrayerTime(next.hours);
  var s = Math.max(0, Math.floor((next.epoch - now) / 1000));
  var ch = Math.floor(s / 3600), cm = Math.floor((s % 3600) / 60),
      cs = s % 60;
  document.getElementById("prayerDetailCountdown").textContent =
    deviceState.countdownSeconds === "hide"
      ? ch + ":" + (cm < 10 ? "0" : "") + cm
      : ch + ":" + (cm < 10 ? "0" : "") + cm + ":" +
        (cs < 10 ? "0" : "") + cs;
  document.getElementById("prayerDetailProgressFill").style.width =
    pct.toFixed(2) + "%";
  var method = methodText(effectivePrayerMethod()).replace(/^ب/, "");
  document.getElementById("prayerDetailMeta").textContent =
    prayerPlace.label + " · " + method;
  try {
    document.getElementById("prayerDetailDate").textContent =
      new Intl.DateTimeFormat("ar-u-nu-latn", {
        timeZone: prayerPlace.tzName || undefined,
        weekday: "long", day: "numeric", month: "long",
        year: "numeric"
      }).format(new Date(now));
  } catch(e){}
  prayerEvents.forEach(function(event){
    if (event.tomorrow) return;
    /* عشاء الأمس أول القائمة لخط التقدم؛ عشاء اليوم آخرها */
    if (event.index === 5 &&
        event.epoch < prayerEvents[1].epoch) return;
    var cell = prayerDetailRowEls[event.index];
    if (!cell) return;
    cell.time.innerHTML = formatPrayerTime(event.hours);
    var isNext = !next.tomorrow && event.index === next.index;
    var isPast = event.epoch <= now && !isNext;
    cell.row.classList.toggle("is-next", isNext);
    cell.row.classList.toggle("is-past", isPast);
    cell.status.textContent = isNext ? "القادمة"
      : isPast ? "مضت" : "";
    cell.status.hidden = !cell.status.textContent;
  });
  var qiblaText = "حدّد موقعك أولاً";
  if (prayerPlace.chosen){
    var bearing = qiblaBearing(prayerPlace.lat, prayerPlace.lng);
    var distance = qiblaDistanceKm(prayerPlace.lat, prayerPlace.lng);
    qiblaText = distance < 2 ? "أنت في مكة المكرمة"
      : Math.round(bearing) + "° · " + cardinalName(bearing) +
        " · " + formatKm(distance) + " كم";
  }
  document.getElementById("prayerDetailInfoQibla").textContent =
    qiblaText;
}
viewHooks.prayer = function(){
  updatePrayer();
  if (typeof syncPrayerTimingSettings === "function")
    syncPrayerTimingSettings();
};
/* إعدادات أوقات الصلاة في صفحة تفاصيلها وحدها: تُفتح
   مطويّتها وتُمرَّر إلى الشاشة من أي مدخل وصل إليها */
function openPrayerSettings(city){
  var box = document.getElementById("prayerDetailSettings");
  if (box) box.open = true;
  if (city && typeof setCityPanelsOpen === "function")
    setCityPanelsOpen(true);
  if (box) setTimeout(function(){
    box.scrollIntoView({behavior: "smooth", block: "start"});
  }, 60);
}
document.getElementById("prayerDetailQiblaBtn")
  .addEventListener("click", function(){ pushView("qibla"); });
document.getElementById("prayerDetailSettingsBtn")
  .addEventListener("click", function(){ openPrayerSettings(false); });
function setPrayerPlace(place, note, toastMsg){
  prayerPlace = place;
  saveDeviceState();
  computePrayerDay();
  updatePrayer();
  syncPlaceUI(note);
  if (toastMsg) showToast(toastMsg);
}
function setCityPanelsOpen(open){
  document.querySelectorAll("[data-city-panel]").forEach(function(panel){
    panel.hidden = !open;
  });
  if (typeof updatePrayerPlaceCycle === "function")
    updatePrayerPlaceCycle();
}
(function buildCityPickers(){
  document.querySelectorAll("[data-city-panel]").forEach(function(panel){
    var list = panel.querySelector("[data-city-list]");
    var search = panel.querySelector("[data-city-search]");
    var empty = panel.querySelector("[data-city-empty]");
    CITIES.forEach(function(city){
      var label = city[0] + "، " + city[1];
      var item = document.createElement("button");
      item.type = "button";
      item.className = "city-item";
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", "false");
      item.setAttribute("data-label", label);
      item.setAttribute("data-search", normalizeArabic(city[0] + " " + city[1]));
      item.setAttribute("aria-label", "أوقات الصلاة في " + label);
      item.innerHTML = "<strong>" + city[0] + "</strong><span>" + city[1] + "</span>";
      item.addEventListener("click", function(){
        var place = {
          lat: city[2], lng: city[3], tz: null, tzName: city[4],
          label: label, chosen: true, source: "city",
          method: methodForPlace(city[2], city[3], city[4], city[1])
        };
        setPrayerPlace(place,
          placeNote("أوقات " + label, place),
          "صارت أوقات الصلاة في " + city[0]);
        setCityPanelsOpen(false);
      });
      list.appendChild(item);
    });
    search.addEventListener("input", function(){
      var q = normalizeArabic(search.value);
      var visible = 0;
      list.querySelectorAll(".city-item").forEach(function(item){
        var match = !q || item.getAttribute("data-search").indexOf(q) !== -1;
        item.hidden = !match;
        if (match) visible++;
      });
      empty.hidden = visible > 0;
    });
  });
})();
var locatingPrayer = false;
var prayerGeoDenied = false;
function beginLocate(){
  locatingPrayer = true;
  var btn = document.getElementById("prayerPlaceCycleBtn");
  if (btn) btn.disabled = true;
  var label = document.getElementById("prayerPlaceCycleLabel");
  if (label) label.textContent = "جارٍ التحديد…";
}
function endLocate(){
  locatingPrayer = false;
  var btn = document.getElementById("prayerPlaceCycleBtn");
  if (btn) btn.disabled = false;
  updatePrayerPlaceCycle();
}
/* Apply a detected position (precise GPS, or approximate IP city):
   name it by the nearest listed city in Arabic when one is close,
   otherwise by the name the IP service returned */
function applyDetectedPlace(lat, lng, tzName, fallbackLabel, source, auto, hadPlace, previousLabel){
  lat = Math.round(lat * 1000) / 1000;
  lng = Math.round(lng * 1000) / 1000;
  var city = nearestCity(lat, lng);
  var place = {
    lat: lat, lng: lng, tz: null,
    tzName: city ? city[4] : tzName,
    label: city ? city[0] + "، " + city[1] : (fallbackLabel || "موقعك الحالي"),
    chosen: true, source: source,
    method: methodForPlace(lat, lng, city ? city[4] : tzName,
      city ? city[1] : null)
  };
  var approx = source === "ip";
  var note = placeNote(city || fallbackLabel
        ? "أوقات موقعك " + (approx ? "التقريبي" : "الحالي") +
          " في " + place.label
        : "أوقات موقعك " + (approx ? "التقريبي" : "الحالي"),
      place);
  /* No toast on the automatic locate: the prayer card already
     names the place, and a popup on every open annoyed Ahmad
     («ليش كل شوي بيطلعلي»). The toast stays for the manual
     «موقعي تلقائياً» button, where it answers the visitor's tap */
  setPrayerPlace(place, note,
    auto ? null
      : "صارت أوقات الصلاة حسب موقعك" + (approx ? " التقريبي" : "") +
        " في " + (city ? city[0] : place.label));
}
/* Approximate city from the visitor's IP address (Ahmad's call:
   automatic location stays — «بنرجّع تحديد الموقع التلقائي»).
   Precise geolocation is often blocked inside phone WebViews, so
   when it is refused or unavailable this asks a keyless, CORS-open
   IP service for the approximate city, and Makkah is only the last
   fallback. A manually chosen city/Makkah is never overridden */
var IP_SERVICES = [
  {url: "https://ipwho.is/", pick: function(d){
    return d && d.success !== false ? {
      lat: d.latitude, lng: d.longitude,
      tzName: d.timezone && d.timezone.id,
      label: [d.city, d.country].filter(Boolean).join("، ")
    } : null;
  }},
  {url: "https://ipapi.co/json/", pick: function(d){
    return d && !d.error ? {
      lat: d.latitude, lng: d.longitude, tzName: d.timezone,
      label: [d.city, d.country_name].filter(Boolean).join("، ")
    } : null;
  }}
];
function ipLocate(auto, hadPlace, previousLabel, index){
  index = index || 0;
  if (index >= IP_SERVICES.length || !window.fetch){
    locateFailed(auto, hadPlace);
    return;
  }
  var service = IP_SERVICES[index];
  var controller = window.AbortController ? new AbortController() : null;
  var timer = controller
    ? setTimeout(function(){ controller.abort(); }, 6000) : null;
  fetch(service.url, controller ? {signal: controller.signal} : {})
    .then(function(res){ return res.ok ? res.json() : null; })
    .then(function(data){
      if (timer) clearTimeout(timer);
      var found = null;
      try { found = service.pick(data); } catch(e){}
      if (found && isFinite(found.lat) && isFinite(found.lng)){
        endLocate();
        applyDetectedPlace(found.lat, found.lng, found.tzName || null,
          found.label || null, "ip", auto, hadPlace, previousLabel);
      } else {
        ipLocate(auto, hadPlace, previousLabel, index + 1);
      }
    })
    .catch(function(){
      if (timer) clearTimeout(timer);
      ipLocate(auto, hadPlace, previousLabel, index + 1);
    });
}
/* When even the approximate IP city fails, the current place (or
   Makkah) stays, and the manual city list is the reliable path */
function locateFailed(auto, hadPlace){
  endLocate();
  if (auto){
    syncPlaceUI(hadPlace
      ? "تعذّر تحديث موقعك — الأوقات على " + prayerPlace.label +
        ". اضغط خيار الموقع ليتقلّب، أو اختر مدينتك يدوياً."
      : "الأوقات الآن لمكة المكرمة — اضغط خيار الموقع ليتقلّب إلى «تلقائياً» أو «يدوياً».");
  } else {
    setCityPanelsOpen(true);
    syncPlaceUI("تعذّر تحديد موقعك — اختر مدينتك يدوياً. الأوقات الآن على " +
      prayerPlace.label + ".");
  }
}
function locatePrayer(auto){
  if (locatingPrayer) return;
  var previousLabel = prayerPlace.label;
  var hadPlace = prayerPlace.chosen;
  beginLocate();
  /* Permission refused earlier in this visit: the automatic path
     must not raise the phone's prompt again, so it goes straight to
     the approximate IP city. Tapping «موقعي تلقائياً» by hand still asks */
  if (!navigator.geolocation || (auto && prayerGeoDenied)){
    ipLocate(auto, hadPlace, previousLabel);
    return;
  }
  navigator.geolocation.getCurrentPosition(function(pos){
    endLocate();
    prayerGeoDenied = false;
    var deviceTz = null;
    try { deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone || null; }
    catch(e){}
    applyDetectedPlace(pos.coords.latitude, pos.coords.longitude,
      deviceTz, null, "geo", auto, hadPlace, previousLabel);
  }, function(err){
    if (err && err.code === 1) prayerGeoDenied = true;
    /* GPS refused/blocked (common in the phone WebView): fall back
       to the approximate IP city, then Makkah / the manual list */
    ipLocate(auto, hadPlace, previousLabel);
  }, {timeout: 8000, maximumAge: 600000});
}
/* اسم المكان على بطاقة الصلاة يفتح تفاصيلها وإعداداتها،
   فهناك يُغيَّر الموقع وكل ما يخص أوقات الصلاة */
document.getElementById("prayerPlaceBtn").addEventListener("click", function(){
  if (typeof closePrayerCustomPanel === "function")
    closePrayerCustomPanel();
  if (typeof homeEditing !== "undefined" && homeEditing) return;
  pushView("prayer");
  openPrayerSettings(false);
});
/* موقع الصلاة خيار واحد يتقلّب عند كل ضغطة:
   مكة المكرمة ← تلقائياً (موقعك) ← يدوياً (اختر مدينتك) ← مكة */
function prayerPlaceMode(){
  var panel = document.querySelector("[data-city-panel]");
  if (panel && !panel.hidden) return "manual";
  if (!prayerPlace.chosen || prayerPlace.source === "makkah")
    return "makkah";
  if (prayerPlace.source === "geo" || prayerPlace.source === "ip")
    return "auto";
  return "manual";
}
function updatePrayerPlaceCycle(){
  var btn = document.getElementById("prayerPlaceCycleBtn");
  var label = document.getElementById("prayerPlaceCycleLabel");
  if (!btn || !label) return;
  if (typeof locatingPrayer !== "undefined" && locatingPrayer) return;
  var mode = prayerPlaceMode();
  var text = mode === "makkah" ? "مكة المكرمة"
    : mode === "auto" ? "تلقائياً: " + prayerPlace.label
    : document.querySelector("[data-city-panel]:not([hidden])")
      ? "يدوياً: اختر مدينتك"
      : "يدوياً: " + prayerPlace.label;
  label.textContent = text;
  btn.setAttribute("aria-label",
    "موقع أوقات الصلاة: " + text +
    " — اضغط ليتقلّب بين تلقائياً ويدوياً ومكة المكرمة");
}
document.getElementById("prayerPlaceCycleBtn")
  .addEventListener("click", function(){
    var mode = prayerPlaceMode();
    if (mode === "makkah"){
      setCityPanelsOpen(false);
      locatePrayer(false);
    } else if (mode === "auto"){
      setCityPanelsOpen(true);
      var search = document.querySelector("[data-city-search]");
      if (search) search.focus();
    } else {
      setCityPanelsOpen(false);
      var place = {lat: MAKKAH.lat, lng: MAKKAH.lng, tz: MAKKAH.tz,
        tzName: MAKKAH.tzName, label: MAKKAH.label, chosen: true,
        method: "ummalqura", source: "makkah"};
      setPrayerPlace(place,
        placeNote("أوقات مكة المكرمة، السعودية", place),
        "رجعت الأوقات إلى مكة المكرمة");
    }
  });
syncPlaceUI(prayerPlace.chosen
  ? placeNote("أوقات " + prayerPlace.label, prayerPlace) : undefined);
computePrayerDay();
/* Automatic location on open, until a place is saved on the device: ask the participant for permission
   when it is needed («تلقائي واذا احتاج اذن يطلب من المشارك») —
   calling getCurrentPosition is what raises the phone's permission
   prompt. If it is refused or unavailable, the approximate IP city
   follows, then Makkah, always without a popup toast (Ahmad: «ليش
   كل شوي بيطلعلي»). Refreshing after travelling is the manual
   «موقعي تلقائياً» button */
function autoLocatePrayer(){
  if (prayerPlace.chosen) return;
  locatePrayer(true);
}

/* One light ticker for the Ramadan and next-prayer countdowns */
renderCalendar();
updateRamadan();
updatePrayer();
autoLocatePrayer();
setInterval(function(){
  if (document.hidden ||
      (currentView !== "home" && currentView !== "prayer")) return;
  updateRamadan();
  updatePrayer();
}, 1000);
viewHooks.home = function(){ updateRamadan(); updatePrayer(); };
/* ---------- Qibla: bearing to the Kaaba + phone compass ----------
   The bearing and distance are computed on the device from the same
   place as the prayer times (GPS / approximate IP city / chosen
   city, Makkah only while waiting). The compass itself needs the
   participant's permission: iOS asks through
   DeviceOrientationEvent.requestPermission from the button tap,
   Android answers with deviceorientationabsolute. Where no compass
   reading ever arrives, the degree and cardinal direction stay on
   screen as the honest fallback */
var KAABA = {lat: 21.4225, lng: 39.8262};
var qiblaReady = false;
var qiblaInfo = null;
var qiblaHeading = null;      /* smoothed heading, degrees from north */
var qiblaCompassOn = false;
var qiblaListening = false;
var qiblaAbsoluteSeen = false;
var qiblaAllowRelative = false;
var qiblaAligned = false;
function qiblaBearing(lat, lng){
  var rad = Math.PI / 180;
  var dLng = (KAABA.lng - lng) * rad;
  var y = Math.sin(dLng);
  var x = Math.cos(lat * rad) * Math.tan(KAABA.lat * rad) -
          Math.sin(lat * rad) * Math.cos(dLng);
  return (Math.atan2(y, x) / rad + 360) % 360;
}
function qiblaDistanceKm(lat, lng){
  var rad = Math.PI / 180;
  var dLat = (KAABA.lat - lat) * rad, dLng = (KAABA.lng - lng) * rad;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat * rad) * Math.cos(KAABA.lat * rad) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function cardinalName(deg){
  var names = ["شمال", "شمال شرق", "شرق", "جنوب شرق",
               "جنوب", "جنوب غرب", "غرب", "شمال غرب"];
  return names[Math.round(deg / 45) % 8];
}
function formatKm(km){
  return String(Math.round(km)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function renderQibla(){
  var entryInfo = document.getElementById("qiblaEntryInfo");
  if (!entryInfo) return;
  var known = !!(prayerPlace && prayerPlace.chosen);
  var bearing = known ? qiblaBearing(prayerPlace.lat, prayerPlace.lng) : null;
  var distance = known ? qiblaDistanceKm(prayerPlace.lat, prayerPlace.lng) : null;
  var atKaaba = known && distance < 2;
  qiblaInfo = {known: known, bearing: bearing, distance: distance,
               atKaaba: atKaaba};
  var degText = bearing === null ? "—" : Math.round(bearing) + "°";
  var cardinal = bearing === null ? "" : cardinalName(bearing);
  entryInfo.textContent = !known
    ? "حدّد موقعك"
    : atKaaba ? "أنت في مكة المكرمة"
    : degText + " · " + cardinal;
  document.getElementById("qiblaEntry").setAttribute("aria-label",
    "اتجاه القبلة" + (known && !atKaaba
      ? " " + degText + " " + cardinal + " من " + prayerPlace.label : "") +
    " — اضغط لفتح البوصلة");
  document.getElementById("qiblaPlaceLine").textContent = known
    ? "اتجاه الكعبة المشرفة من " + prayerPlace.label
    : "اتجاه الكعبة المشرفة من موقعك";
  document.getElementById("qiblaDegrees").textContent = atKaaba ? "هنا" : degText;
  document.getElementById("qiblaCardinal").textContent =
    atKaaba ? "الكعبة المشرفة" : cardinal;
  var marker = document.getElementById("qiblaMarker");
  var stage = document.getElementById("qiblaStage");
  marker.style.transform = "rotate(" + (bearing || 0) + "deg)";
  marker.style.opacity = known ? "1" : "0";
  stage.style.setProperty("--qibla-bearing", (bearing || 0) + "deg");
  document.getElementById("qiblaDetails").textContent = !known
    ? "الموقع الحالي مكة المكرمة بانتظار تحديد موقعك"
    : atKaaba ? "تقبّل الله منكم"
    : "المسافة إلى مكة المكرمة ≈ " + formatKm(distance) + " كم" +
      (prayerPlace.source === "ip" ? " · حسب موقعك التقريبي" : "");
  renderQiblaStatus();
}
function renderQiblaStatus(){
  var status = document.getElementById("qiblaStatus");
  var stage = document.getElementById("qiblaStage");
  if (!status || !qiblaInfo) return;
  var wasAligned = qiblaAligned;
  qiblaAligned = false;
  if (!qiblaInfo.known){
    status.textContent =
      "حدّد موقعك أو اختر مدينتك لمعرفة اتجاه القبلة من مكانك";
  } else if (qiblaInfo.atKaaba){
    status.textContent = "أنت عند الكعبة المشرفة — تقبّل الله";
    qiblaAligned = true;
  } else if (!qiblaCompassOn){
    status.textContent =
      "اضغط «فعّل البوصلة» ودوّر الهاتف حتى تصل الكعبة إلى الأعلى";
  } else if (qiblaHeading === null){
    status.textContent = "جارٍ قراءة بوصلة الهاتف… دوّره ببطء";
  } else {
    var diff = ((qiblaInfo.bearing - qiblaHeading + 540) % 360) - 180;
    if (Math.abs(diff) <= 6){
      status.textContent = "أنت باتجاه القبلة الآن — تقبّل الله";
      qiblaAligned = true;
    } else {
      status.textContent = "دوّر الهاتف " +
        (diff > 0 ? "يميناً" : "يساراً") + " بمقدار " +
        Math.round(Math.abs(diff)) + "°";
    }
  }
  stage.classList.toggle("aligned", qiblaAligned);
  if (qiblaAligned && !wasAligned && qiblaCompassOn &&
      currentView === "qibla" && navigator.vibrate){
    try { navigator.vibrate(60); } catch(e){}
  }
}
function applyQiblaHeading(heading){
  if (qiblaHeading === null){
    qiblaHeading = heading;
  } else {
    /* Circular smoothing, so the dial glides instead of jittering
       and never swings the long way round through north */
    var diff = ((heading - qiblaHeading + 540) % 360) - 180;
    qiblaHeading = (qiblaHeading + diff * 0.18 + 360) % 360;
  }
  var dial = document.getElementById("qiblaDial");
  if (dial) dial.style.transform = "rotate(" + (-qiblaHeading) + "deg)";
  if (currentView === "qibla") renderQiblaStatus();
}
function onQiblaOrientation(e){
  var heading = null, absolute = false;
  if (typeof e.webkitCompassHeading === "number" &&
      isFinite(e.webkitCompassHeading)){
    heading = e.webkitCompassHeading;
    absolute = true;
  } else if (e.alpha !== null && e.alpha !== undefined && isFinite(e.alpha)){
    heading = (360 - e.alpha) % 360;
    absolute = !!e.absolute;
  }
  if (heading === null) return;
  if (absolute) qiblaAbsoluteSeen = true;
  else if (qiblaAbsoluteSeen || !qiblaAllowRelative) return;
  var angle = 0;
  try {
    angle = (window.screen && screen.orientation &&
             screen.orientation.angle) || window.orientation || 0;
  } catch(err){}
  applyQiblaHeading((heading + angle + 360) % 360);
}
function startQiblaCompass(){
  if (!qiblaListening){
    window.addEventListener("deviceorientationabsolute",
      onQiblaOrientation, true);
    window.addEventListener("deviceorientation", onQiblaOrientation, true);
    qiblaListening = true;
  }
  qiblaCompassOn = true;
  document.getElementById("qiblaEnableBtn").hidden = true;
  renderQiblaStatus();
  /* Some phones only ever send relative readings; after a short
     wait for an absolute one, accept those rather than nothing */
  setTimeout(function(){
    if (qiblaHeading === null && !qiblaAbsoluteSeen)
      qiblaAllowRelative = true;
  }, 1600);
  setTimeout(function(){
    if (qiblaCompassOn && qiblaHeading === null){
      qiblaCompassOn = false;
      var btn = document.getElementById("qiblaEnableBtn");
      btn.textContent = "حاول تفعيل البوصلة مجدداً";
      btn.hidden = false;
      document.getElementById("qiblaStatus").textContent =
        "لم تصل قراءة من بوصلة الهاتف — اعتمد الدرجة والاتجاه في الأعلى، أو جرّب من متصفح الهاتف";
    }
  }, 5000);
}
function enableQiblaCompass(){
  var DOE = window.DeviceOrientationEvent;
  var status = document.getElementById("qiblaStatus");
  if (!DOE){
    status.textContent =
      "بوصلة الهاتف غير متاحة هنا — اعتمد الدرجة والاتجاه في الأعلى";
    return;
  }
  if (typeof DOE.requestPermission === "function"){
    DOE.requestPermission().then(function(state){
      if (state === "granted") startQiblaCompass();
      else status.textContent =
        "لم يُسمح باستخدام البوصلة — اعتمد الدرجة والاتجاه في الأعلى";
    }).catch(function(){
      status.textContent =
        "تعذّر تفعيل البوصلة — اعتمد الدرجة والاتجاه في الأعلى";
    });
  } else {
    startQiblaCompass();
  }
}
document.getElementById("qiblaEntry").addEventListener("click", function(){
  if (typeof closePrayerCustomPanel === "function")
    closePrayerCustomPanel();
  pushView("qibla");
});
document.getElementById("qiblaEnableBtn")
  .addEventListener("click", enableQiblaCompass);
document.getElementById("qiblaLocateBtn").addEventListener("click", function(){
  locatePrayer(false);
});
document.getElementById("qiblaCityBtn").addEventListener("click", function(){
  pushView("prayer");
  openPrayerSettings(true);
});
viewHooks.qibla = function(){ renderQibla(); };
qiblaReady = true;
renderQibla();


/* ---------- Tasbih: tap-to-count with dhikr choices ----------
   A counter tool Ahmad asked for by name, separate from the wird pages
   (which stay count-free). Counts and the visitor's own custom
   adhkar, with the target count each one was added with, are saved
   on the device: selecting a custom dhikr uses its own chosen count
   as the cycle goal, and it can be edited or deleted */
var DHIKRS = ["أستغفر الله", "سبحان الله", "الحمد لله", "الله أكبر",
  "لا إله إلا الله", "اللهم صلِّ على محمد", "سبحان الله وبحمده",
  "أستغفر الله العظيم وأتوب إليه"];
var tasbihState = (function(){
  var saved = storedObject("tasbihState");
  function cleanCounts(raw){
    var clean = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return clean;
    Object.keys(raw).forEach(function(key){
      var n = Math.floor(Number(raw[key]));
      if (isFinite(n) && n > 0) clean[key.slice(0, 120)] = n;
    });
    return clean;
  }
  var custom = [];
  if (Array.isArray(saved.custom)){
    saved.custom.forEach(function(text){
      text = String(text || "").replace(/\s+/g, " ").trim().slice(0, 120);
      if (text && DHIKRS.indexOf(text) === -1 && custom.indexOf(text) === -1 &&
          custom.length < 30)
        custom.push(text);
    });
  }
  var customTargets = {};
  var customTargetUpdatedAt = {};
  var savedTargetTimes = saved.customTargetUpdatedAt;
  if (savedTargetTimes && typeof savedTargetTimes === "object" &&
      !Array.isArray(savedTargetTimes)){
    Object.keys(savedTargetTimes).forEach(function(key){
      var ms = Math.floor(Number(savedTargetTimes[key]));
      if (isFinite(ms) && ms > 0)
        customTargetUpdatedAt[key.slice(0, 120)] = ms;
    });
  }
  var savedTargets = saved.customTargets;
  if (savedTargets && typeof savedTargets === "object" &&
      !Array.isArray(savedTargets)){
    Object.keys(savedTargets).forEach(function(key){
      var n = Math.floor(Number(savedTargets[key]));
      if (isFinite(n) && n >= 0) customTargets[key.slice(0, 120)] = n;
    });
  }
  var customNotes = {};
  var savedNotes = saved.customNotes;
  if (savedNotes && typeof savedNotes === "object" &&
      !Array.isArray(savedNotes)){
    custom.forEach(function(name){
      var note = String(savedNotes[name] || "")
        .replace(/\s+/g, " ").trim().slice(0, 80);
      if (note) customNotes[name] = note;
    });
  }
  var target = Math.floor(Number(saved.target));
  var daily = (saved.daily && typeof saved.daily === "object" &&
      !Array.isArray(saved.daily)) ? saved.daily : {};
  return {
    dhikr: (DHIKRS.indexOf(saved.dhikr) !== -1 ||
        custom.indexOf(saved.dhikr) !== -1) ? saved.dhikr : DHIKRS[0],
    target: (isFinite(target) && target >= 0) ? target : 33,
    counts: cleanCounts(saved.counts),
    custom: custom,
    customTargets: customTargets,
    customTargetUpdatedAt: customTargetUpdatedAt,
    customNotes: customNotes,
    bigNumber: saved.bigNumber,
    shape: saved.shape,
    auto: saved.auto,
    vibrate: saved.vibrate,
    history: saved.history,
    dhikrHistory: saved.dhikrHistory,
    splitHistory: saved.splitHistory,
    externalLog: saved.externalLog,
    customLog: saved.customLog,
    daily: {date: typeof daily.date === "string" ? daily.date : "",
      counts: cleanCounts(daily.counts)}
  };
})();
/* Auto-count settings: mode auto = interval from the dhikr's length
   at the chosen speed, mode manual = a fixed interval; atGoal
   stop/continue at the target */
function cleanAutoSettings(raw){
  raw = raw || {};
  var manual = parseFloat(raw.manualSeconds);
  if (!isFinite(manual)) manual = 2.8;
  manual = Math.min(60, Math.max(0.5, Math.round(manual * 10) / 10));
  return {
    enabled: raw.enabled === true,
    mode: raw.mode === "manual" ? "manual" : "auto",
    speed: ["slow", "medium", "fast"].indexOf(raw.speed) !== -1
      ? raw.speed : "medium",
    manualSeconds: manual,
    atGoal: raw.atGoal === "continue" ? "continue" : "stop"
  };
}
function cleanDhikr(text){
  return String(text || "").replace(/\s+/g, " ").trim().slice(0, 120);
}
tasbihState.auto = cleanAutoSettings(tasbihState.auto);
/* What the medallion's big number shows, as the participant chooses
   in the adhkar settings: "cycle" (this cycle, back to 0 each
   round) or "daily" (today's total) */
tasbihState.bigNumber = tasbihState.bigNumber === "daily" ? "daily" : "cycle";
/* The tasbih's shape, as the participant chooses in the adhkar
   settings: "star" (the ivory medallion), "beads" (a ring of
   prayer beads lighting up), or "dots" («بقى» over a flat dot
   grid, approved 2026-12-26). The big bead circle was
   cancelled for now (Ahmad: «حاليا الغيها») and the arch was
   refused twice, so a saved "circle" or "arch" lands back on
   the star */
tasbihState.shape =
  ["star", "beads", "dots"].indexOf(tasbihState.shape) !== -1
    ? tasbihState.shape : "star";
if (!tasbihState.daily || typeof tasbihState.daily !== "object" ||
    !tasbihState.daily.counts)
  tasbihState.daily = {date: "", counts: {}};
/* Counting extras: vibration on cycle completion (on, as it
   always was), and the per-day history
   behind the week's small bars, all saved on the device. No
   reminder of any kind: Ahmad's word is that a reminder does not
   suit a page — in an app it would be a notification («التذكير
   بشكل عام مش مناسب لصفحة، لو تطبيق بيكون إشعار») — so a reminder
   saved by an older build is simply dropped here */
tasbihState.vibrate = tasbihState.vibrate !== false;
if (!tasbihState.history || typeof tasbihState.history !== "object" ||
    Array.isArray(tasbihState.history))
  tasbihState.history = {};
Object.keys(tasbihState.history).forEach(function(key){
  var n = Math.floor(Number(tasbihState.history[key]));
  if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(key) || !isFinite(n) || n < 0)
    delete tasbihState.history[key];
  else tasbihState.history[key] = n;
});
/* عدّ كل ذكر على حدة يوماً بيوم، حتى تظهر إحصائية كل ذكر في
   الأسبوع لا مجموع الأذكار فقط. ما قبل هذا التسجيل لا تفصيل له،
   فيُبذر اليوم من عدّ اليوم المحفوظ أصلاً لكل ذكر */
if (!tasbihState.dhikrHistory ||
    typeof tasbihState.dhikrHistory !== "object" ||
    Array.isArray(tasbihState.dhikrHistory))
  tasbihState.dhikrHistory = {};
Object.keys(tasbihState.dhikrHistory).forEach(function(key){
  var dayCounts = tasbihState.dhikrHistory[key];
  if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(key) || !dayCounts ||
      typeof dayCounts !== "object" || Array.isArray(dayCounts)){
    delete tasbihState.dhikrHistory[key];
    return;
  }
  Object.keys(dayCounts).forEach(function(name){
    var n = Math.floor(Number(dayCounts[name]));
    if (!isFinite(n) || n <= 0) delete dayCounts[name];
    else dayCounts[name.slice(0, 120)] = n;
  });
  if (!Object.keys(dayCounts).length)
    delete tasbihState.dhikrHistory[key];
});
/* عدّ كل يوم مقسوماً من لحظة العدّ: المسبحة (الأذكار
   الجاهزة) وحدها والورد الخاص وحده، فلا يختلطان ولو
   حُذف ذكر خاص لاحقاً. ما قبل هذا التسجيل يُبذر من
   dhikrHistory بقائمة الأذكار الخاصة الحالية */
if (!tasbihState.splitHistory ||
    typeof tasbihState.splitHistory !== "object" ||
    Array.isArray(tasbihState.splitHistory))
  tasbihState.splitHistory = {};
Object.keys(tasbihState.splitHistory).forEach(function(key){
  var entry = tasbihState.splitHistory[key];
  if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(key) || !entry ||
      typeof entry !== "object" || Array.isArray(entry)){
    delete tasbihState.splitHistory[key];
    return;
  }
  var tasbih = Math.floor(Number(entry.tasbih));
  var custom = Math.floor(Number(entry.custom));
  tasbihState.splitHistory[key] = {
    tasbih: isFinite(tasbih) && tasbih > 0 ? tasbih : 0,
    custom: isFinite(custom) && custom > 0 ? custom : 0
  };
  if (!tasbihState.splitHistory[key].tasbih &&
      !tasbihState.splitHistory[key].custom)
    delete tasbihState.splitHistory[key];
});
if (!Object.keys(tasbihState.splitHistory).length){
  Object.keys(tasbihState.dhikrHistory).forEach(function(key){
    var split = {tasbih: 0, custom: 0};
    Object.keys(tasbihState.dhikrHistory[key]).forEach(function(name){
      var n = tasbihState.dhikrHistory[key][name] || 0;
      if (tasbihState.custom.indexOf(name) !== -1) split.custom += n;
      else split.tasbih += n;
    });
    if (split.tasbih || split.custom)
      tasbihState.splitHistory[key] = split;
  });
}
/* Counts the visitor added by hand («عملته خارج المساحة»),
   kept only for today so «تراجع» beside the tasbih can undo
   the last one; yesterday's are settled into the statistics */
if (!Array.isArray(tasbihState.externalLog))
  tasbihState.externalLog = [];
tasbihState.externalLog = tasbihState.externalLog.filter(function(entry){
  return entry && typeof entry === "object" &&
    typeof entry.dhikr === "string" && entry.dhikr &&
    entry.date === todayKey() &&
    isFinite(Math.floor(Number(entry.count))) &&
    Math.floor(Number(entry.count)) > 0;
}).map(function(entry){
  return {dhikr: entry.dhikr.slice(0, 120),
    count: Math.min(9999999, Math.floor(Number(entry.count))),
    date: entry.date,
    sessionId: typeof entry.sessionId === "string"
      ? entry.sessionId.slice(0, 80) : ""};
}).slice(-20);
function cleanCustomLog(raw){
  if (!Array.isArray(raw)) return [];
  var seen = {};
  return raw.filter(function(entry){
    return entry && typeof entry === "object" &&
      typeof entry.dhikr === "string" && entry.dhikr.trim() &&
      isFinite(Math.floor(Number(entry.count))) &&
      Math.floor(Number(entry.count)) > 0 &&
      isFinite(Number(entry.startedAt)) && Number(entry.startedAt) > 0;
  }).map(function(entry){
    var started = Math.floor(Number(entry.startedAt));
    var ended = Math.floor(Number(entry.endedAt));
    if (!isFinite(ended) || ended < started) ended = started;
    var id = typeof entry.id === "string" && entry.id
      ? entry.id.slice(0, 80) : "s" + started + "-" +
        Math.floor(Number(entry.count));
    return {id: id, dhikr: entry.dhikr.replace(/\s+/g, " ")
        .trim().slice(0, 120),
      count: Math.min(9999999, Math.floor(Number(entry.count))),
      startedAt: started, endedAt: ended,
      source: ["tap", "auto", "external"].indexOf(entry.source) !== -1
        ? entry.source : "tap"};
  }).filter(function(entry){
    if (seen[entry.id]) return false;
    seen[entry.id] = true; return true;
  }).sort(function(a, b){ return a.startedAt - b.startedAt; })
    .slice(-200);
}
tasbihState.customLog = cleanCustomLog(tasbihState.customLog);
function recordCustomSession(dhikr, delta, source){
  if ((!isCustomDhikr(dhikr) && source !== "external") || !delta) return "";
  var now = Date.now(); var log = tasbihState.customLog;
  if (delta > 0 && source !== "external"){
    var last = log[log.length - 1];
    if (last && last.dhikr === dhikr && last.source !== "external" &&
        now - last.endedAt <= 30 * 60 * 1000){
      last.count += delta; last.endedAt = now;
      if (source === "auto") last.source = "auto";
      return last.id;
    }
  }
  var entry = {id: "s" + now + "-" + Math.random().toString(36).slice(2, 8),
    dhikr: dhikr, count: Math.abs(delta), startedAt: now,
    endedAt: now, source: source || "tap"};
  if (delta > 0) log.push(entry);
  tasbihState.customLog = cleanCustomLog(log);
  return entry.id;
}
function adjustCustomSession(sessionId, dhikr, delta){
  var log = tasbihState.customLog; var entry = null;
  log.forEach(function(item){ if (sessionId && item.id === sessionId) entry = item; });
  if (!entry && dhikr){
    for (var i = log.length - 1; i >= 0; i--)
      if (log[i].dhikr === dhikr && log[i].source === "external"){ entry = log[i]; break; }
  }
  if (!entry) return;
  entry.count += delta; entry.endedAt = Date.now();
  tasbihState.customLog = cleanCustomLog(log.filter(function(item){ return item.count > 0; }));
}
function moveCustomLog(oldName, newName){
  tasbihState.customLog.forEach(function(entry){
    if (entry.dhikr === oldName) entry.dhikr = newName;
  });
}
function adjustSessionCount(entry, delta){
  if (!delta) return;
  var when = new Date(entry.startedAt);
  var key = when.getFullYear() + "-" + (when.getMonth() + 1) + "-" + when.getDate();
  tasbihState.counts[entry.dhikr] = Math.max(0,
    (tasbihState.counts[entry.dhikr] || 0) + delta);
  ensureDaily();
  if (key === todayKey())
    tasbihState.daily.counts[entry.dhikr] = Math.max(0,
      (tasbihState.daily.counts[entry.dhikr] || 0) + delta);
  addToHistory(delta, entry.dhikr, key,
    (isCustomDhikr(entry.dhikr) || entry.source !== "external")
      ? "custom" : "tasbih");
  entry.count += delta;
  tasbihState.customLog = cleanCustomLog(
    tasbihState.customLog.filter(function(item){ return item.count > 0; }));
  tasbihState.externalLog = tasbihState.externalLog.filter(function(item){
    return item.sessionId !== entry.id || entry.count > 0;
  });
  saveDeviceState();
  renderCustomSessions();
  if (typeof renderTasbih === "function") renderTasbih();
  showToast(delta > 0 || entry.count > 0 ? "عُدّلت الجلسة ✓" : "حُذفت الجلسة");
}
function renderCustomSessions(){
  var box = document.getElementById("statsCustomSessions");
  if (!box) return;
  box.textContent = "";
  var rows = (tasbihState.customLog || []).slice().reverse().slice(0, 50);
  if (!rows.length){
    var empty = document.createElement("p");
    empty.className = "profile-session-empty";
    empty.textContent = tasbihState.custom.length
      ? "لسا ما في جلسات مسجلة لذكرك الخاص. عدّ من المسبحة وستظهر جلستك هنا بالتاريخ والوقت والعدد."
      : "أضف ذكرك الخاص من إعدادات المسبحة، وستظهر جلساته هنا بالتاريخ والوقت والعدد.";
    box.appendChild(empty); return;
  }
  var list = document.createElement("ul");
  list.className = "profile-session-list";
  rows.forEach(function(entry){
    var item = document.createElement("li");
    item.className = "profile-session";
    var name = document.createElement("strong"); name.textContent = entry.dhikr;
    var time = document.createElement("time");
    var when = new Date(entry.startedAt);
    time.dateTime = when.toISOString();
    time.textContent = when.toLocaleDateString("ar-EG-u-nu-latn",
      {weekday: "long", day: "numeric", month: "long", year: "numeric"}) +
      " • " + when.toLocaleTimeString("ar-EG-u-nu-latn",
      {hour: "numeric", minute: "2-digit"});
    var count = document.createElement("span");
    count.className = "profile-session-count";
    count.textContent = "العدد: " + String(entry.count).replace(/\B(?=(\d{3})+(?!\d))/g, ",") +
      (entry.source === "external" ? " • أُضيف من خارج المساحة"
        : entry.source === "auto" ? " • عدّ تلقائي" : " • من المسبحة");
    var actions = document.createElement("span");
    actions.className = "profile-session-actions";
    var editBtn = document.createElement("button");
    editBtn.type = "button"; editBtn.textContent = "تعديل العدد";
    editBtn.addEventListener("click", function(){
      var raw = prompt("العدد الصحيح لهذه الجلسة:", entry.count);
      if (raw === null) return;
      var next = parseInt(String(raw).replace(/[^0-9]/g, ""), 10);
      if (!isFinite(next) || next < 0){ showToast("اكتب عدداً صحيحاً"); return; }
      adjustSessionCount(entry, next - entry.count);
    });
    var delBtn = document.createElement("button");
    delBtn.type = "button"; delBtn.className = "danger"; delBtn.textContent = "حذف";
    delBtn.addEventListener("click", function(){
      if (!confirm("حذف هذه الجلسة وعددها من إحصائياتك؟")) return;
      adjustSessionCount(entry, -entry.count);
    });
    actions.append(editBtn, delBtn);
    item.append(name, time, count, actions); list.appendChild(item);
  });
  box.appendChild(list);
}
ensureDaily();
if (tasbihState.history[todayKey()] === undefined){
  var seededToday = 0;
  Object.keys(tasbihState.daily.counts).forEach(function(d){
    seededToday += Math.max(0,
      Math.floor(Number(tasbihState.daily.counts[d])) || 0);
  });
  tasbihState.history[todayKey()] = seededToday;
}
if (tasbihState.dhikrHistory[todayKey()] === undefined &&
    Object.keys(tasbihState.daily.counts).length){
  tasbihState.dhikrHistory[todayKey()] = {};
  Object.keys(tasbihState.daily.counts).forEach(function(d){
    var n = Math.floor(Number(tasbihState.daily.counts[d])) || 0;
    if (n > 0) tasbihState.dhikrHistory[todayKey()][d] = n;
  });
}
function allDhikrs(){ return DHIKRS.concat(tasbihState.custom); }
function isCustomDhikr(dhikr){ return tasbihState.custom.indexOf(dhikr) !== -1; }
function findDhikr(text){
  var key = normalizeArabic(text);
  var found = null;
  allDhikrs().forEach(function(d){
    if (!found && normalizeArabic(d) === key) found = d;
  });
  return found;
}
function tasbihTotal(){ return tasbihState.counts[tasbihState.dhikr] || 0; }
/* Today's count per dhikr, shown beside the counter: it resets
   itself when the visitor's local date rolls over */
function todayKey(){
  var d = new Date();
  return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
}
function ensureDaily(){
  if (tasbihState.daily.date !== todayKey())
    tasbihState.daily = {date: todayKey(), counts: {}};
}
function dailyTotal(){
  ensureDaily();
  return tasbihState.daily.counts[tasbihState.dhikr] || 0;
}
/* The cycle goal for the selected dhikr: a custom dhikr uses the
   count it was added with (0 = no limit); built-in adhkar use the
   shared preset goal */
function currentTarget(){ return targetForDhikr(tasbihState.dhikr); }
function setGeneralGoal(value){
  tasbihState.target = Math.max(0, Math.min(999999,
    Math.floor(Number(value)) || 0));
  /* تغيير الهدف يُزامَن فوراً لا بجدولة العدّ، فلا تبقى
     اللوحة على الهدف القديم (ظهرت 1000/500 معكوسة) */
  if (window.__syncParticipantNow) window.__syncParticipantNow();
}
function setPrivateGoal(name, value){
  if (!isCustomDhikr(name)) return false;
  var goal = Math.max(0, Math.min(999999,
    Math.floor(Number(value)) || 0));
  tasbihState.customTargets[name] = goal;
  if (!tasbihState.customTargetUpdatedAt ||
      typeof tasbihState.customTargetUpdatedAt !== "object")
    tasbihState.customTargetUpdatedAt = {};
  tasbihState.customTargetUpdatedAt[name] = Date.now();
  if (window.__syncParticipantNow) window.__syncParticipantNow();
  return true;
}
function targetForDhikr(name){
  if (isCustomDhikr(name))
    return Object.prototype.hasOwnProperty.call(tasbihState.customTargets, name)
      ? tasbihState.customTargets[name] : 0;
  return tasbihState.target;
}
/* The week's history, saved on the device: one total per day across
   every dhikr (the bars show the last seven days), and beside it
   each dhikr's own count per day for «إحصائية كل ذكر» */
function addToHistory(delta, dhikrName, dateKey, category){
  ensureDaily();
  var key = dateKey || todayKey();
  tasbihState.history[key] =
    Math.max(0, (tasbihState.history[key] || 0) + delta);
  if (!tasbihState.dhikrHistory[key])
    tasbihState.dhikrHistory[key] = {};
  var dhikr = dhikrName || tasbihState.dhikr;
  tasbihState.dhikrHistory[key][dhikr] =
    Math.max(0, (tasbihState.dhikrHistory[key][dhikr] || 0) + delta);
  if (!tasbihState.dhikrHistory[key][dhikr])
    delete tasbihState.dhikrHistory[key][dhikr];
  var splitCategory = category === "custom" ||
      (category !== "tasbih" && isCustomDhikr(dhikr))
    ? "custom" : "tasbih";
  if (!tasbihState.splitHistory[key])
    tasbihState.splitHistory[key] = {tasbih: 0, custom: 0};
  tasbihState.splitHistory[key][splitCategory] = Math.max(0,
    (tasbihState.splitHistory[key][splitCategory] || 0) + delta);
  if (!tasbihState.splitHistory[key].tasbih &&
      !tasbihState.splitHistory[key].custom)
    delete tasbihState.splitHistory[key];
  var cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 400);
  cutoff.setHours(0, 0, 0, 0);
  [tasbihState.history, tasbihState.dhikrHistory,
   tasbihState.splitHistory].forEach(function(store){
    Object.keys(store).forEach(function(k){
      var p = k.split("-");
      var when = new Date(+p[0], +p[1] - 1, +p[2]);
      if (when < cutoff) delete store[k];
    });
  });
}
/* One dhikr's count over the last seven days, today included */
function dhikrWeekCount(name){
  var sum = 0;
  for (var i = 6; i >= 0; i--){
    var d = new Date();
    d.setDate(d.getDate() - i);
    var key = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    var dayCounts = tasbihState.dhikrHistory[key];
    if (dayCounts) sum += dayCounts[name] || 0;
  }
  return sum;
}
/* Renaming or merging a custom dhikr carries its per-day counts
   with it, exactly as its counter and today's count already move */
function moveDhikrHistory(oldName, newName){
  Object.keys(tasbihState.dhikrHistory).forEach(function(key){
    var dayCounts = tasbihState.dhikrHistory[key];
    if (!dayCounts[oldName]) return;
    dayCounts[newName] = (dayCounts[newName] || 0) + dayCounts[oldName];
    delete dayCounts[oldName];
  });
}
function moveExternalLog(oldName, newName){
  tasbihState.externalLog.forEach(function(entry){
    if (entry.dhikr === oldName) entry.dhikr = newName;
  });
}
function deleteDhikrHistory(name){
  Object.keys(tasbihState.dhikrHistory).forEach(function(key){
    delete tasbihState.dhikrHistory[key][name];
    if (!Object.keys(tasbihState.dhikrHistory[key]).length)
      delete tasbihState.dhikrHistory[key];
  });
}
var RING_C = 2 * Math.PI * 46;
/* The beads shape's 33 beads, built once: the top bead is the
   larger gold «imam» bead, the rest follow clockwise */
function buildTasbihBeads(){
  var g = document.getElementById("tasbihBeads");
  if (!g || g.childNodes.length) return;
  var NS = "http://www.w3.org/2000/svg";
  for (var i = 0; i < 33; i++){
    var angle = -Math.PI / 2 + i * 2 * Math.PI / 33;
    var bead = document.createElementNS(NS, "circle");
    bead.setAttribute("cx", (100 + 86 * Math.cos(angle)).toFixed(2));
    bead.setAttribute("cy", (100 + 86 * Math.sin(angle)).toFixed(2));
    bead.setAttribute("r", i === 0 ? "9" : "7.4");
    bead.setAttribute("class", "bead" + (i === 0 ? " imam" : ""));
    g.appendChild(bead);
  }
}
function renderTasbih(){
  var target = currentTarget();
  /* الدورة والمكتملة من عدّ اليوم وحده: كانتا من العدّ
     التراكمي، ففتح الورد الخاص صباحاً على 151 من أمس
     وهدف عام 500 بدل هدفه الخاص. اليوم يبدأ من صفر */
  var dailyCount = dailyTotal();
  var cycle = target ? dailyCount % target : dailyCount;
  var rounds = target ? Math.floor(dailyCount / target) : 0;
  var dhikrEl = document.getElementById("tasbihDhikr");
  dhikrEl.textContent = tasbihState.dhikr;
  dhikrEl.classList.toggle("long", tasbihState.dhikr.length > 30);
  document.getElementById("dhikrSelectCurrent").textContent = tasbihState.dhikr;
  document.getElementById("dhikrSelectLabel").textContent =
    isCustomDhikr(tasbihState.dhikr)
      ? "ذكرك الخاص · اضغط هنا"
      : "الذِّكر الحالي · اضغط للتغيير";
  document.getElementById("dhikrSelectBtn").setAttribute("aria-label",
    "الذِّكر الحالي: " + tasbihState.dhikr + " — اضغط لاختيار ذكر آخر");
  var daily = dailyTotal();
  /* The big number is the participant's choice (adhkar settings):
     this cycle's count, or today's total. The small line under it
     always names the other one, so the two never get confused.
     The dots shape is the one exception: its big number is
     always «بقى» — what remains of the target — because that is
     the shape Ahmad approved; the other shapes keep his choice */
  var dotsShape = tasbihState.shape === "dots";
  var remaining = target ? (cycle === 0 && dailyCount > 0 ? 0 : target - cycle) : 0;
  var showDaily = tasbihState.bigNumber === "daily";
  document.getElementById("tasbihCount").textContent =
    dotsShape ? (target ? remaining : cycle)
    : showDaily ? daily : cycle;
  document.getElementById("tasbihCycle").textContent =
    target ? cycle + " / " + target : cycle;
  document.getElementById("tasbihRounds").textContent = rounds;
  document.getElementById("tasbihDaily").textContent = daily;
  var progress = target ? cycle / target : 1;
  var ring = document.getElementById("tasbihRing");
  ring.style.strokeDasharray = RING_C.toFixed(1);
  ring.style.strokeDashoffset = (RING_C * (1 - progress)).toFixed(1);
  document.getElementById("tasbihCycleLabel").textContent = dotsShape
    ? (target
        ? (remaining === 0 ? "اكتمل الهدف ✓" : "بقى من " + target)
        : "بدون حد · عدَدت " + cycle)
    : showDaily
    ? (target ? "اليوم · دورة " + cycle + " / " + target : "مجموع اليوم")
    : (target ? "من " + target + " · اليوم " + daily
              : "بدون حد · اليوم " + daily);
  document.querySelectorAll("[data-big-number]").forEach(function(btn){
    btn.setAttribute("aria-pressed",
      btn.getAttribute("data-big-number") === tasbihState.bigNumber
        ? "true" : "false");
  });
  /* The gold knob rides the ring's leading edge (the ring svg is
     rotated -90deg, so the knob is placed in its own coordinates) */
  var knob = document.getElementById("tasbihRingKnob");
  var knobAngle = progress * 2 * Math.PI;
  knob.setAttribute("cx", (50 + 46 * Math.cos(knobAngle)).toFixed(2));
  knob.setAttribute("cy", (50 + 46 * Math.sin(knobAngle)).toFixed(2));
  /* The chosen shape, painted from the same cycle progress: the
     beads light one by one, the current bead in gold. Without a
     goal they follow the count in rounds of 33, so they still
     move with every tap */
  document.getElementById("view-tasbih")
    .setAttribute("data-shape", tasbihState.shape);
  document.querySelectorAll("[data-tasbih-shape]").forEach(function(btn){
    btn.setAttribute("aria-pressed",
      btn.getAttribute("data-tasbih-shape") === tasbihState.shape
        ? "true" : "false");
  });
  var shapeProgress = target ? cycle / target : (cycle % 33) / 33;
  buildTasbihBeads();
  var litBeads = Math.round(shapeProgress * 33);
  if (cycle > 0 && litBeads === 0) litBeads = 1;
  document.querySelectorAll("#tasbihBeads .bead")
    .forEach(function(bead, i){
      bead.classList.toggle("lit", i < litBeads);
      bead.classList.toggle("current",
        i === litBeads - 1 && cycle > 0);
    });
  /* The dots grid: one dot per count while the target is small
     enough to read (up to 100); beyond that a proportional grid
     of 100 stands for the whole target, while «بقى» above stays
     exact. Without a limit the grid follows rounds of 33 and
     never claims a target that does not exist */
  var dotsEl = document.getElementById("tasbihDots");
  if (dotsEl){
    var dotTotal = target ? Math.min(target, 100) : 33;
    var dotCycle = target ? cycle : cycle % 33;
    var dotDone = target
      ? Math.round(dotCycle / target * dotTotal)
      : dotCycle;
    if (target && cycle > 0 && dotDone === 0) dotDone = 1;
    if (target && cycle < target && dotDone >= dotTotal)
      dotDone = dotTotal - 1;
    if (dotsEl.childNodes.length !== dotTotal){
      dotsEl.innerHTML = "";
      for (var di = 0; di < dotTotal; di++){
        var dot = document.createElement("i");
        dot.className = "tasbih-dot";
        dotsEl.appendChild(dot);
      }
    }
    /* Columns follow the count, so 7 stays one row, 33 reads
       as four rows, and a proportional 100 still fits the card */
    var dotCols = dotTotal <= 7 ? dotTotal
      : dotTotal <= 33 ? 9 : 14;
    dotsEl.style.gridTemplateColumns =
      "repeat(" + dotCols + ",minmax(0,1fr))";
    dotsEl.style.gap = dotTotal > 33 ? "5px" : "7px";
    dotsEl.style.setProperty("--dot-size",
      dotTotal > 33 ? "9px" : "13px");
    dotsEl.querySelectorAll(".tasbih-dot").forEach(function(dot, i){
      dot.classList.toggle("lit", i < dotDone);
      dot.classList.toggle("current",
        i === dotDone && dotDone < dotTotal);
    });
  }
  document.getElementById("tasbihTap").setAttribute("aria-label",
    "اضغط لعدّ: " + tasbihState.dhikr +
    (target ? " — الدورة " + cycle + " من " + target +
      "، بقى " + remaining : " — بدون حد") +
    "، ومجموع اليوم " + daily);
  document.querySelectorAll("#tasbihTargets button").forEach(function(chip){
    chip.setAttribute("aria-pressed",
      parseInt(chip.getAttribute("data-target"), 10) ===
        (tasbihState.target || 0) ? "true" : "false");
  });
  /* The one goal lives in the adhkar settings' slim row.
     The custom-count row mirrors it: filled and gold while a
     written number is the goal, empty beside a ready preset. While
     the participant is typing it is left alone */
  var customTargetInput = document.getElementById("tasbihCustomTarget");
  if (customTargetInput && document.activeElement !== customTargetInput){
    var generalGoal = tasbihState.target || 0;
    var isCustomTarget = [0, 33, 100, 500, 1000].indexOf(generalGoal) === -1;
    customTargetInput.value = isCustomTarget ? String(generalGoal) : "";
    var customRow = customTargetInput.closest(".goal-custom");
    if (customRow) customRow.classList.toggle("active", isCustomTarget);
  }
  renderAutoSettings();
}
/* ---------- Auto-count: counts without tapping ----------
   Interval from the dhikr's length (medium «أستغفر الله» = 2.8s,
   slow stretches it, fast shortens it) or a fixed manual interval.
   It runs only inside the tasbih view with no sheet/form open and the
   page visible; leaving pauses it, returning resumes it if still
   enabled. A screen wake lock is held while it runs, where the phone
   allows it. At the cycle target it stops or continues, as chosen */
var AUTO_SPEED_FACTOR = {slow: 1.35, medium: 1, fast: 0.7};
var AUTO_SPEED_LABEL = {slow: "بطيء", medium: "متوسط", fast: "سريع"};
function suggestedAutoSeconds(dhikr, speed){
  var letters = normalizeArabic(dhikr).replace(/\s+/g, "").length;
  var seconds = (1.2 + 0.16 * letters) *
    (AUTO_SPEED_FACTOR[speed] || 1);
  seconds = Math.round(seconds * 10) / 10;
  return Math.min(15, Math.max(0.8, seconds));
}
function currentAutoSeconds(){
  var auto = tasbihState.auto;
  return auto.mode === "manual" ? auto.manualSeconds
    : suggestedAutoSeconds(tasbihState.dhikr, auto.speed);
}
function formatSeconds(seconds){
  return String(Math.round(seconds * 10) / 10);
}
var autoTimer = null;
var autoRunning = false;
var wakeLockSentinel = null;
var wakeLockFailed = false;
function canAutoRun(){
  var form = document.getElementById("customDhikrForm");
  return tasbihState.auto.enabled && currentView === "tasbih" &&
    !document.hidden && !dhikrSheetOpen && !tasbihSettingsOpen &&
    (!form || form.hidden);
}
function requestWakeLock(){
  if (wakeLockSentinel || !navigator.wakeLock ||
      typeof navigator.wakeLock.request !== "function"){
    if (!navigator.wakeLock) wakeLockFailed = true;
    return;
  }
  try {
    navigator.wakeLock.request("screen").then(function(sentinel){
      wakeLockSentinel = sentinel;
      wakeLockFailed = false;
      sentinel.addEventListener("release", function(){
        if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
        renderAutoSettings();
      });
      renderAutoSettings();
    }).catch(function(){
      wakeLockFailed = true;
      renderAutoSettings();
    });
  } catch(e){ wakeLockFailed = true; }
}
function releaseWakeLock(){
  if (!wakeLockSentinel) return;
  var sentinel = wakeLockSentinel;
  wakeLockSentinel = null;
  try {
    var p = sentinel.release();
    if (p && p.catch) p.catch(function(){});
  } catch(e){}
}
function stopAutoTimer(){
  if (autoTimer !== null){ clearTimeout(autoTimer); autoTimer = null; }
  autoRunning = false;
}
/* (Re)start the countdown to the next count, or pause everything */
function refreshAuto(){
  if (typeof tasbihState === "undefined" || !tasbihState.auto) return;
  stopAutoTimer();
  if (!canAutoRun()){
    releaseWakeLock();
    renderAutoSettings();
    return;
  }
  autoRunning = true;
  autoTimer = setTimeout(function(){
    autoTimer = null;
    if (canAutoRun()) incrementTasbih(true);
    else refreshAuto();
  }, currentAutoSeconds() * 1000);
  requestWakeLock();
  renderAutoSettings();
}
function setAutoEnabled(on, announce){
  tasbihState.auto.enabled = !!on;
  refreshAuto();
  if (announce){
    showToast(on
      ? "بدأ العدّ التلقائي — عدّة كل " +
        formatSeconds(currentAutoSeconds()) + " ثانية"
      : "أُوقف العدّ التلقائي");
  }
}
/* One count, by tap or by the auto timer. Reaching the target vibrates
   and, if auto-count is on and set to stop, turns it off there */
var tasbihSaveTimer = null;
function scheduleTasbihSave(){
  if (tasbihSaveTimer) clearTimeout(tasbihSaveTimer);
  tasbihSaveTimer = setTimeout(function(){
    tasbihSaveTimer = null; saveDeviceState();
  }, 700);
}
function incrementTasbih(fromAuto){
  tasbihState.counts[tasbihState.dhikr] = tasbihTotal() + 1;
  recordCustomSession(tasbihState.dhikr, 1, fromAuto ? "auto" : "tap");
  scheduleTasbihSave();
  ensureDaily();
  tasbihState.daily.counts[tasbihState.dhikr] = dailyTotal() + 1;
  addToHistory(1);
  renderTasbih();
  if (typeof renderDailyIstighfar === "function") renderDailyIstighfar();
  /* The number answers each count with a small pop */
  var countEl = document.getElementById("tasbihCount");
  countEl.classList.remove("pop");
  void countEl.offsetWidth;
  countEl.classList.add("pop");
  var target = currentTarget();
  var cycleReached = target && dailyTotal() % target === 0;
  if (cycleReached){
    var tapEl = document.getElementById("tasbihTap");
    tapEl.classList.remove("celebrate");
    void tapEl.offsetWidth;
    tapEl.classList.add("celebrate");
    setTimeout(function(){ tapEl.classList.remove("celebrate"); }, 950);
  }
  if (cycleReached){
    if (tasbihState.vibrate && navigator.vibrate)
      navigator.vibrate([35, 45, 35]);
    var finishedDhikr = tasbihState.dhikr;
    var autoStops = tasbihState.auto.enabled &&
      tasbihState.auto.atGoal === "stop";
    if (autoStops){
      tasbihState.auto.enabled = false;
      stopAutoTimer();
      releaseWakeLock();
      renderAutoSettings();
      showToast("تقبّل الله — أتممت هدفك " + target + " من «" +
        finishedDhikr + "»، فتوقف العدّ التلقائي");
    } else {
      showToast("تقبّل الله — أتممت هدفك " + target + " من «" +
        finishedDhikr + "»");
    }
    if (autoStops) return;
  }
  /* A manual tap (or a continuing count) restarts the interval, so the
     next auto count is a full interval away */
  if (tasbihState.auto.enabled) refreshAuto();
}
/* Paint the settings sheet (and the counting hint) from the current
   settings — auto-count is switched and paced here alone */
function renderAutoSettings(){
  var auto = tasbihState.auto;
  if (!auto) return;
  var seconds = currentAutoSeconds();
  document.getElementById("tasbihHint").textContent = autoRunning
    ? "العدّ التلقائي يعمل…" : "اضغط بأي مكان للعدّ";
  document.getElementById("autoEnableSwitch")
    .setAttribute("aria-checked", auto.enabled ? "true" : "false");
  document.getElementById("wakeLockNote").textContent =
    auto.enabled && wakeLockSentinel
      ? "الشاشة ستبقى مضيئة أثناء العدّ التلقائي."
      : auto.enabled && (wakeLockFailed || !navigator.wakeLock)
        ? "تعذّر إبقاء الشاشة مضيئة على هذا الهاتف — أبقِ الشاشة مفتوحة أثناء العدّ."
        : "";
  /* The speeds beside «العدّ التلقائي» are numbers alone —
     seconds between counts for this dhikr's length; the word
     (بطيء/متوسط/سريع) lives on in title and aria-label, and
     ✎ opens the manual interval below */
  document.querySelectorAll("[data-auto-speed]").forEach(function(btn){
    var value = btn.getAttribute("data-auto-speed");
    btn.setAttribute("aria-pressed",
      (value === "manual" ? auto.mode === "manual"
        : auto.mode === "auto" && value === auto.speed)
        ? "true" : "false");
    if (value === "manual"){
      btn.textContent = "✎";
      btn.title = "يدوي — عدّة كل " +
        formatSeconds(auto.manualSeconds) + " ثانية";
      btn.setAttribute("aria-label", "يدوي — عدّة كل " +
        formatSeconds(auto.manualSeconds) +
        " ثانية، اختره لتعديلها");
    } else {
      var chipSeconds = suggestedAutoSeconds(tasbihState.dhikr, value);
      btn.textContent = formatSeconds(chipSeconds);
      btn.title = AUTO_SPEED_LABEL[value] + " — عدّة كل " +
        formatSeconds(chipSeconds) + " ثانية";
      btn.setAttribute("aria-label", AUTO_SPEED_LABEL[value] +
        " — عدّة كل " + formatSeconds(chipSeconds) + " ثانية");
    }
  });
  document.getElementById("manualDurationRow").hidden =
    auto.mode !== "manual";
  var manualInput = document.getElementById("manualDurationInput");
  if (document.activeElement !== manualInput)
    manualInput.value = formatSeconds(auto.manualSeconds);
  var atGoalSwitch = document.getElementById("atGoalSwitch");
  atGoalSwitch.setAttribute("aria-checked",
    auto.atGoal === "stop" ? "true" : "false");
  var hasGoal = !!currentTarget();
  atGoalSwitch.disabled = !hasGoal;
  document.getElementById("goalStopRow")
    .classList.toggle("dim", !hasGoal);
  saveDeviceState();
}
/* Weekday short names, shared by the statistics page */
var WEEK_DAY_NAMES = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس",
  "جمعة", "سبت"];
/* Paint the counting extras (vibration) from the current
   settings. No statistics in the adhkar settings at all
   (Ahmad: «شيل الاحصائية من اعدادات الاذكار») */
function renderExtrasSettings(){
  document.getElementById("vibrateSwitch")
    .setAttribute("aria-pressed", tasbihState.vibrate ? "true" : "false");
  saveDeviceState();
}
document.addEventListener("visibilitychange", function(){
  /* Hidden page: pause + drop the wake lock; visible again: resume
     and re-acquire it (browsers release it when the page hides) */
  refreshAuto();
});

/* The auto-count settings sheet, with the same one-step-back behaviour
   as the dhikr sheet; counting pauses while it is open */
var tasbihSettingsOpen = false;
var tasbihSettingsHistory = false;
/* Set when auto-count is switched inside the sheet, so closing it
   can say plainly that counting has started (or stopped) — there is
   no play button on the counting screen any more */
var autoCloseAnnounce = null;
function closeTasbihSettingsUI(){
  document.getElementById("tasbihSettingsSheet").hidden = true;
  document.getElementById("tasbihSettingsBtn")
    .setAttribute("aria-expanded", "false");
  document.body.classList.remove("sheet-open");
  tasbihSettingsOpen = false;
  refreshAuto();
  if (autoCloseAnnounce === "on" && tasbihState.auto.enabled)
    showToast("بدأ العدّ التلقائي — عدّة كل " +
      formatSeconds(currentAutoSeconds()) + " ثانية");
  else if (autoCloseAnnounce === "off" && !tasbihState.auto.enabled)
    showToast("أُوقف العدّ التلقائي");
  autoCloseAnnounce = null;
}
/* «بعد ما اعمل اعدادات لازم لحاله ينزل» (احمد): أي تغيير
   إعدادات يجدول إغلاق اللوحة لحالها بعد لحظة، وكل تغيير
   آخر يؤجّل الإغلاق فيقدر يضبط الهدفين معاً قبل ما تنزل */
var tasbihSettingsAutoCloseTimer = null;
function scheduleTasbihSettingsAutoClose(){
  if (!tasbihSettingsOpen) return;
  if (tasbihSettingsAutoCloseTimer)
    clearTimeout(tasbihSettingsAutoCloseTimer);
  tasbihSettingsAutoCloseTimer = setTimeout(function(){
    tasbihSettingsAutoCloseTimer = null;
    closeTasbihSettings();
  }, 1800);
}
function cancelTasbihSettingsAutoClose(){
  if (tasbihSettingsAutoCloseTimer)
    clearTimeout(tasbihSettingsAutoCloseTimer);
  tasbihSettingsAutoCloseTimer = null;
}
function closeTasbihSettings(){
  cancelTasbihSettingsAutoClose();
  if (!tasbihSettingsOpen) return;
  if (tasbihSettingsHistory && history.state &&
      history.state.tasbihSettings){
    tasbihSettingsHistory = false;
    history.back(); /* popstate closes the sheet UI */
  } else {
    closeTasbihSettingsUI();
  }
}
function openTasbihSettings(){
  if (typeof window.renderCustomDhikrSettings === "function")
    window.renderCustomDhikrSettings();
  renderAutoSettings();
  renderExtrasSettings();
  document.getElementById("tasbihSettingsSheet").hidden = false;
  document.getElementById("tasbihSettingsBtn")
    .setAttribute("aria-expanded", "true");
  document.body.classList.add("sheet-open");
  tasbihSettingsOpen = true;
  try {
    history.pushState({view: "tasbih", tasbihSettings: true}, "");
    tasbihSettingsHistory = true;
  } catch(e){ tasbihSettingsHistory = false; }
  refreshAuto(); /* pause counting while the settings are open */
  document.getElementById("tasbihSettingsClose").focus();
}

/* The dhikr sheet: opened from the selector bar, closed by its close
   button, the backdrop, Escape, choosing a dhikr, or the phone's back
   button (it gets its own history step) */
var dhikrSheetOpen = false;
var dhikrSheetHistory = false;
function closeDhikrSheetUI(){
  document.getElementById("dhikrSheet").hidden = true;
  document.getElementById("dhikrSelectBtn")
    .setAttribute("aria-expanded", "false");
  document.body.classList.remove("sheet-open");
  dhikrSheetOpen = false;
  refreshAuto(); /* resume counting after choosing a dhikr */
}
function closeDhikrSheet(){
  if (!dhikrSheetOpen) return;
  if (dhikrSheetHistory && history.state && history.state.dhikrSheet){
    dhikrSheetHistory = false;
    history.back(); /* popstate closes the sheet UI */
  } else {
    closeDhikrSheetUI();
  }
}
function openDhikrSheet(){
  document.getElementById("dhikrSheet").hidden = false;
  document.getElementById("dhikrSelectBtn")
    .setAttribute("aria-expanded", "true");
  document.body.classList.add("sheet-open");
  dhikrSheetOpen = true;
  try {
    history.pushState({view: "tasbih", dhikrSheet: true}, "");
    dhikrSheetHistory = true;
  } catch(e){ dhikrSheetHistory = false; }
  refreshAuto(); /* pause counting while choosing a dhikr */
  var selected = document.querySelector("#dhikrList .dhikr-row.selected .dhikr-row-main");
  if (selected) selected.focus();
}
(function buildTasbih(){
  /* زر «أضف عدداً عملته خارج المساحة» أُزيل نهائياً بطلب
     احمد (2026-12-30): موجود أصلاً بالضبط فلا داعي له فوق
     المسبحة. سجل الجلسات الخارجية القديمة يبقى بملفه */
  var dhikrList = document.getElementById("dhikrList");
  var form = document.getElementById("customDhikrForm");
  var input = document.getElementById("customDhikrInput");
  var formLabel = document.getElementById("customDhikrLabel");
  var saveBtn = document.getElementById("customDhikrSave");
  var formNote = document.getElementById("customDhikrNote");
  var noteInput = document.getElementById("customDhikrNoteInput");
  var customTargetChoice = 0;
  var customTargetTouched = false;
  function paintCustomTargetChips(){
    form.querySelectorAll("[data-custom-target]").forEach(function(btn){
      btn.setAttribute("aria-pressed",
        parseInt(btn.getAttribute("data-custom-target"), 10) ===
          customTargetChoice ? "true" : "false");
    });
  }
  form.querySelectorAll("[data-custom-target]").forEach(function(btn){
    btn.addEventListener("click", function(){
      customTargetChoice =
        parseInt(btn.getAttribute("data-custom-target"), 10);
      customTargetTouched = true;
      paintCustomTargetChips();
    });
  });
  var editingDhikr = null;
  var deleteArmedDhikr = null;
  var deleteArmedUntil = 0;
  /* The sheet list: every dhikr as a clean row, the current one checked;
     the visitor's own adhkar carry edit/delete (their goal lives
     on the tasbih screen alone) */
  function buildDhikrList(){
    dhikrList.innerHTML = "";
    /* Search filters the list as the participant types, matching
       either spelling (diacritics and letter forms normalised) */
    var searchEl = document.getElementById("dhikrSearch");
    var query = searchEl ? normalizeArabic(searchEl.value || "") : "";
    var shown = 0;
    allDhikrs().forEach(function(dhikr){
      if (query && normalizeArabic(dhikr).indexOf(query) === -1) return;
      shown++;
      var custom = isCustomDhikr(dhikr);
      var selected = dhikr === tasbihState.dhikr;
      var row = document.createElement("div");
      row.className = "dhikr-row" + (selected ? " selected" : "");
      var main = document.createElement("button");
      main.type = "button";
      main.className = "dhikr-row-main";
      main.setAttribute("role", "option");
      main.setAttribute("aria-selected", selected ? "true" : "false");
      main.setAttribute("aria-label", dhikr +
        (custom ? " — ذكرك الخاص" : "") +
        (custom && tasbihState.customNotes[dhikr]
          ? " — " + tasbihState.customNotes[dhikr] : "") +
        (selected ? " — الذكر الحالي" : ""));
      var check = document.createElement("span");
      check.className = "dhikr-check";
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";
      var text = document.createElement("span");
      text.className = "dhikr-row-text";
      var name = document.createElement("strong");
      name.textContent = dhikr;
      /* One line in the list, «…» when long — the full wording
         stays reachable as the row's title and aria-label */
      name.title = dhikr;
      text.appendChild(name);
      if (custom){
        /* The visitor's own note rides here when he wrote one;
           otherwise the plain «ذكرك الخاص» */
        var meta = document.createElement("small");
        meta.textContent = tasbihState.customNotes[dhikr] ||
          "ذكرك الخاص";
        meta.title = meta.textContent;
        text.appendChild(meta);
      }
      main.appendChild(check);
      main.appendChild(text);
      main.addEventListener("click", function(){
        tasbihState.dhikr = dhikr;
        deleteArmedDhikr = null;
        buildDhikrList();
        renderTasbih();
        if (typeof renderDailyIstighfar === "function")
          renderDailyIstighfar();
        closeDhikrSheet();
      });
      row.appendChild(main);
      if (custom){
        var editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "dhikr-row-btn";
        editBtn.textContent = "تعديل";
        editBtn.setAttribute("aria-label", "تعديل ذكرك: " + dhikr);
        editBtn.addEventListener("click", function(){
          closeDhikrSheet();
          openCustomForm(dhikr);
        });
        row.appendChild(editBtn);
        var delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "dhikr-row-btn danger";
        delBtn.textContent = "حذف";
        delBtn.setAttribute("aria-label", "حذف ذكرك: " + dhikr);
        delBtn.addEventListener("click", function(){
          if (deleteArmedDhikr !== dhikr || Date.now() > deleteArmedUntil){
            deleteArmedDhikr = dhikr;
            deleteArmedUntil = Date.now() + 3000;
            buildDhikrList();
            var armed = dhikrList.querySelector(".dhikr-row-btn.danger.armed");
            if (armed) armed.focus();
            setTimeout(function(){
              if (deleteArmedDhikr === dhikr && Date.now() > deleteArmedUntil){
                deleteArmedDhikr = null;
                buildDhikrList();
              }
            }, 3100);
            return;
          }
          tasbihState.custom.splice(tasbihState.custom.indexOf(dhikr), 1);
          delete tasbihState.counts[dhikr];
          ensureDaily();
          delete tasbihState.daily.counts[dhikr];
          deleteDhikrHistory(dhikr);
          tasbihState.externalLog = tasbihState.externalLog.filter(
            function(entry){ return entry.dhikr !== dhikr; });
          tasbihState.customLog = tasbihState.customLog.filter(
            function(entry){ return entry.dhikr !== dhikr; });
          delete tasbihState.customTargets[dhikr];
          if (tasbihState.customTargetUpdatedAt)
            delete tasbihState.customTargetUpdatedAt[dhikr];
          delete tasbihState.customNotes[dhikr];
          if (tasbihState.dhikr === dhikr) tasbihState.dhikr = DHIKRS[0];
          deleteArmedDhikr = null;
          if (editingDhikr === dhikr) closeCustomForm();
          buildDhikrList();
          renderTasbih();
          showToast("حُذف ذكرك «" + dhikr + "»");
        });
        if (deleteArmedDhikr === dhikr && Date.now() <= deleteArmedUntil){
          delBtn.classList.add("armed");
          delBtn.textContent = "متأكد؟";
          delBtn.setAttribute("aria-label",
            "اضغط مرة أخرى لتأكيد حذف ذكرك: " + dhikr);
        }
        row.appendChild(delBtn);
      }
      dhikrList.appendChild(row);
    });
    document.getElementById("dhikrEmpty").hidden = shown !== 0;
  }
  document.getElementById("dhikrSearch")
    .addEventListener("input", buildDhikrList);
  function openCustomForm(editing){
    closeExternalForm();
    editingDhikr = editing;
    formLabel.textContent = editing ? "عدّل ذكرك الخاص" : "أضف ذكرك الخاص";
    saveBtn.textContent = editing ? "حفظ التعديل ✓" : "حفظ الذكر ✓";
    /* The ready counts are chosen here, as in the video; the
       adhkar settings can still set any other number later.
       Editing shows the dhikr's own count and changes it only
       when a chip is actually tapped */
    customTargetTouched = false;
    customTargetChoice = editing &&
        Object.prototype.hasOwnProperty.call(
          tasbihState.customTargets, editing)
      ? tasbihState.customTargets[editing] : 0;
    paintCustomTargetChips();
    noteInput.value = editing
      ? (tasbihState.customNotes[editing] || "") : "";
    formNote.textContent = editing
      ? "عدّل هدفك أو ملاحظتك إن أردت؛ بدون حد يعني بلا نسبة مخترعة."
      : "اختر هدفك إن أردت، أو اتركه بدون حد.";
    input.value = editing || "";
    form.hidden = false;
    refreshAuto(); /* pause counting while editing a dhikr */
    form.scrollIntoView({block: "nearest"});
    input.focus();
  }
  function closeCustomForm(){
    form.hidden = true;
    editingDhikr = null;
    input.value = "";
    noteInput.value = "";
    customTargetTouched = false;
    /* Next tick, so a submit finishes saving the new dhikr first */
    setTimeout(refreshAuto, 0);
  }
  document.getElementById("customDhikrCancel").addEventListener("click", closeCustomForm);
  document.getElementById("dhikrSelectBtn").addEventListener("click", function(){
    if (dhikrSheetOpen) closeDhikrSheet();
    else {
      document.getElementById("dhikrSearch").value = "";
      buildDhikrList();
      openDhikrSheet();
    }
  });
  document.getElementById("dhikrSheetClose").addEventListener("click", closeDhikrSheet);
  document.getElementById("dhikrSheetBackdrop").addEventListener("click", closeDhikrSheet);
  document.getElementById("customDhikrAdd").addEventListener("click", function(){
    closeDhikrSheet();
    openCustomForm(null);
  });
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && tasbihSettingsOpen) closeTasbihSettings();
    else if (e.key === "Escape" && dhikrSheetOpen) closeDhikrSheet();
    else if (e.key === "Escape" && !extForm.hidden) closeExternalForm();
  });
  form.addEventListener("submit", function(event){
    event.preventDefault();
    var text = cleanDhikr(input.value);
    if (!text){
      formNote.textContent = "اكتب الذكر أولاً، ثم اضغط حفظ.";
      input.focus();
      return;
    }
    /* The count comes from the ready chips above (1/3/7/10/33/
       100); editing changes it only when a chip was tapped, so
       a custom number set in the settings is never lost by
       merely renaming. The optional note stays on the device */
    var note = String(noteInput.value || "")
      .replace(/\s+/g, " ").trim().slice(0, 80);
    var existing = findDhikr(text);
    if (editingDhikr){
      var old = editingDhikr;
      if (existing && existing !== old){
        /* Edited into a dhikr that already exists: merge the counts
           into it and drop the old custom entry */
        tasbihState.counts[existing] =
          (tasbihState.counts[existing] || 0) + (tasbihState.counts[old] || 0);
        delete tasbihState.counts[old];
        ensureDaily();
        tasbihState.daily.counts[existing] =
          (tasbihState.daily.counts[existing] || 0) +
          (tasbihState.daily.counts[old] || 0);
        delete tasbihState.daily.counts[old];
        moveDhikrHistory(old, existing);
        moveExternalLog(old, existing);
        moveCustomLog(old, existing);
        delete tasbihState.customTargets[old];
        if (tasbihState.customTargetUpdatedAt)
          delete tasbihState.customTargetUpdatedAt[old];
        if (isCustomDhikr(existing)){
          if (customTargetTouched)
            setPrivateGoal(existing, customTargetChoice);
          if (note) tasbihState.customNotes[existing] = note;
          else delete tasbihState.customNotes[existing];
        }
        delete tasbihState.customNotes[old];
        tasbihState.custom.splice(tasbihState.custom.indexOf(old), 1);
        tasbihState.dhikr = existing;
        closeCustomForm();
        buildDhikrList();
        renderTasbih();
        showToast("هذا الذكر موجود أصلاً، فجمعنا عدّاده في «" + existing + "»");
        return;
      }
      if (text !== old){
        tasbihState.custom[tasbihState.custom.indexOf(old)] = text;
        tasbihState.counts[text] =
          (tasbihState.counts[text] || 0) + (tasbihState.counts[old] || 0);
        delete tasbihState.counts[old];
        ensureDaily();
        tasbihState.daily.counts[text] =
          (tasbihState.daily.counts[text] || 0) +
          (tasbihState.daily.counts[old] || 0);
        delete tasbihState.daily.counts[old];
        moveDhikrHistory(old, text);
        moveExternalLog(old, text);
        moveCustomLog(old, text);
        /* The goal and the note follow the renamed dhikr */
        if (Object.prototype.hasOwnProperty.call(
              tasbihState.customTargets, old)){
          tasbihState.customTargets[text] = tasbihState.customTargets[old];
          if (!tasbihState.customTargetUpdatedAt)
            tasbihState.customTargetUpdatedAt = {};
          tasbihState.customTargetUpdatedAt[text] =
            tasbihState.customTargetUpdatedAt[old] || Date.now();
        }
        delete tasbihState.customTargets[old];
        if (tasbihState.customTargetUpdatedAt)
          delete tasbihState.customTargetUpdatedAt[old];
        delete tasbihState.customNotes[old];
      }
      if (customTargetTouched){
        setPrivateGoal(text, customTargetChoice);
      }
      if (note) tasbihState.customNotes[text] = note;
      else delete tasbihState.customNotes[text];
      tasbihState.dhikr = text;
      saveDeviceState();
      closeCustomForm();
      buildDhikrList();
      renderTasbih();
      showToast("تم تعديل ذكرك «" + text + "»");
      return;
    }
    if (existing){
      tasbihState.dhikr = existing;
      closeCustomForm();
      buildDhikrList();
      renderTasbih();
      showToast("هذا الذكر موجود أصلاً بين الأذكار، فاخترناه لك");
      return;
    }
    if (tasbihState.custom.length >= 30){
      formNote.textContent = "وصلت إلى حدّ الأذكار الخاصة (30 ذكراً) — احذف ذكراً قديماً لتضيف غيره.";
      return;
    }
    tasbihState.custom.push(text);
    setPrivateGoal(text, customTargetChoice);
    if (note) tasbihState.customNotes[text] = note;
    tasbihState.dhikr = text;
    closeCustomForm();
    buildDhikrList();
    renderTasbih();
    if (typeof renderDailyIstighfar === "function")
      renderDailyIstighfar();
    saveDeviceState();
    showToast(customTargetChoice > 0
      ? "أُضيف ذكرك «" + text + "» بهدف " + customTargetChoice
      : "أُضيف ذكرك «" + text + "» بدون حد");
  });
  var customSettingsArmed = null;
  var privateGoalName = "";
  function renderPrivateGoalControls(){
    var select = document.getElementById("privateGoalSelect");
    var controls = document.getElementById("privateGoalControls");
    var empty = document.getElementById("privateGoalEmpty");
    if (!select || !controls || !empty) return;
    if (!tasbihState.custom.length){
      privateGoalName = "";
      select.replaceChildren();
      select.hidden = true;
      controls.hidden = true;
      empty.hidden = false;
      return;
    }
    if (tasbihState.custom.indexOf(privateGoalName) === -1)
      privateGoalName = isCustomDhikr(tasbihState.dhikr)
        ? tasbihState.dhikr : tasbihState.custom[0];
    select.hidden = false;
    controls.hidden = false;
    empty.hidden = true;
    select.replaceChildren();
    tasbihState.custom.forEach(function(name){
      var option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      option.selected = name === privateGoalName;
      select.appendChild(option);
    });
    var goal = targetForDhikr(privateGoalName);
    document.querySelectorAll("#privateGoalTargets button")
      .forEach(function(chip){
        chip.setAttribute("aria-pressed",
          parseInt(chip.getAttribute("data-private-target"), 10) === goal
            ? "true" : "false");
      });
    var input = document.getElementById("privateGoalCustom");
    if (input && document.activeElement !== input){
      var custom = [0, 33, 100, 500, 1000].indexOf(goal) === -1;
      input.value = custom ? String(goal) : "";
      var row = input.closest(".goal-custom");
      if (row) row.classList.toggle("active", custom);
    }
  }
  window.renderPrivateGoalControls = renderPrivateGoalControls;
  function renderCustomSettings(){
    var list = document.getElementById("customSettingsList");
    if (!list) return;
    renderPrivateGoalControls();
    list.textContent = "";
    if (!tasbihState.custom.length){
      var empty = document.createElement("p");
      empty.className = "profile-session-empty";
      empty.textContent = "لسا ما أضفت ذكراً خاصاً.";
      list.appendChild(empty); return;
    }
    tasbihState.custom.forEach(function(dhikr){
      var row = document.createElement("div"); row.className = "custom-settings-row";
      var main = document.createElement("button");
      main.type = "button"; main.className = "custom-settings-main";
      var name = document.createElement("strong"); name.textContent = dhikr;
      var meta = document.createElement("small");
      var goal = targetForDhikr(dhikr);
      meta.textContent = (dhikr === tasbihState.dhikr ? "الذكر الحالي • " : "") +
        (goal > 0 ? "هدفك " + goal : "بدون حد") +
        (tasbihState.customNotes[dhikr] ? " • " + tasbihState.customNotes[dhikr] : "");
      main.append(name, meta);
      main.addEventListener("click", function(){
        tasbihState.dhikr = dhikr; privateGoalName = dhikr;
        buildDhikrList(); renderTasbih();
        saveDeviceState(); closeTasbihSettings();
      });
      var edit = document.createElement("button");
      edit.type = "button"; edit.className = "dhikr-row-btn"; edit.textContent = "تعديل";
      edit.addEventListener("click", function(){
        closeTasbihSettings(); openCustomForm(dhikr);
      });
      var del = document.createElement("button");
      del.type = "button"; del.className = "dhikr-row-btn danger";
      del.textContent = customSettingsArmed === dhikr ? "متأكد؟" : "حذف";
      del.addEventListener("click", function(){
        if (customSettingsArmed !== dhikr){
          customSettingsArmed = dhikr; renderCustomSettings();
          setTimeout(function(){
            if (customSettingsArmed === dhikr){ customSettingsArmed = null; renderCustomSettings(); }
          }, 3000); return;
        }
        tasbihState.custom.splice(tasbihState.custom.indexOf(dhikr), 1);
        delete tasbihState.counts[dhikr]; ensureDaily();
        delete tasbihState.daily.counts[dhikr]; deleteDhikrHistory(dhikr);
        tasbihState.externalLog = tasbihState.externalLog.filter(function(entry){ return entry.dhikr !== dhikr; });
        tasbihState.customLog = tasbihState.customLog.filter(function(entry){ return entry.dhikr !== dhikr; });
        delete tasbihState.customTargets[dhikr];
        if (tasbihState.customTargetUpdatedAt)
          delete tasbihState.customTargetUpdatedAt[dhikr];
        delete tasbihState.customNotes[dhikr];
        if (tasbihState.dhikr === dhikr) tasbihState.dhikr = DHIKRS[0];
        customSettingsArmed = null; buildDhikrList(); renderCustomSettings();
        renderTasbih(); saveDeviceState(); showToast("حُذف ذكرك «" + dhikr + "»");
      });
      row.append(main, edit, del); list.appendChild(row);
    });
  }
  window.renderCustomDhikrSettings = renderCustomSettings;
  document.getElementById("customSettingsAdd").addEventListener("click", function(){
    closeTasbihSettings(); openCustomForm(null);
  });
  buildDhikrList();
  renderCustomSettings();
  document.querySelectorAll("#tasbihTargets button").forEach(function(chip){
    chip.addEventListener("click", function(){
      var chosen = parseInt(chip.getAttribute("data-target"), 10);
      /* هذا الشريط لهدف المسبحة العام وحده، مهما كان الذكر
         الحالي؛ هدف الخاص له شريطه المستقل أسفل */
      setGeneralGoal(chosen);
      /* الجاهز وحده يكفي: فراغ المخصص يبقى خالياً بلا خطأ */
      document.getElementById("tasbihCustomTarget").value = "";
      renderTasbih();
      if (window.renderCustomDhikrSettings) renderCustomSettings();
      saveDeviceState();
      refreshAuto();
      scheduleTasbihSettingsAutoClose();
    });
  });
  /* «عدد مخصص» لهدف المسبحة العام وحده، مهما كان الذكر
     الحالي. Arabic-Indic digits are accepted too */
  document.getElementById("tasbihCustomTargetForm")
    .addEventListener("submit", function(e){
      e.preventDefault();
      var input = document.getElementById("tasbihCustomTarget");
      var raw = String(input.value || "")
        .replace(/[٠-٩]/g, function(d){ return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
        .replace(/[۰-۹]/g, function(d){ return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); })
        .replace(/[^0-9]/g, "");
      var chosen = parseInt(raw, 10);
      if (!raw){
        /* فراغ خالٍ مع هدف جاهز مختار: الهدف محفوظ، بلا خطأ */
        renderTasbih();
        saveDeviceState();
        showToast("هدف المسبحة العام محفوظ كما اخترته ✓");
        input.blur();
        scheduleTasbihSettingsAutoClose();
        return;
      }
      if (!isFinite(chosen) || chosen < 1){
        showToast("اكتب عدداً صحيحاً أكبر من صفر");
        input.focus();
        return;
      }
      if (chosen > 999999) chosen = 999999;
      setGeneralGoal(chosen);
      input.value = String(chosen);
      renderTasbih();
      if (window.renderCustomDhikrSettings) renderCustomSettings();
      refreshAuto();
      saveDeviceState();
      showToast("صار هدف المسبحة العام " + chosen);
      input.blur();
      scheduleTasbihSettingsAutoClose();
    });
  document.getElementById("privateGoalSelect")
    .addEventListener("change", function(){
      privateGoalName = this.value;
      renderPrivateGoalControls();
    });
  document.querySelectorAll("#privateGoalTargets button")
    .forEach(function(chip){
      chip.addEventListener("click", function(){
        var chosen = parseInt(
          chip.getAttribute("data-private-target"), 10);
        if (!setPrivateGoal(privateGoalName, chosen)) return;
        document.getElementById("privateGoalCustom").value = "";
        buildDhikrList();
        renderTasbih();
        renderCustomSettings();
        refreshAuto();
        saveDeviceState();
        showToast(chosen > 0
          ? "صار هدف الورد الخاص «" + privateGoalName + "» " + chosen
          : "صار الورد الخاص «" + privateGoalName + "» بدون حد");
        scheduleTasbihSettingsAutoClose();
      });
    });
  document.getElementById("privateGoalCustomForm")
    .addEventListener("submit", function(e){
      e.preventDefault();
      var input = document.getElementById("privateGoalCustom");
      var raw = String(input.value || "")
        .replace(/[٠-٩]/g, function(d){ return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
        .replace(/[۰-۹]/g, function(d){ return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); })
        .replace(/[^0-9]/g, "");
      if (!raw){
        renderPrivateGoalControls();
        saveDeviceState();
        showToast("هدف الورد الخاص محفوظ كما اخترته ✓");
        input.blur();
        scheduleTasbihSettingsAutoClose();
        return;
      }
      var chosen = parseInt(raw, 10);
      if (!isFinite(chosen) || chosen < 1){
        showToast("اكتب عدداً صحيحاً أكبر من صفر");
        input.focus();
        return;
      }
      if (chosen > 999999) chosen = 999999;
      if (!setPrivateGoal(privateGoalName, chosen)) return;
      input.value = String(chosen);
      buildDhikrList();
      renderTasbih();
      renderCustomSettings();
      refreshAuto();
      saveDeviceState();
      showToast("صار هدف الورد الخاص «" + privateGoalName + "» " + chosen);
      input.blur();
      scheduleTasbihSettingsAutoClose();
    });
  /* «الرقم الكبير»: cycle count or today's total, applied at once
     and saved on the device */
  document.querySelectorAll("[data-big-number]").forEach(function(btn){
    btn.addEventListener("click", function(){
      tasbihState.bigNumber = btn.getAttribute("data-big-number");
      renderTasbih();
      scheduleTasbihSettingsAutoClose();
    });
  });
  /* «شكل المسبحة»: star or beads, applied at once
     and saved on the device; choosing one closes the settings
     sheet right away, landing straight on the tasbih itself —
     Ahmad: «لما اضغط على اختيار نوع معين مباشرة ينقلني للمسبحة» */
  var TASBIH_SHAPE_NAMES = {star: "النجمة", beads: "الخرز",
    dots: "بقى والنقاط"};
  document.querySelectorAll("[data-tasbih-shape]").forEach(function(btn){
    btn.addEventListener("click", function(){
      tasbihState.shape = btn.getAttribute("data-tasbih-shape");
      renderTasbih();
      saveDeviceState();
      closeTasbihSettings();
      showToast("صار شكل المسبحة: " + TASBIH_SHAPE_NAMES[tasbihState.shape]);
    });
  });
  document.getElementById("tasbihTap").addEventListener("click", function(){
    incrementTasbih(false);
  });
  var resetArmedUntil = 0;
  var resetArmedMode = "";
  var resetBtn = document.getElementById("tasbihReset");
  function disarmReset(){
    resetArmedUntil = 0;
    resetArmedMode = "";
    resetBtn.classList.remove("armed");
    resetBtn.title = "تصفير العدّاد";
    resetBtn.setAttribute("aria-label", "تصفير عدّاد الذكر الحالي");
    document.getElementById("tasbihResetLabel").textContent = "تصفير العدّاد";
  }
  resetBtn.addEventListener("click", function(){
    /* Reset zeroes only the current counter (this dhikr's cycle and
       rounds). Today's counts and the week's history are the
       statistics, and they stay exactly as they were — Ahmad's
       rule after a reset wiped his statistics: «التصفير لازم
       يصفّر العدّ الحالي بس، والإحصائية تضل محفوظة». When the big
       number shows «مجموع اليوم» it therefore stays standing after
       a reset (his screenshot: cycle 0 / 33, big number 4), which
       read as «تصفير المسبحة ما بصفر» until he clarified «صفّر بس
       لأني ما كنت حاط خيار دورة» — so in that mode the button and
       the toasts now say plainly that only the cycle zeroes and
       the big number is today's preserved total */
    var showDaily = tasbihState.bigNumber === "daily";
    var daily = dailyTotal();
    if (!tasbihTotal()){
      showToast(showDaily && daily
        ? "الدورة صفر أصلاً — الرقم الكبير " + daily +
          " هو مجموع اليوم"
        : "عدّاد «" + tasbihState.dhikr + "» صفر أصلاً");
      return;
    }
    if (Date.now() > resetArmedUntil ||
        resetArmedMode !== tasbihState.bigNumber){
      resetArmedUntil = Date.now() + 3000;
      resetArmedMode = tasbihState.bigNumber;
      resetBtn.classList.add("armed");
      resetBtn.title = "اضغط مرة أخرى للتصفير";
      resetBtn.setAttribute("aria-label",
        "اضغط مرة أخرى لتأكيد تصفير دورة «" + tasbihState.dhikr + "»" +
        (showDaily ? " فقط، ومجموع اليوم يبقى كما هو" : ""));
      document.getElementById("tasbihResetLabel").textContent = showDaily
        ? "اضغط مرة أخرى لتصفير الدورة فقط"
        : "اضغط مرة أخرى لتصفير الدورة";
      showToast(showDaily
        ? "اضغط مرة أخرى لتصفير الدورة — مجموع اليوم يبقى كما هو"
        : "اضغط «تصفير العدّاد» مرة أخرى للتأكيد");
      setTimeout(function(){
        if (Date.now() > resetArmedUntil) disarmReset();
      }, 3100);
      return;
    }
    tasbihState.counts[tasbihState.dhikr] = 0;
    renderTasbih();
    disarmReset();
    refreshAuto();
    showToast(showDaily
      ? "صُفّرت الدورة — الرقم الكبير يعرض مجموع اليوم، وإحصائيتك كما هي"
      : "صُفّر عدّاد «" + tasbihState.dhikr +
        "» — وإحصائيتك كما هي");
  });

  /* Auto-count controls live in the settings sheet alone. Every
     change applies at once; counting itself pauses while the sheet
     is open and resumes on close if enabled, with a word on close
     so the participant knows it is running (or stopped) */
  /* The settings tab hugs the right edge and slides up/down that
     edge only — never right or left (Ahmad's rule); a plain tap
     still opens the settings, and the chosen height is saved on
     the device */
  var settingsFab = document.getElementById("tasbihSettingsBtn");
  var settingsDrag = null;
  var suppressSettingsClick = false;
  function clampSettingsFabY(y){
    var bar = document.querySelector(".bottom-bar");
    var maxY = Math.max(8, window.innerHeight - settingsFab.offsetHeight -
      (bar ? bar.offsetHeight : 82) - 20);
    return Math.min(maxY, Math.max(8, y));
  }
  function placeSettingsFab(y){
    var top = clampSettingsFabY(y);
    /* Pinned to the right edge: only the height ever changes */
    settingsFab.style.left = "auto";
    settingsFab.style.right = "0px";
    settingsFab.style.top = top + "px";
    return top;
  }
  if (typeof deviceState.settingsFabY === "number" &&
      isFinite(deviceState.settingsFabY))
    placeSettingsFab(deviceState.settingsFabY);
  settingsFab.addEventListener("pointerdown", function(e){
    if (e.pointerType === "mouse" && e.button !== 0) return;
    var rect = settingsFab.getBoundingClientRect();
    settingsDrag = {
      id: e.pointerId, startY: e.clientY,
      origY: rect.top, moved: false
    };
    try { settingsFab.setPointerCapture(e.pointerId); } catch(err){}
  });
  settingsFab.addEventListener("pointermove", function(e){
    if (!settingsDrag || e.pointerId !== settingsDrag.id) return;
    /* Vertical movement only: sideways drags never move the tab */
    var dy = e.clientY - settingsDrag.startY;
    if (!settingsDrag.moved && Math.abs(dy) < 8) return;
    settingsDrag.moved = true;
    settingsFab.classList.add("dragging");
    placeSettingsFab(settingsDrag.origY + dy);
  });
  function endSettingsDrag(e){
    if (!settingsDrag || e.pointerId !== settingsDrag.id) return;
    var wasDrag = settingsDrag.moved;
    settingsDrag = null;
    settingsFab.classList.remove("dragging");
    if (wasDrag){
      suppressSettingsClick = true;
      var rect = settingsFab.getBoundingClientRect();
      deviceState.settingsFabY = placeSettingsFab(rect.top);
      saveDeviceState();
      showToast("ثُبّت مكان زر الإعدادات هنا");
    }
  }
  settingsFab.addEventListener("pointerup", endSettingsDrag);
  settingsFab.addEventListener("pointercancel", endSettingsDrag);
  /* Up/down arrow keys nudge it too, for keyboard visitors */
  settingsFab.addEventListener("keydown", function(e){
    var step = e.shiftKey ? 28 : 12;
    var y = settingsFab.getBoundingClientRect().top;
    if (e.key === "ArrowUp") y -= step;
    else if (e.key === "ArrowDown") y += step;
    else return;
    e.preventDefault();
    deviceState.settingsFabY = placeSettingsFab(y);
    saveDeviceState();
  });
  window.addEventListener("resize", function(){
    if (!settingsFab.style.top) return; /* still at its default height */
    placeSettingsFab(settingsFab.getBoundingClientRect().top);
  });
  settingsFab.addEventListener("click", function(){
    if (suppressSettingsClick){ suppressSettingsClick = false; return; }
    openTasbihSettings();
  });
  document.getElementById("tasbihSettingsClose")
    .addEventListener("click", closeTasbihSettings);
  document.getElementById("tasbihSettingsBackdrop")
    .addEventListener("click", closeTasbihSettings);
  document.getElementById("tasbihSettingsDone")
    .addEventListener("click", closeTasbihSettings);
  document.getElementById("autoEnableSwitch")
    .addEventListener("click", function(){
      var on = !tasbihState.auto.enabled;
      autoCloseAnnounce = on ? "on" : "off";
      setAutoEnabled(on, false);
      scheduleTasbihSettingsAutoClose();
    });
  document.querySelectorAll("[data-auto-speed]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var value = btn.getAttribute("data-auto-speed");
      if (value === "manual"){
        tasbihState.auto.mode = "manual";
      } else {
        tasbihState.auto.speed = value;
        tasbihState.auto.mode = "auto";
      }
      renderAutoSettings();
      if (value !== "manual") scheduleTasbihSettingsAutoClose();
    });
  });
  var manualInput = document.getElementById("manualDurationInput");
  function setManualSeconds(value){
    var n = parseFloat(String(value)
      .replace(/[٠-٩]/g, function(d){ return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .replace(/[۰-۹]/g, function(d){ return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); })
      .replace(",", "."));
    if (!isFinite(n)) n = tasbihState.auto.manualSeconds;
    tasbihState.auto.manualSeconds =
      Math.min(60, Math.max(0.5, Math.round(n * 10) / 10));
    tasbihState.auto.mode = "manual";
    renderAutoSettings();
  }
  manualInput.addEventListener("change", function(){
    setManualSeconds(manualInput.value);
    manualInput.value = formatSeconds(tasbihState.auto.manualSeconds);
    scheduleTasbihSettingsAutoClose();
  });
  document.getElementById("manualDurationDown")
    .addEventListener("click", function(){
      setManualSeconds(tasbihState.auto.manualSeconds - 0.5);
      scheduleTasbihSettingsAutoClose();
    });
  document.getElementById("manualDurationUp")
    .addEventListener("click", function(){
      setManualSeconds(tasbihState.auto.manualSeconds + 0.5);
      scheduleTasbihSettingsAutoClose();
    });
  document.getElementById("atGoalSwitch")
    .addEventListener("click", function(){
      tasbihState.auto.atGoal =
        tasbihState.auto.atGoal === "stop" ? "continue" : "stop";
      renderAutoSettings();
      scheduleTasbihSettingsAutoClose();
    });
  /* Counting extras: cycle vibration, applied at once with a
     small preview */
  document.getElementById("vibrateSwitch")
    .addEventListener("click", function(){
      tasbihState.vibrate = !tasbihState.vibrate;
      renderExtrasSettings();
      if (tasbihState.vibrate && navigator.vibrate)
        navigator.vibrate(35);
      scheduleTasbihSettingsAutoClose();
    });
  renderTasbih();
})();

/* Arabic search normalisation (city picker): strip diacritics and
   unify letter forms so typing matches either spelling */
function normalizeArabic(s){
  return String(s)
    .replace(/[ً-ٰٟۖ-ۭ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

/* ---------- Statistics («إحصائيتي») ----------
   The small statistic inside the home «سبّح واستغفر» card opens this
   dedicated page: the week's coloured columns with «المزيد», and the
   daily wird's reading — today and the last seven days. Wird reading
   is logged per date and saved on the device, so completing the wird
   enters the statistics and an unfinished wird shows as «لم يكتمل
   بعد» with what remains */
var DAY_KEYS = ["sunday", "monday", "tuesday", "wednesday",
  "thursday", "friday", "saturday"];
function todayDayKey(){ return DAY_KEYS[new Date().getDay()]; }

var wirdHistory = (function(){
  var saved = storedObject("wirdHistory");
  var clean = {};
  var cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 60);
  cutoff.setHours(0, 0, 0, 0);
  Object.keys(saved).forEach(function(key){
    var parts = key.split("|");
    var entry = saved[key];
    if (parts.length !== 2 || !WIRDS[parts[1]] ||
        !entry || typeof entry !== "object") return;
    var when = parts[0].split("-");
    if (when.length !== 3) return;
    if (new Date(+when[0], +when[1] - 1, +when[2]) < cutoff) return;
    var total = WIRDS[parts[1]].length;
    var read = Math.max(0, Math.min(total, Math.floor(Number(entry.read)) || 0));
    clean[key] = {read: read, total: total, done: read === total};
  });
  return clean;
})();
function recordWirdHistory(dayName){
  var total = WIRDS[dayName].length;
  var read = (readState[dayName] || []).filter(Boolean).length;
  var dateKey = readingDateKey(new Date());
  wirdHistory[dateKey + "|" + dayName] =
    {read: read, total: total, done: read === total};
  var anyDone = Object.keys(wirdHistory).some(function(key){
    return key.split("|")[0] === dateKey && wirdHistory[key].done;
  });
  var changed = markDoneDate(dailyWirdDoneDates, dateKey, anyDone);
  saveDeviceState();
  if (changed && anyDone) requestImmediateParticipantSync();
}
/* بذرة من سجل الورد المحفوظ قبل حقول التواريخ الصريحة */
Object.keys(wirdHistory).forEach(function(key){
  if (wirdHistory[key].done)
    markDoneDate(dailyWirdDoneDates, key.split("|")[0], true);
});
/* How far through a given date's wird the visitor got */
function wirdProgressFor(date){
  var dayName = DAY_KEYS[date.getDay()];
  var total = WIRDS[dayName].length;
  var entry = wirdHistory[readingDateKey(date) + "|" + dayName];
  if (entry && isFinite(entry.read)){
    var read = Math.max(0, Math.min(total, Math.floor(entry.read)));
    return {day: dayName, read: read, total: total,
      done: read === total, recorded: true};
  }
  if (readingDateKey(date) === readingDateKey(new Date())){
    var marks = readState[dayName] || freshReading(total);
    var todayRead = marks.filter(Boolean).length;
    return {day: dayName, read: todayRead, total: total,
      done: todayRead === total, recorded: todayRead > 0};
  }
  return {day: dayName, read: 0, total: total, done: false,
    recorded: false};
}
function wirdProgressToday(){ return wirdProgressFor(new Date()); }

/* The last seven days of tasbih counts, shared by the home strip
   and the statistics page */
var STATS_COLORS = ["#159a4c", "#0e7c86", "#7a9a3d", "#2e8b6e",
  "#c19a4b", "#4c9a6c", "#0b5a43"];
function statsWeekData(){
  ensureDaily();
  var days = [], max = 0, total = 0;
  for (var i = 6; i >= 0; i--){
    var d = new Date();
    d.setDate(d.getDate() - i);
    var key = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    var count = tasbihState.history[key] || 0;
    days.push({date: d, name: i === 0 ? "اليوم" : WEEK_DAY_NAMES[d.getDay()],
      fullName: DAY_NAMES[DAY_KEYS[d.getDay()]], count: count,
      today: i === 0});
    if (count > max) max = count;
    total += count;
  }
  return {days: days, max: max, total: total};
}
function statsStreak(){
  ensureDaily();
  var streak = 0;
  var d = new Date();
  function countOn(date){
    var key = date.getFullYear() + "-" + (date.getMonth() + 1) +
      "-" + date.getDate();
    return tasbihState.history[key] || 0;
  }
  if (!countOn(d)) d.setDate(d.getDate() - 1);
  while (countOn(d) > 0 && streak < 400){
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

/* The daily-wird card on the home screen shows where today's
   wird stands — not started, part read (from the saved progress),
   or done — each in its own dress («تختلف قبل أو بعد القراءة»),
   and its tap opens the wird itself. The detailed statistics
   live in the main menu and the adhkar settings */
function renderHomeWird(){
  var label = document.getElementById("startTodayLabel");
  var btn = document.getElementById("startToday");
  if (!label || !btn) return;
  var wp = wirdProgressToday();
  var dayName = DAY_NAMES[wp.day];
  var state = wp.done ? "done" : wp.read > 0 ? "doing" : "todo";
  btn.classList.remove("is-todo", "is-doing", "is-done");
  btn.classList.add("is-" + state);
  if (btn.parentNode) btn.parentNode.classList.toggle("is-done", wp.done);
  /* اليوم مكتوب في ورقة التاريخ بجانبه، فلا يتكرر في
     كلام الورد: حالة، ونداء، وزر — كلٌّ مرة واحدة */
  document.getElementById("startTodayKicker").textContent =
    state === "done" ? "ورد اليوم اكتمل ✓"
    : state === "doing" ? "ورد اليوم لم يكتمل بعد"
    : "ورد اليوم";
  label.textContent =
    state === "done" ? "بارك الله فيك"
    : state === "doing" ? "أكمل وردك"
    : "ابدأ وردك";
  document.getElementById("startTodaySub").textContent =
    state === "done" ? "أتممت ورد " + dayName
    : state === "doing" ? "قرأت " + wp.read + " من " + wp.total
    : "ابدأ يومك بالاستغفار";
  document.getElementById("startTodayPill").textContent =
    state === "done" ? "تقبّل الله منك"
    : state === "doing" ? "أكمل القراءة ←"
    : "ابدأ الآن ←";
  document.getElementById("startTodayBar").style.width =
    (wp.total ? Math.round(wp.read / wp.total * 100) : 0) + "%";
  btn.setAttribute("aria-label",
    "ورد " + dayName + " — " + label.textContent +
    "، قرأت " + wp.read + " من " + wp.total +
    (state === "done" ? " — اضغط لقراءته مرة أخرى" : ""));
}

/* Friday's card on the home page, Fridays alone («الجمعة خليها
   فقط بطاقة على الرئيسية»، «فقط بدون ارتباط»): shown only when
   today is Friday, and linked to nothing — no tap action at all */
function renderFridayCard(){
  var card = document.getElementById("fridayCard");
  if (!card) return;
  var isFriday = new Date().getDay() === 5;
  card.hidden = !isFriday;
  /* الخانة نفسها تتبع اليوم: في غير الجمعة غائبة عن
     الرئيسية تماماً (تظهر باهتة في التخصيص وحده لترتيبها)،
     ويوم الجمعة حاضرة كباقي البطاقات — كانت الخانة تبقى
     «غائبة» من لحظة البناء فلا تظهر حتى يومها */
  var slot = card.closest ? card.closest(".home-slot") : null;
  if (slot){
    var wasAway = slot.classList.contains("is-away");
    slot.classList.toggle("is-away", !isFriday);
    if (wasAway !== !isFriday &&
        typeof layoutHome === "function" &&
        typeof homeSlots !== "undefined" && homeSlots.length)
      layoutHome(false);
  }
}

/* The wide statistics card under the date and the wird card, like
   Ahmad's drawing: today's count, the week's total and the streak
   over the week's little columns (today in gold), read from the
   same saved history as «إحصائيتي». Its tap opens that page in
   full, and one back returns home */
function homeStatNumber(n){
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function renderHomeStats(){
  var card = document.getElementById("homeStats");
  if (!card) return;
  var week = statsWeekData();
  var days = week.days, max = week.max, total = week.total;
  var today = days[6].count;
  var streak = statsStreak();
  document.getElementById("homeStatToday").textContent =
    homeStatNumber(today);
  document.getElementById("homeStatWeek").textContent =
    homeStatNumber(total);
  document.getElementById("homeStatStreak").textContent =
    homeStatNumber(streak);
  document.getElementById("homeStatStreakUnit").textContent =
    streak === 2 ? "يوما مداومة"
    : streak >= 3 && streak <= 10 ? "أيام مداومة"
    : "يوم مداومة";
  var bars = document.getElementById("homeStatsBars");
  bars.innerHTML = "";
  days.forEach(function(day, idx){
    var col = document.createElement("span");
    col.className = "home-bar-day" + (day.today ? " today" : "");
    var wrap = document.createElement("span");
    wrap.className = "home-bar-wrap";
    var bar = document.createElement("span");
    bar.className = "home-bar";
    if (!day.today)
      bar.style.background = "linear-gradient(180deg," +
        STATS_COLORS[idx] + "cc," + STATS_COLORS[idx] + ")";
    bar.style.height =
      (max ? Math.max(10, Math.round(day.count / max * 100)) : 10) + "%";
    wrap.appendChild(bar);
    var name = document.createElement("small");
    var full = document.createElement("span");
    full.className = "bar-day-full";
    full.textContent = day.name;
    var short = document.createElement("span");
    short.className = "bar-day-short";
    short.textContent = day.today ? "اليوم" :
      ({"أحد": "ح", "اثنين": "ن", "ثلاثاء": "ث", "أربعاء": "ر",
        "خميس": "خ", "جمعة": "ج", "سبت": "س"}[day.name] || day.name);
    name.appendChild(full);
    name.appendChild(short);
    col.appendChild(wrap);
    col.appendChild(name);
    bars.appendChild(col);
  });
  document.getElementById("homeStatsEmpty").hidden = total > 0;
  card.setAttribute("aria-label",
    "إحصائيتي: ذكر اليوم " + today + "، وذكر هذا الأسبوع " + total +
    "، والمداومة " + streak + " — اضغط لعرض التفاصيل");
}
document.getElementById("homeStats").addEventListener("click", function(){
  openProfileStats();
});

/* إحصائيات المشارك بأربعة تصنيفات: الورد اليومي واللطيف
   صباحاً/مساءً بنفس التصنيفات (أنجز اليوم، أيام الالتزام،
   السلسلة)، والمسبحة والورد الخاص بنفس التصنيفات (عدّ
   اليوم، هدف المشارك، النسبة عليه وبلا هدف لا نسبة)
   وعدّاهما وهدفاهما منفصلان، والمجموع العام منهما معاً
   اليوم/الأسبوع/الشهر بجانب بعض ورسمه بفلتر أسبوعي/شهري */
var statsRange = "week";
function statsSplitByDate(){
  ensureDaily();
  var byDate = {};
  function put(iso, tasbih, custom){
    if (!iso) return;
    if (!byDate[iso]) byDate[iso] = {tasbih: 0, custom: 0};
    byDate[iso].tasbih = Math.max(byDate[iso].tasbih, tasbih || 0);
    byDate[iso].custom = Math.max(byDate[iso].custom, custom || 0);
  }
  Object.keys(tasbihState.splitHistory || {}).forEach(function(key){
    var entry = tasbihState.splitHistory[key] || {};
    put(normalizeIsoDateKey(key), entry.tasbih, entry.custom);
  });
  /* اليوم من عدّ اليوم نفسه إن كان أكبر من المسجل */
  var todayTasbih = 0, todayCustom = 0;
  Object.keys(tasbihState.daily.counts).forEach(function(name){
    if (isCustomDhikr(name))
      todayCustom += tasbihState.daily.counts[name] || 0;
    else todayTasbih += tasbihState.daily.counts[name] || 0;
  });
  /* عدّ اليوم هو المصدر، لا الأكبر بينه وبين سجل اليوم:
     الأكبر كان يحمل عدّاً قديماً بعد تصفير اليوم/تعديله */
  var todayIso = isoDateKey(new Date());
  byDate[todayIso] = {tasbih: todayTasbih, custom: todayCustom};
  if (!todayTasbih && !todayCustom) delete byDate[todayIso];
  return byDate;
}
function statsCalendarSums(byDate){
  var now = new Date();
  var todayIso = isoDateKey(now);
  var weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  var sums = {
    tasbih: {today: 0, week: 0, month: 0},
    custom: {today: 0, week: 0, month: 0},
    total: {today: 0, week: 0, month: 0}
  };
  Object.keys(byDate).forEach(function(iso){
    var parts = iso.split("-");
    var date = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    ["tasbih", "custom"].forEach(function(kind){
      var n = byDate[iso][kind] || 0;
      if (iso === todayIso) sums[kind].today += n;
      if (date >= new Date(weekStart.getFullYear(),
            weekStart.getMonth(), weekStart.getDate()) &&
          date <= new Date(now.getFullYear(), now.getMonth(),
            now.getDate()))
        sums[kind].week += n;
      if (date.getFullYear() === now.getFullYear() &&
          date.getMonth() === now.getMonth() &&
          date.getDate() <= now.getDate())
        sums[kind].month += n;
    });
  });
  ["today", "week", "month"].forEach(function(period){
    sums.total[period] = sums.tasbih[period] + sums.custom[period];
  });
  return sums;
}
function statsDoneStreak(dates, endIso){
  var set = {};
  dates.forEach(function(iso){ set[iso] = true; });
  var parts = endIso.split("-");
  var cursor = new Date(+parts[0], +parts[1] - 1, +parts[2]);
  if (!set[isoDateKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
  var streak = 0;
  while (set[isoDateKey(cursor)] && streak < 400){
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
function statsDayWord(n){
  return n === 1 ? "يوم واحد" : n === 2 ? "يومان"
    : n >= 3 && n <= 10 ? n + " أيام" : n + " يوماً";
}
function renderStats(){
  var byDate = statsSplitByDate();
  var sums = statsCalendarSums(byDate);
  var now = new Date();
  var todayIso = isoDateKey(now);
  document.getElementById("statTotalToday").textContent =
    homeStatNumber(sums.total.today);
  document.getElementById("statTotalWeek").textContent =
    homeStatNumber(sums.total.week);
  document.getElementById("statTotalMonth").textContent =
    homeStatNumber(sums.total.month);

  /* رسم المجموع: أسبوعياً عمود لكل يوم، وشهرياً عمود
     لكل أسبوع من الشهر، وكل عمود موسوم بقيمته واسم فترته */
  var columns = [];
  if (statsRange === "week"){
    var weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    for (var i = 0; i < 7; i++){
      var d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      var iso = isoDateKey(d);
      var entry = byDate[iso] || {tasbih: 0, custom: 0};
      columns.push({label: DAY_NAMES[DAY_KEYS[d.getDay()]],
        count: entry.tasbih + entry.custom,
        today: iso === todayIso, future: d > now});
    }
    document.getElementById("statsChartNote").textContent =
      "كل عمود يوم من هذا الأسبوع (الأحد إلى السبت)";
  } else {
    var lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .getDate();
    for (var start = 1; start <= lastDay; start += 7){
      var end = Math.min(start + 6, lastDay);
      var count = 0;
      for (var day = start; day <= end; day++){
        var mIso = isoDateKey(new Date(now.getFullYear(),
          now.getMonth(), day));
        var mEntry = byDate[mIso] || {tasbih: 0, custom: 0};
        count += mEntry.tasbih + mEntry.custom;
      }
      columns.push({label: start + "–" + end, count: count,
        today: now.getDate() >= start && now.getDate() <= end,
        future: start > now.getDate()});
    }
    document.getElementById("statsChartNote").textContent =
      "كل عمود أسبوع من هذا الشهر (بأيام الشهر)";
  }
  var max = 0;
  columns.forEach(function(col){ if (col.count > max) max = col.count; });
  var chart = document.getElementById("statsTotalChart");
  chart.innerHTML = "";
  columns.forEach(function(col){
    var el = document.createElement("div");
    el.className = "week-col" + (col.today ? " today" : "") +
      (col.count ? "" : " zero") + (col.future ? " future" : "");
    el.setAttribute("aria-label",
      col.label + ": " + homeStatNumber(col.count));
    var value = document.createElement("span");
    value.className = "week-col-value";
    value.textContent = homeStatNumber(col.count);
    var wrap = document.createElement("span");
    wrap.className = "week-bar-wrap";
    var bar = document.createElement("span");
    bar.className = "week-bar";
    bar.style.height = (max && col.count
      ? Math.max(12, Math.round(col.count / max * 112)) : 7) + "px";
    wrap.appendChild(bar);
    var name = document.createElement("span");
    name.className = "week-col-name";
    name.textContent = col.label;
    var dot = document.createElement("span");
    dot.className = "week-col-dot";
    dot.setAttribute("aria-hidden", "true");
    el.appendChild(value); el.appendChild(wrap);
    el.appendChild(name); el.appendChild(dot);
    chart.appendChild(el);
  });

  /* 1) الورد اليومي */
  var wpToday = wirdProgressToday();
  var dailyDates = dailyWirdDoneDates.slice();
  if (wpToday.done && dailyDates.indexOf(todayIso) === -1)
    dailyDates.push(todayIso);
  document.getElementById("statDailyDone").textContent =
    wpToday.done || dailyDates.indexOf(todayIso) !== -1
      ? "أنجزته ✓" : "لم يُنجز بعد";
  document.getElementById("statDailyCommitment").textContent =
    statsDayWord(dailyDates.length);
  document.getElementById("statDailyStreak").textContent =
    statsDayWord(statsDoneStreak(dailyDates, todayIso));

  /* 2) الورد اللطيف، فرعان كلٌّ بتصنيفاته */
  [["morning", "Morning", latifMorningDates],
   ["evening", "Evening", latifEveningDates]].forEach(function(branch){
    var period = branch[0], suffix = branch[1];
    var dates = branch[2].slice();
    var periodIso = normalizeIsoDateKey(adhkarDateKey(period));
    var progress = adhkarDoneCount(period);
    var doneNow = progress.done === progress.total;
    if (doneNow && dates.indexOf(periodIso) === -1)
      dates.push(periodIso);
    document.getElementById("statLatif" + suffix + "Done").textContent =
      doneNow || dates.indexOf(periodIso) !== -1
        ? "أنجزته ✓" : "لم يُنجز بعد";
    document.getElementById("statLatif" + suffix + "Commitment")
      .textContent = statsDayWord(dates.length);
    document.getElementById("statLatif" + suffix + "Streak")
      .textContent = statsDayWord(statsDoneStreak(dates, periodIso));
  });

  /* 3) المسبحة: عدّها وهدفها وحدهما */
  var tasbihGoal = tasbihState.target || 0;
  document.getElementById("statTasbihToday").textContent =
    homeStatNumber(sums.tasbih.today);
  document.getElementById("statTasbihGoal").textContent =
    tasbihGoal > 0 ? homeStatNumber(tasbihGoal) : "بدون هدف";
  document.getElementById("statTasbihPct").textContent =
    tasbihGoal > 0
      ? Math.round(sums.tasbih.today / tasbihGoal * 100) + "%"
      : "—";

  /* 4) الورد الخاص: عدّه وهدفه وحدهما، وسجل جلساته */
  var customGoal = 0, customGoalToday = 0, customNoGoalToday = 0;
  (tasbihState.custom || []).forEach(function(name){
    var goal = targetForDhikr(name);
    var todayForName = tasbihState.daily.counts[name] || 0;
    if (goal > 0){ customGoal += goal; customGoalToday += todayForName; }
    else customNoGoalToday += todayForName;
  });
  document.getElementById("statCustomToday").textContent =
    homeStatNumber(sums.custom.today);
  document.getElementById("statCustomGoal").textContent =
    customGoal > 0 ? homeStatNumber(customGoal) : "بدون هدف";
  document.getElementById("statCustomPct").textContent =
    customGoal > 0
      ? Math.round(customGoalToday / customGoal * 100) + "%" +
        (customNoGoalToday ? " (على ذي الهدف)" : "")
      : "—";
  if (typeof renderCustomSessions === "function")
    renderCustomSessions();
}
document.getElementById("statsRangeWeek")
  .addEventListener("click", function(){
    statsRange = "week";
    this.setAttribute("aria-pressed", "true");
    document.getElementById("statsRangeMonth")
      .setAttribute("aria-pressed", "false");
    renderStats();
  });
document.getElementById("statsRangeMonth")
  .addEventListener("click", function(){
    statsRange = "month";
    this.setAttribute("aria-pressed", "true");
    document.getElementById("statsRangeWeek")
      .setAttribute("aria-pressed", "false");
    renderStats();
  });

document.getElementById("incompleteResume").addEventListener("click", function(){
  var cards = document.querySelectorAll("#grid .card");
  for (var i = 0; i < cards.length; i++){
    if (!(readState[currentDay] || [])[i]){
      if (readMode === "cards"){
        wirdDeckGo(i, 1);
        ensureDeckVisible("grid");
      } else {
        cards[i].scrollIntoView({behavior: "smooth", block: "center"});
      }
      break;
    }
  }
});
var previousHomeHook = viewHooks.home;
viewHooks.home = function(opts){
  if (previousHomeHook) previousHomeHook(opts);
  renderHomeWird();
  renderFridayCard();
  renderHomeStats();
};
viewHooks.stats = function(){ renderStats(); };
renderHomeWird();
renderFridayCard();
renderHomeStats();

/* ---------- A different ayah or hadith on every visit ----------
   The home card greets each opening with another text in the virtue
   of istighfar, its source always written under it; «واحدة أخرى»
   brings the next one without leaving the page */
var VERSES = [
  {kind: "حديث شريف", src: "رواه البخاري",
   text: "سيدُ الاستغفار أن تقول: اللَّهُمَّ أنتَ رَبِّي لا إلهَ إلا أنتَ، خَلَقْتَنِي وأنا عَبْدُكَ، وأنا على عَهْدِكَ ووَعْدِكَ ما اسْتَطَعْتُ، أعُوذُ بِكَ مِن شَرِّ ما صَنَعْتُ، أبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وأبُوءُ بِذَنْبِي فاغْفِرْ لِي، فإنَّهُ لا يَغْفِرُ الذُّنُوبَ إلا أنتَ"},
  {kind: "آية كريمة", src: "سورة نوح، الآيات 10–12",
   text: "قال تعالى: ﴿فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا ۝ يُرْسِلِ السَّمَاءَ عَلَيْكُم مِّدْرَارًا ۝ وَيُمْدِدْكُم بِأَمْوَالٍ وَبَنِينَ وَيَجْعَل لَّكُمْ جَنَّاتٍ وَيَجْعَل لَّكُمْ أَنْهَارًا﴾"},
  {kind: "حديث شريف", src: "رواه أبو داود",
   text: "قالَ رَسُولُ اللَّهِ صلى الله عليه وسلم: منْ لَزِم الاسْتِغْفَار، جَعَلَ اللَّه لَهُ مِنْ كُلِّ ضِيقٍ مخْرجًا، ومنْ كُلِّ هَمٍّ فَرجًا، وَرَزَقَهُ مِنْ حيْثُ لاَ يَحْتَسِبُ"},
  {kind: "آية كريمة", src: "سورة النساء، الآية 110",
   text: "قال تعالى: ﴿وَمَن يَعْمَلْ سُوءًا أَوْ يَظْلِمْ نَفْسَهُ ثُمَّ يَسْتَغْفِرِ اللَّهَ يَجِدِ اللَّهَ غَفُورًا رَّحِيمًا﴾"},
  {kind: "حديث شريف", src: "رواه البخاري",
   text: "قالَ رَسُولُ اللَّهِ صلى الله عليه وسلم: واللَّهِ إنِّي لأَسْتَغْفِرُ اللَّهَ وأَتُوبُ إلَيْهِ في اليَومِ أكْثَرَ مِن سَبْعِينَ مَرَّةً"},
  {kind: "آية كريمة", src: "سورة آل عمران، الآية 135",
   text: "قال تعالى: ﴿وَالَّذِينَ إِذَا فَعَلُوا فَاحِشَةً أَوْ ظَلَمُوا أَنْفُسَهُمْ ذَكَرُوا اللَّهَ فَاسْتَغْفَرُوا لِذُنُوبِهِمْ وَمَن يَغْفِرُ الذُّنُوبَ إِلَّا اللَّهُ وَلَمْ يُصِرُّوا عَلَىٰ مَا فَعَلُوا وَهُمْ يَعْلَمُونَ﴾"},
  {kind: "حديث شريف", src: "رواه مسلم",
   text: "قالَ رَسُولُ اللَّهِ صلى الله عليه وسلم: يا أَيُّهَا النَّاسُ، تُوبُوا إلى اللَّهِ واسْتَغْفِرُوهُ، فإنِّي أَتُوبُ في اليَومِ مِائَةَ مَرَّةٍ"},
  {kind: "آية كريمة", src: "سورة الأنفال، الآية 33",
   text: "قال تعالى: ﴿وَمَا كَانَ اللَّهُ لِيُعَذِّبَهُمْ وَأَنتَ فِيهِمْ ۚ وَمَا كَانَ اللَّهُ مُعَذِّبَهُمْ وَهُمْ يَسْتَغْفِرُونَ﴾"},
  {kind: "حديث شريف", src: "رواه الترمذي وأبو داود",
   text: "قالَ رَسُولُ اللَّهِ صلى الله عليه وسلم: مَن قالَ: أسْتَغْفِرُ اللَّهَ العَظِيمَ الَّذِي لا إلَهَ إلَّا هُوَ الحَيُّ القَيُّومُ وأَتُوبُ إلَيْهِ، غُفِرَ لَهُ وإنْ كانَ فَرَّ مِنَ الزَّحْفِ"},
  {kind: "آية كريمة", src: "سورة هود، الآية 3",
   text: "قال تعالى: ﴿وَأَنِ اسْتَغْفِرُوا رَبَّكُمْ ثُمَّ تُوبُوا إِلَيْهِ يُمَتِّعْكُم مَّتَاعًا حَسَنًا إِلَىٰ أَجَلٍ مُّسَمًّى وَيُؤْتِ كُلَّ ذِي فَضْلٍ فَضْلَهُ﴾"},
  {kind: "حديث شريف", src: "رواه ابن ماجه",
   text: "قالَ رَسُولُ اللَّهِ صلى الله عليه وسلم: طُوبَى لِمَن وَجَدَ في صَحِيفَتِهِ اسْتِغْفَارًا كَثِيرًا"},
  {kind: "آية كريمة", src: "سورة البقرة، الآية 222",
   text: "قال تعالى: ﴿إِنَّ اللَّهَ يُحِبُّ التَّوَّابِينَ وَيُحِبُّ الْمُتَطَهِّرِينَ﴾"}
];
var currentVerse = -1;
function showVerse(index){
  currentVerse = index;
  var verse = VERSES[index];
  document.getElementById("verseKind").textContent = verse.kind;
  document.getElementById("verseText").textContent = verse.text;
  document.getElementById("verseSrc").textContent = verse.src;
  var card = document.querySelector(".verse-card");
  if (card) card.dataset.len =
    verse.text.length > 150 ? "long" : "short";
  if (typeof homeSlots !== "undefined" && homeSlots &&
      homeSlots.length && typeof layoutHome === "function")
    layoutHome(true);
}
(function(){
  var index = Math.floor(Math.random() * VERSES.length);
  showVerse(index);
  document.getElementById("verseNext").addEventListener("click", function(){
    var next = currentVerse;
    while (next === currentVerse)
      next = Math.floor(Math.random() * VERSES.length);
    /* A gentle cross-fade into the next text, source and all */
    var parts = document.querySelectorAll(".verse-card .verse-fade");
    parts.forEach(function(el){ el.classList.add("verse-dim"); });
    setTimeout(function(){
      showVerse(next);
      parts.forEach(function(el){ el.classList.remove("verse-dim"); });
    }, 200);
  });
})();

/* Entering settings refreshes the place label */
var settingsHook = viewHooks.settings;
viewHooks.settings = function(opts){
  if (settingsHook) settingsHook(opts);
  syncPlaceUI();
  syncThemeUI();
};

/* Add to the home screen, from settings: the browser's own install
   prompt when it offers one, plain steps when it does not */
(function(){
  var deferredPrompt = null;
  var btn = document.getElementById("installBtn");
  var help = document.getElementById("installHelp");
  var note = document.getElementById("installNote");
  if (!btn || !help || !note) return;
  var standalone = (window.matchMedia &&
      window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true;
  if (standalone){
    note.textContent = "مضافة إلى شاشتك الرئيسية أصلاً";
    btn.disabled = true;
    btn.textContent = "مضافة ✓";
    return;
  }
  window.addEventListener("beforeinstallprompt", function(e){
    e.preventDefault();
    deferredPrompt = e;
  });
  window.addEventListener("appinstalled", function(){
    deferredPrompt = null;
    help.hidden = true;
    note.textContent = "مضافة إلى شاشتك الرئيسية أصلاً";
    btn.disabled = true;
    btn.textContent = "مضافة ✓";
  });
  btn.addEventListener("click", function(){
    if (deferredPrompt){
      var promptEvent = deferredPrompt;
      deferredPrompt = null;
      var showInstall = promptEvent.prompt.bind(promptEvent);
      showInstall();
      if (promptEvent.userChoice)
        promptEvent.userChoice.then(function(choice){
          if (!choice || choice.outcome !== "accepted"){
            help.hidden = false;
            btn.setAttribute("aria-expanded", "true");
          }
        }).catch(function(){});
      return;
    }
    var open = help.hidden;
    help.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
})();

/* ---------- Ahmad's five, 2026-12-25 ----------
   1) أذكار الصباح والمساء حسب الوقت 2) تذكير بالورد قبل
   المغرب — أُلغي بطلبه («التذكير بشكل عام مش مناسب لصفحة،
   لو تطبيق بيكون إشعار») 3) ورد الجمعة بشكل مميز — فقط
   بطاقة على الرئيسية بطلبه («الجمعة خليها فقط بطاقة على
   الرئيسية») 4) مشاركة إنجاز الأسبوع بصورة لطيفة
   5) بحث سريع داخل الأوراد — أُلغيا بطلبه («الغيهم») */

/* 1) الورد اللطيف للإمام الحداد (من كتاب الخلاصة), as Ahmad sent
   it morning and evening, replacing the earlier adhkar at his
   word («نعم، استبدلها بالورد اللطيف»): morning from Fajr to
   Maghrib, evening from Maghrib to Fajr, from the same prayer
   day the card shows. Each dhikr counts its repeats down with a
   tap, and the day's counts are saved on the device */
var ADHKAR = [
  {
    "repeat": 3,
    "title": "سُورَةُ الإِخْلاصِ",
    "text": "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ\n﴿ قُلْ هُوَ ٱللَّهُ أَحَدٌ ﴿١﴾ ٱللَّهُ ٱلصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ ﴿٤﴾ ﴾"
  },
  {
    "repeat": 3,
    "title": "سُورَةُ الفَلَق",
    "text": "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ\n﴿ قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ ﴿١﴾ مِن شَرِّ مَا خَلَقَ ﴿٢﴾ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ﴿٣﴾ وَمِن شَرِّ ٱلنَّفَّـٰثَـٰتِ فِى ٱلْعُقَدِ ﴿٤﴾ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ ﴿٥﴾ ﴾"
  },
  {
    "repeat": 3,
    "title": "سُورَةُ النّاس",
    "text": "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ\n﴿ قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ ﴿١﴾ مَلِكِ ٱلنَّاسِ ﴿٢﴾ إِلَـٰهِ ٱلنَّاسِ ﴿٣﴾ مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ ﴿٤﴾ ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ ﴿٥﴾ مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ ﴿٦﴾ ﴾"
  },
  {
    "repeat": 3,
    "text": "﴿رَّبِّ أَعُوذُ بِكَ مِنْ هَمَزَٰتِ ٱلشَّيَـٰطِينِ ﴿٩٧﴾ وَأَعُوذُ بِكَ رَبِّ أَن يَحْضُرُونِ﴾"
  },
  {
    "repeat": 1,
    "text": "﴿ أَفَحَسِبْتُمْ أَنَّمَا خَلَقْنَـٰكُمْ عَبَثًۭا وَأَنَّكُمْ إِلَيْنَا لَا تُرْجَعُونَ ﴿١١٥﴾ فَتَعَـٰلَى ٱللَّهُ ٱلْمَلِكُ ٱلْحَقُّ ۖ لَآ إِلَـٰهَ إِلَّا هُوَ رَبُّ ٱلْعَرْشِ ٱلْكَرِيمِ ﴿١١٦﴾ وَمَن يَدْعُ مَعَ ٱللَّهِ إِلَـٰهًا ءَاخَرَ لَا بُرْهَـٰنَ لَهُۥ بِهِۦ فَإِنَّمَا حِسَابُهُۥ عِندَ رَبِّهِۦٓ ۚ إِنَّهُۥ لَا يُفْلِحُ ٱلْكَـٰفِرُونَ ﴿١١٧﴾ وَقُل رَّبِّ ٱغْفِرْ وَٱرْحَمْ وَأَنتَ خَيْرُ ٱلرَّٰحِمِينَ ﴾"
  },
  {
    "repeat": 1,
    "text": "﴿ فَسُبْحَـٰنَ ٱللَّهِ حِينَ تُمْسُونَ وَحِينَ تُصْبِحُونَ ﴿١٧﴾ وَلَهُ ٱلْحَمْدُ فِى ٱلسَّمَـٰوَٰتِ وَٱلْأَرْضِ وَعَشِيًّۭا وَحِينَ تُظْهِرُونَ ﴿١٨﴾ يُخْرِجُ ٱلْحَىَّ مِنَ ٱلْمَيِّتِ وَيُخْرِجُ ٱلْمَيِّتَ مِنَ ٱلْحَىِّ وَيُحْىِ ٱلْأَرْضَ بَعْدَ مَوْتِهَا ۚ وَكَذَٰلِكَ تُخْرَجُونَ ﴾"
  },
  {
    "repeat": 3,
    "text": "أَعُوذُ بِاللهِ السَّمِيعِ العَلِيمِ مِنَ الشَّيْطَانِ الرَّجِيم"
  },
  {
    "repeat": 1,
    "text": "﴿ لَوْ أَنزَلْنَا هَـٰذَا ٱلْقُرْءَانَ عَلَىٰ جَبَلٍ لَّرَأَيْتَهُۥ خَـٰشِعًا مُّتَصَدِّعًا مِّنْ خَشْيَةِ ٱللَّهِ ۚ وَتِلْكَ ٱلْأَمْثَـٰلُ نَضْرِبُهَا لِلنَّاسِ لَعَلَّهُمْ يَتَفَكَّرُونَ ﴿٢١﴾ هُوَ ٱللَّهُ ٱلَّذِى لَآ إِلَـٰهَ إِلَّا هُوَ ۖ عَـٰلِمُ ٱلْغَيْبِ وَٱلشَّهَـٰدَةِ ۖ هُوَ ٱلرَّحْمَـٰنُ ٱلرَّحِيمُ ﴿٢٢﴾ هُوَ ٱللَّهُ ٱلَّذِى لَآ إِلَـٰهَ إِلَّا هُوَ ٱلْمَلِكُ ٱلْقُدُّوسُ ٱلسَّلَـٰمُ ٱلْمُؤْمِنُ ٱلْمُهَيْمِنُ ٱلْعَزِيزُ ٱلْجَبَّارُ ٱلْمُتَكَبِّرُ ۚ سُبْحَـٰنَ ٱللَّهِ عَمَّا يُشْرِكُونَ ﴿٢٣﴾ هُوَ ٱللَّهُ ٱلْخَـٰلِقُ ٱلْبَارِئُ ٱلْمُصَوِّرُ ۖ لَهُ ٱلْأَسْمَآءُ ٱلْحُسْنَىٰ ۚ يُسَبِّحُ لَهُۥ مَا فِى ٱلسَّمَـٰوَٰتِ وَٱلْأَرْضِ ۖ وَهُوَ ٱلْعَزِيزُ ٱلْحَكِيمُ ﴿٢٤﴾ ﴾"
  },
  {
    "repeat": 1,
    "text": "﴿ سَلَـٰمٌ عَلَىٰ نُوحٍۢ فِى ٱلْعَـٰلَمِينَ ﴿٧٩﴾ إِنَّا كَذَٰلِكَ نَجْزِى ٱلْمُحْسِنِينَ ﴿٨٠﴾ إِنَّهُۥ مِنْ عِبَادِنَا ٱلْمُؤْمِنِينَ ﴾"
  },
  {
    "repeat": 3,
    "text": "أَعُوذُ بِكَلِمَاتِ اللهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَق"
  },
  {
    "repeat": 3,
    "text": "بِسْمِ اللهِ الَّذِي لا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الأَرْضِ وَلا فِي السَّمَاءِ وَهُوَ السَّمِيعُ العَلِيمُ"
  },
  {
    "repeat": 3,
    "morning": "اللَّهُمَّ إِنِّي أَصْبَحْتُ مِنْكَ فِي نِعْمَةٍ وَعَافِيَةٍ وَسَتْرٍ، فَأَتْمِمْ نِعْمَتَكَ عَلَيَّ وَعَافِيَتَكَ وَسَتْرَكَ فِي الدُّنْيَا وَالآخِرَة",
    "evening": "اللَّهُمَّ إِنِّي أَمْسَيْتُ مِنْكَ فِي نِعْمَةٍ وَعَافِيَةٍ وَسَتْرٍ، فَأَتْمِمْ نِعْمَتَكَ عَلَيَّ وَعَافِيَتَكَ وَسَتْرَكَ فِي الدُّنْيَا وَالآخِرَة"
  },
  {
    "repeat": 4,
    "morning": "اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلائِكَتَكَ، وَجَمِيعَ خَلْقِكَ؛ أَنَّكَ أنْتَ اللهُ لا إِلَهَ إلَّا أَنْتَ وَحْدَكَ لا شَرِيكَ لَكَ، وَأَنَّ سَيِّدَنَا مُحَمَّدًا عَبْدُكَ وَرَسُولُك",
    "evening": "اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلائِكَتَكَ، وَجَمِيعَ خَلْقِكَ؛ أَنَّكَ أنْتَ اللهُ لا إِلَهَ إلَّا أَنْتَ وَحْدَكَ لا شَرِيكَ لَكَ، وَأَنَّ سَيِّدَنَا مُحَمَّدًا عَبْدُكَ وَرَسُولُك"
  },
  {
    "repeat": 3,
    "text": "الحَمْدُ للهِ رَبِّ العَالَمِينَ حَمْدًا يُوَافِي نِعَمَهُ وَيُكَافِئُ مَزِيدَه"
  },
  {
    "repeat": 3,
    "text": "آمَنْتُ بِاللهِ العَظِيم، وَكَفَرْتُ بِالجِبْتِ وَالطَّاغُوتِ، وَاسْتَمْسَكْتُ بِالعُرْوَةِ الوُثْقَى لا انْفِصَامَ لَهَا وَاللهُ سَمِيعٌ عَلِيمٌ"
  },
  {
    "repeat": 3,
    "text": "رَضِيتُ بِاللهِ رَبّاً، وَبِالإِسْلامِ دِيناً، وَبِمُحَمَّدٍ صَلَّى اللهُ عَلَيْهِ وَآلِهِ وَسَلَّمَ نَبِيّاً وَرَسُولًا"
  },
  {
    "repeat": 7,
    "text": "﴿حَسْبِىَ ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ ۖ عَلَيْهِ تَوَكَّلْتُ ۖ وَهُوَ رَبُّ ٱلْعَرْشِ ٱلْعَظِيمِ﴾"
  },
  {
    "repeat": 10,
    "text": "اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَآلِهِ وَصَحْبِهِ وَسَلِّمْ"
  },
  {
    "repeat": 1,
    "text": "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فُجَاءَةِ الخَيْرِ، وَأَعُوذُ بِكَ مِنْ فُجَاءَةِ الشَّر."
  },
  {
    "repeat": 1,
    "text": "اللَّهُمَّ أَنْتَ رَبِّي لا إِلَهَ إلَّا أَنْتَ خَلَقْتَنِي، وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لا يَغْفِرُ الذُّنُوبَ إلَّا أَنْتَ."
  },
  {
    "repeat": 1,
    "text": "اللَّهُمَّ أَنْتَ رَبِّي لا إِلَهَ إلَّا أَنْتَ عَلَيْكَ تَوَكَّلْتُ وَأَنْتَ رَبُّ العَرْشِ العَظِيمِ، مَا شَاءَ اللهُ كَانَ وَمَا لَمْ يَشَأْ لَمْ يَكُنْ، وَلا حَوْلَ وَلا قُوَّةَ إلَّا بِاللهِ العَلِيِّ العَظِيمِ. أَعْلَمُ أنَّ اللهَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، وَأَنَّ اللهَ قَدْ أَحَاطَ بِكُلِّ شَيْءٍ عِلْماً. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي، وَمِنْ شَرِّ كُلِّ دَابَّةٍ أَنْتَ آخِذٌ بِنَاصِيَتِهَا، إِنَّ رَبِّي عَلَى صِرَاطٍ مُسْتَقِيم."
  },
  {
    "repeat": 1,
    "text": "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، وَمِنْ عَذَابِكَ أَسْتَجِيرُ، أَصْلِحْ لِي شَأْنِي كُلَّه، وَلا تَكِلْنِي إِلَى نَفْسِي وَلا إِلَى أَحَدٍ مِنْ خَلْقِكَ طَرْفَةَ عَيْن."
  },
  {
    "repeat": 1,
    "text": "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الهَمِّ وَالحَزَن، وَأَعُوذُ بِكَ مِنَ العَجْزِ وَالكَسَل، وَأَعُوذُ بِكَ مِنَ الجُبْنِ وَالبُخْلِ، وَأَعُوذُ بِكَ مِنْ غَلَبَةِ الدَّيْنِ وَقَهْرِ الرِّجَال."
  },
  {
    "repeat": 1,
    "text": "اللَّهُمَّ إِنِّي أَسْأَلُكَ العَافِيَةَ فِي الدُّنْيَا وَالآخِرَة. اللَّهُمَّ إِنِّي أَسْأَلُكَ العَفْوَ وَالعَافِيَةَ وَالمُعَافَاةَ الدَّائِمَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي. اللَّهُمَّ اسْتُرْ عَوْرَاتِي، وَآمِنْ رَوْعَاتِي. اللَّهُمَّ احْفَظْني مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي؛ وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي."
  },
  {
    "repeat": 1,
    "text": "اللَّهُمَّ أَنْتَ خَلَقْتَنِي وَأَنْتَ تَهْدِينِي، وَأَنْتَ تُطْعِمُنِي، وَأَنْتَ تَسْقِينِي، وَأَنْتَ تُمِيتُنِي، وَأَنْتَ تُحْيِينِي، وَأَنْتَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ."
  },
  {
    "repeat": 1,
    "morning": "أَصْبَحْنَا عَلَى فِطْرَةِ الإِسْلامِ، وَعَلَى كَلِمَةِ الإِخْلاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللهُ عَلَيْهِ وَآلِهِ وَسَلَّم، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفاً مُسْلِماً وَمَا كَانَ مِنَ المُشْرِكِين.",
    "evening": "أَمْسَيْنَا عَلَى فِطْرَةِ الإِسْلامِ، وَعَلَى كَلِمَةِ الإِخْلاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللهُ عَلَيْهِ وَآلِهِ وَسَلَّم، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفاً مُسْلِماً وَمَا كَانَ مِنَ المُشْرِكِين."
  },
  {
    "repeat": 1,
    "morning": "اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ، وَعَلَيْكَ نَتَوَكَّلُ وَإِلَيْكَ النُّشُورُ.",
    "evening": "اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ، وَعَلَيْكَ نَتَوَكَّلُ وَإِلَيْكَ المَصِيرُ."
  },
  {
    "repeat": 1,
    "morning": "أَصْبَحْنَا وَأَصْبَحَ المُلْكُ للهِ، وَالحَمْدُ للهِ رَبِّ العَالَمِين.",
    "evening": "أَمْسَيْنَا وَأَمْسَى المُلْكُ للهِ، وَالحَمْدُ للهِ رَبِّ العَالَمِين."
  },
  {
    "repeat": 1,
    "morning": "اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذَا اليَومِ فَتْحَهُ وَنَصْرَهُ وَنُورَهُ وَبَرَكَتَهُ وَهُدَاهُ.",
    "evening": "اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذِهِ اللَّيْلَةِ فَتْحَهَا وَنَصْرَهَا وَنُورَهَا وَبَرَكَتَهَا وَهُدَاهَا."
  },
  {
    "repeat": 1,
    "morning": "اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذَا اليَوْمِ وَخَيْرَ مَا فِيهِ وَخَيْرَ مَا قَبْلَهُ وَخَيْرَ مَا بَعْدَه؛ وَأَعُوذُ بِكَ مِنْ شَرِّ هَذَا اليَوْمِ، وَشَرِّ مَا فِيهِ، وَشَرِّ مَا قَبْلَهُ، وَشرِّ مَا بَعْدَهُ.",
    "evening": "اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا فِيهَا وَخَيْرَ مَا قَبْلَهَا وَخَيْرَ مَا بَعْدَهَا؛ وَأَعُوذُ بِكَ مِنْ شَرِّ هَذِهِ اللَّيْلَةِ، وَشَرِّ مَا فِيهَا، وَشَرِّ مَا قَبْلَهَا، وَشرِّ مَا بَعْدَهَا."
  },
  {
    "repeat": 1,
    "morning": "اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لا شَرِيكَ لَكَ، فَلَكَ الحَمْدُ وَلَكَ الشُّكْرُ عَلَى ذَلِك.",
    "evening": "اللَّهُمَّ مَا أَمْسَى بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لا شَرِيكَ لَكَ، فَلَكَ الحَمْدُ وَلَكَ الشُّكْرُ عَلَى ذَلِك."
  },
  {
    "repeat": 3,
    "text": "سُبْحَانَ اللهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَى نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِه"
  },
  {
    "repeat": 3,
    "text": "سُبْحَانَ اللهِ العَظِيمِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ، وَرِضَى نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِه."
  },
  {
    "repeat": 1,
    "text": "سُبْحَانَ اللهِ عَدَدَ مَا خَلَقَ في السَّمَاءِ، سُبْحَانَ اللهِ عَدَدَ مَا خَلَقَ فِي الأَرْض، سُبْحَانَ اللهِ عَدَدَ مَا بَيْنَ ذَلك، سُبْحَانَ اللهِ عَدَدَ مَا هُوَ خَالِقٌ."
  },
  {
    "repeat": 1,
    "text": "الحَمْدُ للهِ عَدَدَ مَا خَلَقَ فِي السَّمَاء، الحَمْدُ للهِ عَدَدَ مَا خَلَقَ فِي الأَرْضَ، الحَمْدُ للهِ عَدَدَ مَا بَيْنَ ذَلك، الحَمْدُ للهِ عَدَدَ مَا هُوَ خَالِق."
  },
  {
    "repeat": 1,
    "text": "لا إِلَهَ إلَّا اللهُ عَدَدَ مَا خَلَقَ فِي السَّمَاء، لا إِلَهَ إلَّا اللهُ عَدَدَ مَا خَلَقَ في الأَرْضِ، لا إِلَهَ إلَّا اللهُ عَدَدَ مَا بَيْنَ ذَلك، لا إِلَهَ إلَّا اللهُ عَدَدَ مَا هوَ خَالِقٌ."
  },
  {
    "repeat": 1,
    "text": "اللهُ أَكْبَرُ عَدَدَ مَا خَلَقَ فِي السَّمَاءِ، اللهُ أَكْبَرُ عَدَدَ مَا خَلَقَ فِي الأَرْض، اللهُ أَكْبَرُ عَدَدَ مَا بَيْنَ ذَلِكَ، اللهُ أَكْبَرُ عَدَدَ مَا هُوَ خَالِقٌ."
  },
  {
    "repeat": 1,
    "text": "لاحَوْلَ وَلا قُوَّةَ إلَّا بِاللهِ العَلِيِّ العَظِيمِ عَدَدَ مَا خَلَقَ فِي السَّمَاءِ، لاحَوْلَ وَلا قُوَّةَ إلَّا بِاللهِ العَلِيِّ العَظِيمِ عَدَدَ مَا خَلَقَ في الأرضِ، لاحَوْلَ وَلا قُوَّةَ إلَّا بِاللهِ العَلِيِّ العَظِيمِ عَدَدَ مَا بَيْنَ ذَلك، لاحَوْلَ وَلا قُوَّةَ إلَّا بِاللهِ العَليِّ العَظِيم عَدَدَ مَا هُوَ خَالِقٌ."
  },
  {
    "repeat": 3,
    "text": "لا إِلَهَ إلَّا اللهُ وَحْدَهُ لا شَرِيْكَ لَه، لَهُ المُلْكُ وَلَهُ الحَمْدُ يُحْيِي وَيُمِيتُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، عَدَدَ كُلِّ ذَرَّةٍ أَلْفَ مَرَّة"
  },
  {
    "repeat": 3,
    "text": "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى سَيِّدِنَا مُحَمَّدٍ مِفْتَاحِ بِابِ رَحْمَةِ الله، عَدَدَ مَا فِي عِلْمِ اللهِ، صَلاةً وَسَلاماً دَائِمَينِ بِدَوامِ مُلْكِ الله، وَعَلَى آلِهِ وَصَحْبِهِ؛ عَدَدَ كُلِّ ذَرَّةٍ أَلْفَ مَرَّة"
  }
];
var ADHKAR_SUN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.2v2.4M12 19.4v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.2 12h2.4M19.4 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"/></svg>';
var ADHKAR_MOON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
var adhkarViewPeriod = "morning";

function adhkarPeriodNow(){
  var fajr = todayPrayerEpoch(0);
  var maghrib = todayPrayerEpoch(4);
  var now = Date.now();
  if (fajr && maghrib)
    return (now >= fajr && now < maghrib) ? "morning" : "evening";
  var hour = new Date().getHours();
  return (hour >= 5 && hour < 17) ? "morning" : "evening";
}
/* The evening after midnight still belongs to last night */
function adhkarDateKey(period){
  var d = new Date();
  var fajr = todayPrayerEpoch(0);
  if (period === "evening" && fajr && Date.now() < fajr)
    d.setDate(d.getDate() - 1);
  return readingDateKey(d);
}
function adhkarState(period){
  var saved = storedObject("wirdLatif");
  var mine = (saved[period] && typeof saved[period] === "object")
    ? saved[period] : {};
  var counts = {};
  if (mine.date === adhkarDateKey(period) && mine.counts &&
      typeof mine.counts === "object"){
    Object.keys(mine.counts).forEach(function(key){
      var n = Math.floor(Number(mine.counts[key]));
      if (isFinite(n) && n > 0) counts[key] = n;
    });
  }
  return counts;
}
function saveAdhkarState(period, counts){
  var saved = storedObject("wirdLatif");
  saved[period] = {date: adhkarDateKey(period), counts: counts};
  deviceState.wirdLatif = saved;
  var complete = adhkarItems(period).every(function(entry){
    return (counts[entry.index] || 0) >= entry.item.repeat;
  });
  var changed = markDoneDate(
    period === "morning" ? latifMorningDates : latifEveningDates,
    adhkarDateKey(period), complete);
  saveDeviceState();
  if (changed && complete) requestImmediateParticipantSync();
}
function adhkarItems(period){
  var items = [];
  ADHKAR.forEach(function(item, i){
    if (!item.only || item.only === period)
      items.push({item: item, index: i});
  });
  return items;
}
function adhkarDoneCount(period){
  var counts = adhkarState(period);
  var items = adhkarItems(period);
  var done = 0;
  items.forEach(function(entry){
    if ((counts[entry.index] || 0) >= entry.item.repeat) done++;
  });
  return {done: done, total: items.length};
}
function renderAdhkarEntry(){
  var entry = document.getElementById("adhkarEntry");
  if (!entry) return;
  var period = adhkarPeriodNow();
  var morning = period === "morning";
  var progress = adhkarDoneCount(period);
  var icon = document.getElementById("adhkarEntryIcon");
  icon.className = "choice-icon " + (morning ? "sun" : "moon");
  icon.innerHTML = morning ? ADHKAR_SUN_SVG : ADHKAR_MOON_SVG;
  document.getElementById("adhkarEntryLabel").textContent =
    "الورد اللطيف";
  document.getElementById("adhkarEntrySub").textContent =
    progress.done === progress.total
      ? "أتممتها ✓ تقبّل الله منكم"
      : progress.done > 0
        ? "أتممت " + progress.done + " من " + progress.total
        : morning ? "للإمام الحداد — صباحاً" : "للإمام الحداد — مساءً";
  entry.setAttribute("aria-label",
    "الورد اللطيف للإمام الحداد " +
    (morning ? "صباحاً" : "مساءً") +
    " حسب وقتك الآن — أتممت " + progress.done +
    " من " + progress.total);
}
function renderAdhkar(resetDeck){
  var period = adhkarViewPeriod;
  var morning = period === "morning";
  var counts = adhkarState(period);
  var items = adhkarItems(period);
  document.getElementById("adhkarTitle").textContent =
    "الوِرْدُ اللَّطِيفُ لِلإِمَامِ الحَدَّادِ";
  /* احمد: لا تُكتب «هذا وقتها الآن» عند اختيار صباحاً أو مساءً */
  document.getElementById("adhkarSub").textContent =
    "من كتاب الخلاصة";
  document.getElementById("adhkarMorningBtn")
    .setAttribute("aria-pressed", morning ? "true" : "false");
  document.getElementById("adhkarEveningBtn")
    .setAttribute("aria-pressed", morning ? "false" : "true");
  document.getElementById("view-adhkar").setAttribute("aria-label",
    "الورد اللطيف للإمام الحداد " + (morning ? "صباحاً" : "مساءً"));

  var list = document.getElementById("adhkarList");
  list.innerHTML = "";
  var doneCards = 0;
  if (resetDeck){
    /* Opening the wird (or switching صباحاً/مساءً) lands on its
       first unfinished card; a finished wird rests on its last */
    adhkarDeckIndex = items.length - 1;
    for (var r = 0; r < items.length; r++)
      if ((counts[items[r].index] || 0) < items[r].item.repeat){
        adhkarDeckIndex = r; break;
      }
  }
  items.forEach(function(entry, pos){
    var item = entry.item;
    var done = Math.min(item.repeat, counts[entry.index] || 0);
    var complete = done >= item.repeat;
    if (complete) doneCards++;
    var card = document.createElement("article");
    card.className = "adhkar-card" + (complete ? " done" : "");
    card.dataset.repeat = String(item.repeat);
    card.dataset.remaining = String(Math.max(0, item.repeat - done));
    var chip = document.createElement("span");
    chip.className = "deck-repeat-chip";
    chip.setAttribute("aria-live", "polite");
    card.appendChild(chip);
    if (item.title){
      var head = document.createElement("p");
      head.className = "adhkar-item-title";
      head.textContent = item.title +
        (item.repeat > 1 ? " (" + item.repeat + " مرات)" : "");
      card.appendChild(head);
    }
    var p = document.createElement("p");
    p.className = "dua";
    p.textContent = item[period] || item.text;
    card.appendChild(p);
    if (item.repeat > 1 && !item.title){
      var src = document.createElement("p");
      src.className = "adhkar-src";
      src.textContent = "تُقال " + item.repeat + " مرات";
      card.appendChild(src);
    }
    var foot = document.createElement("div");
    foot.className = "adhkar-foot";
    var countBtn = document.createElement("button");
    countBtn.type = "button";
    countBtn.className = "adhkar-count";
    countBtn.setAttribute("aria-label", complete
      ? "تمّ هذا الذكر — اضغط للبدء من جديد"
      : "قرأته — باقي " + (item.repeat - done) + " من " + item.repeat);
    var label = document.createElement("span");
    label.textContent = complete ? "تمّ ✓" : "قرأته";
    var num = document.createElement("span");
    num.className = "count-num";
    num.textContent = complete ? "✓" : String(item.repeat - done);
    countBtn.appendChild(label);
    countBtn.appendChild(num);
    countBtn.addEventListener("click", function(){
      /* Same counting as tapping the card itself; the list's
         button alone still resets a finished dhikr */
      countAdhkarCard(pos, 420, {fromButton: true});
    });
    foot.appendChild(countBtn);
    if (item.repeat > 3 && !complete){
      var allBtn = document.createElement("button");
      allBtn.type = "button";
      allBtn.className = "adhkar-all";
      allBtn.textContent = "أتممته كله";
      allBtn.setAttribute("aria-label",
        "أتممت هذا الذكر كله، " + item.repeat + " مرات");
      allBtn.addEventListener("click", function(){
        countAdhkarCard(pos, 420, {all: true});
      });
      foot.appendChild(allBtn);
    }
    card.appendChild(foot);
    list.appendChild(card);
  });
  var progress = document.getElementById("adhkarProgress");
  progress.hidden = doneCards === 0 || doneCards === items.length;
  document.getElementById("adhkarProgressText").textContent =
    "أتممت " + doneCards + " من " + items.length;
  document.getElementById("adhkarProgressFill").style.width =
    Math.round(doneCards / items.length * 100) + "%";
  if (typeof renderAdhkarReadAll === "function")
    renderAdhkarReadAll(doneCards, items.length, period);
  applyAdhkarDeck();
}
document.getElementById("adhkarEntry").addEventListener("click", function(){
  pushView("adhkar");
});
document.getElementById("adhkarMorningBtn")
  .addEventListener("click", function(){
    stopDeckAuto();
    adhkarViewPeriod = "morning";
    renderAdhkar(true);
    ensureDeckVisible("adhkarList");
  });
document.getElementById("adhkarEveningBtn")
  .addEventListener("click", function(){
    stopDeckAuto();
    adhkarViewPeriod = "evening";
    renderAdhkar(true);
    ensureDeckVisible("adhkarList");
  });
viewHooks.adhkar = function(){
  adhkarViewPeriod = adhkarPeriodNow();
  renderAdhkar(true);
};
var adhkarHomeHook = viewHooks.home;
viewHooks.home = function(opts){
  if (adhkarHomeHook) adhkarHomeHook(opts);
  renderAdhkarEntry();
};
renderAdhkarEntry();

/* ---------- Ahmad, 2026-12-26 ----------
   1) الرئيسية مثل Nursing بذوق المشارك: لوحة بطاقات تُسحب
   من جسمها وتُكبّر وتُصغّر وتُخفى، بضغط طويل أو زر عائم،
   وبأشكال جاهزة، محفوظة على الجهاز؛ وبطاقة الصلاة بثلاثة
   أشكال، وإجمالي الاستغفار اليومي صغيراً أو كبيراً
   2) تخصيص أكثر في أوقات الصلاة: طريقة الحساب والمذهب
   وتعديل الدقائق لكل صلاة (في الإعدادات أعلاه)
   3) تخصيص أكثر في التوقيت: صيغة 12/24، التاريخ الرئيسي،
   تعديل الهجري، وثواني العدّاد
   4) بطاقة إجمالي الاستغفار اليومي على الرئيسية
   5) «قرأته كله» بآخر الورد اللطيف مثل ورد الاستغفار */

/* 4) إجمالي استغفار اليوم: ما عدّه الزائر من الاستغفار في
   المسبحة اليوم وحده. فقرات الورد اليومي واللطيف لا تدخل
   مجموع الاستغفار؛ إنجازهما لحالهما (احمد 2026-12-30:
   «ورد الاستغفار اليومي والورد اللطيف ليس من مجموع
   الاستغفار حسابهم لحال»). wird يُرجَع منفصلاً لبيانات
   النشاط/الإنجاز وحدها، ولا يُجمع في total أبداً */
function dailyIstighfarTotals(){
  var tasbih = 0;
  var todayCounts = (tasbihState.dhikrHistory &&
    tasbihState.dhikrHistory[todayKey()]) || {};
  Object.keys(todayCounts).forEach(function(name){
    var plain = name.replace(/[ً-ٰٟ]/g, "")
      .replace(/[أإآ]/g, "ا");
    if (plain.indexOf("استغفر") !== -1)
      tasbih += Math.max(0, Math.floor(Number(todayCounts[name])) || 0);
  });
  var dayKeys = ["sunday", "monday", "tuesday", "wednesday",
    "thursday", "friday", "saturday"];
  var todayDay = dayKeys[new Date().getDay()];
  var wird = 0;
  if (readStateDates[todayDay] === readingDateKey(new Date()))
    wird = (readState[todayDay] || []).filter(Boolean).length;
  return {tasbih: tasbih, wird: wird, total: tasbih};
}
function renderDailyIstighfar(){
  var num = document.getElementById("dailyIstighfarNum");
  if (!num) return;
  var totals = dailyIstighfarTotals();
  num.textContent = homeStatNumber(totals.total);
  document.getElementById("dailyIstighfarSub").textContent =
    "من المسبحة فقط";
  document.getElementById("dailyIstighfar")
    .setAttribute("aria-label",
      "إجمالي استغفار اليوم " + totals.total +
      "، من المسبحة فقط — اضغط لفتح المسبحة");
}
document.getElementById("dailyIstighfar")
  .addEventListener("click", function(){ pushView("tasbih"); });

/* 5) «قرأته كله» بآخر الورد اللطيف: ضغطة واحدة تحسب كل
   أذكاره تامة، ويرتاح الزر «أتممته» بعدها مثل ورد اليوم */
function renderAdhkarReadAll(doneCards, totalCards, period){
  var wrap = document.getElementById("adhkarReadAll");
  if (!wrap) return;
  var morning = period === "morning";
  var allDone = doneCards === totalCards;
  wrap.classList.toggle("done", allDone);
  document.getElementById("adhkarReadAllBtn").disabled = allDone;
  document.getElementById("adhkarReadAllLabel").textContent =
    allDone ? "أتممته" : "قرأته كله";
  document.getElementById("adhkarReadAllText").innerHTML = allDone
    ? "بارك الله فيك، أتممت الورد اللطيف " +
      (morning ? "صباحاً" : "مساءً") +
      "<small>تقبّل الله منكم، وحفظك الله في يومك وليلك، " +
      "وجعلك في حرزه وحفظه</small>"
    : "وصلت إلى آخر الورد اللطيف؟" +
      "<small>إن قرأته كاملاً، اضغط الزر ليُحسب الورد اللطيف " +
      (morning ? "صباحاً" : "مساءً") + " تاماً</small>";
}
document.getElementById("adhkarReadAllBtn")
  .addEventListener("click", function(){
    var period = adhkarViewPeriod;
    var counts = adhkarState(period);
    adhkarItems(period).forEach(function(entry){
      counts[entry.index] = entry.item.repeat;
    });
    saveAdhkarState(period, counts);
    renderAdhkar();
    renderAdhkarEntry();
    var items = adhkarItems(period);
    scheduleCompletion({
      kind: "adhkar", period: period, total: items.length,
      repeats: items.reduce(function(sum, entry){
        return sum + entry.item.repeat;
      }, 0)
    }, 420);
  });

/* 1) الرئيسية مثل Nursing بذوق المشارك: لوحة بطاقات على
   عمودين. البطاقة نفسها تُسحب من جسمها (نسخة تتبع الإصبع
   وباقي البطاقات تفسح لها بحركة ناعمة)، وتُكبّر وتُصغّر من
   مقبض زاويتها أو بإصبعين — وكل بطاقة بثلاثة أشكال
   فقط: كبير بعرض الشاشة، ووسط مربع، وصغير أيقونة،
   والتنقّل بينها دائماً من الكبير للوسط للصغير —
   وشارة حمراء −
   للإخفاء و+ للإظهار. الضغط المطوّل على أي بطاقة وحده يفتح
   الترتيب و«تم» ينهيه فلا يتغير شيء بالضغط بعدها،
   وأشكال جاهزة قريبة
   من المشارك: يومي، خفيف، مداومتي، كامل، أيقونات مفيدة
   (كلهم أيقونات بمعلومتها الحية). كل شيء محفوظ
   على جهازه، وبطاقة إجمالي الاستغفار اليومي مثل غيرها:
   صغيرة بجانب الورد اللطيف أو كبيرة بعرض الصفحة */
var homeEditing = false;
var homeSlots = [];
/* التخصيص معاينة حتى «تم»: عند دخوله تُحفظ صورة
   الترتيب الحالي كما هو، وكل تغيير بعده يظهر على
   الشاشة فقط ولا يُكتب على الجهاز. «تم» وحدها تحفظ
   الجديد، والخروج بلا «تم» (لصفحة أخرى مثلاً) يرجع
   بالرئيسية لصورتها قبل التخصيص، وإغلاق الصفحة
   أثناءه يترك المحفوظ كما كان */
var homeEditPreview = null;
function snapshotHomeBoard(){
  var sizes = {}, widths = {};
  homeSlots.forEach(function(slot){
    var id = slot.getAttribute("data-home-slot");
    var size = slot.getAttribute("data-size");
    if (size && size !== "normal") sizes[id] = size;
    widths[id] = homeSlotWidth(slot);
  });
  return {
    order: homeSlots.map(function(slot){
      return slot.getAttribute("data-home-slot");
    }),
    hidden: homeSlots.filter(function(slot){
      return slot.classList.contains("is-hidden-card");
    }).map(function(slot){
      return slot.getAttribute("data-home-slot");
    }),
    sizes: sizes,
    widths: widths,
    positions: homePositions
      ? JSON.parse(JSON.stringify(homePositions)) : null
  };
}
/* أصغر درجة «أيقونة»: البطاقة كلها تصير أيقونة باسمها */
var HOME_SIZE_ORDER = ["icon", "small", "normal", "large"];
var HOME_SIZE_LABEL = {icon: "أيقونة", small: "مختصر",
  normal: "عادي", large: "واسع"};
/* كل بطاقات الرئيسية بثلاثة أشكال فقط بطلب احمد
   2026-12-28 («اعمل جميع البطاقات على الشاشة
   الرئيسية هيك» مثل الصلاة واليوم والورد):
   كبير بعرض الشاشة، ووسط مربع نصف العرض × صفين
   محتواه يتواءم داخله، وصغير أيقونة بمعلومتها
   الحية. والقائمة مرتبة دائماً من الكبير للوسط
   للصغير («التنقل في التخصيص دائما من الكبير
   للوسط للصغير»)، فضغطة المقبض تنقّل بهذا الترتيب
   نفسه ثم ترجع للكبير. طول الكبير على قدر محتواه:
   الصلاة والورد والإحصائية والإجمالي صفان، والآية
   ثلاثة لنصها، ورمضان والجمعة والورد اللطيف وكلمة
   الشيخ شريط واسع بسطرها فلا فراغ بلا فائدة.
   أي مقاس محفوظ قديم خارج الثلاثة يُقرَّب لأقربها،
   وكل طرق تغيير الحجم تمرّ من هنا */
var HOME_ALLOWED_SHAPES = {
  date:    [[4, "small"], [2, "normal"], [1, "icon"]],
  wird:    [[4, "normal"], [2, "small"], [1, "icon"]],
  ramadan: [[4, "normal"], [2, "normal"], [1, "icon"]],
  friday:  [[4, "normal"], [2, "normal"], [1, "icon"]],
  /* الصلاة: الكبير زي ما هو موجود بالأوقات الستة،
     والمربع فيه الصلاة القادمة وحدها، والصغير أيقونة */
  prayer:  [[4, "normal"], [2, "normal"], [1, "icon"]],
  adhkar:  [[4, "normal"], [2, "normal"], [1, "icon"]],
  daily:   [[4, "large"], [2, "normal"], [1, "icon"]],
  stats:   [[4, "normal"], [2, "small"], [1, "icon"]],
  verse:   [[4, "normal"], [2, "small"], [1, "icon"]],
  sheikh:  [[4, "small"], [2, "normal"], [1, "icon"]]
};
/* اسم كل شكل كما يراه المشارك في وسم البطاقة أثناء
   التخصيص، بترتيب أشكالها نفسه: كبير، وسط، صغير */
var HOME_SHAPE_LABELS = {
  date:    ["شريط التاريخ", "التاريخ مربعاً", "تاريخ اليوم"],
  wird:    ["اليوم والورد كبيراً", "اليوم والورد مربعاً", "أيقونة اليوم والورد"],
  ramadan: ["عدّاد رمضان كبيراً", "رمضان مربعاً", "أيام لرمضان"],
  friday:  ["بطاقة الجمعة كبيرة", "الجمعة مربعة", "الجمعة"],
  prayer:  ["الصلاة كبيرة", "الصلاة القادمة مربعاً", "أيقونة الصلاة"],
  adhkar:  ["الورد اللطيف كبيراً", "الورد اللطيف مربعاً", "الورد اللطيف"],
  daily:   ["إجمالي اليوم كبيراً", "إجمالي اليوم مربعاً", "رقم اليوم"],
  stats:   ["إحصائيتي واسعة", "إحصائيتي مربعة", "مداومتك"],
  verse:   ["الآية واسعة", "الآية مربعة", "آية أو حديث"],
  sheikh:  ["كلمة الشيخ واسعة", "كلمة الشيخ مربعة", "قريباً"]
};
function homeAllowedShapes(id){
  return HOME_ALLOWED_SHAPES[id] ||
    [[4, "normal"], [2, "normal"], [1, "icon"]];
}
function homeNearestAllowedShape(id, w, size, current){
  w = Math.max(1, Math.min(4, Math.round(w) || 2));
  if (HOME_SIZE_ORDER.indexOf(size) === -1) size = "normal";
  /* «شريط الوقت» شكل الكبير وحده: المربع نصف العرض
     للصلاة القادمة فقط ولو كان الشريط مفعّلاً، فإذا
     رجعت البطاقة كبيرة رجع شريطها بأوقاته
     كما كان، بلا أن يتبدّل اختيار المشارك */
  /* من كانت بطاقته «واسعة» بالمقاسات القديمة تبقى
     كبيرة بالثلاثة الجديدة ولو تغيّر عرض كبيرها،
     مثل إجمالي اليوم الذي كان كبيراً طولاً بنصف
     العرض فصار كبيره بعرض الشاشة */
  if (size === "large"){
    var largeShape = homeAllowedShapes(id)[0];
    return {w: largeShape[0], size: largeShape[1]};
  }
  var wantSize = HOME_SIZE_ORDER.indexOf(size);
  var best = null, bestScore = Infinity;
  homeAllowedShapes(id).forEach(function(shape){
    /* العرض المطلوب يُحترم أولاً ثم الحجم: صلاة
       «القادمة فقط» بنصف العرض لا تقفز كاملة كبيرة،
       وآية كبيرة قديمة ترجع واسعة بنفس خانتها */
    var score = Math.abs(shape[0] - w) * 10 +
      Math.abs(HOME_SIZE_ORDER.indexOf(shape[1]) - wantSize) * 3;
    /* عند التعادل تبقى البطاقة على شكلها الحالي فلا
       تقفز، وإلا يُفضَّل الأوسع عند طلب عرض واسع */
    if (current && shape[0] === current.w &&
        shape[1] === current.size) score -= .25;
    else if (w >= 3 && shape[0] > w) score -= .1;
    if (score < bestScore){
      bestScore = score;
      best = {w: shape[0], size: shape[1]};
    }
  });
  return best;
}
function homeCurrentShape(slot){
  return {w: homeSlotWidth(slot),
    size: slot.getAttribute("data-size") || "normal"};
}
/* درجة البطاقة الحالية في قائمة أشكالها الثلاثة،
   والقائمة من الكبير للوسط للصغير: ضغطة المقبض
   تنقّل بهذا الترتيب دائماً ثم ترجع للكبير،
   والسحب والقرص والأسهم يكبّرون ويصغّرون بين
   أشكال هذه البطاقة وحدها ويقفون عند الطرفين */
function homeShapeIndex(slot){
  var shapes = homeAllowedShapes(
    slot.getAttribute("data-home-slot"));
  var cur = homeCurrentShape(slot);
  for (var i = 0; i < shapes.length; i++)
    if (shapes[i][0] === cur.w && shapes[i][1] === cur.size)
      return i;
  var near = homeNearestAllowedShape(
    slot.getAttribute("data-home-slot"), cur.w, cur.size, cur);
  for (var j = 0; j < shapes.length; j++)
    if (shapes[j][0] === near.w && shapes[j][1] === near.size)
      return j;
  return 0;
}
function homeShapeAt(slot, index){
  var shapes = homeAllowedShapes(
    slot.getAttribute("data-home-slot"));
  index = Math.max(0, Math.min(shapes.length - 1, index));
  return {w: shapes[index][0], size: shapes[index][1]};
}
/* ضغطة المقبض: من الكبير للوسط للصغير ثم الكبير،
   لأن القائمة نفسها مرتبة بهذا الترتيب */
function homeCycleWidthShape(slot){
  var shapes = homeAllowedShapes(
    slot.getAttribute("data-home-slot"));
  return homeShapeAt(slot,
    (homeShapeIndex(slot) + 1) % shapes.length);
}
/* الأسهم وزائد وناقص: dir موجب يكبّر درجة نحو
   الكبير أول القائمة، وسالب يصغّر نحو الصغير آخرها */
function homeStepWidthShape(slot, dir){
  return homeShapeAt(slot, homeShapeIndex(slot) - dir);
}
function homeStepSizeShape(slot, dir){
  return homeShapeAt(slot, homeShapeIndex(slot) - dir);
}
/* إنهاء السحب الجاري من أي مكان: الخروج من التخصيص أو
   رفع الإصبع خارج البطاقة لا يترك نسخة عائمة فوق البطاقات
   ولا خانة فارغة مكانها، كما ظهر في فيديو احمد */
var homeDragCleanup = null;
/* بطاقة مرفوعة فعلاً (سحب أو إصبعان أو مقبض): لحظتها فقط
   يُمنع تمرير الشاشة، وباقي الوقت التمرير طبيعي من
   المتصفح فلا تقفز الشاشة ولا ترجع أثناء التخصيص */
var homeCardDragging = false;
document.addEventListener("touchmove", function(event){
  if (homeCardDragging) event.preventDefault();
}, {passive: false});
function cleanupHomeBoardChrome(){
  homeCardDragging = false;
  if (homeDragCleanup) homeDragCleanup();
  document.querySelectorAll(".home-drag-clone").forEach(function(el){
    el.remove();
  });
  homeSlots.forEach(function(slot){
    slot.classList.remove("drag-source");
  });
  var hint = document.querySelector(".home-drop-hint");
  if (hint) hint.remove();
}
var HOME_DEFAULT_ORDER = ["wird", "ramadan", "friday",
  "prayer", "adhkar", "daily", "stats", "verse", "sheikh"];
var HOME_DEFAULT_SPANS = {wird: 2, ramadan: 2, friday: 2,
  prayer: 2, adhkar: 1, daily: 1, stats: 2, verse: 2, sheikh: 1};
var HOME_DEFAULT_WIDTHS = {wird: 4, ramadan: 4, friday: 4,
  prayer: 4, adhkar: 2, daily: 2, stats: 4, verse: 4, sheikh: 2};
/* فسيفساء مدروسة لا صفوف مكدّسة: كل شكل جاهز له أماكن
   دقيقة بالخانات، فلا حفرة بجانب بطاقة ولا بطاقة تتمدد
   بفراغ. «يومي» هو الافتراضي: اليوم والورد مدمجين، شريط
   رمضان، الصلاة بعرضها، الورد اللطيف وإجمالي اليوم جنباً،
   الإحصائية، الآية، ثم كلمة الشيخ شريطاً واسعاً تحتها.
   بطاقة الجمعة لها صفها المحجوز، ويُضغط الصف كله في غير
   يومها فلا يبقى فراغ مكانها */
var HOME_PRESETS = {
  daily: {order: HOME_DEFAULT_ORDER, hidden: [],
    widths: Object.assign({}, HOME_DEFAULT_WIDTHS, {sheikh: 4}),
    sizes: {sheikh: "small"},
    positions: {wird: {r: 0, c: 0},
      ramadan: {r: 2, c: 0}, friday: {r: 3, c: 0},
      prayer: {r: 4, c: 0}, adhkar: {r: 6, c: 0},
      daily: {r: 6, c: 2}, stats: {r: 8, c: 0},
      verse: {r: 10, c: 0}, sheikh: {r: 13, c: 0}},
    toast: "شكل «يومي» — اضغط «حفظ» لتثبيته"},
  light: {order: ["wird", "friday", "prayer", "adhkar",
      "daily", "ramadan", "stats", "verse", "sheikh"],
    hidden: ["ramadan", "stats", "verse", "sheikh"],
    widths: Object.assign({}, HOME_DEFAULT_WIDTHS, {sheikh: 4}),
    sizes: {sheikh: "small"},
    positions: {wird: {r: 0, c: 0},
      friday: {r: 2, c: 0}, prayer: {r: 3, c: 0},
      adhkar: {r: 5, c: 0}, daily: {r: 5, c: 2},
      ramadan: {r: 7, c: 0}, stats: {r: 8, c: 0},
      verse: {r: 10, c: 0}, sheikh: {r: 13, c: 0}},
    toast: "شكل «خفيف» — اضغط «حفظ» لتثبيته"},
  /* «مداومتي» بالأشكال الثلاثة: الإجمالي كبيراً
     بعرض الشاشة، والإحصائية واللطيف مربعين جنباً،
     والورد كبيراً، ورمضان وكلمة الشيخ مربعين،
     والصلاة والآية والجمعة كباراً */
  streak: {order: ["daily", "stats", "adhkar", "wird",
      "ramadan", "sheikh", "prayer", "verse", "friday"],
    hidden: [],
    widths: {daily: 4, stats: 2, adhkar: 2, wird: 4,
      ramadan: 2, sheikh: 2, prayer: 4, verse: 4, friday: 4},
    sizes: {daily: "large", stats: "small"},
    positions: {daily: {r: 0, c: 0},
      stats: {r: 2, c: 0}, adhkar: {r: 2, c: 2},
      wird: {r: 4, c: 0},
      ramadan: {r: 6, c: 0}, sheikh: {r: 6, c: 2},
      prayer: {r: 8, c: 0}, verse: {r: 10, c: 0},
      friday: {r: 13, c: 0}},
    toast: "شكل «مداومتي» — اضغط «حفظ» لتثبيته"},
  /* «كامل» بالكبير لكل بطاقة إلا كلمة الشيخ ورمضان
     مربعين جنباً فوق، فلا حفرة بجانب واحدة منهما */
  full: {order: ["sheikh", "ramadan", "wird", "friday",
      "prayer", "adhkar", "daily", "stats", "verse"],
    hidden: [],
    widths: {sheikh: 2, ramadan: 2, wird: 4, friday: 4,
      prayer: 4, adhkar: 4, daily: 4, stats: 4, verse: 4},
    sizes: {daily: "large"},
    positions: {sheikh: {r: 0, c: 0}, ramadan: {r: 0, c: 2},
      wird: {r: 2, c: 0}, friday: {r: 4, c: 0},
      prayer: {r: 5, c: 0}, adhkar: {r: 7, c: 0},
      daily: {r: 8, c: 0}, stats: {r: 10, c: 0},
      verse: {r: 12, c: 0}},
    toast: "شكل «كامل» — اضغط «حفظ» لتثبيته"},
  /* «أيقونات مفيدة»: كلهم أيقونات بخانة واحدة، وكل
     أيقونة بمعلومتها الحية لا باسمها: اليوم والورد
     بتاريخه وحالته، والصلاة بالقادمة وكم بقي،
     والإجمالي والمداومة ورمضان بأرقامها، والآية
     بنوعها ومصدرها. الأهم أولاً، وبطاقة الجمعة آخر
     الصف فلا تترك حفرة في غير يومها. ضغطة الأيقونة
     بعد «تم» تفتح صفحتها إن كان لها صفحة، ولا تغيّر
     شكلها أبداً */
  icons: {order: ["wird", "prayer", "daily", "adhkar",
      "stats", "ramadan", "verse", "sheikh", "friday"],
    hidden: [],
    widths: {wird: 1, prayer: 1, daily: 1, adhkar: 1,
      stats: 1, ramadan: 1, verse: 1, sheikh: 1, friday: 1},
    sizes: {wird: "icon", prayer: "icon", daily: "icon",
      adhkar: "icon", stats: "icon",
      ramadan: "icon", verse: "icon", sheikh: "icon",
      friday: "icon"},
    positions: {wird: {r: 0, c: 0}, prayer: {r: 0, c: 1},
      daily: {r: 0, c: 2}, adhkar: {r: 0, c: 3},
      stats: {r: 1, c: 0}, ramadan: {r: 1, c: 1},
      verse: {r: 1, c: 2}, sheikh: {r: 1, c: 3},
      friday: {r: 2, c: 0}},
    toast: "أيقونات مفيدة — اضغط «حفظ» لتثبيتها"}
}
function homeBuzz(ms){
  try { if (navigator.vibrate) navigator.vibrate(ms || 8); }
  catch(e){}
}
function expandHomeIds(list){
  var out = [];
  (list || []).forEach(function(id){
    /* «duo» القديمة وبطاقة التاريخ المنفصلة صارتا
       بطاقة «اليوم والورد» الواحدة */
    if (id === "duo"){ out.push("wird"); }
    else if (id !== "date") out.push(id);
  });
  return out;
}
function homeLayoutState(){
  var saved = storedObject("homeLayout");
  var sizes = (saved.sizes && typeof saved.sizes === "object")
    ? saved.sizes : {};
  if (sizes.duo && !sizes.wird) sizes.wird = sizes.duo;
  /* من كان عنده التاريخ والورد بطاقتين نصفين، تأخذ
     البطاقة المدمجة مكانهما بعرضها الكامل */
  var savedWidths = (saved.widths &&
    typeof saved.widths === "object") ? saved.widths : {};
  if (Array.isArray(saved.order) &&
      saved.order.indexOf("date") !== -1 &&
      savedWidths.wird === 2 &&
      sizes.wird !== "icon" && sizes.wird !== "small")
    savedWidths.wird = 4;
  var hiddenIds = expandHomeIds(
    Array.isArray(saved.hidden) ? saved.hidden : []);
  /* بطاقة اليوم والورد المدمجة لا تغيب بسبب إخفاء
     التاريخ أو الثنائية القديمة قبل الدمج */
  if (Array.isArray(saved.hidden) &&
      (saved.hidden.indexOf("date") !== -1 ||
       saved.hidden.indexOf("duo") !== -1) &&
      saved.hidden.indexOf("wird") === -1)
    hiddenIds = hiddenIds.filter(function(id){ return id !== "wird"; });
  return {
    order: expandHomeIds(Array.isArray(saved.order) ? saved.order : []),
    hidden: hiddenIds,
    sizes: sizes,
    spans: (saved.spans && typeof saved.spans === "object")
      ? saved.spans : {},
    widths: savedWidths,
    positions: (saved.positions &&
      typeof saved.positions === "object") ? saved.positions : null
  };
}
var homePositions = null;
function saveHomeLayout(){
  /* داخل التخصيص لا حفظ: التغيير معاينة على الشاشة
     حتى يضغط المشارك «تم» فيُحفظ، أو يخرج بدونها
     فيرجع كل شيء كما كان */
  if (homeEditing && homeEditPreview){
    syncHomePresetButtons();
    return;
  }
  var sizes = {}, spans = {}, widths = {};
  homeSlots.forEach(function(slot){
    var id = slot.getAttribute("data-home-slot");
    var size = slot.getAttribute("data-size");
    if (size && size !== "normal") sizes[id] = size;
    var span = Number(slot.getAttribute("data-span")) || 2;
    if (span !== (HOME_DEFAULT_SPANS[id] || 2)) spans[id] = span;
    var w = Number(slot.getAttribute("data-w")) || span * 2;
    if (w !== (HOME_DEFAULT_WIDTHS[id] || 4)) widths[id] = w;
  });
  deviceState.homeLayout = {
    order: homeSlots.map(function(slot){
      return slot.getAttribute("data-home-slot");
    }),
    hidden: homeSlots.filter(function(slot){
      return slot.classList.contains("is-hidden-card");
    }).map(function(slot){
      return slot.getAttribute("data-home-slot");
    }),
    sizes: sizes,
    spans: spans,
    widths: widths,
    positions: homePositions
  };
  saveDeviceState();
  syncHomePresetButtons();
}
function homeSlotLabel(slot){
  return slot.getAttribute("data-home-label") ||
    slot.getAttribute("data-home-slot");
}
function syncHomeSlot(slot){
  var label = homeSlotLabel(slot);
  var hiddenCard = slot.classList.contains("is-hidden-card");
  var away = slot.classList.contains("is-away");
  var span = Number(slot.getAttribute("data-span")) || 2;
  var wUnits = Number(slot.getAttribute("data-w")) || span * 2;
  var size = slot.getAttribute("data-size") || "normal";
  var badge = slot.querySelector(".home-badge");
  badge.textContent = hiddenCard ? "+" : "−";
  badge.setAttribute("aria-label",
    (hiddenCard ? "إظهار بطاقة " : "إخفاء بطاقة ") + label);
  badge.setAttribute("aria-pressed", hiddenCard ? "false" : "true");
  var resize = slot.querySelector(".home-resize");
  var units = homeUnits(slot);
  slot.setAttribute("data-shape", units.w + "x" + units.h);
  resize.setAttribute("aria-label",
    "حجم بطاقة " + label + ": " +
    ["", "أيقونة", "نصف", "ثلاثة أرباع", "كاملة"][wUnits] +
    "، " + HOME_SIZE_LABEL[size] + "، " +
    units.w + "×" + units.h +
    " — اسحب لتكبيرها أو تصغيرها، أو اضغط للتنقّل " +
    "من الكبير للوسط للصغير");
  var tag = slot.querySelector(".home-slot-tag");
  var shapeIdx = homeShapeIndex(slot);
  var shapeCount = homeAllowedShapes(
    slot.getAttribute("data-home-slot")).length;
  var shapeName = (HOME_SHAPE_LABELS[
    slot.getAttribute("data-home-slot")] || [])[shapeIdx] || "";
  var dots = "";
  for (var di = 0; di < shapeCount; di++)
    dots += di === shapeIdx ? "●" : "○";
  /* الوسم نقاط الدرجات فقط حتى لا يغطي محتوى البطاقة:
     يعرف المشارك كم شكلاً لها وأين يقف، والبطاقة
     نفسها تُريه الشكل. المخفية وحدها تحمل اسمها */
  tag.textContent = (hiddenCard || away)
    ? (size === "icon"
        ? (hiddenCard ? "مخفية" : "تظهر الجمعة")
        : label + (hiddenCard ? " • مخفية" : " • تظهر الجمعة"))
    : dots;
  tag.title = shapeName;
  slot.setAttribute("aria-label",
    "بطاقة " + label + " — اسحبها لترتيبها، والأسهم تنقلها، " +
    "وزائد وناقص لحجمها");
}
/* شبكة وحدات Nursing نفسها: أربع خانات عرضاً، كل بطاقة
   بعرض وطول معلومين بالوحدات، تُرصّ بأقل فراغ ممكن
   ومكانها الدقيق محفوظ، فلا تتمدد بطاقة حسب جارتها ولا
   يبقى فراغ داخلها أو تحتها ولا تتداخل مع غيرها */
var HOME_GAP = 10;
function homeSlotWidth(slot){
  var w = Number(slot.getAttribute("data-w"));
  if (w >= 1 && w <= 4) return Math.round(w);
  return (Number(slot.getAttribute("data-span")) || 2) * 2;
}
function setHomeSlotSize(slot, w, size){
  /* الباب الوحيد لتغيير الحجم: أي طلب من المقبض أو
     الإصبعين أو الأسهم أو الحفظ القديم أو شكل جاهز
     يقف عند أقرب شكل مسموح لهذه البطاقة وحدها */
  var shape = homeNearestAllowedShape(
    slot.getAttribute("data-home-slot"), w, size,
    homeCurrentShape(slot));
  slot.setAttribute("data-w", String(shape.w));
  slot.setAttribute("data-span", shape.w <= 2 ? "1" : "2");
  slot.setAttribute("data-size", shape.size);
  /* شكل الصلاة ووضعها شيء واحد لا شيئان يتناقضان:
     المربع نصف العرض «القادمة فقط»، والكبير
     «الاثنين» — أو «الكل» إن اختارها المشارك من
     تفاصيلها فتبقى — فلا أوقات محشورة في مربع
     القادمة ولا بطاقة كبيرة بفراغ */
  if (slot.getAttribute("data-home-slot") === "prayer" &&
      shape.size !== "icon"){
    var prayerMode = shape.w <= 2 ? "next"
      : deviceState.prayerCardMode === "all" ? "all" : "both";
    if (deviceState.prayerCardMode !== prayerMode){
      deviceState.prayerCardMode = prayerMode;
      /* شكل الصلاة جزء من التخصيص: لا يُحفظ أثناء
         المعاينة، «تم» تحفظه مع الترتيب */
      if (!homeEditPreview) saveDeviceState();
    }
    if (typeof applyPrayerCardMode === "function")
      applyPrayerCardMode();
  }
  syncHomeSlot(slot);
  return shape;
}
/* طول كل شكل مسموح على قدر محتواه بالضبط. الآية
   العادية أطول بوحدة من قبل لأن أطول نص منها كان
   يُقصّ، وكلمة الشيخ الواسعة بنصف العرض ثلاث وحدات
   ممتلئة بدل أربع بفراغ كبير */
function homeShapeUnits(id, w, size){
  if (size === "icon" || w === 1) return {w: 1, h: 1};
  var h;
  if (size === "small"){
    h = {date: 1, wird: 2,
      ramadan: 1, friday: 1,
      prayer: w <= 2 ? 3 : 2, adhkar: 1, daily: 1,
      stats: 2, verse: 2, sheikh: 1}[id] || 1;
  } else if (size === "large"){
    h = {date: w >= 3 ? 2 : 3, wird: w >= 3 ? 3 : 3,
      ramadan: 2, friday: w >= 3 ? 2 : 3,
      prayer: w >= 3 ? 3 : 4,
      adhkar: w >= 3 ? 2 : 3, daily: w >= 3 ? 2 : 3,
      stats: w >= 3 ? 3 : 4,
      verse: w >= 4 ? 3 : w === 3 ? 4 : 5,
      sheikh: w >= 4 ? 2 : 3}[id] || 3;
  } else {
    h = {date: w >= 3 ? 1 : 2, wird: w >= 3 ? 2 : 3,
      ramadan: w >= 3 ? 1 : 2, friday: w >= 3 ? 1 : 2,
      /* مربع الصلاة صفان: القادمة وحدها داخله */
      prayer: 2,
      adhkar: w >= 3 ? 1 : 2, daily: w >= 3 ? 1 : 2,
      stats: w >= 4 ? 2 : 3,
      verse: w >= 4 ? 3 : w === 3 ? 4 : 5,
      /* كلمة الشيخ وسطها مربع صفين مثل كل البطاقات،
         ووجهها مضغوط داخله فلا تحتاج صفاً ثالثاً */
      sheikh: w >= 4 ? 1 : 2}[id] || 2;
  }
  return {w: w, h: h};
}
function homeUnits(slot){
  var id = slot.getAttribute("data-home-slot");
  var w = homeSlotWidth(slot);
  var size = slot.getAttribute("data-size") || "normal";
  var units = homeShapeUnits(id, w, size);
  if (id === "prayer" && size !== "icon"){
    /* شكل الصلاة نفسه له طول معلوم: «الكل» ثلاث
       وحدات بالعرض الواسع حتى لا تُقصّ الأوقات الستة،
       وفتح الأوقات يطيلها وحدة من خانتها */
    var mode = prayerCardMode();
    /* «شريط الوقت» طول الكبير وحدتان، والمربع وحدتان
       أيضاً لأنه الصلاة القادمة وحدها لا الأوقات الستة */
    if (typeof prayerStripOn === "function" && prayerStripOn())
      units.h = 2;
    else if (mode === "next") units.h = 2;
    else if (mode === "all") units.h = 3;
    else {
      units.h = 2;
      var wrap = document.getElementById("prayerTimesWrap");
      if (wrap && wrap.classList.contains("open"))
        units.h = w <= 2 ? 4 : 3;
    }
  }
  return units;
}
function homeMetrics(){
  var board = document.getElementById("homeBoard");
  var W = board ? board.clientWidth : 0;
  var colW = (W - 3 * HOME_GAP) / 4;
  /* طول الوحدة ثابت معلوم مثل عرضها بالوحدات: لا
     ينكمش على الهاتف الضيق فيُقصّ وجه صُمم له */
  /* كلهم أيقونات: صفوف أطول تملأ الشاشة بدل ثلاث
     صفوف صغيرة وفراغ ضخم تحتها كما في الفيديو */
  var allIcons = typeof homeSlots !== "undefined" &&
    homeSlots.length > 0 && homeSlots.every(function(slot){
      return slot.getAttribute("data-size") === "icon";
    });
  var rowH = allIcons ? 118 : 84;
  return {board: board, W: W, colW: colW, rowH: rowH,
    gap: HOME_GAP, pitchX: colW + HOME_GAP,
    pitchY: rowH + HOME_GAP};
}
function homeVisibleSlots(){
  return homeSlots.filter(function(slot){
    return homeEditing ||
      (!slot.classList.contains("is-hidden-card") &&
       !slot.classList.contains("is-away"));
  });
}
function homeCellsFit(occ, r, c, w, h){
  for (var i = 0; i < h; i++){
    var row = occ[r + i];
    if (!row) continue;
    for (var j = 0; j < w; j++) if (row[c + j]) return false;
  }
  return true;
}
function homeCellsMark(occ, r, c, w, h, val){
  for (var i = 0; i < h; i++){
    if (!occ[r + i]) occ[r + i] = [];
    for (var j = 0; j < w; j++) occ[r + i][c + j] = val;
  }
}
/* الرصّ: بحث عن أقل ارتفاع والفراغ مدفوع للآخر، مثل
   Nursing، وبطاقاتنا عشر فالمرشحون زوايا البطاقات
   الموضوعة فقط حتى يبقى البحث خفيفاً على الهاتف */
function packHome(items){
  var n = items.length;
  function cellSum(r, c, w, h){
    var s = 0;
    for (var i = 0; i < h; i++)
      for (var j = 0; j < w; j++) s += (r + i) * 4 + c + j;
    return s;
  }
  function scoreOf(pos, height){
    var s = height * 100000;
    for (var i = 0; i < n; i++)
      s += (n - i) * (pos[i].r * 4 + pos[i].c) * 20 +
        cellSum(pos[i].r, pos[i].c, items[i].w, items[i].h);
    return s;
  }
  var occ0 = [], pos0 = [], height0 = 0;
  items.forEach(function(it, i){
    for (var r = 0;; r++){
      var done = false;
      for (var c = 0; c + it.w <= 4; c++){
        if (!homeCellsFit(occ0, r, c, it.w, it.h)) continue;
        homeCellsMark(occ0, r, c, it.w, it.h, true);
        pos0[i] = {r: r, c: c};
        height0 = Math.max(height0, r + it.h);
        done = true;
        break;
      }
      if (done) break;
    }
  });
  var best = pos0, bestScore = scoreOf(pos0, height0),
      bestHeight = height0;
  var area = items.reduce(function(s, it){
    return s + it.w * it.h;
  }, 0);
  var lowerH = Math.max(Math.ceil(area / 4),
    items.reduce(function(s, it){
      return Math.max(s, it.h);
    }, 0));
  var occ = [], placed = [], nodes = 0;
  function dfs(i, curHeight, partial){
    if (++nodes > 30000) return;
    if (i === n){
      var s = curHeight * 100000 + partial;
      if (s < bestScore){
        bestScore = s;
        bestHeight = curHeight;
        best = placed.map(function(p){
          return {r: p.r, c: p.c};
        });
      }
      return;
    }
    if (Math.max(curHeight, lowerH) * 100000 + partial >=
        bestScore) return;
    var it = items[i];
    var seen = {}, cand = [];
    function addCand(r, c){
      if (r < 0 || c < 0 || c + it.w > 4) return;
      var key = r + "," + c;
      if (seen[key]) return;
      seen[key] = 1;
      if (homeCellsFit(occ, r, c, it.w, it.h))
        cand.push({r: r, c: c});
    }
    addCand(0, 0);
    placed.forEach(function(p, k){
      addCand(p.r, p.c + items[k].w);
      addCand(p.r + items[k].h, p.c);
      addCand(p.r + items[k].h, 0);
      addCand(0, p.c + items[k].w);
    });
    cand.sort(function(a, b){
      return (a.r - b.r) || (a.c - b.c);
    });
    cand.slice(0, 14).forEach(function(cd){
      homeCellsMark(occ, cd.r, cd.c, it.w, it.h, true);
      placed.push(cd);
      dfs(i + 1, Math.max(curHeight, cd.r + it.h),
        partial + (n - i) * (cd.r * 4 + cd.c) * 20 +
        cellSum(cd.r, cd.c, it.w, it.h));
      placed.pop();
      homeCellsMark(occ, cd.r, cd.c, it.w, it.h, false);
    });
  }
  if (n > 1 && height0 > lowerH) dfs(0, 0, 0);
  items.forEach(function(it, i){
    it.r = best[i].r;
    it.c = best[i].c;
  });
  return bestHeight;
}
/* البطاقة المرفوعة مثبّتة بخانة إصبعها، وجاراتها يبقين
   بأماكنهن إلا المغطاة فتنزلق لأول خانة فارغة، مثل Nursing */
function placeHomeWithPin(items, pinSlot, pinR, pinC, base, compact){
  function baseCell(it){
    return base ? base[it.slot.getAttribute("data-home-slot")] : null;
  }
  function byBase(a, b){
    var ca = baseCell(a), cb = baseCell(b);
    return (((ca ? ca.r : 999) - (cb ? cb.r : 999)) ||
            ((ca ? ca.c : 999) - (cb ? cb.c : 999)));
  }
  function firstFit(occ, it){
    for (var r = 0;; r++){
      for (var c = 0; c + it.w <= 4; c++){
        if (!homeCellsFit(occ, r, c, it.w, it.h)) continue;
        homeCellsMark(occ, r, c, it.w, it.h, true);
        return {r: r, c: c};
      }
    }
  }
  /* المحاولة الأولى: الجارات بأماكنهن إلا المغطاة فتنزلق
     لأول خانة فارغة. فإذا أرسلتها اللوحة الممتلئة لآخرها
     وتركت حفرة مكانها، تُعاد المحاولة برصّ متسلسل من
     أماكنهن الأصلية فتنزلق كلها تحت البطاقة المرفوعة
     بلا حفرة ولا قفز للأسفل، ويُختار الأقصر ارتفاعاً */
  var pin = null;
  items.forEach(function(it){
    if (it.slot === pinSlot) pin = it;
  });
  if (!pin) return 0;
  var occ = {}, rows = 0, displaced = [], kept = {};
  homeCellsMark(occ, pinR, pinC, pin.w, pin.h, true);
  rows = pinR + pin.h;
  kept[pin.slot.getAttribute("data-home-slot")] = {r: pinR, c: pinC};
  items.forEach(function(it){
    if (it === pin) return;
    var cell = baseCell(it);
    if (cell && cell.c + it.w <= 4 &&
        homeCellsFit(occ, cell.r, cell.c, it.w, it.h)){
      homeCellsMark(occ, cell.r, cell.c, it.w, it.h, true);
      kept[it.slot.getAttribute("data-home-slot")] =
        {r: cell.r, c: cell.c};
      rows = Math.max(rows, cell.r + it.h);
    } else displaced.push(it);
  });
  displaced.sort(byBase).forEach(function(it){
    var cell = firstFit(occ, it);
    kept[it.slot.getAttribute("data-home-slot")] = cell;
    rows = Math.max(rows, cell.r + it.h);
  });
  /* عند تغيير الحجم تُضغط اللوحة دائماً: تصغير بطاقة
     لا يترك حفرة بجانبها كما بقي نصف الشاشة فارغاً
     بجانب الصلاة في الفيديو، بل تنزلق جاراتها تملأها */
  if (displaced.length || compact){
    var occ2 = {}, rows2 = pinR + pin.h, flowed = {};
    homeCellsMark(occ2, pinR, pinC, pin.w, pin.h, true);
    flowed[pin.slot.getAttribute("data-home-slot")] =
      {r: pinR, c: pinC};
    items.filter(function(it){ return it !== pin; })
      .sort(byBase).forEach(function(it){
        var cell = firstFit(occ2, it);
        flowed[it.slot.getAttribute("data-home-slot")] = cell;
        rows2 = Math.max(rows2, cell.r + it.h);
      });
    if (rows2 < rows || (compact && rows2 <= rows)){
      kept = flowed; rows = rows2;
    }
  }
  items.forEach(function(it){
    var cell = kept[it.slot.getAttribute("data-home-slot")];
    it.r = cell.r;
    it.c = cell.c;
    it.dr = cell.r;
  });
  return rows;
}
function applySavedHomePositions(items){
  if (!homePositions) return 0;
  var occ = {}, rows = 0;
  for (var i = 0; i < items.length; i++){
    var it = items[i];
    var cell = homePositions[
      it.slot.getAttribute("data-home-slot")];
    if (!cell || cell.r < 0 || cell.c < 0 ||
        cell.c + it.w > 4 || cell.r > 60) return 0;
    if (!homeCellsFit(occ, cell.r, cell.c, it.w, it.h))
      return 0;
    homeCellsMark(occ, cell.r, cell.c, it.w, it.h, true);
    it.r = cell.r;
    it.c = cell.c;
    it.dr = cell.r;
    rows = Math.max(rows, cell.r + it.h);
  }
  /* في العرض العادي تُضغط الصفوف الفارغة تماماً — صف
     الجمعة في غير يومها، أو مكان بطاقة مخفية — فلا فراغ
     أبيض كبير مكانها، دون مسّ أماكنها المحفوظة: ترجع
     لخانتها نفسها حين تظهر. وفي التخصيص كل البطاقات
     ظاهرة بأماكنها الحقيقية كما تركها صاحبها */
  if (!homeEditing && rows > 1){
    var occupied = {};
    items.forEach(function(it){
      for (var i = 0; i < it.h; i++) occupied[it.r + i] = true;
    });
    var shift = 0, rowMap = {};
    for (var r = 0; r < rows; r++){
      if (occupied[r]) rowMap[r] = r - shift;
      else shift++;
    }
    if (shift){
      items.forEach(function(it){ it.dr = rowMap[it.r]; });
      rows -= shift;
    }
  }
  return rows;
}
function captureHomeCells(){
  /* تُدمج الخانات الظاهرة فوق المحفوظة، فمكان بطاقة مخفية
     أو بطاقة الجمعة لا يضيع حين تُحفظ اللوحة وهي غائبة */
  var cells = {};
  if (homePositions)
    Object.keys(homePositions).forEach(function(id){
      var cell = homePositions[id];
      if (cell) cells[id] = {r: cell.r, c: cell.c};
    });
  homeSlots.forEach(function(slot){
    var r = parseInt(slot.dataset.r, 10);
    var c = parseInt(slot.dataset.c, 10);
    if (!isNaN(r) && !isNaN(c))
      cells[slot.getAttribute("data-home-slot")] = {r: r, c: c};
  });
  return cells;
}
function layoutHome(animate, opts){
  opts = opts || {};
  var m = homeMetrics();
  if (!m.board || !m.W) return;
  var reduce = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var items = homeVisibleSlots().map(function(slot){
    /* وصف المقاس يتبع طول الصلاة الحالي أيضاً عند
       تبديل وضعها أو فتح أوقاتها، لا عند تغيير حجمها فقط */
    syncHomeSlot(slot);
    var u = homeUnits(slot);
    return {slot: slot, w: u.w, h: u.h, r: 0, c: 0, dr: 0};
  });
  var rows = 0;
  if (items.length){
    if (opts.pin){
      var pinItem = null;
      items.forEach(function(it){
        if (it.slot === opts.pin.slot) pinItem = it;
      });
      if (pinItem){
        var pc = Math.max(0, Math.min(4 - pinItem.w, opts.pin.c));
        rows = placeHomeWithPin(items, opts.pin.slot,
          Math.max(0, opts.pin.r), pc, opts.pin.base,
          opts.compact);
        items.forEach(function(it){ it.dr = it.r; });
      }
    }
    if (!rows) rows = applySavedHomePositions(items);
    if (!rows){
      rows = packHome(items);
      items.forEach(function(it){ it.dr = it.r; });
    }
  }
  /* ما تراه في التخصيص هو ما يبقى بعد الحفظ بالضبط
     (احمد 2026-12-27: «الايقونات في الاعداد واثناء
     التخصيص شئ وعند الحفظ تتغير شكلها؟! كل شيء، هذول
     ارتب لما يكونوا ايقونات»): لا إعادة رصّ في العرض
     العادي تنقل أيقونة من خانتها أو تملأ حفرة تركها
     صاحبها قصداً، فتبقى كل بطاقة في مكانها وحجمها
     كما رتّبها، ولا يختفي إلا صف فارغ تماماً مكان
     بطاقة مخفية أو بطاقة الجمعة في غير يومها */
  /* ضغط الصفوف الفارغة في العرض العادي أياً كان طريق
     الرصّ، فلا يرجع فراغ الجمعة أو المخفية عند فتح
     أوقات الصلاة أو توسيع أيقونة */
  if (!homeEditing && rows > 1 && items.length){
    var occupiedRows = {};
    items.forEach(function(it){
      for (var i = 0; i < it.h; i++) occupiedRows[it.r + i] = true;
    });
    /* آخر صف قد يكون بطاقة بارتفاع وحدة واحدة في آخر
       اللوحة (كلمة الشيخ شريطاً واسعاً): يُحسب حتى
       صفّها هي، وإلا بقي صفّها المعروض بلا رقم
       وطافت فوق أول بطاقتين */
    var rowShift = 0, displayRow = {}, maxRow = 0;
    items.forEach(function(it){
      if (it.r > maxRow) maxRow = it.r;
    });
    for (var rr = 0; rr <= maxRow; rr++){
      if (occupiedRows[rr]) displayRow[rr] = rr - rowShift;
      else rowShift++;
    }
    if (rowShift){
      items.forEach(function(it){ it.dr = displayRow[it.r]; });
      rows = items.reduce(function(m, it){
        return Math.max(m, it.dr + it.h);
      }, 0);
    }
  }
  m.board.classList.toggle("is-icons", m.rowH > 84);
  var boardH = rows ? rows * m.rowH + (rows - 1) * m.gap : 0;
  m.board.style.transition = (animate && !reduce)
    ? "height .34s cubic-bezier(.22,1,.36,1)" : "none";
  m.board.style.height = boardH + "px";
  items.forEach(function(it){
    var pw = it.w * m.colW + (it.w - 1) * m.gap;
    var ph = it.h * m.rowH + (it.h - 1) * m.gap;
    var x = m.W - it.c * m.pitchX - pw;
    var y = it.dr * m.pitchY;
    it.slot.dataset.r = it.r;
    it.slot.dataset.dr = it.dr;
    it.slot.dataset.c = it.c;
    it.slot.dataset.lx = x;
    it.slot.dataset.ly = y;
    it.slot.dataset.lw = pw;
    it.slot.dataset.lh = ph;
    it.slot.style.transition = (animate && !reduce &&
      it.slot !== opts.skip)
      ? "transform .32s cubic-bezier(.22,1,.36,1)," +
        "width .32s cubic-bezier(.22,1,.36,1)," +
        "height .32s cubic-bezier(.22,1,.36,1)"
      : "none";
    it.slot.style.width = pw + "px";
    it.slot.style.height = ph + "px";
    it.slot.style.transform =
      "translate3d(" + x + "px," + y + "px,0)";
  });
  var hint = m.board.querySelector(".home-drop-hint");
  if (hint && opts.pin){
    var pinSlot = opts.pin.slot;
    hint.style.width = (parseFloat(pinSlot.dataset.lw) || 0) + "px";
    hint.style.height = (parseFloat(pinSlot.dataset.lh) || 0) + "px";
    hint.style.transform = "translate3d(" +
      (parseFloat(pinSlot.dataset.lx) || 0) + "px," +
      (parseFloat(pinSlot.dataset.ly) || 0) + "px,0)";
  }
  if (opts.persistCells) homePositions = captureHomeCells();
}
function flipHome(mutate, skip){
  mutate();
  layoutHome(true, {skip: skip, persistCells: true});
}
function applyHomeLayout(layout, animate){
  var board = document.getElementById("homeBoard");
  var byId = {};
  homeSlots.forEach(function(slot){
    byId[slot.getAttribute("data-home-slot")] = slot;
  });
  var ordered = [];
  (layout.order || []).forEach(function(id){
    if (byId[id] && ordered.indexOf(byId[id]) === -1)
      ordered.push(byId[id]);
  });
  homeSlots.forEach(function(slot){
    if (ordered.indexOf(slot) === -1) ordered.push(slot);
  });
  function mutate(){
    ordered.forEach(function(slot){ board.appendChild(slot); });
    homeSlots = ordered;
    homeSlots.forEach(function(slot){
      var id = slot.getAttribute("data-home-slot");
      if (layout.hidden)
        slot.classList.toggle("is-hidden-card",
          layout.hidden.indexOf(id) !== -1);
      if (layout.sizes){
        var size = layout.sizes[id];
        slot.setAttribute("data-size",
          HOME_SIZE_ORDER.indexOf(size) !== -1 ? size : "normal");
      }
      var span = (layout.spans && Number(layout.spans[id])) ||
        HOME_DEFAULT_SPANS[id] || 2;
      var w = (layout.widths && Number(layout.widths[id])) ||
        (layout.spans && layout.spans[id] ? span * 2
          : HOME_DEFAULT_WIDTHS[id] || span * 2);
      setHomeSlotSize(slot, w,
        slot.getAttribute("data-size") || "normal");
    });
  }
  mutate();
  if (layout.positions !== undefined)
    homePositions = layout.positions
      ? JSON.parse(JSON.stringify(layout.positions)) : null;
  layoutHome(animate, {persistCells: !layout.positions});
  syncHomePresetButtons();
}
function homePresetMatches(preset){
  if (!preset.order) return false;
  var order = homeSlots.map(function(slot){
    return slot.getAttribute("data-home-slot");
  });
  if (order.join(",") !== preset.order.join(",")) return false;
  var hidden = homeSlots.filter(function(slot){
    return slot.classList.contains("is-hidden-card");
  }).map(function(slot){ return slot.getAttribute("data-home-slot"); });
  if (hidden.slice().sort().join(",") !==
      preset.hidden.slice().sort().join(",")) return false;
  return homeSlots.every(function(slot){
    var id = slot.getAttribute("data-home-slot");
    if (homeSlotWidth(slot) !==
        (preset.widths[id] || HOME_DEFAULT_WIDTHS[id] || 4))
      return false;
    var size = slot.getAttribute("data-size") || "normal";
    if (size !== (preset.sizes[id] || "normal")) return false;
    var want = preset.positions && preset.positions[id];
    var have = homePositions && homePositions[id];
    return !want || (have && have.r === want.r && have.c === want.c);
  });
}
function syncHomePresetButtons(){
  document.querySelectorAll("[data-home-preset]").forEach(function(btn){
    var preset = HOME_PRESETS[btn.getAttribute("data-home-preset")];
    btn.setAttribute("aria-pressed",
      preset && homePresetMatches(preset) ? "true" : "false");
  });
}
/* معاينة كل شكل جاهز تُرسم من أماكنه ومقاساته
   المسموحة نفسها، بالمخفية وبطاقة الجمعة في غير
   يومها مضغوطة كما تظهر فعلاً، فلا تعد المعاينة
   بشكل غير الذي سيحدث عند ضغطها */
function buildHomePresetPreviews(){
  document.querySelectorAll("[data-preset-preview]")
    .forEach(function(el){
      var preset = HOME_PRESETS[
        el.getAttribute("data-preset-preview")];
      if (!preset) return;
      el.innerHTML = "";
      var entries = preset.order.filter(function(id){
        return preset.hidden.indexOf(id) === -1 &&
          !(id === "friday" && new Date().getDay() !== 5);
      }).map(function(id){
        var w = preset.widths[id] || HOME_DEFAULT_WIDTHS[id] || 4;
        var size = preset.sizes[id] || "normal";
        var pos = preset.positions[id] || {r: 0, c: 0};
        return {id: id, w: w, h: homeShapeUnits(id, w, size).h,
          r: pos.r, c: pos.c};
      });
      var occupied = {};
      entries.forEach(function(entry){
        for (var r = entry.r; r < entry.r + entry.h; r++)
          occupied[r] = true;
      });
      var rows = Object.keys(occupied).map(Number)
        .sort(function(a, b){ return a - b; });
      var rowMap = {};
      rows.forEach(function(r, i){ rowMap[r] = i; });
      el.style.gridTemplateRows =
        "repeat(" + Math.max(1, rows.length) + ",1fr)";
      entries.forEach(function(entry){
        var block = document.createElement("i");
        if (["date", "wird", "stats", "sheikh"]
            .indexOf(entry.id) !== -1)
          block.className = "is-gold";
        else if (["prayer", "ramadan"].indexOf(entry.id) !== -1)
          block.className = "is-teal";
        var spanRows = 0;
        for (var r = entry.r; r < entry.r + entry.h; r++)
          if (occupied[r]) spanRows++;
        block.style.gridColumn =
          (entry.c + 1) + " / span " + entry.w;
        block.style.gridRow =
          (rowMap[entry.r] + 1) + " / span " + spanRows;
        el.appendChild(block);
      });
    });
}
/* بعد «حفظ» لا يلغي الترتيبَ الجديد أيُّ خروج عابر
   يصل بعده بلحظة (ضغطة تنفذ لعنصر تحت الزر، أو مغادرة
   وهمية للرئيسية): الحفظ محسوم ولا يُمسّ إلا بتخصيص
   جديد يفتحه صاحبه بيده */
var homeCommitGuardUntil = 0;
function setHomeEditing(on, commit){
  /* لوحة تخصيص الصلاة تعيش داخل وضع التخصيص وحده:
     تُغلق عند دخوله وعند الخروج منه بأي طريقة */
  if (typeof closePrayerCustomPanel === "function")
    closePrayerCustomPanel();
  if (!on && !commit && !homeEditing &&
      Date.now() < homeCommitGuardUntil) return;
  /* صورة ما يراه المشارك لحظة «حفظ» بالضبط: هي التي
     تبقى بعد الخروج، أياً كان ما يحدث أثناء التنظيف */
  var committedBoard = (!on && commit && homeEditing)
    ? snapshotHomeBoard() : null;
  /* الخروج ينظّف أي سحب أو إزاحة عالقة قبل كل شيء، فترجع
     البطاقات لخاناتها بلا نسخ عائمة ولا خانات فارغة */
  if (!on) cleanupHomeBoardChrome();
  if (on && !homeEditing){
    /* صورة ما قبل التخصيص: إليها يرجع كل شيء إذا
       خرج المشارك بلا «تم» */
    homeEditPreview = {
      board: snapshotHomeBoard(),
      prayerMode: deviceState.prayerCardMode,
      storedLayout: deviceState.homeLayout
        ? JSON.parse(JSON.stringify(deviceState.homeLayout))
        : undefined,
      storedPrayerMode: deviceState.prayerCardMode,
      /* اختيارات لوحة تخصيص الصلاة أيضاً من صورة ما قبل
         التخصيص، فالخروج بلا «تم» يرجعها كما كانت */
      prayerCountdownSize: deviceState.prayerCountdownSize,
      prayerQibla: deviceState.prayerQibla,
      prayerMethod: deviceState.prayerMethod
    };
  }
  homeEditing = on;
  /* أي تحديد نص بدأه المسك المطوّل قبل فتح التخصيص
     يُلغى فوراً فلا تبقى قائمة النسخ فوق البطاقات */
  if (on && window.getSelection)
    window.getSelection().removeAllRanges();
  document.documentElement.classList.toggle(
    "home-editing-scroll", on);
  document.getElementById("view-home")
    .classList.toggle("home-editing", on);
  /* الحسم فوق البطاقات: زرّا الموافقة وإعادة التعيين
     للترتيب السابق، أيقونتين خفيفتين فقط وبلا أي نص
     توضيحي حولهما */
  var approveBtn = document.getElementById("homeEditApprove");
  var cancelBtn = document.getElementById("homeEditCancel");
  if (approveBtn) approveBtn.hidden = !on;
  if (cancelBtn) cancelBtn.hidden = !on;
  document.getElementById("homePresets").hidden = !on;
  homeSlots.forEach(function(slot){
    if (on) slot.setAttribute("tabindex", "0");
    else {
      slot.removeAttribute("tabindex");
      slot.classList.remove("is-pressing");
    }
  });
  if (on){
    layoutHome(true);
    homeBuzz(10);
    syncHomePresetButtons();
  } else if (commit){
    /* «حفظ» وحدها تحفظ التخصيص الجديد على الجهاز،
       والصورة الملتقطة لحظة ضغطها هي التي تُثبَّت:
       إن غيّر التنظيف أي بطاقة عنها تُعاد كما رآها
       صاحبها، فلا ترجع الأيقونات بطاقاتٍ كبيرة بعد
       الحفظ كما ظهر في فيديو احمد */
    homeEditPreview = null;
    homeCommitGuardUntil = Date.now() + 1200;
    if (committedBoard) applyHomeLayout(committedBoard, true);
    else layoutHome(true);
    saveHomeLayout();
    saveDeviceState();
  } else if (homeEditPreview){
    /* خرج بلا «تم»: لا يُحفظ الجديد، وترجع الرئيسية
       لترتيبها وشكل صلاتها كما كانا قبل التخصيص */
    var preview = homeEditPreview;
    homeEditPreview = null;
    applyHomeLayout(preview.board, true);
    if (preview.prayerMode === undefined)
      delete deviceState.prayerCardMode;
    else deviceState.prayerCardMode = preview.prayerMode;
    applyPrayerCardMode();
    ["prayerCountdownSize", "prayerQibla", "prayerMethod"]
      .forEach(function(key){
        if (preview[key] === undefined) delete deviceState[key];
        else deviceState[key] = preview[key];
      });
    if (typeof syncPrayerTimingSettings === "function")
      syncPrayerTimingSettings();
    if (typeof refreshPrayerFromSettings === "function")
      refreshPrayerFromSettings();
    layoutHome(true);
    /* الحفظ الأخير بعد الاسترجاع: استرجاع البطاقات قد
       يمرّ بشكل الصلاة فيكتب وضعاً وسيطاً على الجهاز،
       فهذا يثبّت الصورة الأصلية كما كانت بالضبط */
    saveDeviceState();
    syncHomePresetButtons();
  } else {
    layoutHome(true);
  }
}
/* أثناء التخصيص لا تحديد نص ولا قائمة ضغط مطوّل في أي
   مكان بالصفحة: الإصبع يحرّك البطاقة فقط (احمد
   2026-12-26: «عند الضغط للتحريك بتفعل» قائمة النسخ) */
document.addEventListener("selectstart", function(event){
  if (homeEditing) event.preventDefault();
});
document.addEventListener("contextmenu", function(event){
  if (homeEditing) event.preventDefault();
});
/* شكل بطاقة الصلاة: الاثنين، الكل بدون القادمة، أو مربع
   صغير للقادمة فقط — من الإعدادات أو من البطاقة نفسها في
   وضع الترتيب، ومحفوظ على جهاز المشارك */
var PRAYER_CARD_MODES = ["both", "all", "next"];
var PRAYER_CARD_MODE_LABEL = {
  both: "الاثنين", all: "الكل بدون القادمة", next: "القادمة فقط"
};
function prayerCardMode(){
  var mode = deviceState.prayerCardMode;
  return PRAYER_CARD_MODES.indexOf(mode) !== -1 ? mode : "both";
}
/* «شريط الوقت»: خيار الإعدادات الرئيسية (احمد: «خلي ضمن
   الاعدادات الرئيسية»)، يلبس بطاقة الصلاة شكل صورته بثيمنا
   ويُحفظ على الجهاز؛ وإطفاؤه يرجّع شكل البطاقة كما كان */
function prayerStripOn(){
  return deviceState.prayerTimeStrip === "on";
}
function applyPrayerCardMode(){
  var mode = prayerCardMode();
  var card = document.querySelector(".prayer-card");
  if (card) card.setAttribute("data-prayer-mode", mode);
  /* زر «كل الصلوات» لشكل «الاثنين» وحده، فتبديل
     الشكل يغلق الأوقات المفتوحة معه */
  if (mode !== "both"){
    var wrap = document.getElementById("prayerTimesWrap");
    if (wrap) wrap.classList.remove("open");
    if (card) card.classList.remove("times-open");
    var allBtn = document.getElementById("prayerAllBtn");
    if (allBtn){
      allBtn.setAttribute("aria-expanded", "false");
      allBtn.setAttribute("aria-label", "عرض كل الصلوات");
    }
  }
  if (typeof syncCycleButtons === "function") syncCycleButtons();
  var pill = document.querySelector(".home-prayer-mode");
  if (pill){
    var modeLabel = prayerStripOn() ? "الأوقات"
      : PRAYER_CARD_MODE_LABEL[mode];
    pill.textContent = "الصلاة: " + modeLabel;
    pill.setAttribute("aria-label",
      "شكل بطاقة الصلاة: " + modeLabel +
      " — اضغط لتبديله");
  }
}
function setPrayerCardMode(mode, announce){
  if (PRAYER_CARD_MODES.indexOf(mode) === -1) return;
  deviceState.prayerCardMode = mode;
  if (!homeEditPreview) saveDeviceState();
  var slot = homeSlots.filter(function(s){
    return s.getAttribute("data-home-slot") === "prayer";
  })[0];
  var prayerBase = captureHomeCells();
  var prayerR = slot ? (parseInt(slot.dataset.r, 10) || 0) : 0;
  var prayerC = slot ? (parseInt(slot.dataset.c, 10) || 0) : 0;
  applyPrayerCardMode();
  /* الوضع يأخذ شكله معه: «القادمة فقط» مربع نصف
     العرض، و«الاثنين» واسعة عادية، و«الكل» واسعة
     كبيرة بأوقاتها، فلا يبقى الوضع محشوراً في شكل
     غيره. وحبتها على البطاقة تُري الوضع نفسه، فلا
     تنبيه منبثق يغطي البطاقات تحتها كل ضغطة */
  if (slot){
    /* وشريط الوقت شكل الكبير وحده، فتقلّب وضع البطاقة
       تحته لا يصغّرها عن كبيرها ما دام مفعّلاً */
    var target = prayerStripOn()
      ? [4, "normal"]
      : mode === "next" ? [2, "normal"] : [4, "normal"];
    setHomeSlotSize(slot, target[0], target[1]);
    if (homeEditing)
      layoutHome(true, {persistCells: true, compact: true, pin: {
        slot: slot, r: prayerR,
        c: Math.min(prayerC, 4 - homeSlotWidth(slot)),
        base: prayerBase}});
    else layoutHome(true);
    saveHomeLayout();
  } else layoutHome(true);
  homeBuzz(8);
}

/* وجه الأيقونة لكل بطاقة، وما تفتحه ضغطتها وهي أيقونة:
   ما له صفحة يفتحها، والباقي يبقى أيقونة كما هو بعد
   «تم» حتى يكبّره صاحبه بيده داخل التخصيص */
/* كل أيقونة رسمتها على مقاس معناها، على خلفية واحدة
   في الكل: التاريخ تقويم ورقمه جوّاه، والورد كتاب
   مفتوح، ورمضان هلال ونجمة، والجمعة مسجد بابه،
   والصلاة محراب فيه ساعة، والورد اللطيف شمس أو قمر،
   والاستغفار مسبحة، والمداومة لهب ورقمها جوّاه،
   والآية محراب فيه علامتا تنصيص، وكلمة الشيخ
   فقاعة كلام */
var HOME_ICON_GLYPHS = {
  date: '<path d="M7.5 3.5v3.2M16.5 3.5v3.2"/><rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M4 10h16"/>',
  wird: '<path d="M12 6c-1.8-1.6-4.2-2.2-7-2v13c2.8-.2 5.2.4 7 2 1.8-1.6 4.2-2.2 7-2V4c-2.8-.2-5.2.4-7 2Z"/><path d="M12 6v13"/><path d="M7.2 8.6c1.1-.2 2.2 0 3.2.6M13.6 9.2c1-.6 2.1-.8 3.2-.6"/>',
  ramadan: '<path fill="currentColor" stroke="none" d="M20.5 13.6A8.6 8.6 0 1 1 10.4 3.5a6.9 6.9 0 0 0 10.1 10.1Z"/><path fill="currentColor" stroke="none" d="m17.9 3.6.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7Z"/>',
  friday: '<circle cx="12" cy="2.4" r="1" fill="currentColor" stroke="none"/><path d="M12 3.6v1.8"/><path d="M5 21v-6.5C5 11 8.2 9.4 12 6c3.8 3.4 7 5 7 8.5V21"/><path d="M3.5 21h17"/><path d="M10 21v-3.2a2 2 0 0 1 4 0V21"/>',
  prayer: '<path d="M12 3v1.8"/><path d="M5.5 20.5v-5.2C5.5 11.6 8.3 10 12 6.2c3.7 3.8 6.5 5.4 6.5 9.1v5.2"/><path d="M3.5 20.5h17"/><circle cx="12" cy="15.2" r="3.1"/><path d="M12 13.4v1.8l1.3.9"/>',
  adhkar: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.2v2.4M12 19.4v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.2 12h2.4M19.4 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"/>',
  daily: '<use href="#icon-tasbih"/>',
  stats: '<path d="M12 3.2c.6 3.2-1.2 4.9-2.7 6.4C7.9 11 6.8 12.4 6.8 14.6a5.2 5.2 0 0 0 10.4 0c0-1.5-.6-2.7-1.4-3.9-.5 1-1.2 1.7-2.2 2.1.4-3-.6-6.4-1.6-9.6Z"/>',
  verse: '<path d="M6 20.5v-8C6 8.6 8.6 6.8 12 4c3.4 2.8 6 4.6 6 8.5v8"/><path d="M4.5 20.5h15"/><path fill="currentColor" stroke="none" d="M10.7 10.1c-1.8.4-2.9 1.7-2.9 3.7v2.1h3.5v-3.5H9.6c.1-.8.6-1.3 1.4-1.6Zm4.9 0c-1.8.4-2.9 1.7-2.9 3.7v2.1h3.5v-3.5h-1.7c.1-.8.6-1.3 1.4-1.6Z"/>',
  sheikh: '<path d="M21 14.5a2 2 0 0 1-2 2H8l-4.5 4v-13A2 2 0 0 1 5.5 5.5h13.5a2 2 0 0 1 2 2Z"/><circle cx="8.6" cy="11" r="1.05" fill="currentColor" stroke="none"/><circle cx="12" cy="11" r="1.05" fill="currentColor" stroke="none"/><circle cx="15.4" cy="11" r="1.05" fill="currentColor" stroke="none"/>'
};
var HOME_ICON_ACTIONS = {wird: "startToday", adhkar: "adhkarEntry",
  daily: "dailyIstighfar", stats: "homeStats", prayer: "prayerNext",
  sheikh: "sheikhWordCard"};
/* اسم قصير تحت الأيقونة مثل أيقونات الهاتف، فلا يُقصّ
   «شريط رمضان» ولا «إجمالي الاستغفار اليومي» في خانة واحدة */
var HOME_ICON_LABELS = {date: "التاريخ", wird: "ورد اليوم",
  ramadan: "رمضان", friday: "الجمعة", prayer: "الصلاة",
  adhkar: "الورد اللطيف", daily: "إجمالي اليوم",
  stats: "إحصائيتي", verse: "آية وحديث",
  sheikh: "كلمة الشيخ"};


/* وجه الأيقونة معلومة حية لا اسم البطاقة: التاريخ
   يكتب تاريخ اليوم، والصلاة القادمة وكم بقي لها،
   ورمضان أيامه، والإجمالي رقمه، والإحصائية مداومتها،
   والورد حالته. تُقرأ من البطاقات نفسها فلا رقم
   ثانٍ يختلف عنها، وتتحدث معها لحظة بلحظة */
function syncHomeIconFaces(){
  function textOf(id){
    var el = document.getElementById(id);
    return el ? el.textContent.trim() : "";
  }
  homeSlots.forEach(function(slot){
    var id = slot.getAttribute("data-home-slot");
    var face = slot.querySelector(".home-icon-face");
    if (!face) return;
    var value = "", label = HOME_ICON_LABELS[id] || "";
    var meter = null;
    if (id === "date"){
      value = textOf("dateDay");
      label = textOf("dateMonth");
    } else if (id === "wird"){
      var bar = document.getElementById("startTodayBar");
      var pct = bar ? parseInt(bar.style.width, 10) : 0;
      value = pct >= 100 ? "✓" : pct > 0 ? pct + "٪"
        : textOf("dateDay");
      meter = isFinite(pct) ? pct : 0;
      label = textOf("startTodayPill").replace(" ←", "");
    } else if (id === "ramadan"){
      var ram = document.getElementById("ramadanText");
      var bold = ram ? ram.querySelector("b") : null;
      var ramText = ram ? ram.textContent : "";
      if (ramText.indexOf("رمضان مبارك") !== -1){
        value = bold ? bold.textContent.trim() : "";
        label = "من رمضان";
      } else {
        value = bold ? bold.textContent.trim()
          .replace(/[^0-9]/g, "") : "";
        label = "يوم لرمضان";
      }
    } else if (id === "prayer"){
      value = textOf("nextPrayerCountdown")
        .replace(/:(\d\d)$/, "");
      label = textOf("nextPrayerKicker").replace("باقي: ", "");
      var fill = document.getElementById("prayerProgressFill");
      meter = fill ? parseFloat(fill.style.width) : null;
    } else if (id === "adhkar"){
      var sub = textOf("adhkarEntrySub");
      var period = (typeof adhkarPeriodNow === "function")
        ? adhkarPeriodNow() : "morning";
      slot.setAttribute("data-period", period);
      var glyph = face.querySelector(".home-icon-glyph");
      if (glyph && glyph.dataset.period !== period &&
          typeof ADHKAR_SUN_SVG !== "undefined"){
        glyph.dataset.period = period;
        glyph.innerHTML = period === "morning"
          ? ADHKAR_SUN_SVG : ADHKAR_MOON_SVG;
      }
      var doneMatch = sub.match(/(\d+)\s+من\s+(\d+)/);
      value = sub.indexOf("أتممتها") !== -1 ? "✓"
        : doneMatch ? doneMatch[1] + "/" + doneMatch[2]
        : period === "evening" ? "مساءً" : "صباحاً";
      meter = sub.indexOf("أتممتها") !== -1 ? 100
        : doneMatch && Number(doneMatch[2]) > 0
          ? Number(doneMatch[1]) / Number(doneMatch[2]) * 100
          : 0;
      label = textOf("adhkarEntryLabel") || label;
    } else if (id === "daily"){
      value = textOf("dailyIstighfarNum");
      label = "إجمالي اليوم";
    } else if (id === "stats"){
      value = textOf("homeStatStreak");
      label = textOf("homeStatStreakUnit") || label;
    } else if (id === "verse"){
      value = textOf("verseKind");
      /* اسم السورة وحده تحت الأيقونة، فلا يُقصّ
         «سورة البقرة، الآية 222» في خانة واحدة */
      label = (textOf("verseSrc") || label)
        .replace(/[،,].*$/, "")
        .replace(/ و(أبو|ابن|مسلم|الترمذي|النسائي).*$/, "");
    } else if (id === "friday"){
      value = "سورة الكهف";
      label = "الجمعة";
    } else if (id === "sheikh"){
      var sheikhCard = document.getElementById("sheikhWordCard");
      value = sheikhCard && sheikhCard.classList.contains("has-word")
        ? "وصلت" : "قريباً";
      label = "كلمة الشيخ";
    }
    var valueEl = face.querySelector(".home-icon-value");
    var labelEl = face.querySelector(".home-icon-label");
    if (valueEl && valueEl.textContent !== value)
      valueEl.textContent = value;
    if (labelEl && label && labelEl.textContent !== label)
      labelEl.textContent = label;
    var meterFill = face.querySelector(".home-icon-meter i");
    if (meterFill)
      meterFill.style.width = (meter === null || !isFinite(meter)
        ? 0 : Math.max(0, Math.min(100, meter))) + "%";
    face.classList.toggle("is-done", value === "✓");
    /* الشريط يظهر فقط وفيه تقدّم، فلا خط فارغ في كل أيقونة */
    face.classList.toggle("has-meter",
      meter !== null && isFinite(meter) && meter > 0);
    face.setAttribute("aria-label",
      (slot.getAttribute("data-home-label") || id) +
      (value ? ": " + value : "") +
      (label ? " " + label : ""));
  });
}

(function buildHomeBoard(){
  var board = document.getElementById("homeBoard");
  var sheet = document.getElementById("homeSheet");
  if (!board || !sheet) return;
  var cards = sheet.querySelectorAll("[data-home-card]");
  cards.forEach(function(card){
    var id = card.getAttribute("data-home-card");
    var label = card.getAttribute("data-home-label") || id;
    var slot = document.createElement("div");
    slot.className = "home-slot";
    slot.setAttribute("data-home-slot", id);
    slot.setAttribute("data-home-label", label);
    slot.setAttribute("data-size", "normal");
    slot.setAttribute("data-span",
      String(HOME_DEFAULT_SPANS[id] || 2));
    slot.setAttribute("data-w",
      String((HOME_DEFAULT_SPANS[id] || 2) * 2));
    if (card.hidden) slot.classList.add("is-away");
    var badge = document.createElement("button");
    badge.type = "button";
    badge.className = "home-badge";
    var tag = document.createElement("span");
    tag.className = "home-slot-tag";
    tag.setAttribute("aria-hidden", "true");
    var resize = document.createElement("button");
    resize.type = "button";
    resize.className = "home-resize";
    resize.innerHTML = '<svg viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>';
    var iconFace = document.createElement("button");
    iconFace.type = "button";
    iconFace.className = "home-icon-face";
    iconFace.setAttribute("aria-label", label);
    iconFace.innerHTML =
      '<span class="home-icon-glyph" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.9" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' +
      (HOME_ICON_GLYPHS[id] || HOME_ICON_GLYPHS.wird) +
      '</svg></span>' +
      '<span class="home-icon-value"></span>' +
      '<span class="home-icon-meter" aria-hidden="true"><i></i></span>' +
      '<span class="home-icon-label"></span>';
    iconFace.querySelector(".home-icon-label").textContent =
      HOME_ICON_LABELS[id] || label;
    board.appendChild(slot);
    slot.appendChild(card);
    slot.appendChild(badge);
    slot.appendChild(tag);
    slot.appendChild(resize);
    slot.appendChild(iconFace);
    iconFace.addEventListener("click", function(event){
      if (homeEditing) return;
      event.preventDefault();
      event.stopPropagation();
      var targetId = HOME_ICON_ACTIONS[id];
      var target = targetId && document.getElementById(targetId);
      if (target){ target.click(); return; }
      /* «تم» يعني انتهى التخصيص: ضغطة الأيقونة بعدها
         لا تكبّرها ولا تغيّر شكلها ولا تحفظ ترتيباً
         جديداً، فتبقى كما تركها صاحبها بالضبط.
         ما له صفحة يفتحها، وما معلومته على وجه
         أيقونته يبقى أيقونة حتى يرجع هو للتخصيص
         بالضغط المطوّل عليها ويكبّره بيده هناك */
    });
    /* حبّة «الصلاة: الصلوات الست» تحت البطاقة أُزيلت
       بطلب احمد 2026-12-28 («شيلها»): شكل البطاقة من
       الإعدادات ومن لوحة تخصيصها، بلا شريط يغطي
       البطاقة تحتها أثناء الترتيب */
    homeSlots.push(slot);
    syncHomeSlot(slot);

    badge.addEventListener("click", function(event){
      event.preventDefault();
      event.stopPropagation();
      if (!homeEditing) return;
      flipHome(function(){
        slot.classList.toggle("is-hidden-card");
        syncHomeSlot(slot);
      }, slot);
      homeBuzz(8);
      saveHomeLayout();
    });

    /* التكبير والتصغير من مقبض الزاوية مثل Nursing: اسحب
       أفقياً لعرضها نصف/كاملة وعمودياً لطولها، أو اضغط
       المقبض ضغطة لتبديل العرض */
    var resizeState = null;
    var resizeMoved = false;
    resize.addEventListener("pointerdown", function(event){
      if (!homeEditing) return;
      event.preventDefault();
      event.stopPropagation();
      resizeMoved = false;
      homeCardDragging = true;
      resizeState = {
        pointerId: event.pointerId,
        x: event.clientX, y: event.clientY,
        shapeIndex: homeShapeIndex(slot),
        base: captureHomeCells(),
        r: parseInt(slot.dataset.r, 10) || 0,
        c: parseInt(slot.dataset.c, 10) || 0
      };
      try { resize.setPointerCapture(event.pointerId); } catch(e){}
    });
    resize.addEventListener("pointermove", function(event){
      if (!homeEditing || !resizeState ||
          event.pointerId !== resizeState.pointerId)
        return;
      event.preventDefault();
      var dx = resizeState.x - event.clientX; /* المقبض باليسار */
      var dy = event.clientY - resizeState.y;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) resizeMoved = true;
      /* السحب لليسار أو للأسفل يكبّر درجة نحو الكبير
         أول قائمة أشكالها الثلاثة، والعكس يصغّرها نحو
         الصغير، فلا شكل خارج قائمتها مهما سحب المشارك */
      var shape = homeShapeAt(slot, resizeState.shapeIndex -
        Math.round((dx + dy) / 64));
      if (shape.w !== homeSlotWidth(slot) ||
          shape.size !== slot.getAttribute("data-size")){
        setHomeSlotSize(slot, shape.w, shape.size);
        layoutHome(true, {persistCells: true, compact: true, pin: {
          slot: slot, r: resizeState.r, c: resizeState.c,
          base: resizeState.base}});
        homeBuzz(6);
      }
    });
    function endResize(event){
      if (!resizeState || event.pointerId !== resizeState.pointerId)
        return;
      resizeState = null;
      homeCardDragging = false;
      saveHomeLayout();
    }
    resize.addEventListener("pointerup", endResize);
    resize.addEventListener("pointercancel", endResize);
    resize.addEventListener("click", function(event){
      event.preventDefault();
      event.stopPropagation();
      if (!homeEditing) return;
      if (resizeMoved){ resizeMoved = false; return; }
      var base = captureHomeCells();
      var r = parseInt(slot.dataset.r, 10) || 0;
      var c = parseInt(slot.dataset.c, 10) || 0;
      /* ضغطة المقبض تنقّل دائماً من الكبير للوسط
         للصغير ثم ترجع للكبير، بكل البطاقات */
      var nextShape = homeCycleWidthShape(slot);
      setHomeSlotSize(slot, nextShape.w, nextShape.size);
      layoutHome(true, {persistCells: true, compact: true,
        pin: {slot: slot, r: r, c: c, base: base}});
      homeBuzz(8);
      saveHomeLayout();
    });

    /* داخل التخصيص فقط: السحب من جسم البطاقة بالمسك
       المطوّل، وإصبعان للتكبير والتصغير — مثل Nursing.
       وخارجه لا شيء من هذا يحدث بالضغط */
    var pointers = new Map();
    var pressTimer = null;
    var drag = null;
    var pinch = null;
    /* التمرير في وضع الترتيب طبيعي من المتصفح (pan-y):
       سحبة عادية تنزّل الشاشة وتصعّدها بزخم الهاتف نفسه،
       والمسك المطوّل وحده يرفع البطاقة فيُمنع التمرير
       لحظة رفعها فقط. التمرير اليدوي السابق كان يقفز
       بالشاشة ويرجع بها فلا تُبلَغ البطاقات السفلى */
    function clearPress(){
      if (pressTimer){ clearTimeout(pressTimer); pressTimer = null; }
      slot.classList.remove("is-pressing");
    }
    function startDrag(event){
      if (!homeEditing || drag) return;
      /* رفع أي بطاقة يغلق لوحة تخصيص الصلاة، فلا تسافر
         نسختها مع البطاقة المرفوعة فوق غيرها */
      if (typeof closePrayerCustomPanel === "function")
        closePrayerCustomPanel();
      /* لحظة رفع البطاقة يُمسح أي تحديد بدأه المسك، فلا
         تظهر قائمة النسخ فوقها وهي تتحرك */
      if (window.getSelection)
        window.getSelection().removeAllRanges();
      slot.classList.remove("is-pressing");
      homeCardDragging = true;
      document.querySelectorAll(".home-drag-clone")
        .forEach(function(el){ el.remove(); });
      try { slot.setPointerCapture(event.pointerId); } catch(e){}
      /* موضع الإصبع الآن لا موضعه عند أول لمسة، فالعنصر
         يبدأ تحت الإصبع بالضبط بلا قفزة ولا إزاحة */
      var latest = pointers.get(event.pointerId);
      var fingerX = latest ? latest.x : event.clientX;
      var fingerY = latest ? latest.y : event.clientY;
      var rect = slot.getBoundingClientRect();
      var clone = slot.cloneNode(true);
      clone.classList.add("home-drag-clone");
      clone.classList.remove("drag-source");
      clone.removeAttribute("tabindex");
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("[id]").forEach(function(el){
        el.removeAttribute("id");
      });
      clone.style.width = rect.width + "px";
      clone.style.height = rect.height + "px";
      /* ثابتة على الشاشة لا على الصفحة: موضعها بإحداثيات
         الإصبع على الشاشة، فلو كانت مطلقة لظهرت فوق
         الإصبع بمقدار نزول الشاشة قبل المسك */
      clone.style.position = "fixed";
      clone.style.left = "0px";
      clone.style.top = "0px";
      clone.style.transition = "none";
      /* إزاحة خانة البطاقة الأصلية لا تنتقل للنسخة:
         موضعها من الإصبع وحده */
      clone.style.transform = "translate3d(" +
        rect.left + "px," + rect.top + "px,0)";
      document.body.appendChild(clone);
      var base = captureHomeCells();
      var units = homeUnits(slot);
      var rows = 0;
      homeVisibleSlots().forEach(function(other){
        var cell = base[other.getAttribute("data-home-slot")];
        if (cell) rows = Math.max(rows,
          cell.r + homeUnits(other).h);
      });
      drag = {
        pointerId: event.pointerId, clone: clone,
        grabX: fingerX - rect.left,
        grabY: fingerY - rect.top,
        x: fingerX, y: fingerY, raf: 0,
        base: base, baseRows: rows,
        w: units.w, h: units.h,
        pw: rect.width, ph: rect.height,
        pinR: parseInt(slot.dataset.r, 10) || 0,
        pinC: parseInt(slot.dataset.c, 10) || 0
      };
      /* لا إطار خيال في خانة النزول ولا نسخة باهتة من
         العنصر هناك: العنصر واحد تحت الإصبع، والجارات
         يفسحن له المكان فيُرى أين سينزل من فراغهن */
      slot.classList.add("drag-source");
      homeDragCleanup = function(endEvent){
        if (endEvent && endEvent.pointerId !== undefined && drag &&
            endEvent.pointerId !== drag.pointerId) return;
        endDrag(true);
      };
      homeBuzz(12);
      moveClone();
      layoutHome(true, {skip: slot, pin: {
        slot: slot, r: drag.pinR, c: drag.pinC, base: base}});
      autoScroll();
    }
    function moveClone(){
      if (!drag) return;
      /* بلا تكبير: العنصر بحجمه نفسه ونقطة مسكه تحت
         الإصبع بالضبط، وظلّه ملتصق به يتحرك معه */
      drag.clone.style.transform =
        "translate3d(" + (drag.x - drag.grabX) + "px," +
        (drag.y - drag.grabY) + "px,0)";
    }
    /* خانة النزول من مركز البطاقة تحت الإصبع مباشرة،
       مثل Nursing: لا تعتمد على الترتيب الحالي فلا تقفز،
       ولزوجة صغيرة تمنع الاهتزاز على حد الخانة */
    function retarget(){
      if (!drag) return;
      var m = homeMetrics();
      if (!m.W) return;
      var boardRect = board.getBoundingClientRect();
      var gx = (drag.x - drag.grabX) - boardRect.left;
      var gy = (drag.y - drag.grabY) - boardRect.top;
      var lcx = m.W - (gx + drag.pw / 2);
      var c = Math.round((lcx - drag.pw / 2) / m.pitchX);
      var r = Math.round(gy / m.pitchY);
      c = Math.max(0, Math.min(4 - drag.w, c));
      r = Math.max(0, Math.min(
        Math.max(0, drag.baseRows - drag.h), r));
      var pcx = drag.pinC * m.pitchX + drag.pw / 2;
      var pcy = drag.pinR * m.pitchY;
      if (Math.abs(lcx - pcx) <= m.pitchX / 2 + 6) c = drag.pinC;
      if (Math.abs(gy - pcy) <= m.pitchY / 2 + 6) r = drag.pinR;
      if (r === drag.pinR && c === drag.pinC) return;
      drag.pinR = r;
      drag.pinC = c;
      layoutHome(true, {skip: slot, pin: {
        slot: slot, r: r, c: c, base: drag.base}});
      homeBuzz(5);
    }
    function autoScroll(){
      if (!drag) return;
      var H = window.innerHeight, step = 0;
      if (drag.y < 84)
        step = -Math.min(16, (84 - drag.y) / 84 * 16);
      else if (drag.y > H - 124)
        step = Math.min(16, (drag.y - (H - 124)) / 124 * 16);
      if (step){
        window.scrollBy(0, step);
        retarget();
      }
      drag.raf = requestAnimationFrame(autoScroll);
    }
    function endDrag(instant){
      if (!drag) return;
      var finished = drag;
      drag = null;
      homeCardDragging = false;
      homeDragCleanup = null;
      cancelAnimationFrame(finished.raf);
      /* الترتيب يشتق من الخانات، والخانات نفسها تُحفظ */
      homePositions = captureHomeCells();
      homeSlots = homeSlots.slice().sort(function(a, b){
        var ca = homePositions[a.getAttribute("data-home-slot")] ||
          {r: 999, c: 999};
        var cb = homePositions[b.getAttribute("data-home-slot")] ||
          {r: 999, c: 999};
        return (ca.r - cb.r) || (ca.c - cb.c);
      });
      homeSlots.forEach(function(other){
        board.appendChild(other);
      });
      layoutHome(true, {skip: slot, persistCells: true, pin: {
        slot: slot, r: finished.pinR, c: finished.pinC,
        base: finished.base}});
      var hint = board.querySelector(".home-drop-hint");
      if (hint) hint.remove();
      suppressClickUntil = Date.now() + 400;
      homeBuzz(8);
      saveHomeLayout();
      function reveal(){
        finished.clone.remove();
        slot.classList.remove("drag-source");
        layoutHome(true);
      }
      if (instant || !finished.clone){
        reveal();
        return;
      }
      var boardRect = board.getBoundingClientRect();
      finished.clone.style.transition =
        "transform .18s cubic-bezier(.22,1,.36,1)";
      finished.clone.style.transform = "translate3d(" +
        (boardRect.left + (parseFloat(slot.dataset.lx) || 0)) +
        "px," +
        (boardRect.top + (parseFloat(slot.dataset.ly) || 0)) +
        "px,0)";
      setTimeout(reveal, 190);
    }
    slot.addEventListener("contextmenu", function(event){
      if (homeEditing || pressTimer) event.preventDefault();
    });
    slot.addEventListener("click", function(event){
      if (!homeEditing) return;
      if (event.target.closest &&
          event.target.closest(".home-badge,.home-resize,.home-prayer-mode,.prayer-custom-btn,.prayer-custom-panel"))
        return;
      event.preventDefault();
      event.stopPropagation();
    }, true);
    slot.addEventListener("pointerdown", function(event){
      if (event.target.closest &&
          event.target.closest(".home-badge,.home-resize,.home-prayer-mode,.prayer-custom-btn,.prayer-custom-panel"))
        return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointers.set(event.pointerId,
        {x: event.clientX, y: event.clientY});
      if (homeEditing && pointers.size === 2){
        clearPress();
        endDrag();
        homeCardDragging = true;
        var pts = Array.from(pointers.values());
        pinch = {
          dx: Math.abs(pts[0].x - pts[1].x),
          dy: Math.abs(pts[0].y - pts[1].y),
          shapeIndex: homeShapeIndex(slot),
          base: captureHomeCells(),
          r: parseInt(slot.dataset.r, 10) || 0,
          c: parseInt(slot.dataset.c, 10) || 0
        };
        event.preventDefault();
        return;
      }
      if (!homeEditing && pointers.size > 1) clearPress();
      var startX = event.clientX, startY = event.clientY;
      var pid = event.pointerId;
      slot.dataset.pressX = startX;
      slot.dataset.pressY = startY;
      if (homeEditing){
        /* بلا تركيز يقفز بالشاشة لبطاقة نصف ظاهرة، وبلا
           التقاط فوري للإصبع: التمرير العادي يبقى للمتصفح،
           والالتقاط يبدأ لحظة رفع البطاقة بالمسك المطوّل */
        event.preventDefault();
        slot.classList.add("is-pressing");
        pressTimer = setTimeout(function(){
          pressTimer = null;
          if (pointers.has(pid)) startDrag(event);
        }, event.pointerType === "mouse" ? 140 : 350);
      }
      else {
        /* المدخل الوحيد للتخصيص (احمد 2026-12-26: «فقط
           عند الضغط طويلا»): مسك مطوّل على أي بطاقة
           بالرئيسية يفتح خيارات التعديل، ولا زر له في
           المسنّن ولا غيره. تحرّك الإصبع قبل اكتماله
           يلغيه فتبقى سحبة التمرير للمتصفح، والضغطة
           العادية تفتح البطاقة كما هي */
        slot.classList.add("is-pressing");
        pressTimer = setTimeout(function(){
          pressTimer = null;
          slot.classList.remove("is-pressing");
          if (!pointers.has(pid) || homeEditing) return;
          suppressClickUntil = Date.now() + 600;
          setHomeEditing(true);
        }, 450);
      }
    });
    slot.addEventListener("pointermove", function(event){
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId,
        {x: event.clientX, y: event.clientY});
      if (pinch && pointers.size >= 2){
        if (!homeEditing){
          pinch = null; homeCardDragging = false; return;
        }
        event.preventDefault();
        var pts = Array.from(pointers.values());
        var dx = Math.abs(pts[0].x - pts[1].x) - pinch.dx;
        var dy = Math.abs(pts[0].y - pts[1].y) - pinch.dy;
        /* القرص يكبّر ويصغّر بين أشكال البطاقة الثلاثة
           وحدها: فتح الإصبعين نحو الكبير، وضمّهما
           نحو الصغير */
        var shape = homeShapeAt(slot, pinch.shapeIndex -
          Math.round((dx + dy) / 72));
        if (shape.w !== homeSlotWidth(slot) ||
            shape.size !== slot.getAttribute("data-size")){
          setHomeSlotSize(slot, shape.w, shape.size);
          layoutHome(true, {persistCells: true, compact: true, pin: {
            slot: slot, r: pinch.r, c: pinch.c,
            base: pinch.base}});
          homeBuzz(6);
        }
        return;
      }
      if (drag && event.pointerId === drag.pointerId){
        if (!homeEditing){ endDrag(); return; }
        event.preventDefault();
        drag.x = event.clientX;
        drag.y = event.clientY;
        moveClone();
        retarget();
        return;
      }
      if (pressTimer){
        var dxPress = event.clientX - Number(slot.dataset.pressX || 0);
        var dyPress = event.clientY - Number(slot.dataset.pressY || 0);
        /* تحرّك الإصبع قبل اكتمال المسك: هذه سحبة تمرير
           للشاشة بيد المتصفح، لا رفع للبطاقة */
        if (Math.hypot(dxPress, dyPress) >
            (homeEditing ? 8 : 12))
          clearPress();
      }
    });
    function release(event){
      pointers.delete(event.pointerId);
      clearPress();
      if (pinch && pointers.size < 2){
        pinch = null;
        homeCardDragging = false;
        suppressClickUntil = Date.now() + 400;
        saveHomeLayout();
      }
      if (drag && event.pointerId === drag.pointerId) endDrag();
    }
    slot.addEventListener("pointerup", release);
    slot.addEventListener("pointercancel", release);
    slot.addEventListener("keydown", function(event){
      if (!homeEditing) return;
      if (event.target !== slot) return;
      var index = homeSlots.indexOf(slot);
      function moveTo(next){
        if (next < 0 || next >= homeSlots.length) return;
        homePositions = null;
        flipHome(function(){
          if (next < index)
            board.insertBefore(slot, homeSlots[next]);
          else
            board.insertBefore(homeSlots[next], slot);
          homeSlots = Array.prototype.slice.call(
            board.querySelectorAll(".home-slot"));
        }, slot);
        saveHomeLayout();
        slot.focus();
      }
      if (event.key === "ArrowUp"){ event.preventDefault(); moveTo(index - 1); }
      else if (event.key === "ArrowDown"){ event.preventDefault(); moveTo(index + 1); }
      else if (event.key === "ArrowLeft" || event.key === "ArrowRight"){
        event.preventDefault();
        var grow = event.key === "ArrowLeft"; /* RTL */
        var base = captureHomeCells();
        var r = parseInt(slot.dataset.r, 10) || 0;
        var c = parseInt(slot.dataset.c, 10) || 0;
        var widthShape = homeStepWidthShape(slot, grow ? 1 : -1);
        setHomeSlotSize(slot, widthShape.w, widthShape.size);
        layoutHome(true, {persistCells: true, compact: true,
          pin: {slot: slot, r: r, c: c, base: base}});
        saveHomeLayout();
      } else if (event.key === "+" || event.key === "=" ||
                 event.key === "-" || event.key === "_"){
        event.preventDefault();
        var sizeShape = homeStepSizeShape(slot,
          event.key === "+" || event.key === "=" ? 1 : -1);
        var base2 = captureHomeCells();
        var r2 = parseInt(slot.dataset.r, 10) || 0;
        var c2 = parseInt(slot.dataset.c, 10) || 0;
        setHomeSlotSize(slot, sizeShape.w, sizeShape.size);
        layoutHome(true, {persistCells: true, compact: true,
          pin: {slot: slot, r: r2, c: c2, base: base2}});
        saveHomeLayout();
      }
    });
  });
  /* الترتيب الجديد يصل مرة واحدة لمن عنده ترتيب قديم
     محفوظ، مع إبقاء بطاقاته المخفية مخفية كما تركها،
     وبعدها ترتيبه بيده وحده لا يُمسّ */
  if (deviceState.homeLayoutVersion !== 2){
    var savedLayout = homeLayoutState();
    var dailyPreset = HOME_PRESETS.daily;
    applyHomeLayout({
      order: dailyPreset.order,
      hidden: savedLayout.hidden,
      sizes: dailyPreset.sizes,
      widths: dailyPreset.widths,
      positions: dailyPreset.positions
    }, false);
    deviceState.homeLayoutVersion = 2;
    saveHomeLayout();
  } else {
    applyHomeLayout(homeLayoutState(), false);
  }
  /* مرة واحدة بعد إلغاء بطاقة الصور والفيديو بطلب احمد
     (2026-12-28): من عنده مكان محفوظ لبطاقة لم تعد
     موجودة تُرصّ لوحته من جديد بترتيبها الظاهر
     وأحجامها كما هي، فلا تبقى حفرة مكان الملغاة */
  if (!deviceState.homeMediaRemoved){
    deviceState.homeMediaRemoved = 1;
    var knownIds = {};
    homeSlots.forEach(function(slot){
      knownIds[slot.getAttribute("data-home-slot")] = true;
    });
    var staleIds = homePositions ? Object.keys(homePositions)
      .filter(function(id){ return !knownIds[id]; }) : [];
    if (staleIds.length){
      staleIds.forEach(function(id){ delete homePositions[id]; });
      /* كل البطاقات بترتيبها البصري، المخفية وبطاقة
         الجمعة معها، حتى تحافظ كل واحدة على مكانها
         التقريبي ولا تنزل الجمعة لآخر اللوحة */
      var visualSlots = homeSlots.slice().sort(function(a, b){
        var ca = homePositions[a.getAttribute("data-home-slot")] ||
          {r: parseInt(a.dataset.r, 10) || 0,
           c: parseInt(a.dataset.c, 10) || 0};
        var cb = homePositions[b.getAttribute("data-home-slot")] ||
          {r: parseInt(b.dataset.r, 10) || 0,
           c: parseInt(b.dataset.c, 10) || 0};
        return (ca.r - cb.r) || (ca.c - cb.c) ||
          (homeSlots.indexOf(a) - homeSlots.indexOf(b));
      });
      var occCells = {}, packedCells = {};
      visualSlots.forEach(function(slot){
        var u = homeUnits(slot);
        for (var r = 0;; r++){
          var placed = false;
          for (var c = 0; c + u.w <= 4; c++){
            if (!homeCellsFit(occCells, r, c, u.w, u.h)) continue;
            homeCellsMark(occCells, r, c, u.w, u.h, true);
            packedCells[slot.getAttribute("data-home-slot")] =
              {r: r, c: c};
            placed = true;
            break;
          }
          if (placed) break;
        }
      });
      homePositions = packedCells;
      layoutHome(false);
    }
    saveHomeLayout();
  }
  /* توحيد مرة واحدة (احمد 2026-12-27، بعد صورتين:
     «إجمالي استغفار اليوم» و«الورد اللطيف» كبيرتان
     وباقي البطاقات أيقونات صغيرة — «بنوحدها؟ نعم»):
     من عنده لوحة فيها أيقونات وهاتان وحدهما أكبر
     منها، تصغران أيقونتين مثل جاراتهما وتُرصّ اللوحة
     بلا حفر مكان الكبيرتين. مرة واحدة فقط: بعدها من
     كبّرهما بيده في التخصيص يبقيان كما تركهما،
     واللوحات العادية بلا أيقونات لا تُمسّ أصلاً */
  if (!deviceState.homeIconsUnified){
    deviceState.homeIconsUnified = 1;
    var iconOthers = homeSlots.filter(function(slot){
      var id = slot.getAttribute("data-home-slot");
      return id !== "adhkar" && id !== "daily" &&
        slot.getAttribute("data-size") === "icon";
    }).length;
    var bigPair = homeSlots.filter(function(slot){
      var id = slot.getAttribute("data-home-slot");
      return (id === "adhkar" || id === "daily") &&
        slot.getAttribute("data-size") !== "icon";
    });
    if (iconOthers >= 3 && bigPair.length){
      bigPair.forEach(function(slot){
        setHomeSlotSize(slot, 1, "icon");
      });
      /* الرصّ بترتيب ما يراه صاحب اللوحة الآن، أول
         خانة فارغة تناسب كل بطاقة، فلا حفرة ولا تداخل
         والمخفية وبطاقة الجمعة تحتفظان بخانة لهما */
      function savedCell(slot){
        var saved = homePositions &&
          homePositions[slot.getAttribute("data-home-slot")];
        if (saved) return saved;
        return {r: parseInt(slot.dataset.r, 10) || 0,
          c: parseInt(slot.dataset.c, 10) || 0};
      }
      var visual = homeSlots.slice().sort(function(a, b){
        /* الظاهرة أولاً، والمخفية وبطاقة الجمعة في غير
           يومها آخراً، فلا حفرة مكانها في العرض العادي */
        function away(slot){
          return slot.classList.contains("is-hidden-card") ||
            slot.classList.contains("is-away") ? 1 : 0;
        }
        var ca = savedCell(a), cb = savedCell(b);
        return (away(a) - away(b)) ||
          (ca.r - cb.r) || (ca.c - cb.c) ||
          (homeSlots.indexOf(a) - homeSlots.indexOf(b));
      });
      var occ = {}, packed = {};
      visual.forEach(function(slot){
        var u = homeUnits(slot);
        for (var r = 0;; r++){
          var placed = false;
          for (var c = 0; c + u.w <= 4; c++){
            if (!homeCellsFit(occ, r, c, u.w, u.h)) continue;
            homeCellsMark(occ, r, c, u.w, u.h, true);
            packed[slot.getAttribute("data-home-slot")] =
              {r: r, c: c};
            placed = true;
            break;
          }
          if (placed) break;
        }
      });
      homePositions = packed;
      layoutHome(false);
      saveHomeLayout();
    } else {
      saveDeviceState();
    }
  }
  applyPrayerCardMode();
  buildHomePresetPreviews();
  syncHomeIconFaces();
  renderFridayCard();
  layoutHome(false);
  /* أيقونات المعلومات الحية تتبع بطاقاتها: العدّاد
     كل ثانية، والتاريخ والورد والأرقام عند تغيّرها */
  if (window.MutationObserver){
    var iconObserver = new MutationObserver(function(){
      syncHomeIconFaces();
    });
    ["dateDay", "dateMonth", "ramadanText", "nextPrayerKicker",
     "nextPrayerCountdown", "dailyIstighfarNum", "homeStatStreak",
     "homeStatStreakUnit", "startTodayPill", "adhkarEntryLabel", "adhkarEntrySub",
     "verseKind", "verseSrc"]
    .forEach(function(srcId){
      var src = document.getElementById(srcId);
      if (src) iconObserver.observe(src,
        {childList: true, characterData: true, subtree: true});
    });
    var wirdBar = document.getElementById("startTodayBar");
    if (wirdBar) iconObserver.observe(wirdBar,
      {attributes: true, attributeFilter: ["style"]});
  }
})();
window.addEventListener("pointercancel", function(event){
  if (homeDragCleanup) homeDragCleanup(event);
});
window.addEventListener("blur", cleanupHomeBoardChrome);
window.addEventListener("resize", function(){
  if (homeDragCleanup) homeDragCleanup();
  layoutHome(false);
});
if (document.fonts && document.fonts.ready)
  document.fonts.ready.then(function(){ layoutHome(false); });
document.getElementById("prayerNext")
  .addEventListener("click", function(){
    /* فتح الأوقات يطيل بطاقة الصلاة من خانتها نفسها،
       وجاراتها ينزلقن تحتها ويرجعن عند إغلاقها، بلا
       إعادة رصّ تقفز باللوحة كلها */
    var slot = homeSlots.filter(function(s){
      return s.getAttribute("data-home-slot") === "prayer";
    })[0];
    if (!slot || slot.getAttribute("data-size") === "icon"){
      layoutHome(true, {persistCells: false});
      return;
    }
    layoutHome(true, {persistCells: false, pin: {
      slot: slot,
      r: parseInt(slot.dataset.r, 10) || 0,
      c: parseInt(slot.dataset.c, 10) || 0,
      base: homePositions || captureHomeCells()}});
  });
document.addEventListener("visibilitychange", function(){
  if (document.hidden) cleanupHomeBoardChrome();
});
/* الحسم بزرّين خفيفين بلا كتابة فوق البطاقات: الصح
   يوافق فيحفظ الترتيب الجديد ويخرج من التعديل، وسهم
   الرجوع يعيد التعيين للترتيب السابق قبل بدء التعديل */
document.getElementById("homeEditApprove")
  .addEventListener("click", function(event){
    event.preventDefault();
    event.stopPropagation();
    if (homeEditing) setHomeEditing(false, true);
  });
document.getElementById("homeEditCancel")
  .addEventListener("click", function(event){
    event.preventDefault();
    event.stopPropagation();
    if (homeEditing) setHomeEditing(false, false);
  });
document.querySelectorAll("[data-home-preset]").forEach(function(btn){
  btn.addEventListener("click", function(){
    if (!homeEditing) return;
    var name = btn.getAttribute("data-home-preset");
    var preset = HOME_PRESETS[name === "reset" ? "daily" : name];
    if (!preset) return;
    applyHomeLayout({
      order: preset.order,
      hidden: preset.hidden,
      sizes: preset.sizes,
      widths: preset.widths,
      positions: preset.positions
    }, true);
    saveHomeLayout();
    if (name === "reset") setPrayerCardMode("both", false);
    homeBuzz(8);
    showToast(name === "reset"
      ? "رجعت الرئيسية لشكلها الافتراضي" : preset.toast);
  });
});
/* 2+3) إعدادات الصلاة والتوقيت: كل اختيار يُحفظ على الجهاز
   ويُطبَّق فوراً على البطاقات */
function refreshPrayerFromSettings(note){
  computePrayerDay();
  updatePrayer();
  syncPlaceUI(note !== undefined ? note :
    placeNote("أوقات " + prayerPlace.label, prayerPlace));
  renderAdhkarEntry();
}
/* كل خيار زر واحد يتقلّب بالخيارات عند كل ضغطة
   ويعرض الخيار الحالي، في لوحة التخصيص وفي إعدادات
   تفاصيل الصلاة على حد سواء */
var CYCLE_OPTIONS = {
  method: {
    name: "طريقة حساب أوقات الصلاة",
    values: ["auto", "ummalqura", "kuwait", "standard", "mwl",
      "egypt", "turkey", "dubai", "qatar", "morocco", "isna"],
    labels: ["تلقائي حسب المكان", "أم القرى", "الكويت",
      "الافتراضية 18° / 17.5°", "رابطة العالم الإسلامي",
      "الهيئة المصرية", "ديانت تركيا", "دبي", "قطر", "المغرب",
      "أمريكا الشمالية ISNA"],
    get: function(){
      var method = deviceState.prayerMethod;
      return (method && PRAYER_METHODS[method]) ? method : "auto";
    },
    set: function(value){
      deviceState.prayerMethod = value;
      saveDeviceState();
      syncPrayerTimingSettings();
      refreshPrayerFromSettings();
    }
  },
  asr: {
    name: "مذهب حساب العصر",
    values: [1, 2],
    labels: ["الجمهور", "الحنفي"],
    get: function(){ return asrShadowFactor(); },
    set: function(value){
      deviceState.asrFactor = value;
      saveDeviceState();
      syncPrayerTimingSettings();
      refreshPrayerFromSettings();
    }
  },
  cardMode: {
    name: "شكل بطاقة الصلاة",
    values: ["both", "all", "next"],
    labels: ["الاثنين", "الكل", "القادمة"],
    get: function(){ return prayerCardMode(); },
    set: function(value){ setPrayerCardMode(value, true); }
  },
  countdown: {
    name: "حجم عدّاد الصلاة القادمة",
    values: ["large", "small"],
    labels: ["كبير", "صغير"],
    get: function(){
      return deviceState.prayerCountdownSize === "small"
        ? "small" : "large";
    },
    set: function(value){
      deviceState.prayerCountdownSize = value;
      saveDeviceState();
      syncPrayerTimingSettings();
    }
  },
  qibla: {
    name: "زر القبلة في بطاقة الصلاة",
    values: ["show", "hide"],
    labels: ["تظهر", "تختفي"],
    get: function(){
      return deviceState.prayerQibla === "hide" ? "hide" : "show";
    },
    set: function(value){
      deviceState.prayerQibla = value;
      saveDeviceState();
      syncPrayerTimingSettings();
    }
  },
  timeFormat: {
    name: "صيغة الوقت",
    values: ["12", "24"],
    labels: ["12 ساعة", "24 ساعة"],
    get: function(){
      return deviceState.timeFormat === "24" ? "24" : "12";
    },
    set: function(value){
      deviceState.timeFormat = value;
      saveDeviceState();
      syncPrayerTimingSettings();
      refreshPrayerFromSettings();
    }
  },
  seconds: {
    name: "ثواني العدّاد",
    values: ["show", "hide"],
    labels: ["تظهر", "تختفي"],
    get: function(){
      return deviceState.countdownSeconds === "hide"
        ? "hide" : "show";
    },
    set: function(value){
      deviceState.countdownSeconds = value;
      saveDeviceState();
      syncPrayerTimingSettings();
      updatePrayer();
      lastRamadanText = "";
      updateRamadan();
    }
  }
};
function syncCycleButtons(){
  if (typeof CYCLE_OPTIONS === "undefined") return;
  document.querySelectorAll("[data-cycle]").forEach(function(btn){
    var option = CYCLE_OPTIONS[btn.getAttribute("data-cycle")];
    if (!option) return;
    var index = option.values.indexOf(option.get());
    if (index === -1) index = 0;
    btn.setAttribute("data-value", String(option.values[index]));
    var value = btn.querySelector(".cycle-value");
    if (value) value.textContent = option.labels[index];
    btn.setAttribute("aria-label",
      option.name + ": " + option.labels[index] +
      " — اضغط ليتقلّب للخيار التالي");
  });
}
document.querySelectorAll("[data-cycle]").forEach(function(btn){
  btn.addEventListener("click", function(){
    var option = CYCLE_OPTIONS[btn.getAttribute("data-cycle")];
    if (!option) return;
    var index = option.values.indexOf(option.get());
    option.set(option.values[(index + 1) % option.values.length]);
    syncCycleButtons();
  });
});
function syncPrayerTimingSettings(){
  var method = deviceState.prayerMethod;
  document.getElementById("prayerMethodNote").textContent =
    (method && PRAYER_METHODS[method])
      ? "باختيارك، أينما كان مكانك"
      : "تلقائياً حسب مكانك — الآن " +
        methodText(effectivePrayerMethod()).replace(/^ب/, "");
  syncCycleButtons();
  if (typeof applyPrayerCardPrefs === "function")
    applyPrayerCardPrefs();
  document.querySelectorAll("[data-prayer-offset]").forEach(function(el){
    var index = Number(el.getAttribute("data-prayer-offset"));
    var value = prayerOffsetMinutes(index);
    el.textContent = value > 0 ? "+" + value : String(value);
  });
}
(function buildPrayerOffsets(){
  var wrap = document.getElementById("prayerOffsets");
  if (!wrap) return;
  PRAYERS.forEach(function(prayer, index){
    var row = document.createElement("div");
    row.className = "prayer-offset-row";
    var name = document.createElement("span");
    name.className = "prayer-offset-name";
    name.textContent = prayer.name;
    var stepper = document.createElement("span");
    stepper.className = "stepper";
    stepper.setAttribute("role", "group");
    stepper.setAttribute("aria-label",
      "تعديل وقت " + prayer.name + " بالدقائق");
    var down = document.createElement("button");
    down.type = "button";
    down.textContent = "−";
    down.setAttribute("aria-label",
      "تقديم " + prayer.name + " دقيقة");
    var value = document.createElement("span");
    value.className = "stepper-value";
    value.setAttribute("data-prayer-offset", String(index));
    value.textContent = "0";
    var up = document.createElement("button");
    up.type = "button";
    up.textContent = "+";
    up.setAttribute("aria-label",
      "تأخير " + prayer.name + " دقيقة");
    function step(delta){
      var offsets = storedObject("prayerOffsets");
      var next = Math.max(-60, Math.min(60,
        prayerOffsetMinutes(index) + delta));
      if (next === 0) delete offsets[index];
      else offsets[index] = next;
      deviceState.prayerOffsets = offsets;
      saveDeviceState();
      syncPrayerTimingSettings();
      refreshPrayerFromSettings();
    }
    down.addEventListener("click", function(){ step(-1); });
    up.addEventListener("click", function(){ step(1); });
    stepper.appendChild(down);
    stepper.appendChild(value);
    stepper.appendChild(up);
    row.appendChild(name);
    row.appendChild(stepper);
    wrap.appendChild(row);
  });
})();
document.getElementById("prayerOffsetsReset")
  .addEventListener("click", function(){
    deviceState.prayerOffsets = {};
    saveDeviceState();
    syncPrayerTimingSettings();
    refreshPrayerFromSettings();
    showToast("تصفّرت تعديلات الدقائق");
  });
/* «شريط الوقت» من الإعدادات الرئيسية: يُطبَّق فوراً على
   بطاقة الصلاة ويُحفظ على الجهاز، ويأخذ الشريط عرضه
   الكامل؛ وإطفاؤه يرجّع البطاقة لشكلها ومقاسها قبل الشريط */
document.querySelectorAll("[data-prayer-strip]").forEach(function(btn){
  btn.addEventListener("click", function(){
    var on = btn.getAttribute("data-prayer-strip") === "on";
    if (on === prayerStripOn()) return;
    deviceState.prayerTimeStrip = on ? "on" : "off";
    saveDeviceState();
    applyPrayerCardPrefs();
    var slot = homeSlots.filter(function(s){
      return s.getAttribute("data-home-slot") === "prayer";
    })[0];
    if (slot){
      var mode = prayerCardMode();
      var target = on ? [4, "normal"]
        : mode === "next" ? [2, "normal"] : [4, "normal"];
      setHomeSlotSize(slot, target[0], target[1]);
      layoutHome(true);
      saveHomeLayout();
    }
    applyPrayerCardMode();
    homeBuzz(8);
  });
});
/* الرئيسية تتحدّث عند كل رجوع إليها: إجمالي اليوم، وحالة
   التخصيص تُغلق إذا غادرها الزائر وهو يرتّب */
var customizeHomeHook = viewHooks.home;
viewHooks.home = function(opts){
  if (customizeHomeHook) customizeHomeHook(opts);
  renderDailyIstighfar();
};
var customizeShowView = showView;
showView = function(view, opts){
  /* مغادرة الرئيسية أثناء التخصيص خروج بلا «تم»:
     لا يُحفظ الجديد ويرجع الترتيب كما كان */
  if (view !== "home" && homeEditing) setHomeEditing(false, false);
  if (view !== "home" &&
      typeof closePrayerCustomPanel === "function")
    closePrayerCustomPanel();
  customizeShowView(view, opts);
};
var customizeSettingsHook = viewHooks.settings;
viewHooks.settings = function(opts){
  if (customizeSettingsHook) customizeSettingsHook(opts);
  syncPrayerTimingSettings();
};
/* زر تخصيص بطاقة الصلاة ولوحته انشالا بطلب احمد
   2026-12-28: أشكالها الثلاثة من مقبض التخصيص نفسه،
   وإعدادات أوقاتها في صفحة تفاصيلها */
function applyPrayerCardPrefs(){
  var card = document.querySelector(".prayer-card");
  if (!card) return;
  card.setAttribute("data-countdown",
    deviceState.prayerCountdownSize === "small" ? "small" : "large");
  card.setAttribute("data-qibla",
    deviceState.prayerQibla === "hide" ? "hidden" : "shown");
  card.setAttribute("data-strip", prayerStripOn() ? "on" : "off");
  document.querySelectorAll("[data-prayer-strip]").forEach(function(btn){
    btn.setAttribute("aria-pressed",
      (btn.getAttribute("data-prayer-strip") === "on") === prayerStripOn()
        ? "true" : "false");
  });
  if (prayerStripOn()) renderPrayerStripMeta();
}
applyPrayerCardPrefs();
renderDailyIstighfar();
syncPrayerTimingSettings();


renderExtrasSettings();


try { history.replaceState({view: "home"}, ""); } catch(e){}
showView("home");

/* كلمة الشيخ ومقالاته كما وصلا من مستند محتوى الموقع:
   null للمقالات يعني لسا عم تتحمّل، وقائمة فارغة يعني
   ما في مقالات منشورة بعد */
var sheikhWordData = "";
/* رسالة الترحيب بالمشارك الجديد: نصها وتفعيلها من لوحة
   التحكم (site/content)، وتظهر مرة واحدة بقسم «رسائلي»
   لمن سجّل بعد تاريخ التفعيل */
var DEFAULT_WELCOME_TEXT =
  "أهلاً وسهلاً بك في استغفارات سيدي حسن البصري 🌿\n" +
  "سعداء بانضمامك إلينا. وردك اليومي بانتظارك في الصفحة " +
  "الرئيسية، وإذا احتجت أي مساعدة راسلنا من قسم «رسائلي» " +
  "وسنرد عليك بإذن الله.\nتقبّل الله منك ومنا صالح الأعمال.";
var DEFAULT_WELCOME_SINCE = "2026-12-29T18:30:00+03:00";
var welcomeConfig = { text: DEFAULT_WELCOME_TEXT, on: true,
  since: DEFAULT_WELCOME_SINCE };
var leaderboardEnabled = false;
var sheikhArticlesData = null;
var sheikhArticlesFailed = false;
/* محتوى لوحة تحكم احمد (2026-12-29): الإعلان داخل
   الموقع وكلمة الشيخ عون يُقرآن من مستند محتوى الموقع
   في قاعدة بياناته، قراءة عامة والكتابة لحسابه وحده من
   اللوحة. إن تعذّر الوصول تبقى الصفحة كما هي تماماً:
   لا إعلان، وبطاقة الشيخ على «قريباً» */
/* تصفير جميع العدادات (احمد 2026-12-30 «صفّر كل العدادات
   ونبدأ صفحة جديدة» + «خليها لكل عضو برضو»): الأدمن يكتب
   علامة تصفير بتاريخ/وقت في site/content للجميع، أو في
   مستند ردود العضو replies/{uid} لعضو وحده. الموقع عند
   فتحه يرى علامة أحدث مما طبّقه هذا المالك (حساب أو زائر)
   فيصفّر محلياً مرة واحدة ويزامن الصفر لحسابه، فلا تعود
   الأرقام القديمة من أي جهاز ولا تُدمج من السحابة.
   يتصفّر: العدّ، إنجاز الورد اليومي واللطيف، قراءة الورد،
   الإحصائيات والسجلات وجلسات الورد الخاص والإشارات.
   يبقى: الحساب والملف والرسائل، الأذكار الخاصة وأهدافها
   والهدف العام، الإعدادات والشكل وموقع الصلاة */
var countersResetAtKnown = "";
var countersResetCheckDone = false;
var countersResetReadyResolve = null;
var countersResetReady = new Promise(function(resolve){
  countersResetReadyResolve = resolve;
  /* لا مهلة تنهي الفحص قبل وصول العلامة: كانت 3 ثوانٍ
     تنقضي والمحتوى لسا بالطريق، فتزامن الجلسة أرقام ما
     قبل التصفير وتعيدها. الفحص ينتهي بوصول المحتوى أو
     فشله/انقطاعه (مهلة الجلب نفسها)، والمزامنة تجلب
     العلامة طازجة بنفسها أيضاً فلا تعتمد على هذه وحدها */
});
function countersResetMs(value){
  var ms = Date.parse(String(value || ""));
  return isNaN(ms) ? 0 : ms;
}
function countersResetAppliedMs(){
  return countersResetMs(deviceState.countersResetAppliedAt);
}
function zeroLocalCounters(){
  readState = {};
  readStateDates = {};
  wirdHistory = {};
  dailyWirdDoneDates = [];
  latifMorningDates = [];
  latifEveningDates = [];
  deviceState.wirdLatif = {};
  tasbihState.counts = {};
  tasbihState.history = {};
  tasbihState.dhikrHistory = {};
  tasbihState.splitHistory = {};
  tasbihState.externalLog = [];
  tasbihState.customLog = [];
  tasbihState.daily = {date: "", counts: {}};
  deckBookmarks = {wird: [], adhkar: []};
  deviceState.deckBookmarks = deckBookmarks;
  delete deviceState.cloudRestoreNotice;
}
function renderAfterCountersReset(){
  if (typeof renderDay === "function" &&
      typeof currentDay !== "undefined") renderDay(currentDay);
  if (typeof renderHomeWird === "function") renderHomeWird();
  if (typeof renderHomeStats === "function") renderHomeStats();
  if (typeof renderTasbih === "function") renderTasbih();
  if (typeof renderStats === "function") renderStats();
  if (typeof renderAdhkarEntry === "function") renderAdhkarEntry();
  if (typeof renderCustomSessions === "function")
    renderCustomSessions();
  if (typeof renderAccount === "function") renderAccount();
}
/* نسخة تطبيق التصفير: البناء السابق وسَم العلامة مطبَّقة
   على الجهاز وكتبها بالسحابة، ثم دمج أرقام ما قبلها فوق
   الصفر، فصارت العلامة وحدها لا تثبت أن الأرقام صفر
   (حساب الأدمن رجع 1,221). النسخة 2 تعيد التصفير مرة
   واحدة لكل مالك/حساب لم يطبّقها، وبعدها العلامة الأحدث
   وحدها تفعّل تصفيراً جديداً كالمعتاد */
var COUNTERS_RESET_APPLY_V = 2;
function countersResetLocalPending(markerMs){
  return !!markerMs &&
    (markerMs > countersResetAppliedMs() ||
     Number(deviceState.countersResetAppliedV) <
       COUNTERS_RESET_APPLY_V);
}
/* يرجع true إن طُبّق تصفير جديد على هذا المالك */
function applyCountersResetIfNew(markerIso){
  var markerMs = countersResetMs(markerIso);
  if (!countersResetLocalPending(markerMs)) return false;
  zeroLocalCounters();
  deviceState.countersResetAppliedAt =
    new Date(markerMs).toISOString();
  deviceState.countersResetAppliedV = COUNTERS_RESET_APPLY_V;
  saveDeviceState();
  renderAfterCountersReset();
  return true;
}
function finishCountersResetCheck(){
  if (countersResetCheckDone) return;
  countersResetCheckDone = true;
  if (countersResetReadyResolve) countersResetReadyResolve();
}
function loadSiteContent(){
  if (!window.fetch){ finishCountersResetCheck(); return; }
  var closeBtn = document.getElementById("siteAnnouncementClose");
  if (closeBtn && !closeBtn.dataset.bound){
    closeBtn.dataset.bound = "1";
    closeBtn.addEventListener("click", function(){
      var box = document.getElementById("siteAnnouncement");
      if (box){ box.hidden = true; box.dataset.dismissed = "1"; }
    });
  }
  var ctrl = window.AbortController ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, 8000) : null;
  fetch("https://firestore.googleapis.com/v1/projects/" +
        "istighfar-1412c/databases/(default)/documents/site/content",
        {cache: "no-store", signal: ctrl ? ctrl.signal : undefined})
    .then(function(res){
      if (timer) clearTimeout(timer);
      return res.ok ? res.json() : null;
    })
    .then(function(docData){
      var fields = docData && docData.fields;
      if (!fields){
        finishCountersResetCheck();
        leaderboardEnabled = false;
        if (typeof renderAccount === "function") renderAccount();
        sheikhArticlesData = [];
        sheikhArticlesFailed = false;
        if (typeof renderSheikhPage === "function")
          renderSheikhPage();
        return;
      }
      function textField(name){
        var f = fields[name];
        return f && typeof f.stringValue === "string"
          ? f.stringValue.trim() : "";
      }
      var announcement = textField("announcement");
      var announcementOn = !!(fields.announcementOn &&
        fields.announcementOn.booleanValue);
      /* جدولة الإعلان من اللوحة: بداية ونهاية اختياريتان،
         ويبقى زر التفعيل اليدوي شرطاً دائماً */
      var annStart = Date.parse(textField("announcementStart"));
      var annEnd = Date.parse(textField("announcementEnd"));
      var annNow = Date.now();
      if (!isNaN(annStart) && annNow < annStart)
        announcementOn = false;
      if (!isNaN(annEnd) && annNow > annEnd)
        announcementOn = false;
      if (announcementOn && announcement){
        var box = document.getElementById("siteAnnouncement");
        var text = document.getElementById("siteAnnouncementText");
        if (box && text && !box.dataset.dismissed){
          text.textContent = announcement;
          box.hidden = false;
        }
      }
      /* نصوص أوراد معدّلة من لوحة التحكم إن وجدت: يوم ←
         فقرات، وتُستعمل بدل الأصلية لذلك اليوم وحده.
         بلا تعديل يبقى كل ورد على نصه الأصلي كما هو */
      var awradField = fields.awrad;
      var awradDays = awradField && awradField.mapValue &&
        awradField.mapValue.fields;
      if (awradDays && typeof WIRDS !== "undefined"){
        var awradChanged = false;
        Object.keys(WIRDS).forEach(function(day){
          var dayField = awradDays[day];
          var values = dayField && dayField.arrayValue &&
            dayField.arrayValue.values;
          if (!Array.isArray(values)) return;
          var paras = values.map(function(v){
            return v && typeof v.stringValue === "string"
              ? v.stringValue.trim() : "";
          }).filter(function(t){ return !!t; });
          if (paras.length){
            WIRDS[day] = paras;
            awradChanged = true;
          }
        });
        if (awradChanged){
          if (typeof renderDay === "function" &&
              typeof currentDay !== "undefined")
            renderDay(currentDay);
          if (typeof renderHomeWird === "function")
            renderHomeWird();
        }
      }
      countersResetAtKnown = textField("countersResetAt");
      if (applyCountersResetIfNew(countersResetAtKnown) &&
          typeof participantUser !== "undefined" && participantUser)
        syncParticipantStats(true);
      finishCountersResetCheck();
      leaderboardEnabled = !!(fields.leaderboardEnabled &&
        fields.leaderboardEnabled.booleanValue === true);
      if (typeof renderAccount === "function") renderAccount();
      if (typeof renderLeaderboard === "function") renderLeaderboard();
      welcomeConfig = {
        text: textField("welcomeText") || DEFAULT_WELCOME_TEXT,
        on: !(fields.welcomeOn &&
          fields.welcomeOn.booleanValue === false),
        since: textField("welcomeSince") || DEFAULT_WELCOME_SINCE
      };
      var sheikhWord = textField("sheikhWord");
      sheikhWordData = sheikhWord;
      if (sheikhWord){
        var card = document.getElementById("sheikhWordCard");
        var wordText = document.getElementById("sheikhWordText");
        if (card && wordText){
          wordText.textContent = sheikhWord;
          card.classList.add("has-word");
          if (typeof syncHomeIconFaces === "function")
            syncHomeIconFaces();
          if (typeof layoutHome === "function") layoutHome(false);
        }
      }
      /* مقالات الشيخ عون من نفس المستند: قائمة خرائط
         {id, title, body, at, images} كما تكتبها لوحة
         التحكم، أو نص JSON إن كُتبت كذلك. صور المقال إما
         داخل نصه بسطر ![وصف](رابط) في موضعها، أو قائمة
         images [{url, caption}] فتظهر أعلى المقال */
      var articlesField = fields.sheikhArticles;
      var rawArticles = [];
      if (articlesField && articlesField.arrayValue &&
          Array.isArray(articlesField.arrayValue.values)){
        rawArticles = articlesField.arrayValue.values
          .map(function(value){
            var mf = (value && value.mapValue &&
              value.mapValue.fields) || {};
            function str(name){
              var f = mf[name];
              return f && typeof f.stringValue === "string"
                ? f.stringValue : "";
            }
            var atField = mf.at || {};
            var images = [];
            var imagesField = mf.images;
            if (imagesField && imagesField.arrayValue &&
                Array.isArray(imagesField.arrayValue.values)){
              images = imagesField.arrayValue.values
                .map(function(imageValue){
                  if (imageValue &&
                      typeof imageValue.stringValue === "string")
                    return imageValue.stringValue;
                  var imf = (imageValue && imageValue.mapValue &&
                    imageValue.mapValue.fields) || {};
                  function istr(name){
                    var f = imf[name];
                    return f && typeof f.stringValue === "string"
                      ? f.stringValue : "";
                  }
                  return {url: istr("url") || istr("src") ||
                      istr("image"),
                    caption: istr("caption") || istr("alt")};
                });
            }
            return {id: str("id"), title: str("title"),
              body: str("body"), images: images,
              at: str("at") || atField.integerValue ||
                atField.doubleValue || ""};
          });
      } else if (articlesField &&
          typeof articlesField.stringValue === "string"){
        try {
          rawArticles = JSON.parse(articlesField.stringValue) || [];
        } catch(e){ rawArticles = []; }
      }
      sheikhArticlesData =
        typeof sanitizeSheikhArticles === "function"
          ? sanitizeSheikhArticles(rawArticles) : rawArticles;
      sheikhArticlesFailed = false;
      if (typeof renderSheikhPage === "function")
        renderSheikhPage();
      if (typeof currentView !== "undefined" &&
          currentView === "article" &&
          typeof renderArticleReader === "function")
        renderArticleReader();
    })
    .catch(function(){
      if (timer) clearTimeout(timer);
      finishCountersResetCheck();
      if (!sheikhArticlesData){
        sheikhArticlesFailed = true;
        if (typeof renderSheikhPage === "function")
          renderSheikhPage();
      }
    });
}
loadSiteContent();

/* حساب المشارك والمزامنة (2026-12-29، بموافقة احمد «نكمل
   دخول المشاركين والإحصاء»): الدخول بجوجل اختياري من
   الإعدادات. من دخل يُزامَن ملخص استغفاره وحده إلى مستند
   participants/{uid} في قاعدة بيانات احمد: مجموع اليوم
   والأسبوع والكل، المداومة، حالة ورد اليوم، وملخص كل يوم
   (حتى لا يتكرر العدّ عند إعادة المزامنة ولا يضيع المجموع
   عندما تُقصّ سجلات الجهاز القديمة). الاسم والبريد والدولة
   التقريبية (من منطقة الجهاز الزمنية أو موقع الصلاة، دولة
   فقط بدون مدينة أو عنوان دقيق ودون سؤال المشارك — احمد:
   «ما في داعي نطلب بصير غلبة اكثر عليهم») تظهر للأدمن فقط
   ليفلتر بها الإحصائيات، وتسجيل الخروج يوقف المزامنة، و«حذف بياناتي»
   يمسح المستند. بدون دخول لا يغادر شيء الجهاز.
   مزايا عملية للداخلين وحدهم (2026-12-29، احمد: «نعطيه
   اشي عملي اذا دخل بالايميل بيوخذ خصائص اكثر واذا ما
   فتح ايميله ما بتعطيه صلاحية»): حفظ سحابي لإعداداته
   وأذكاره الخاصة وسجلاته في مستنده نفسه واسترجاعها على
   أي جهاز، ولوحة المنافسة لا تُفتح إلا للداخلين. الورد
   والمسبحة وأوقات الصلاة للجميع بدون حساب.
   مكتبة Firebase تُحمّل بعد فتح الصفحة بقليل حتى لا تؤخر
   الورد، وبنسختها الكلاسيكية مثل باقي سكربتات الصفحة */
var participantUser = null;
var participantAuth = null;
var participantDb = null;
var participantInitPromise = null;
var participantSyncPromise = null;
var participantSyncQueued = false;
var participantSyncTimer = null;
var participantLastSyncedKey = "";
var participantLastSyncAt = 0;
var participantSyncRetryAfter = 0;
var participantSuppressSync = false;
var participantSuppressedUid = "";
var participantBusy = false;
var participantDeleteArmTimer = null;
var participantAuthKnown = false; /* عرفنا داخل أم لا؟ قبلها
   لا دعوة دخول بالرئيسية ولا قفل على اللوحة حتى لا
   يومض شيء للداخلين أصلاً */
var participantBackupBlocked = false; /* قواعد القاعدة رفضت
   حقول الحفظ السحابي: المزامنة الأساسية تكمل وحدها */
var participantLeaving = false; /* أثناء الخروج أو الحذف:
   استرجاع آخر لحظة لا يعيد فتح الصفحة في وجهه */
/* لوحة المنافسة: الظهور بسماح المشارك وحده (مفتاح في
   حسابه بالإعدادات، وافتراضياً لا يظهر). من سمح يُكتب له
   مستند خفيف في مجموعة leaderboard فيه اسمه ودولته ومجموع
   استغفاره فقط — لا بريد ولا تفاصيل أيام — ويُحدَّث مع كل
   مزامنة، وإيقاف السماح أو حذف البيانات يمسحه فوراً.
   اختياره محفوظ في مستند حسابه فيبقى على كل أجهزته */
var participantLeaderboardOptIn = null; /* null: لسا ما عرفنا اختياره */
var participantLeaderboardKey = "";
var participantLeaderboardBusy = false;
var participantSyncedCountry = "";
/* ملف المشارك الشخصي (2026-12-29): تحديث اختياري كله
   من حسابه بالإعدادات — الاسم والدولة ورقم التلفون،
   والصورة من جوجل أو من جهازه (تُضغط دائرة صغيرة وتُحفظ
   مضمّنة في مستنده، بلا رفع ملفات مدفوع) أو بدون صورة.
   يُحفظ في participants/{uid} بحقل profile، والمزامنة
   تحترمه فلا تستبدل اسمه ودولته باسم جوجل والدولة
   المكتشفة. الرقم للأدمن وحده ولا يدخل لوحة المنافسة
   أبداً، والصورة لا تدخلها إلا بسماح الظهور */
var participantProfile = null; /* null: لسا ما عرفنا ملفه */
var participantProfileUid = "";
var participantProfileDirty = false; /* عم يعدّل: لا نمسّ حقوله */
var participantProfileBusy = false;
var profileDraftPhotoSource = "none"; /* google/custom/none */
var profileDraftCustomPhoto = "";

function cleanProfilePhotoSrc(raw){
  var src = String(raw || "").replace(/\s+/g, "");
  if (src.length <= 70000 &&
      /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i
        .test(src))
    return src;
  /* صورة عن بُعد من مضيف صور جوجل وحده: مشارك يكتب
     مستنده مباشرة لا يقدر يزرع رابط تتبّع غريباً في
     اللوحة أو رسائل الأدمن، وصورته الخاصة مضمّنة فقط */
  if (src.length <= 600 &&
      /^https:\/\/lh[0-9]\.googleusercontent\.com\/[^\s"'<>]+$/i
        .test(src))
    return src;
  return "";
}
function cleanParticipantProfile(raw){
  var p = raw && typeof raw === "object" ? raw : {};
  var source = p.photoSource === "google" ||
    p.photoSource === "custom" ? p.photoSource : "none";
  var photo = source === "none" ? ""
    : cleanProfilePhotoSrc(p.photo);
  if (source === "custom" && photo.indexOf("data:image/") !== 0){
    source = "none"; photo = "";
  }
  if (source === "google" && photo.indexOf("https://") !== 0)
    photo = "";
  return {
    name: String(p.name || "").replace(/\s+/g, " ").trim()
      .slice(0, 120),
    country: String(p.country || "").replace(/\s+/g, " ").trim()
      .slice(0, 60),
    phone: String(p.phone || "").replace(/\s+/g, " ").trim()
      .slice(0, 24),
    photoSource: source,
    photo: photo,
    updatedAtMs: Math.floor(Number(p.updatedAtMs)) || 0
  };
}
function participantProfileName(){
  if (participantProfile && participantProfile.name)
    return participantProfile.name;
  return participantUser
    ? String(participantUser.displayName || "").trim() : "";
}
function participantProfilePhoto(){
  if (!participantUser || !participantProfile) return "";
  if (participantProfile.photoSource === "custom")
    return participantProfile.photo;
  if (participantProfile.photoSource === "google")
    return participantProfile.photo ||
      cleanProfilePhotoSrc(participantUser.photoURL);
  return "";
}
function resetProfileDraft(){
  var p = participantProfile;
  if (p){
    profileDraftPhotoSource = p.photoSource;
    profileDraftCustomPhoto =
      p.photoSource === "custom" ? p.photo : "";
  } else {
    /* لسا ما اختار: نعرض صورة جوجل مقترحة في اللوحة،
       ولا تُحفظ ولا تظهر لأحد إلا إذا ضغط «حفظ بياناتي» */
    profileDraftPhotoSource = participantUser &&
      participantUser.photoURL ? "google" : "none";
    profileDraftCustomPhoto = "";
  }
  participantProfileDirty = false;
}
function setProfileStatus(text, kind){
  var el = accountEl("profileStatus");
  if (!el) return;
  el.textContent = text || "";
  el.className = "profile-status" + (kind ? " " + kind : "");
  el.hidden = !text;
}
function profileDraftPhoto(){
  if (profileDraftPhotoSource === "custom")
    return profileDraftCustomPhoto;
  if (profileDraftPhotoSource === "google" && participantUser)
    return cleanProfilePhotoSrc(participantUser.photoURL);
  return "";
}
function renderProfile(){
  var row = accountEl("accountProfileRow");
  var panel = accountEl("profilePanel");
  if (!row || !panel) return;
  row.hidden = !participantUser;
  if (!participantUser){
    panel.hidden = true;
    var toggle = accountEl("accountProfileBtn");
    if (toggle){
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "عدّل";
    }
    return;
  }
  /* صورة حسابه بجانب اسمه في أول سطر الإعدادات */
  var avatar = accountEl("accountAvatar");
  var avatarImg = accountEl("accountAvatarImg");
  var photo = participantProfilePhoto();
  if (avatar && avatarImg){
    avatar.classList.toggle("has-photo", !!photo);
    avatarImg.hidden = !photo;
    if (photo && avatarImg.getAttribute("src") !== photo)
      avatarImg.src = photo;
    if (!photo) avatarImg.removeAttribute("src");
  }
  /* الحقول تُملأ من ملفه المحفوظ ما دام ما بدأ التعديل */
  if (!participantProfileDirty){
    var nameInput = accountEl("profileNameInput");
    var countryInput = accountEl("profileCountryInput");
    var phoneInput = accountEl("profilePhoneInput");
    var p = participantProfile || cleanParticipantProfile(null);
    if (nameInput) nameInput.value = p.name;
    if (countryInput) countryInput.value = p.country;
    if (phoneInput) phoneInput.value = p.phone;
  }
  var draftPhoto = profileDraftPhoto();
  var previewImg = accountEl("profileAvatarImg");
  var previewInitial = accountEl("profileAvatarInitial");
  if (previewImg){
    previewImg.hidden = !draftPhoto;
    if (draftPhoto &&
        previewImg.getAttribute("src") !== draftPhoto)
      previewImg.src = draftPhoto;
    if (!draftPhoto) previewImg.removeAttribute("src");
  }
  if (previewInitial){
    previewInitial.hidden = !!draftPhoto;
    var shownName = participantProfileName();
    previewInitial.textContent = shownName
      ? shownName.charAt(0) : "؟";
  }
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-profile-photo]"),
    function(btn){
      var source = btn.getAttribute("data-profile-photo");
      btn.setAttribute("aria-pressed",
        source === profileDraftPhotoSource ? "true" : "false");
      btn.disabled = participantProfileBusy ||
        (source === "google" &&
         !(participantUser && participantUser.photoURL));
    });
  var chooseBtn = accountEl("profileChooseBtn");
  if (chooseBtn){
    chooseBtn.hidden = profileDraftPhotoSource !== "custom";
    chooseBtn.textContent = profileDraftCustomPhoto
      ? "غيّر الصورة من جهازك" : "اختر صورة من جهازك";
    chooseBtn.disabled = participantProfileBusy;
  }
  var saveBtn = accountEl("profileSaveBtn");
  if (saveBtn) saveBtn.disabled = participantProfileBusy;
}

function accountEl(id){ return document.getElementById(id); }
/* موافقة سياسة الخصوصية عند الاشتراك (احمد: «فقرة
   الخصوصية عند الاشتراك يوافق عليها عشان الشؤون
   القانونية وتكون متوفرة لما بده اياها تفتحله»):
   مربع موافقة عند كل مدخل دخول، وزر الدخول لا يعمل
   بدونه. الموافقة محفوظة على الجهاز فلا تُطلب من
   المسجّل من جديد كل دخول، ومن دخل أصلاً قبلها
   تُحفظ موافقته عند معرفة حسابه */
var PRIVACY_CONSENT_KEY = "istighfar-privacy-consent-v1";
var privacyConsentSession = false;
function privacyConsentGiven(){
  try {
    return !!window.localStorage.getItem(PRIVACY_CONSENT_KEY);
  } catch(e){ return privacyConsentSession; }
}
function setPrivacyConsent(given){
  privacyConsentSession = !!given;
  try {
    if (given)
      window.localStorage.setItem(PRIVACY_CONSENT_KEY,
        String(Date.now()));
    else window.localStorage.removeItem(PRIVACY_CONSENT_KEY);
  } catch(e){}
}
function renderPrivacyConsent(){
  var given = privacyConsentGiven();
  var show = !participantUser &&
    (!given || privacyConsentSession);
  document.querySelectorAll("[data-privacy-consent-row]")
    .forEach(function(row){ row.hidden = !show; });
  document.querySelectorAll(".privacy-consent-check")
    .forEach(function(box){ box.checked = given; });
  return given;
}
var privacyReturnFocus = null;
function openPrivacySheet(btn){
  privacyReturnFocus = btn || null;
  var sheet = accountEl("privacySheet");
  if (!sheet) return;
  sheet.hidden = false;
  var close = accountEl("privacySheetClose");
  if (close) try { close.focus({preventScroll: true}); }
    catch(e){}
}
function closePrivacySheet(){
  var sheet = accountEl("privacySheet");
  if (sheet) sheet.hidden = true;
  if (privacyReturnFocus)
    try { privacyReturnFocus.focus({preventScroll: true}); }
    catch(e){}
  privacyReturnFocus = null;
}
document.addEventListener("click", function(e){
  var opener = e.target.closest
    ? e.target.closest("[data-privacy-open]") : null;
  if (opener) openPrivacySheet(opener);
});
document.addEventListener("change", function(e){
  if (!e.target.classList ||
      !e.target.classList.contains("privacy-consent-check"))
    return;
  setPrivacyConsent(e.target.checked);
  renderAccount();
  if (typeof renderMessagesPage === "function")
    renderMessagesPage();
  if (typeof currentView !== "undefined" &&
      currentView === "leaderboard" &&
      typeof renderLeaderboard === "function")
    renderLeaderboard();
});
accountEl("privacySheetClose")
  .addEventListener("click", closePrivacySheet);
accountEl("privacySheetBackdrop")
  .addEventListener("click", closePrivacySheet);
document.addEventListener("keydown", function(e){
  if (e.key === "Escape" &&
      !accountEl("privacySheet").hidden)
    closePrivacySheet();
});
function setAccountStatus(text, kind){
  var el = accountEl("accountStatus");
  if (!el) return;
  el.textContent = text || "";
  el.className = "account-status" + (kind ? " " + kind : "");
  el.hidden = !text;
}
function renderAccount(){
  var title = accountEl("accountTitle");
  var sub = accountEl("accountSub");
  var loginBtn = accountEl("accountLoginBtn");
  var actions = accountEl("accountActions");
  if (!title || !sub || !loginBtn || !actions) return;
  var consentGiven = renderPrivacyConsent();
  if (participantUser){
    title.textContent = participantProfileName() || "حسابك متصل";
    sub.textContent = participantUser.email || "متصل بحساب جوجل";
    sub.classList.toggle("is-email", !!participantUser.email);
    loginBtn.hidden = true;
    actions.hidden = false;
    var profileBtnIn = accountEl("settingsProfileBtn");
    if (profileBtnIn) profileBtnIn.hidden = false;
    /* مسجّل أصلاً: موافقته محفوظة فلا تُطلب كل دخول */
    if (!consentGiven) setPrivacyConsent(true);
  } else {
    title.textContent = "احفظ تقدمك";
    sub.textContent = "اختياري، بضغطة واحدة";
    sub.classList.remove("is-email");
    loginBtn.hidden = false;
    actions.hidden = true;
    var profileBtnOut = accountEl("settingsProfileBtn");
    if (profileBtnOut) profileBtnOut.hidden = true;
  }
  /* ترويسة مختصرة: الدولة وآخر مزامنة بسطر هادئ واحد،
     وبلا أرقام — أرقامه في الإحصائية */
  var meta = accountEl("accountMeta");
  if (meta){
    if (participantUser){
      var country = (participantProfile &&
        participantProfile.country) || participantSyncedCountry ||
        (typeof participantCountry === "function"
          ? participantCountry() : "");
      var syncPart = participantLastSyncAt
        ? "آخر مزامنة " + new Date(participantLastSyncAt)
            .toLocaleTimeString("ar-EG-u-nu-latn",
              {hour: "numeric", minute: "2-digit"})
        : (participantAutoSyncOn()
            ? "المزامنة التلقائية تعمل" : "المزامنة التلقائية متوقفة");
      meta.textContent = (country ? country + " • " : "") + syncPart;
      meta.hidden = false;
    } else meta.hidden = true;
  }
  var profileName = accountEl("profileHeadName");
  var profileEmail = accountEl("profileHeadEmail");
  var profileMeta = accountEl("profileHeadMeta");
  var profileInitial = accountEl("profileHeadInitial");
  var profileImg = accountEl("profileHeadImg");
  if (profileName) profileName.textContent = participantUser
    ? (participantProfileName() || "حسابك متصل") : "زائر";
  if (profileEmail) profileEmail.textContent = participantUser
    ? (participantUser.email || "متصل بحساب جوجل")
    : "إحصائياتك وسجل ذكري الخاص محفوظة على جهازك";
  if (profileMeta) profileMeta.textContent = participantUser
    ? meta.textContent : "ادخل من الإعدادات للمزامنة ورسائلي";
  var headPhoto = participantProfilePhoto();
  if (profileImg){
    profileImg.hidden = !headPhoto;
    if (headPhoto && profileImg.getAttribute("src") !== headPhoto)
      profileImg.src = headPhoto;
    if (!headPhoto) profileImg.removeAttribute("src");
  }
  if (profileInitial){
    profileInitial.hidden = !!headPhoto;
    profileInitial.textContent = profileName && profileName.textContent
      ? profileName.textContent.charAt(0) : "؟";
  }
  var profileLogout = accountEl("profileLogoutBtn");
  if (profileLogout) profileLogout.hidden = !participantUser;
  var benefitBoard = accountEl("accountBenefitLeaderboard");
  if (benefitBoard) benefitBoard.hidden = !leaderboardEnabled;
  var deleteRow = accountEl("accountDeleteRow");
  if (deleteRow) deleteRow.hidden = !participantUser;
  var autoRow = accountEl("accountAutoSyncRow");
  var autoSwitch = accountEl("accountAutoSyncSwitch");
  var autoSub = accountEl("accountAutoSyncSub");
  if (autoRow) autoRow.hidden = !participantUser;
  if (autoSwitch){
    autoSwitch.setAttribute("aria-checked",
      participantAutoSyncOn() ? "true" : "false");
    autoSwitch.disabled = !participantUser;
  }
  if (autoSub)
    autoSub.textContent = participantAutoSyncOn()
      ? "تُحفظ تغييراتك بحسابك أثناء استعمالك."
      : "متوقفة — زامن يدوياً بزر «زامن الآن» متى شئت.";
  /* المزايا العملية: دعوة لغير الداخلين، ومفعّلة للداخلين */
  var benefits = accountEl("accountBenefits");
  var benefitsHead = accountEl("accountBenefitsHead");
  /* شرح المزايا لغير المسجّل فقط وباختصار؛ المسجّل
     يرى أدواته العملية لا شرحاً لما عنده */
  if (benefits) benefits.hidden = !!participantUser;
  if (benefitsHead){
    benefitsHead.hidden = !!participantUser;
    benefitsHead.textContent = "بدخولك بجوجل تحصل على:";
  }
  /* شريط الرئيسية: لغير الداخلين فقط، وبعد معرفة حالتهم،
     وما أخفاه المشارك يبقى مخفياً أسبوعين */
  var strip = accountEl("signinStrip");
  if (strip){
    var dismissedAt = 0;
    try {
      dismissedAt = Math.floor(Number(
        deviceState.signinPromptDismissedAt)) || 0;
    } catch(e){}
    strip.hidden = !participantAuthKnown || !!participantUser ||
      Date.now() - dismissedAt < 14 * 24 * 60 * 60 * 1000;
  }
  var stripBtn = accountEl("signinStripBtn");
  if (stripBtn)
    stripBtn.disabled = participantBusy || !consentGiven;
  /* مدخل اللوحة في إحصائيتي يوضح أنها للمشاركين الداخلين */
  var entryBtn = accountEl("statsLeaderboardBtn");
  if (entryBtn) entryBtn.hidden = !leaderboardEnabled;
  var entrySub = accountEl("statsLeaderboardSub");
  var entryChip = accountEl("statsLeaderboardChip");
  if (entrySub && participantAuthKnown)
    entrySub.textContent = participantUser
      ? "عالمياً وفي دولتك بمجموع استغفار المسبحة"
      : "للمشاركين الداخلين بحسابهم — ادخل واعرف ترتيبك";
  if (entryChip)
    entryChip.hidden = !participantAuthKnown || !!participantUser;
  var boardRow = accountEl("accountBoardRow");
  var boardSwitch = accountEl("accountBoardSwitch");
  var boardSub = accountEl("accountBoardSub");
  if (boardRow) boardRow.hidden = !participantUser || !leaderboardEnabled;
  var boardOpen = accountEl("accountLeaderboardBtn");
  if (boardOpen) boardOpen.hidden = !leaderboardEnabled;
  if (boardSwitch){
    boardSwitch.setAttribute("aria-checked",
      participantLeaderboardOptIn === true ? "true" : "false");
    boardSwitch.disabled = participantBusy ||
      participantLeaderboardBusy || !participantUser ||
      !leaderboardEnabled || participantLeaderboardOptIn === null;
  }
  if (boardSub && participantUser)
    boardSub.textContent = participantLeaderboardOptIn === null
      ? "جارٍ التحقق من اختيارك…"
      : participantLeaderboardOptIn
        ? "أنت ظاهر باسمك ودولتك ومجموعك، دون بريدك ورقمك."
        : "بسماحك يظهر اسمك ودولتك ومجموعك وترتيبك، دون بريدك ورقمك.";
  ["accountSyncBtn", "accountLogoutBtn", "profileLogoutBtn",
   "accountDeleteBtn"].forEach(function(id){
    var btn = accountEl(id);
    if (btn) btn.disabled = participantBusy;
  });
  loginBtn.disabled = participantBusy || !consentGiven;
  renderProfile();
  if (typeof renderCustomSessions === "function")
    renderCustomSessions();
}
function setAccountBusy(busy){
  participantBusy = !!busy;
  renderAccount();
}
function participantError(e){
  var code = (e && e.code) || "";
  if (code.indexOf("unauthorized-domain") !== -1)
    return {link: true, text: "الدخول بجوجل يعمل من رابط الموقع " +
      "الرسمي، جرّب فتحه من هناك."};
  if (code.indexOf("permission-denied") !== -1)
    return {text: "المزامنة لسا غير مفعّلة من الأدمن. إحصائياتك " +
      "محفوظة على جهازك، وستُزامَن بعد تفعيلها."};
  if (code.indexOf("popup-closed") !== -1 ||
      code.indexOf("cancelled-popup-request") !== -1)
    return {quiet: true, text: "أُلغي الدخول، وما تغيّر شيء."};
  if (code.indexOf("network-request-failed") !== -1 ||
      code.indexOf("unavailable") !== -1)
    return {text: "تعذّر الاتصال الآن. إحصائياتك على جهازك، " +
      "وجرّب مرة أخرى بعد قليل."};
  if (code.indexOf("too-many-requests") !== -1)
    return {text: "محاولات كثيرة بوقت قصير، انتظر قليلاً ثم جرّب."};
  return {text: "تعذّر إكمال العملية الآن، جرّب مرة أخرى."};
}
function showParticipantError(e){
  var info = participantError(e);
  setAccountStatus(info.text, info.quiet ? "" : "err");
  if (info.link)
    setAccountStatus("الدخول بجوجل يعمل من رابط الموقع " +
      "الرسمي: aladamcom.github.io/istighfar — بدون دخول " +
      "تبقى إحصائياتك على جهازك.", "err");
  return info;
}
function loadParticipantScript(src){
  return new Promise(function(resolve, reject){
    var script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = function(){
      reject(new Error("تعذّر تحميل خدمة الدخول"));
    };
    document.head.appendChild(script);
  });
}
function ensureParticipantFirebase(){
  if (participantAuth && participantDb)
    return Promise.resolve();
  if (participantInitPromise) return participantInitPromise;
  var base = "https://www.gstatic.com/firebasejs/10.14.1/";
  participantInitPromise = loadParticipantScript(
      base + "firebase-app-compat.js")
    .then(function(){
      return loadParticipantScript(base + "firebase-auth-compat.js");
    })
    .then(function(){
      return loadParticipantScript(
        base + "firebase-firestore-compat.js");
    })
    .then(function(){
      if (!window.firebase || !firebase.auth || !firebase.firestore)
        throw new Error("تعذّر تحميل خدمة الدخول");
      if (!firebase.apps.length){
        firebase.initializeApp({
          apiKey: "AIzaSyAx8p2JUkecOQxZqXTm8zu84DkhehUziWc",
          authDomain: "istighfar-1412c.firebaseapp.com",
          projectId: "istighfar-1412c",
          storageBucket: "istighfar-1412c.firebasestorage.app",
          messagingSenderId: "348501002113",
          appId: "1:348501002113:web:d8461a47c80c87e0290a80"
        });
      }
      participantAuth = firebase.auth();
      participantAuth.languageCode = "ar";
      participantDb = firebase.firestore();
      if (participantAuth.setPersistence && firebase.auth.Auth)
        participantAuth.setPersistence(
          firebase.auth.Auth.Persistence.LOCAL).catch(function(){});
      participantAuth.onAuthStateChanged(function(user){
        /* أول خطوة عند أي تبديل: افتح نسخة هذا الحساب وحده
           (أو الزائر) وأعد الفتح، قبل أي مزامنة أو استرجاع */
        if (switchAccountOwner(user ? user.uid : "")) return;
        var previousUid = participantUser ? participantUser.uid : "";
        participantUser = user || null;
        participantAuthKnown = true;
        if (participantUser && !previousUid)
          participantLeaving = false;
        if (!participantUser ||
            participantUser.uid !== previousUid){
          participantLeaderboardOptIn = null;
          participantLeaderboardKey = "";
          participantSyncedCountry = "";
          /* ملف شخصي لا ينتقل بين حسابين على نفس الجهاز */
          participantProfile = null;
          participantProfileUid = "";
          setProfileStatus("", "");
          resetProfileDraft();
        }
        if (!participantUser){
          if (participantSyncTimer)
            clearTimeout(participantSyncTimer);
          participantSyncTimer = null;
          participantLastSyncedKey = "";
          participantSuppressSync = false;
          participantSuppressedUid = "";
        } else if (participantSuppressedUid !== participantUser.uid){
          participantSuppressSync = false;
          participantSuppressedUid = "";
        }
        renderAccount();
        if (participantUser && !participantSuppressSync)
          syncParticipantStats(true);
        /* اللوحة مفتوحة أثناء معرفة حالته: الداخل تُحمَّل
           له، وغير الداخل يبقى على بطاقة الدعوة المقفلة */
        if (typeof currentView !== "undefined" &&
            currentView === "leaderboard" &&
            typeof loadLeaderboard === "function")
          loadLeaderboard();
        /* صفحتا الشيخ والرسائل تتحدثان مع حالة الحساب:
           لوحة النشر للأدمن وحده، والرسائل للداخلين */
        if (typeof renderSheikhPage === "function")
          renderSheikhPage();
        if (typeof currentView !== "undefined" &&
            currentView === "article" &&
            typeof renderArticleReader === "function")
          renderArticleReader();
        if (typeof messagesLoadedForUid !== "undefined" &&
            messagesLoadedForUid !==
              (participantUser ? participantUser.uid : "")){
          myMessages = null;
          myOwnMessages = [];
          myReplies = [];
          messagesLoadedForUid = "";
          /* صور مرفقة لم تُرسل بعد لا تنتقل لحساب آخر */
          if (typeof pendingMessageImages !== "undefined"){
            pendingMessageImages = [];
            if (typeof renderPendingMessageImages ===
                "function")
              renderPendingMessageImages();
          }
        }
        if (typeof currentView !== "undefined" &&
            currentView === "messages" &&
            typeof loadMessages === "function")
          loadMessages(false);
        else if (typeof renderMessagesPage === "function")
          renderMessagesPage();
      });
      return participantAuth.getRedirectResult()
        .then(function(result){
          if (result && result.user)
            setAccountStatus("تم الدخول، وعم نزامن إحصائياتك…", "");
        })
        .catch(function(e){ showParticipantError(e); });
    })
    .catch(function(e){
      participantInitPromise = null;
      participantAuth = null;
      participantDb = null;
      throw e;
    });
  return participantInitPromise;
}

function participantCleanCount(value, max){
  var n = Math.floor(Number(value));
  if (!isFinite(n) || n < 0) return 0;
  return Math.min(max || 20000000, n);
}
function participantIsoDate(date){
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) +
    "-" + pad(date.getDate());
}
function participantNormalizeDateKey(key){
  var parts = String(key || "").split("-");
  if (parts.length !== 3) return "";
  var y = Math.floor(Number(parts[0]));
  var m = Math.floor(Number(parts[1]));
  var d = Math.floor(Number(parts[2]));
  var date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 ||
      date.getDate() !== d) return "";
  return participantIsoDate(date);
}
function participantDateOffsetKey(daysAgo){
  var date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return participantIsoDate(date);
}
function participantIsIstighfar(name){
  var plain = String(name || "").replace(/[ً-ٰٟ]/g, "")
    .replace(/[أإآ]/g, "ا");
  return plain.indexOf("استغفر") !== -1;
}
function participantLocalDaily(){
  var daily = {};
  function add(dateKey, tasbih, wird, dhikrAll){
    var key = participantNormalizeDateKey(dateKey);
    if (!key) return;
    if (!daily[key])
      daily[key] = {tasbih: 0, wird: 0, total: 0, dhikrAll: 0};
    daily[key].tasbih = participantCleanCount(
      daily[key].tasbih + participantCleanCount(tasbih));
    daily[key].wird = participantCleanCount(
      daily[key].wird + participantCleanCount(wird));
    /* total = استغفار المسبحة وحده؛ wird منفصل للإنجاز */
    daily[key].total = participantCleanCount(daily[key].tasbih);
    daily[key].dhikrAll = participantCleanCount(
      daily[key].dhikrAll + participantCleanCount(dhikrAll));
  }
  Object.keys(tasbihState.dhikrHistory || {}).forEach(function(key){
    var dayCounts = tasbihState.dhikrHistory[key] || {};
    var tasbih = 0, dhikrAll = 0;
    Object.keys(dayCounts).forEach(function(name){
      dhikrAll += participantCleanCount(dayCounts[name]);
      if (participantIsIstighfar(name))
        tasbih += participantCleanCount(dayCounts[name]);
    });
    if (dhikrAll > 0) add(key, tasbih, 0, dhikrAll);
  });
  Object.keys(wirdHistory || {}).forEach(function(key){
    var parts = key.split("|");
    var entry = wirdHistory[key];
    if (parts.length === 2 && entry)
      add(parts[0], 0, entry.read);
  });
  var totals = dailyIstighfarTotals();
  var today = participantIsoDate(new Date());
  var todayWird = Math.max(totals.wird,
    daily[today] ? daily[today].wird : 0);
  ensureDaily();
  var todayAll = 0;
  Object.keys(tasbihState.daily.counts || {}).forEach(function(name){
    todayAll += participantCleanCount(tasbihState.daily.counts[name]);
  });
  todayAll = Math.max(todayAll,
    daily[today] ? daily[today].dhikrAll : 0,
    participantCleanCount(tasbihState.history[todayKey()]));
  if (totals.tasbih > 0 || todayWird > 0 || todayAll > 0){
    daily[today] = {
      tasbih: participantCleanCount(totals.tasbih),
      wird: participantCleanCount(todayWird),
      total: participantCleanCount(totals.tasbih),
      dhikrAll: participantCleanCount(todayAll)
    };
  }
  Object.keys(daily).forEach(function(key){
    if (!daily[key].total && !daily[key].dhikrAll &&
        !daily[key].wird) delete daily[key];
  });
  return daily;
}
function participantSortedDaily(daily){
  var sorted = {};
  Object.keys(daily || {}).sort().forEach(function(key){
    sorted[key] = daily[key];
  });
  return sorted;
}
function participantMergeDaily(existingDaily, localDaily){
  var merged = {};
  function put(key, entry){
    var dateKey = participantNormalizeDateKey(key);
    if (!dateKey || !entry || typeof entry !== "object") return;
    var tasbih = participantCleanCount(entry.tasbih);
    var wird = participantCleanCount(entry.wird);
    /* سجلات قديمة: total كان استغفار المسبحة + فقرات الورد.
       مجموع الاستغفار من المسبحة بس، فلا يُقرأ total القديم
       إلا لاستنتاج tasbih إن غاب وحده (total ناقص فقرات الورد) */
    if (!tasbih && entry.total !== undefined)
      tasbih = Math.max(0, participantCleanCount(entry.total) - wird);
    var total = tasbih;
    var dhikrAll = participantCleanCount(entry.dhikrAll);
    if (!dhikrAll) dhikrAll = tasbih;
    if (!total && !dhikrAll && !wird) return;
    var old = merged[dateKey] || {tasbih: 0, wird: 0, total: 0, dhikrAll: 0};
    merged[dateKey] = {
      tasbih: Math.max(old.tasbih, tasbih),
      wird: Math.max(old.wird, wird),
      total: Math.max(old.total, total),
      dhikrAll: Math.max(old.dhikrAll, dhikrAll)
    };
    merged[dateKey].total = participantCleanCount(
      merged[dateKey].tasbih);
  }
  Object.keys(existingDaily || {}).forEach(function(key){
    put(key, existingDaily[key]);
  });
  Object.keys(localDaily || {}).forEach(function(key){
    put(key, localDaily[key]);
  });
  return participantSortedDaily(merged);
}
function participantPruneDaily(daily, legacyBase, legacyDhikrBase){
  var keys = Object.keys(daily).sort();
  var legacy = participantCleanCount(legacyBase, 10000000000);
  var legacyDhikr = participantCleanCount(
    legacyDhikrBase, 10000000000);
  while (keys.length > 400){
    var oldest = keys.shift();
    legacy = participantCleanCount(
      legacy + daily[oldest].total, 10000000000);
    legacyDhikr = participantCleanCount(
      legacyDhikr + (daily[oldest].dhikrAll || 0), 10000000000);
    delete daily[oldest];
  }
  return {daily: participantSortedDaily(daily), legacyBase: legacy,
    legacyDhikrBase: legacyDhikr};
}
function participantSummarizeDaily(daily, legacyBase, legacyDhikrBase){
  var total = participantCleanCount(legacyBase, 10000000000);
  var totalDhikr = participantCleanCount(
    legacyDhikrBase, 10000000000);
  var lastActiveDate = "";
  Object.keys(daily).sort().forEach(function(key){
    total = participantCleanCount(
      total + daily[key].total, 10000000000);
    totalDhikr = participantCleanCount(
      totalDhikr + (daily[key].dhikrAll || 0), 10000000000);
    if (daily[key].total > 0 || daily[key].dhikrAll > 0 ||
        daily[key].wird > 0)
      lastActiveDate = key;
  });
  var todayKey = participantIsoDate(new Date());
  var week = 0, weekDhikr = 0;
  for (var i = 0; i < 7; i++){
    var entry = daily[participantDateOffsetKey(i)];
    if (entry){
      week += entry.total;
      weekDhikr += entry.dhikrAll || 0;
    }
  }
  var streak = 0;
  var start = daily[todayKey] &&
    (daily[todayKey].total > 0 || daily[todayKey].dhikrAll > 0 ||
     daily[todayKey].wird > 0) ? 0 : 1;
  while (streak < 10000){
    var day = daily[participantDateOffsetKey(start + streak)];
    if (!day || (!day.total && !day.dhikrAll && !day.wird)) break;
    streak++;
  }
  return {
    totalIstighfar: total,
    todayIstighfar: daily[todayKey] ? daily[todayKey].total : 0,
    weekIstighfar: participantCleanCount(week, 100000000),
    totalDhikr: totalDhikr,
    todayDhikr: daily[todayKey] ? daily[todayKey].dhikrAll || 0 : 0,
    weekDhikr: participantCleanCount(weekDhikr, 100000000),
    streakDays: streak,
    lastActiveDate: lastActiveDate
  };
}
/* دولة المشارك تقريبياً وتلقائياً (2026-12-29، احمد «تمام»
   بعد سؤاله «كيف بنعرفها تلقائي؟»): من منطقة الجهاز الزمنية
   أولاً، فإن لم تُعرف فمن موقع الصلاة المختار/المحدد. الدولة
   وحدها تُزامَن — لا مدينة ولا إحداثيات ولا منطقة زمنية —
   ولا يُسأل المشارك عن شيء. مكة الافتراضية أو المختارة يدوياً
   ليست دليلاً على دولة أحد، فلا تُحسب السعودية منها أبداً */
var PARTICIPANT_TZ_COUNTRIES = {
  "Asia/Jerusalem": "فلسطين", "Asia/Istanbul": "تركيا",
  "Asia/Nicosia": "قبرص", "Asia/Tehran": "إيران",
  "Asia/Kabul": "أفغانستان", "Asia/Karachi": "باكستان",
  "Asia/Dhaka": "بنغلاديش", "Asia/Kolkata": "الهند",
  "Asia/Calcutta": "الهند", "Asia/Colombo": "سريلانكا",
  "Asia/Kathmandu": "نيبال", "Asia/Thimphu": "بوتان",
  "Asia/Male": "المالديف", "Asia/Bangkok": "تايلاند",
  "Asia/Singapore": "سنغافورة", "Asia/Manila": "الفلبين",
  "Asia/Tokyo": "اليابان", "Asia/Seoul": "كوريا الجنوبية",
  "Asia/Shanghai": "الصين", "Asia/Urumqi": "الصين",
  "Asia/Hong_Kong": "هونغ كونغ", "Asia/Taipei": "تايوان",
  "Asia/Ho_Chi_Minh": "فيتنام", "Asia/Yangon": "ميانمار",
  "Asia/Phnom_Penh": "كمبوديا", "Asia/Vientiane": "لاوس",
  "Asia/Brunei": "بروناي", "Asia/Kuching": "ماليزيا",
  "Asia/Makassar": "إندونيسيا", "Asia/Jayapura": "إندونيسيا",
  "Asia/Pontianak": "إندونيسيا", "Asia/Dili": "تيمور الشرقية",
  "Asia/Almaty": "كازاخستان", "Asia/Qyzylorda": "كازاخستان",
  "Asia/Aqtobe": "كازاخستان", "Asia/Atyrau": "كازاخستان",
  "Asia/Oral": "كازاخستان", "Asia/Tashkent": "أوزبكستان",
  "Asia/Samarkand": "أوزبكستان", "Asia/Bishkek": "قيرغيزستان",
  "Asia/Dushanbe": "طاجيكستان", "Asia/Ashgabat": "تركمانستان",
  "Asia/Ulaanbaatar": "منغوليا", "Asia/Hovd": "منغوليا",
  "Asia/Tbilisi": "جورجيا", "Asia/Yerevan": "أرمينيا",
  "Asia/Baku": "أذربيجان",
  "Europe/Brussels": "بلجيكا", "Europe/Vienna": "النمسا",
  "Europe/Zurich": "سويسرا", "Europe/Copenhagen": "الدنمارك",
  "Europe/Oslo": "النرويج", "Europe/Helsinki": "فنلندا",
  "Europe/Dublin": "أيرلندا", "Europe/Lisbon": "البرتغال",
  "Atlantic/Madeira": "البرتغال", "Atlantic/Azores": "البرتغال",
  "Atlantic/Canary": "إسبانيا", "Europe/Athens": "اليونان",
  "Europe/Warsaw": "بولندا", "Europe/Prague": "التشيك",
  "Europe/Budapest": "المجر", "Europe/Bucharest": "رومانيا",
  "Europe/Sofia": "بلغاريا", "Europe/Zagreb": "كرواتيا",
  "Europe/Belgrade": "صربيا", "Europe/Kyiv": "أوكرانيا",
  "Europe/Kiev": "أوكرانيا", "Europe/Minsk": "بيلاروس",
  "Europe/Moscow": "روسيا", "Europe/Kaliningrad": "روسيا",
  "Europe/Samara": "روسيا", "Asia/Yekaterinburg": "روسيا",
  "Asia/Omsk": "روسيا", "Asia/Novosibirsk": "روسيا",
  "Asia/Krasnoyarsk": "روسيا", "Asia/Irkutsk": "روسيا",
  "Asia/Yakutsk": "روسيا", "Asia/Vladivostok": "روسيا",
  "Asia/Magadan": "روسيا", "Asia/Kamchatka": "روسيا",
  "Europe/Tallinn": "إستونيا", "Europe/Riga": "لاتفيا",
  "Europe/Vilnius": "ليتوانيا", "Europe/Bratislava": "سلوفاكيا",
  "Europe/Ljubljana": "سلوفينيا",
  "Europe/Sarajevo": "البوسنة والهرسك",
  "Europe/Skopje": "مقدونيا الشمالية",
  "Europe/Podgorica": "الجبل الأسود", "Europe/Tirana": "ألبانيا",
  "Europe/Chisinau": "مولدوفا", "Europe/Nicosia": "قبرص",
  "Europe/Malta": "مالطا", "Europe/Luxembourg": "لوكسمبورغ",
  "Atlantic/Reykjavik": "آيسلندا",
  "Africa/Nouakchott": "موريتانيا", "Africa/Djibouti": "جيبوتي",
  "Africa/Mogadishu": "الصومال", "Africa/Asmara": "إريتريا",
  "Africa/Juba": "جنوب السودان", "Africa/Ndjamena": "تشاد",
  "Africa/Niamey": "النيجر", "Africa/Bamako": "مالي",
  "Africa/Ouagadougou": "بوركينا فاسو", "Africa/Conakry": "غينيا",
  "Africa/Freetown": "سيراليون", "Africa/Monrovia": "ليبيريا",
  "Africa/Lome": "توغو", "Africa/Porto-Novo": "بنين",
  "Africa/Dakar": "السنغال", "Africa/Abidjan": "ساحل العاج",
  "Africa/Accra": "غانا", "Africa/Lagos": "نيجيريا",
  "Africa/Douala": "الكاميرون", "Africa/Libreville": "الغابون",
  "Africa/Brazzaville": "الكونغو",
  "Africa/Kinshasa": "الكونغو الديمقراطية",
  "Africa/Luanda": "أنغولا", "Africa/Lusaka": "زامبيا",
  "Africa/Harare": "زيمبابوي", "Africa/Maputo": "موزمبيق",
  "Africa/Dar_es_Salaam": "تنزانيا", "Africa/Kampala": "أوغندا",
  "Africa/Kigali": "رواندا", "Africa/Bujumbura": "بوروندي",
  "Africa/Nairobi": "كينيا", "Africa/Addis_Ababa": "إثيوبيا",
  "Africa/Antananarivo": "مدغشقر", "Africa/Windhoek": "ناميبيا",
  "Africa/Gaborone": "بوتسوانا", "Africa/Maseru": "ليسوتو",
  "Africa/Mbabane": "إسواتيني", "Africa/Blantyre": "مالاوي",
  "Indian/Mauritius": "موريشيوس",
  "Africa/Johannesburg": "جنوب أفريقيا",
  "America/Detroit": "أمريكا", "America/Kentucky/Louisville": "أمريكا",
  "America/Indiana/Indianapolis": "أمريكا",
  "America/Indiana/Knox": "أمريكا", "America/Menominee": "أمريكا",
  "America/Denver": "أمريكا", "America/Boise": "أمريكا",
  "America/Phoenix": "أمريكا", "America/Anchorage": "أمريكا",
  "America/Juneau": "أمريكا", "America/Nome": "أمريكا",
  "America/Adak": "أمريكا", "Pacific/Honolulu": "أمريكا",
  "America/Vancouver": "كندا", "America/Edmonton": "كندا",
  "America/Winnipeg": "كندا", "America/Halifax": "كندا",
  "America/St_Johns": "كندا", "America/Regina": "كندا",
  "America/Montreal": "كندا", "America/Whitehorse": "كندا",
  "America/Yellowknife": "كندا", "America/Iqaluit": "كندا",
  "America/Mexico_City": "المكسيك", "America/Cancun": "المكسيك",
  "America/Merida": "المكسيك", "America/Monterrey": "المكسيك",
  "America/Mazatlan": "المكسيك", "America/Chihuahua": "المكسيك",
  "America/Hermosillo": "المكسيك", "America/Tijuana": "المكسيك",
  "America/Ciudad_Juarez": "المكسيك",
  "America/Sao_Paulo": "البرازيل", "America/Manaus": "البرازيل",
  "America/Belem": "البرازيل", "America/Fortaleza": "البرازيل",
  "America/Recife": "البرازيل", "America/Bahia": "البرازيل",
  "America/Campo_Grande": "البرازيل", "America/Cuiaba": "البرازيل",
  "America/Porto_Velho": "البرازيل", "America/Boa_Vista": "البرازيل",
  "America/Rio_Branco": "البرازيل",
  "America/Argentina/Buenos_Aires": "الأرجنتين",
  "America/Argentina/Cordoba": "الأرجنتين",
  "America/Argentina/Mendoza": "الأرجنتين",
  "America/Argentina/Salta": "الأرجنتين",
  "America/Argentina/Tucuman": "الأرجنتين",
  "America/Santiago": "تشيلي", "America/Punta_Arenas": "تشيلي",
  "America/Bogota": "كولومبيا", "America/Lima": "بيرو",
  "America/Caracas": "فنزويلا", "America/Quito": "الإكوادور",
  "America/Guayaquil": "الإكوادور", "America/La_Paz": "بوليفيا",
  "America/Asuncion": "باراغواي", "America/Montevideo": "أوروغواي",
  "America/Havana": "كوبا", "America/Santo_Domingo": "الدومينيكان",
  "America/Puerto_Rico": "بورتوريكو",
  "America/Port-au-Prince": "هايتي", "America/Jamaica": "جامايكا",
  "America/Nassau": "البهاما", "America/Panama": "بنما",
  "America/Costa_Rica": "كوستاريكا", "America/Guatemala": "غواتيمالا",
  "America/Tegucigalpa": "هندوراس", "America/Managua": "نيكاراغوا",
  "America/El_Salvador": "السلفادور", "America/Belize": "بليز",
  "America/Guyana": "غيانا", "America/Paramaribo": "سورينام",
  "America/Nuuk": "غرينلاند", "America/Godthab": "غرينلاند",
  "Australia/Melbourne": "أستراليا", "Australia/Brisbane": "أستراليا",
  "Australia/Perth": "أستراليا", "Australia/Adelaide": "أستراليا",
  "Australia/Hobart": "أستراليا", "Australia/Darwin": "أستراليا",
  "Australia/Canberra": "أستراليا", "Australia/Currie": "أستراليا",
  "Australia/Eucla": "أستراليا", "Australia/Lord_Howe": "أستراليا",
  "Australia/Broken_Hill": "أستراليا",
  "Pacific/Auckland": "نيوزيلندا", "Pacific/Chatham": "نيوزيلندا",
  "Pacific/Port_Moresby": "بابوا غينيا الجديدة",
  "Pacific/Fiji": "فيجي"
};
/* أسماء الدول كما ترجعها خدمة الموقع التقريبي بالإنجليزية،
   تُترجم حتى تبقى الفلترة في اللوحة باسم واحد لكل دولة */
var PARTICIPANT_COUNTRY_NAMES = {
  "Kuwait": "الكويت", "Jordan": "الأردن", "Saudi Arabia": "السعودية",
  "Egypt": "مصر", "United Arab Emirates": "الإمارات", "Qatar": "قطر",
  "Bahrain": "البحرين", "Oman": "عُمان", "Iraq": "العراق",
  "Syria": "سوريا", "Lebanon": "لبنان", "Palestine": "فلسطين",
  "State of Palestine": "فلسطين", "Yemen": "اليمن", "Libya": "ليبيا",
  "Tunisia": "تونس", "Algeria": "الجزائر", "Morocco": "المغرب",
  "Sudan": "السودان", "Turkey": "تركيا", "Türkiye": "تركيا",
  "United Kingdom": "بريطانيا", "Germany": "ألمانيا",
  "France": "فرنسا", "Spain": "إسبانيا", "Italy": "إيطاليا",
  "Netherlands": "هولندا", "Sweden": "السويد", "Canada": "كندا",
  "United States": "أمريكا", "United States of America": "أمريكا",
  "USA": "أمريكا", "Australia": "أستراليا", "Malaysia": "ماليزيا",
  "Indonesia": "إندونيسيا", "Belgium": "بلجيكا", "Austria": "النمسا",
  "Switzerland": "سويسرا", "Denmark": "الدنمارك", "Norway": "النرويج",
  "Finland": "فنلندا", "Ireland": "أيرلندا", "Portugal": "البرتغال",
  "Greece": "اليونان", "Poland": "بولندا", "Czechia": "التشيك",
  "Czech Republic": "التشيك", "Hungary": "المجر", "Romania": "رومانيا",
  "Bulgaria": "بلغاريا", "Croatia": "كرواتيا", "Serbia": "صربيا",
  "Ukraine": "أوكرانيا", "Russia": "روسيا", "Belarus": "بيلاروس",
  "Georgia": "جورجيا", "Armenia": "أرمينيا", "Azerbaijan": "أذربيجان",
  "Iran": "إيران", "Afghanistan": "أفغانستان", "Pakistan": "باكستان",
  "Bangladesh": "بنغلاديش", "India": "الهند",
  "Sri Lanka": "سريلانكا", "Nepal": "نيبال", "Thailand": "تايلاند",
  "Singapore": "سنغافورة", "Philippines": "الفلبين",
  "Japan": "اليابان", "South Korea": "كوريا الجنوبية",
  "China": "الصين", "Taiwan": "تايوان", "Hong Kong": "هونغ كونغ",
  "New Zealand": "نيوزيلندا", "South Africa": "جنوب أفريقيا",
  "Nigeria": "نيجيريا", "Kenya": "كينيا", "Ghana": "غانا",
  "Ethiopia": "إثيوبيا", "Mauritania": "موريتانيا",
  "Djibouti": "جيبوتي", "Somalia": "الصومال", "Eritrea": "إريتريا",
  "South Sudan": "جنوب السودان", "Chad": "تشاد", "Niger": "النيجر",
  "Mali": "مالي", "Senegal": "السنغال", "Ivory Coast": "ساحل العاج",
  "Cameroon": "الكاميرون", "Angola": "أنغولا", "Zambia": "زامبيا",
  "Zimbabwe": "زيمبابوي", "Mozambique": "موزمبيق",
  "Tanzania": "تنزانيا", "Uganda": "أوغندا", "Rwanda": "رواندا",
  "Madagascar": "مدغشقر", "Namibia": "ناميبيا",
  "Botswana": "بوتسوانا", "Mexico": "المكسيك", "Brazil": "البرازيل",
  "Argentina": "الأرجنتين", "Chile": "تشيلي", "Colombia": "كولومبيا",
  "Peru": "بيرو", "Venezuela": "فنزويلا", "Ecuador": "الإكوادور",
  "Bolivia": "بوليفيا", "Paraguay": "باراغواي",
  "Uruguay": "أوروغواي", "Cuba": "كوبا",
  "Dominican Republic": "الدومينيكان", "Panama": "بنما",
  "Costa Rica": "كوستاريكا", "Guatemala": "غواتيمالا",
  "Honduras": "هندوراس", "Nicaragua": "نيكاراغوا",
  "El Salvador": "السلفادور", "Kazakhstan": "كازاخستان",
  "Uzbekistan": "أوزبكستان", "Kyrgyzstan": "قيرغيزستان",
  "Tajikistan": "طاجيكستان", "Turkmenistan": "تركمانستان",
  "Mongolia": "منغوليا", "Vietnam": "فيتنام", "Myanmar": "ميانمار",
  "Cambodia": "كمبوديا", "Laos": "لاوس", "Brunei": "بروناي",
  "Cyprus": "قبرص", "Malta": "مالطا", "Luxembourg": "لوكسمبورغ",
  "Iceland": "آيسلندا", "Estonia": "إستونيا", "Latvia": "لاتفيا",
  "Lithuania": "ليتوانيا", "Slovakia": "سلوفاكيا",
  "Slovenia": "سلوفينيا", "Bosnia and Herzegovina": "البوسنة والهرسك",
  "North Macedonia": "مقدونيا الشمالية", "Montenegro": "الجبل الأسود",
  "Albania": "ألبانيا", "Moldova": "مولدوفا"
};
function participantCountryForTz(tzName){
  if (!tzName) return "";
  /* مدن الصلاة نفسها تحمل دولة كل منطقة زمنية فيها */
  if (typeof CITIES !== "undefined"){
    for (var i = 0; i < CITIES.length; i++)
      if (CITIES[i][4] === tzName) return CITIES[i][1];
  }
  return PARTICIPANT_TZ_COUNTRIES[tzName] || "";
}
function participantCountry(){
  var deviceTz = null;
  try {
    deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch(e){}
  var byDevice = participantCountryForTz(deviceTz);
  if (byDevice) return byDevice;
  /* منطقة الجهاز غير معروفة: موقع الصلاة إن كان مختاراً أو
     محدداً فعلاً، لا مكة الافتراضية/المختارة يدوياً */
  if (typeof prayerPlace === "undefined" || !prayerPlace ||
      !prayerPlace.chosen || prayerPlace.source === "makkah")
    return "";
  var label = String(prayerPlace.label || "");
  if (label.indexOf("مكة المكرمة") === 0) return "";
  var byPlaceTz = participantCountryForTz(prayerPlace.tzName);
  if (byPlaceTz) return byPlaceTz;
  if (isFinite(prayerPlace.lat) && isFinite(prayerPlace.lng) &&
      typeof nearestCity === "function"){
    var city = nearestCity(prayerPlace.lat, prayerPlace.lng);
    if (city) return city[1];
  }
  var parts = label.split(/[،,]/);
  if (parts.length > 1){
    var tail = parts.slice(1).join("،").replace(/\s+/g, " ").trim();
    if (tail && tail !== "موقعك الحالي")
      return (PARTICIPANT_COUNTRY_NAMES[tail] || tail).slice(0, 60);
  }
  return "";
}
/* ---------- الحفظ السحابي والاسترجاع ----------
   مزايا الداخل بحسابه: إعداداته وأذكاره الخاصة وسجلاته
   محفوظة في مستند حسابه نفسه، فيسترجعها على تلفون جديد
   كما هي. الإعدادات بآخر تعديل من أي جهاز، والسجلات
   والأذكار بدمج لا يضيّع شيئاً (الأكبر لكل يوم وذكر،
   والأذكار الخاصة باتحاد الجهازين). موقع الصلاة وإحداثياته
   لا تُحفظ سحابياً أبداً: لكل جهاز موقعه. كتابة الحفظ
   خطوة منفصلة بعد مزامنة الأعداد، فإن رفضتها قواعد
   القاعدة بقيت المزامنة الأساسية تعمل وحدها */
var PARTICIPANT_SETTINGS_KEYS = ["theme", "color", "readMode",
  "daysLayout", "prayerCardMode", "prayerTimeStrip",
  "prayerMethod", "asrFactor", "prayerOffsets", "timeFormat",
  "countdownSeconds", "prayerQibla", "prayerCountdownSize",
  "homeLayout", "homeLayoutVersion", "homeIconsUnified",
  "bodySize"];
function participantStableJson(value){
  if (value === null || typeof value !== "object")
    return JSON.stringify(value === undefined ? null : value);
  if (Array.isArray(value))
    return "[" + value.map(participantStableJson).join(",") + "]";
  return "{" + Object.keys(value).sort().map(function(key){
    return JSON.stringify(key) + ":" +
      participantStableJson(value[key]);
  }).join(",") + "}";
}
function participantIsPlainObject(value){
  return !!value && typeof value === "object" &&
    !Array.isArray(value);
}
function participantCleanCountMap(raw, maxKeys, keepZero){
  var clean = {};
  if (!participantIsPlainObject(raw)) return clean;
  Object.keys(raw).sort().slice(0, maxKeys || 200)
    .forEach(function(key){
      var n = participantCleanCount(raw[key]);
      if (n > 0 || keepZero) clean[key.slice(0, 120)] = n;
    });
  return clean;
}
function participantDateValue(key){
  var parts = String(key || "").split("-");
  if (parts.length !== 3) return 0;
  var date = new Date(+parts[0], +parts[1] - 1, +parts[2]);
  if (date.getFullYear() !== +parts[0] ||
      date.getMonth() !== +parts[1] - 1 ||
      date.getDate() !== +parts[2]) return 0;
  return date.getTime();
}
function participantCleanDateCounts(raw, maxDays){
  var clean = {};
  if (!participantIsPlainObject(raw)) return clean;
  Object.keys(raw).filter(function(key){
    return participantDateValue(key) > 0;
  }).sort(function(a, b){
    return participantDateValue(a) - participantDateValue(b);
  }).slice(-(maxDays || 400)).forEach(function(key){
    var n = participantCleanCount(raw[key]);
    if (n > 0) clean[key] = n;
  });
  return clean;
}
function participantCleanDhikrHistory(raw){
  var clean = {};
  if (!participantIsPlainObject(raw)) return clean;
  Object.keys(raw).filter(function(key){
    return participantDateValue(key) > 0;
  }).sort(function(a, b){
    return participantDateValue(a) - participantDateValue(b);
  }).slice(-400).forEach(function(key){
    var counts = participantCleanCountMap(raw[key], 80);
    if (Object.keys(counts).length) clean[key] = counts;
  });
  return clean;
}
function participantCleanCustom(raw){
  var clean = [];
  if (!Array.isArray(raw)) return clean;
  raw.forEach(function(text){
    text = String(text || "").replace(/\s+/g, " ").trim()
      .slice(0, 120);
    if (text && clean.indexOf(text) === -1 && clean.length < 30 &&
        (typeof DHIKRS === "undefined" ||
         DHIKRS.indexOf(text) === -1))
      clean.push(text);
  });
  return clean;
}
function participantCleanWirdHistory(raw){
  var clean = {};
  if (!participantIsPlainObject(raw)) return clean;
  var cutoff = Date.now() - 60 * 24 * 60 * 60 * 1000;
  Object.keys(raw).sort().slice(-200).forEach(function(key){
    var parts = key.split("|");
    var entry = raw[key];
    if (parts.length !== 2 || typeof WIRDS === "undefined" ||
        !WIRDS[parts[1]] || !participantIsPlainObject(entry))
      return;
    if (participantDateValue(parts[0]) < cutoff) return;
    var total = WIRDS[parts[1]].length;
    var read = Math.min(total,
      participantCleanCount(entry.read, 1000));
    if (read > 0)
      clean[key] = {read: read, total: total, done: read === total};
  });
  return clean;
}
function participantCleanReadState(rawState, rawDates){
  var state = {}, dates = {};
  if (!participantIsPlainObject(rawState) ||
      typeof WIRDS === "undefined")
    return {readState: state, readStateDates: dates};
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  Object.keys(WIRDS).forEach(function(day){
    var marks = rawState[day];
    var when = participantIsPlainObject(rawDates)
      ? String(rawDates[day] || "") : "";
    var markedAt = participantDateValue(when);
    if (!Array.isArray(marks) || !markedAt) return;
    var ageDays = Math.round((today.getTime() - markedAt) /
      86400000);
    if (!(ageDays >= 0 && ageDays <= 6)) return;
    state[day] = WIRDS[day].map(function(_, i){
      return marks[i] === true;
    });
    dates[day] = when;
  });
  return {readState: state, readStateDates: dates};
}
function participantCleanWirdLatif(raw){
  var clean = {};
  if (!participantIsPlainObject(raw)) return clean;
  ["morning", "evening"].forEach(function(period){
    var mine = raw[period];
    if (!participantIsPlainObject(mine) ||
        !participantDateValue(mine.date)) return;
    var counts = {};
    if (participantIsPlainObject(mine.counts))
      Object.keys(mine.counts).slice(0, 80).forEach(function(key){
        var n = participantCleanCount(mine.counts[key], 10000);
        if (n > 0) counts[key.slice(0, 20)] = n;
      });
    if (Object.keys(counts).length)
      clean[period] = {date: String(mine.date), counts: counts};
  });
  return clean;
}
function participantCleanBookmarks(raw){
  var clean = {wird: [], adhkar: []};
  if (!participantIsPlainObject(raw)) return clean;
  ["wird", "adhkar"].forEach(function(kind){
    if (!Array.isArray(raw[kind])) return;
    raw[kind].forEach(function(key){
      if (typeof key === "string" && key.length < 40 &&
          clean[kind].indexOf(key) === -1 &&
          clean[kind].length < 200)
        clean[kind].push(key);
    });
  });
  return clean;
}
function participantCleanCustomLog(raw){
  if (typeof cleanCustomLog === "function") return cleanCustomLog(raw);
  return [];
}
function participantCleanTimestampMap(raw){
  var clean = {};
  if (!participantIsPlainObject(raw)) return clean;
  Object.keys(raw).sort().slice(0, 60).forEach(function(key){
    var ms = Math.floor(Number(raw[key]));
    if (isFinite(ms) && ms > 0) clean[key.slice(0, 120)] = ms;
  });
  return clean;
}
function participantCleanDoneDates(raw){
  var seen = {}, clean = [];
  (Array.isArray(raw) ? raw : []).forEach(function(key){
    var iso = participantNormalizeDateKey(key);
    if (iso && !seen[iso]){ seen[iso] = true; clean.push(iso); }
  });
  return clean.sort().slice(-400);
}
function participantMergeDoneDates(a, b){
  return participantCleanDoneDates(
    (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []));
}
function participantCleanSplitHistory(raw){
  var clean = {};
  if (!participantIsPlainObject(raw)) return clean;
  Object.keys(raw).filter(function(key){
    return participantDateValue(key) > 0;
  }).sort(function(a, b){
    return participantDateValue(a) - participantDateValue(b);
  }).slice(-400).forEach(function(key){
    var entry = raw[key];
    if (!participantIsPlainObject(entry)) return;
    var tasbih = participantCleanCount(entry.tasbih);
    var custom = participantCleanCount(entry.custom);
    if (tasbih || custom)
      clean[participantNormalizeDateKey(key)] =
        {tasbih: tasbih, custom: custom};
  });
  return clean;
}
function participantMergeSplitHistory(a, b){
  var merged = participantCleanSplitHistory(a);
  var other = participantCleanSplitHistory(b);
  Object.keys(other).forEach(function(key){
    if (!merged[key]) merged[key] = {tasbih: 0, custom: 0};
    merged[key].tasbih = Math.max(merged[key].tasbih, other[key].tasbih);
    merged[key].custom = Math.max(merged[key].custom, other[key].custom);
  });
  return participantCleanSplitHistory(merged);
}
/* حقول إحصائيات المشارك الواضحة في مستنده، يقرأها الأدمن
   مباشرة: تواريخ إنجاز الورد اليومي واللطيف صباحاً/مساءً،
   وعدّ المسبحة والورد الخاص منفصلين يوماً بيوم وملخصهما
   اليوم/الأسبوع (الأحد–السبت)/الشهر الحالي، وهدفاهما
   منفصلين، وسجل جلسات الورد الخاص */
function participantStatsFields(existing, includeLocal){
  existing = participantIsPlainObject(existing) ? existing : {};
  var dailyDates = participantCleanDoneDates(existing.dailyWirdDoneDates);
  var morningDates = participantCleanDoneDates(existing.latifMorningDates);
  var eveningDates = participantCleanDoneDates(existing.latifEveningDates);
  var split = {};
  ["tasbih", "custom"].forEach(function(kind){
    var map = existing[kind + "CountsByDate"];
    if (!participantIsPlainObject(map)) return;
    Object.keys(map).forEach(function(key){
      var iso = participantNormalizeDateKey(key);
      var n = participantCleanCount(map[key]);
      if (!iso || !n) return;
      if (!split[iso]) split[iso] = {tasbih: 0, custom: 0};
      split[iso][kind] = Math.max(split[iso][kind], n);
    });
  });
  var existingCustom = participantCleanCustom(
    existing.dataBackup && existing.dataBackup.custom);
  var rawCustomGoals = participantCleanCountMap(
    existing.customGoals, 60, true);
  var customGoals = {};
  if (existingCustom.length)
    existingCustom.forEach(function(name){
      if (Object.prototype.hasOwnProperty.call(rawCustomGoals, name))
        customGoals[name] = rawCustomGoals[name];
    });
  else customGoals = rawCustomGoals;
  var sessionsById = {};
  participantCleanCustomLog(existing.customSessions).forEach(function(e){
    sessionsById[e.id] = e;
  });
  var tasbihGoal = participantCleanCount(existing.tasbihGoal, 999999);
  if (includeLocal){
    dailyDates = participantMergeDoneDates(dailyDates, dailyWirdDoneDates);
    Object.keys(wirdHistory || {}).forEach(function(key){
      if (wirdHistory[key].done)
        dailyDates = participantMergeDoneDates(dailyDates,
          [key.split("|")[0]]);
    });
    if (wirdProgressToday().done)
      dailyDates = participantMergeDoneDates(dailyDates,
        [participantIsoDate(new Date())]);
    morningDates = participantMergeDoneDates(morningDates, latifMorningDates);
    eveningDates = participantMergeDoneDates(eveningDates, latifEveningDates);
    [["morning", morningDates], ["evening", eveningDates]]
      .forEach(function(branch){
        var progress = adhkarDoneCount(branch[0]);
        if (progress.done === progress.total){
          var merged = participantMergeDoneDates(branch[1],
            [adhkarDateKey(branch[0])]);
          if (branch[0] === "morning") morningDates = merged;
          else eveningDates = merged;
        }
      });
    var localSplit = typeof statsSplitByDate === "function"
      ? statsSplitByDate()
      : participantCleanSplitHistory(tasbihState.splitHistory);
    split = participantMergeSplitHistory(split, localSplit);
    tasbihGoal = participantCleanCount(tasbihState.target, 999999);
    customGoals = {};
    (tasbihState.custom || []).forEach(function(name){
      customGoals[name] = participantCleanCount(
        tasbihState.customTargets[name], 999999);
    });
    participantCleanCustomLog(tasbihState.customLog).forEach(function(e){
      var old = sessionsById[e.id];
      if (!old || e.count > old.count || e.endedAt > old.endedAt)
        sessionsById[e.id] = e;
    });
  }
  split = participantCleanSplitHistory(split);
  var tasbihByDate = {}, customByDate = {};
  Object.keys(split).sort().forEach(function(iso){
    if (split[iso].tasbih) tasbihByDate[iso] = split[iso].tasbih;
    if (split[iso].custom) customByDate[iso] = split[iso].custom;
  });
  var sums = typeof statsCalendarSums === "function"
    ? statsCalendarSums(split)
    : {tasbih: {today: 0, week: 0, month: 0},
       custom: {today: 0, week: 0, month: 0},
       total: {today: 0, week: 0, month: 0}};
  var customGoalTotal = 0;
  Object.keys(customGoals).forEach(function(name){
    customGoalTotal += customGoals[name] || 0;
  });
  /* عدّ اليوم على الأذكار الخاصة ذات الهدف وحده، كما تحسبه
     إحصائيات الموقع للنسبة؛ بلا هذا كانت اللوحة تقسم كل
     عدّ الخاص على الهدف فتختلف النسبة عن الموقع */
  var customGoalToday = null, customNoGoalToday = null;
  if (includeLocal){
    customGoalToday = 0; customNoGoalToday = 0;
    (tasbihState.custom || []).forEach(function(name){
      var n = participantCleanCount(
        tasbihState.daily.counts[name]);
      if ((customGoals[name] || 0) > 0) customGoalToday += n;
      else customNoGoalToday += n;
    });
  } else {
    customGoalToday = existing.customGoalToday === undefined
      ? null : participantCleanCount(existing.customGoalToday);
    customNoGoalToday = existing.customNoGoalToday === undefined
      ? null : participantCleanCount(existing.customNoGoalToday);
  }
  return {
    dailyWirdDoneDates: dailyDates,
    latifMorningDates: morningDates,
    latifEveningDates: eveningDates,
    tasbihCountsByDate: tasbihByDate,
    customCountsByDate: customByDate,
    tasbihToday: sums.tasbih.today,
    tasbihWeek: sums.tasbih.week,
    tasbihMonth: sums.tasbih.month,
    customToday: sums.custom.today,
    customWeek: sums.custom.week,
    customMonth: sums.custom.month,
    participantTotalToday: sums.total.today,
    participantTotalWeek: sums.total.week,
    participantTotalMonth: sums.total.month,
    tasbihGoal: tasbihGoal,
    customGoals: customGoals,
    customGoalTotal: customGoalTotal,
    customGoalToday: customGoalToday,
    customNoGoalToday: customNoGoalToday,
    customSessions: participantCleanCustomLog(
      Object.keys(sessionsById).map(function(id){
        return sessionsById[id];
      }))
  };
}
function participantCleanData(raw){
  raw = participantIsPlainObject(raw) ? raw : {};
  var custom = participantCleanCustom(raw.custom);
  var notes = {};
  if (participantIsPlainObject(raw.customNotes))
    custom.forEach(function(name){
      var note = String(raw.customNotes[name] || "")
        .replace(/\s+/g, " ").trim().slice(0, 80);
      if (note) notes[name] = note;
    });
  var daily = {date: "", counts: {}};
  if (participantIsPlainObject(raw.daily) &&
      participantDateValue(raw.daily.date))
    daily = {date: String(raw.daily.date),
      counts: participantCleanCountMap(raw.daily.counts, 80)};
  var read = participantCleanReadState(
    raw.readState, raw.readStateDates);
  var rawTargets = participantCleanCountMap(
    raw.customTargets, 60, true);
  var rawTargetTimes = participantCleanTimestampMap(
    raw.customTargetUpdatedAt);
  var targets = {}, targetTimes = {};
  custom.forEach(function(name){
    if (Object.prototype.hasOwnProperty.call(rawTargets, name))
      targets[name] = Math.min(999999, rawTargets[name]);
    if (rawTargetTimes[name]) targetTimes[name] = rawTargetTimes[name];
  });
  return {
    custom: custom,
    customTargets: targets,
    customTargetUpdatedAt: targetTimes,
    customNotes: notes,
    counts: participantCleanCountMap(raw.counts, 200),
    history: participantCleanDateCounts(raw.history, 400),
    dhikrHistory: participantCleanDhikrHistory(raw.dhikrHistory),
    daily: daily,
    wirdHistory: participantCleanWirdHistory(raw.wirdHistory),
    readState: read.readState,
    readStateDates: read.readStateDates,
    wirdLatif: participantCleanWirdLatif(raw.wirdLatif),
    dailyWirdDoneDates: participantCleanDoneDates(raw.dailyWirdDoneDates),
    latifMorningDates: participantCleanDoneDates(raw.latifMorningDates),
    latifEveningDates: participantCleanDoneDates(raw.latifEveningDates),
    splitHistory: participantCleanSplitHistory(raw.splitHistory),
    deckBookmarks: participantCleanBookmarks(raw.deckBookmarks),
    customLog: participantCleanCustomLog(raw.customLog)
  };
}
function participantDataPayload(){
  return participantCleanData({
    custom: tasbihState.custom,
    customTargets: tasbihState.customTargets,
    customTargetUpdatedAt: tasbihState.customTargetUpdatedAt,
    customNotes: tasbihState.customNotes,
    counts: tasbihState.counts,
    history: tasbihState.history,
    dhikrHistory: tasbihState.dhikrHistory,
    daily: tasbihState.daily,
    wirdHistory: wirdHistory,
    readState: readState,
    readStateDates: readStateDates,
    wirdLatif: deviceState.wirdLatif,
    dailyWirdDoneDates: dailyWirdDoneDates,
    latifMorningDates: latifMorningDates,
    latifEveningDates: latifEveningDates,
    splitHistory: tasbihState.splitHistory,
    deckBookmarks: deckBookmarks,
    customLog: tasbihState.customLog
  });
}
function participantMergeCountMaps(a, b){
  var merged = {};
  [a, b].forEach(function(map){
    Object.keys(map || {}).forEach(function(key){
      merged[key] = Math.max(merged[key] || 0, map[key] || 0);
    });
  });
  return merged;
}
function participantMergeData(cloudRaw, local){
  var cloud = participantCleanData(cloudRaw);
  var custom = local.custom.slice();
  cloud.custom.forEach(function(name){
    if (custom.indexOf(name) === -1 && custom.length < 30)
      custom.push(name);
  });
  var notes = {};
  custom.forEach(function(name){
    var note = local.customNotes[name] ||
      cloud.customNotes[name] || "";
    if (note) notes[name] = note;
  });
  var dhikrHistory = {};
  [cloud.dhikrHistory, local.dhikrHistory].forEach(function(map){
    Object.keys(map).forEach(function(day){
      dhikrHistory[day] = participantMergeCountMaps(
        dhikrHistory[day], map[day]);
    });
  });
  var daily = local.daily;
  if (participantDateValue(cloud.daily.date) >
      participantDateValue(local.daily.date))
    daily = cloud.daily;
  else if (cloud.daily.date === local.daily.date)
    daily = {date: local.daily.date,
      counts: participantMergeCountMaps(
        cloud.daily.counts, local.daily.counts)};
  var wirdHist = {};
  [cloud.wirdHistory, local.wirdHistory].forEach(function(map){
    Object.keys(map).forEach(function(key){
      if (!wirdHist[key] || map[key].read > wirdHist[key].read)
        wirdHist[key] = map[key];
    });
  });
  var mergedRead = {readState: {}, readStateDates: {}};
  if (typeof WIRDS !== "undefined")
    Object.keys(WIRDS).forEach(function(day){
      var cloudAt = participantDateValue(
        cloud.readStateDates[day]);
      var localAt = participantDateValue(
        local.readStateDates[day]);
      if (!cloudAt && !localAt) return;
      if (cloudAt > localAt){
        mergedRead.readState[day] = cloud.readState[day];
        mergedRead.readStateDates[day] =
          cloud.readStateDates[day];
      } else if (localAt > cloudAt){
        mergedRead.readState[day] = local.readState[day];
        mergedRead.readStateDates[day] =
          local.readStateDates[day];
      } else {
        mergedRead.readState[day] = WIRDS[day].map(
          function(_, i){
            return !!(cloud.readState[day] &&
              cloud.readState[day][i]) ||
              !!(local.readState[day] &&
                local.readState[day][i]);
          });
        mergedRead.readStateDates[day] =
          local.readStateDates[day];
      }
    });
  var latif = {};
  ["morning", "evening"].forEach(function(period){
    var c = cloud.wirdLatif[period];
    var l = local.wirdLatif[period];
    if (c && l && c.date === l.date)
      latif[period] = {date: l.date,
        counts: participantMergeCountMaps(c.counts, l.counts)};
    else if (c && (!l || participantDateValue(c.date) >
        participantDateValue(l.date)))
      latif[period] = c;
    else if (l) latif[period] = l;
  });
  var bookmarks = {wird: [], adhkar: []};
  ["wird", "adhkar"].forEach(function(kind){
    bookmarks[kind] = local.deckBookmarks[kind].slice();
    cloud.deckBookmarks[kind].forEach(function(key){
      if (bookmarks[kind].indexOf(key) === -1 &&
          bookmarks[kind].length < 200)
        bookmarks[kind].push(key);
    });
  });
  var customLogById = {};
  [cloud.customLog, local.customLog].forEach(function(list){
    (list || []).forEach(function(entry){
      var old = customLogById[entry.id];
      if (!old || entry.count > old.count ||
          entry.endedAt > old.endedAt)
        customLogById[entry.id] = entry;
    });
  });
  var mergedTargets = {}, mergedTargetTimes = {};
  custom.forEach(function(name){
    var cloudMs = cloud.customTargetUpdatedAt[name] || 0;
    var localMs = local.customTargetUpdatedAt[name] || 0;
    var source = localMs >= cloudMs ? local : cloud;
    if (Object.prototype.hasOwnProperty.call(
          source.customTargets, name))
      mergedTargets[name] = source.customTargets[name];
    var ms = Math.max(cloudMs, localMs);
    if (ms) mergedTargetTimes[name] = ms;
  });
  return participantCleanData({
    custom: custom,
    customTargets: mergedTargets,
    customTargetUpdatedAt: mergedTargetTimes,
    customNotes: notes,
    counts: participantMergeCountMaps(cloud.counts, local.counts),
    history: participantMergeCountMaps(
      cloud.history, local.history),
    dhikrHistory: dhikrHistory,
    daily: daily,
    wirdHistory: wirdHist,
    readState: mergedRead.readState,
    readStateDates: mergedRead.readStateDates,
    wirdLatif: latif,
    dailyWirdDoneDates: participantMergeDoneDates(
      cloud.dailyWirdDoneDates, local.dailyWirdDoneDates),
    latifMorningDates: participantMergeDoneDates(
      cloud.latifMorningDates, local.latifMorningDates),
    latifEveningDates: participantMergeDoneDates(
      cloud.latifEveningDates, local.latifEveningDates),
    splitHistory: participantMergeSplitHistory(
      cloud.splitHistory, local.splitHistory),
    deckBookmarks: bookmarks,
    customLog: Object.keys(customLogById).map(function(id){
      return customLogById[id];
    })
  });
}
function participantZeroData(data){
  var zeroed = participantCleanData(data);
  zeroed.counts = {};
  zeroed.history = {};
  zeroed.dhikrHistory = {};
  zeroed.daily = {date: "", counts: {}};
  zeroed.wirdHistory = {};
  zeroed.readState = {};
  zeroed.readStateDates = {};
  zeroed.wirdLatif = {};
  zeroed.dailyWirdDoneDates = [];
  zeroed.latifMorningDates = [];
  zeroed.latifEveningDates = [];
  zeroed.splitHistory = {};
  zeroed.deckBookmarks = {wird: [], adhkar: []};
  zeroed.customLog = [];
  return zeroed;
}
function participantApplyData(data){
  tasbihState.custom = data.custom;
  tasbihState.customTargets = data.customTargets;
  tasbihState.customTargetUpdatedAt = data.customTargetUpdatedAt || {};
  tasbihState.customNotes = data.customNotes;
  tasbihState.counts = data.counts;
  tasbihState.history = data.history;
  tasbihState.dhikrHistory = data.dhikrHistory;
  tasbihState.daily = data.daily;
  wirdHistory = data.wirdHistory;
  readState = data.readState;
  readStateDates = data.readStateDates;
  deviceState.wirdLatif = data.wirdLatif;
  dailyWirdDoneDates = data.dailyWirdDoneDates || [];
  latifMorningDates = data.latifMorningDates || [];
  latifEveningDates = data.latifEveningDates || [];
  tasbihState.splitHistory = data.splitHistory || {};
  tasbihState.customLog = data.customLog || [];
  deckBookmarks = data.deckBookmarks;
  deviceState.deckBookmarks = data.deckBookmarks;
}
function participantSettingsPayload(){
  var device = {};
  PARTICIPANT_SETTINGS_KEYS.forEach(function(key){
    if (deviceState[key] !== undefined)
      device[key] = deviceState[key];
  });
  /* أثناء تخصيص الرئيسية المعاينة لا تُحفظ سحابياً: الترتيب
     وشكل الصلاة كما كانا قبل التخصيص */
  if (typeof homeEditPreview !== "undefined" && homeEditPreview){
    if (homeEditPreview.storedLayout === undefined)
      delete device.homeLayout;
    else device.homeLayout = homeEditPreview.storedLayout;
    if (homeEditPreview.storedPrayerMode === undefined)
      delete device.prayerCardMode;
    else device.prayerCardMode = homeEditPreview.storedPrayerMode;
  }
  if (typeof bodySize === "number" && isFinite(bodySize))
    device.bodySize = bodySize;
  return {
    device: device,
    tasbih: {
      shape: tasbihState.shape,
      bigNumber: tasbihState.bigNumber,
      vibrate: tasbihState.vibrate !== false,
      auto: tasbihState.auto,
      target: tasbihState.target,
      dhikr: tasbihState.dhikr
    }
  };
}
function participantCleanSettings(raw){
  if (!participantIsPlainObject(raw) ||
      !participantIsPlainObject(raw.values))
    return null;
  var ms = Math.floor(Number(raw.updatedAtMs));
  if (!isFinite(ms) || ms <= 0) return null;
  var values = raw.values;
  if (participantStableJson(values).length > 30000) return null;
  var device = {};
  if (participantIsPlainObject(values.device))
    PARTICIPANT_SETTINGS_KEYS.forEach(function(key){
      var value = values.device[key];
      if (value === undefined || value === null) return;
      if (typeof value === "string")
        device[key] = value.slice(0, 60);
      else if (typeof value === "number" && isFinite(value))
        device[key] = value;
      else if (typeof value === "boolean")
        device[key] = value;
      else if (participantIsPlainObject(value) &&
          participantStableJson(value).length <= 20000)
        device[key] = value;
    });
  var tasbih = {};
  if (participantIsPlainObject(values.tasbih)){
    var t = values.tasbih;
    if (["star", "beads", "dots"].indexOf(t.shape) !== -1)
      tasbih.shape = t.shape;
    if (t.bigNumber === "daily" || t.bigNumber === "cycle")
      tasbih.bigNumber = t.bigNumber;
    if (typeof t.vibrate === "boolean")
      tasbih.vibrate = t.vibrate;
    if (participantIsPlainObject(t.auto) &&
        typeof cleanAutoSettings === "function")
      tasbih.auto = cleanAutoSettings(t.auto);
    var target = Math.floor(Number(t.target));
    if (isFinite(target) && target >= 0)
      tasbih.target = Math.min(1000000, target);
    if (typeof t.dhikr === "string" && t.dhikr.trim())
      tasbih.dhikr = t.dhikr.replace(/\s+/g, " ").trim()
        .slice(0, 120);
  }
  return {ms: ms, values: {device: device, tasbih: tasbih}};
}
function participantApplySettings(values){
  var before = participantStableJson(
    participantSettingsPayload());
  Object.keys(values.device).forEach(function(key){
    deviceState[key] = values.device[key];
  });
  if (typeof values.device.bodySize === "number" &&
      isFinite(values.device.bodySize))
    bodySize = Math.min(1.6,
      Math.max(1.02, values.device.bodySize));
  Object.keys(values.tasbih).forEach(function(key){
    tasbihState[key] = values.tasbih[key];
  });
  return participantStableJson(participantSettingsPayload()) !==
    before;
}
/* خطة الحفظ لهذه المزامنة: ما يُسترجع من الحساب إلى هذا
   الجهاز، وما يُكتب من هذا الجهاز إلى الحساب. الاسترجاع
   يُطبَّق فوراً ويُحفظ على الجهاز، والكتابة خطوة لاحقة
   لا تُفشل مزامنة الأعداد إن رُفضت */
function participantBackupPlan(existing, uid, cloudCountersStale){
  var plan = {settingsToWrite: null, dataToWrite: null,
    appliedSettings: false, appliedData: false};
  var localSettings = participantSettingsPayload();
  var localSettingsJson = participantStableJson(localSettings);
  var stored = participantIsPlainObject(deviceState.cloudSettings)
    ? deviceState.cloudSettings : {};
  var storedMs = stored.uid === uid
    ? Math.floor(Number(stored.ms)) || 0 : 0;
  var storedHash = stored.uid === uid &&
    typeof stored.hash === "string" ? stored.hash : "";
  var cloudSettings = participantCleanSettings(
    existing.settingsBackup);
  if (cloudSettings && cloudSettings.ms > storedMs){
    plan.appliedSettings =
      participantApplySettings(cloudSettings.values);
    deviceState.cloudSettings = {uid: uid, ms: cloudSettings.ms,
      hash: participantStableJson(
        participantSettingsPayload())};
  } else if (localSettingsJson !== storedHash || !cloudSettings){
    var ms = Math.max(Date.now(),
      (cloudSettings ? cloudSettings.ms : 0) + 1);
    plan.settingsToWrite = {updatedAtMs: ms,
      values: localSettings};
    deviceState.cloudSettings = {uid: uid, ms: ms,
      hash: localSettingsJson};
  }
  var localData = participantDataPayload();
  /* تصفير الأدمن: إن كانت نسخة السحابة لسا من قبل العلامة
     (لم تُكتب صفراً بعد) فعدّاتها وسجلاتها لا تُدمج أبداً،
     وتبقى منها الأذكار الخاصة وأهدافها وحدها. كان الدمج
     يأخذ الأكبر، فبعد تصفير الجهاز محلياً أعاد استرجاع
     dataBackup القديم الأرقام كلها (حساب الأدمن: 1,221)
     لأن علامة الجهاز صارت مطبَّقة فبدت المزامنة عادية.
     عدّ الجهاز الحالي (صفر أو ما عمله بعد التصفير) يبقى */
  var cloudData = cloudCountersStale
    ? participantZeroData(existing.dataBackup)
    : existing.dataBackup;
  var mergedData = participantMergeData(cloudData, localData);
  plan.appliedData = participantStableJson(mergedData) !==
    participantStableJson(localData);
  if (plan.appliedData) participantApplyData(mergedData);
  if (cloudCountersStale ||
      !participantIsPlainObject(existing.dataBackup) ||
      participantStableJson(
        participantCleanData(existing.dataBackup)) !==
        participantStableJson(mergedData))
    plan.dataToWrite = mergedData;
  if (plan.appliedSettings || plan.appliedData ||
      plan.settingsToWrite)
    saveDeviceState();
  return plan;
}
function participantLocalKey(localDaily){
  var wp = wirdProgressToday();
  return JSON.stringify({
    uid: participantUser ? participantUser.uid : "",
    name: participantUser ? participantUser.displayName || "" : "",
    email: participantUser ? participantUser.email || "" : "",
    country: participantCountry(),
    statsDate: participantIsoDate(new Date()),
    daily: participantSortedDaily(localDaily),
    wirdToday: {read: wp.read, total: wp.total, done: wp.done},
    settings: participantStableJson(
      participantSettingsPayload()),
    data: participantStableJson(participantDataPayload())
  });
}
function syncParticipantStats(force){
  if (!participantUser || !participantDb || participantSuppressSync ||
      accountOwnerSwitching ||
      activeAccountOwner !== accountOwnerKey(participantUser.uid))
    return Promise.resolve(false);
  /* لا مزامنة قبل معرفة علامة تصفير الجميع، حتى لا تُدمج
     أرقام ما قبل التصفير ثم تعود */
  if (!countersResetCheckDone)
    return countersResetReady.then(function(){
      return syncParticipantStats(force);
    });
  if (participantSyncPromise){
    /* أي تغيير وصل أثناء مزامنة جارية يُزامَن بعدها مباشرة،
       فلا يبقى عدّ جديد بلا مزامنة حتى الدورية */
    participantSyncQueued = true;
    return participantSyncPromise;
  }
  if (!force && Date.now() < participantSyncRetryAfter)
    return Promise.resolve(false);
  var localDaily = participantLocalDaily();
  var localKey = participantLocalKey(localDaily);
  if (!force && localKey === participantLastSyncedKey)
    return Promise.resolve(true);
  var uid = participantUser.uid;
  var googleName = String(participantUser.displayName || "")
    .replace(/\s+/g, " ").trim().slice(0, 120);
  var email = String(participantUser.email || "").trim();
  var detectedCountry = participantCountry();
  var wp = wirdProgressToday();
  var ref = participantDb.collection("participants").doc(uid);
  setAccountStatus("جارٍ مزامنة إحصائياتك…", "");
  var promise = Promise.all([
    ref.get(),
    participantDb.collection("replies").doc(uid).get()
      .catch(function(){ return null; }),
    /* علامة تصفير الجميع طازجة مع كل مزامنة: جلسة فُتحت
       قبل التصفير (أو فشل جلب محتواها عند الفتح) لا تبقى
       على علامة قديمة فتزامن أرقام ما قبل التصفير وتعيدها */
    participantDb.collection("site").doc("content").get()
      .catch(function(){ return null; })
  ]).then(function(results){
    var snap = results[0];
    var resetSnap = results[1];
    var contentSnap = results[2];
    if (accountOwnerSwitching ||
        activeAccountOwner !== accountOwnerKey(uid) ||
        !participantUser || participantUser.uid !== uid)
      return {abortedAccountSwitch: true, backupPlan: null};
    var existing = snap.exists ? (snap.data() || {}) : {};
    /* علامة تصفير هذا العضو وحده من مستند ردوده، وعلامة
       الجميع من محتوى الموقع: الأحدث منهما إن لم تُطبَّق
       على هذا المالك بعد تعني تصفيراً الآن وكتابة صفر
       صريح، بلا دمج أي رقم قديم من الجهاز أو السحابة */
    var memberResetAt = resetSnap && resetSnap.exists
      ? String((resetSnap.data() || {}).countersResetAt || "") : "";
    var freshResetAt = contentSnap && contentSnap.exists
      ? String((contentSnap.data() || {}).countersResetAt || "") : "";
    if (countersResetMs(freshResetAt) >
        countersResetMs(countersResetAtKnown))
      countersResetAtKnown = freshResetAt;
    var resetMarkerMs = Math.max(
      countersResetMs(countersResetAtKnown),
      countersResetMs(memberResetAt));
    /* التصفير معلّق ما دام أحد الطرفين لم يطبّقه: الجهاز
       (عدّه المحلي قديم) أو السحابة (مستندها لسا بأرقام ما
       قبل العلامة ولم يُكتب صفراً). كان الشرط على الجهاز
       وحده، فمن صفّر جهازه عند فتح الموقع ثم زامن دُمجت
       سحابته القديمة فوق صفره ورجعت أرقامه، وكل مزامنة
       بعدها تعيدها لأن علامة جهازه مطبَّقة أصلاً */
    var localResetPending =
      countersResetLocalPending(resetMarkerMs);
    var cloudResetPending = !!resetMarkerMs &&
      (resetMarkerMs > countersResetMs(
        existing.countersResetAppliedAt) ||
       Number(existing.countersResetAppliedV) <
         COUNTERS_RESET_APPLY_V);
    var countersReset = localResetPending || cloudResetPending;
    if (localResetPending)
      applyCountersResetIfNew(
        new Date(resetMarkerMs).toISOString());
    else if (cloudResetPending && resetMarkerMs)
      /* الجهاز مطبّق والسحابة لا: عدّ الجهاز الحالي هو ما
         بعد التصفير، ويُكتب مع العلامة فتصير السحابة صفراً
         لما قبلها ولا ترجع أرقامها من أي مصدر */
      deviceState.countersResetAppliedAt =
        new Date(resetMarkerMs).toISOString();
      deviceState.countersResetAppliedV =
        COUNTERS_RESET_APPLY_V;
    /* الاسترجاع من الحساب أولاً: كان يُطبَّق بعد حساب حقول
       الإحصائيات، فتُكتب أهداف/عدّات ما قبل الاسترجاع وتبقى
       اللوحة على رقم قديم حتى المزامنة التالية */
    /* مصادر السحابة وحدها تُحجب إن كانت من قبل العلامة؛
       إن كانت مطبَّقة أصلاً (جهاز آخر صفّر وكتب) فما فيها
       هو ما بعد التصفير ويُسترجع كما هو */
    var backupPlan = participantBackupPlan(
      existing, uid, cloudResetPending);
    localDaily = participantLocalDaily();
    wp = wirdProgressToday();
    var merged = cloudResetPending
      ? participantMergeDaily({}, localDaily)
      : participantMergeDaily(existing.daily, localDaily);
    var existingDailyDhikrSum = 0;
    Object.keys(merged).forEach(function(key){
      existingDailyDhikrSum += merged[key].dhikrAll || 0;
    });
    /* نطاق مجموع الاستغفار نسخة 2: المسبحة بس. قبلها كان
       totalIstighfar وlegacyBase يضمان فقرات الورد، ولا يمكن
       فصل نصيب الورد من legacyBase القديم، فلا يُرحَّل منه شيء
       ولا يُستنتج من totalIstighfar القديم أبداً؛ يُعاد حساب
       المجموع من سجلات الأيام (tasbih وحده) */
    var legacyBase = cloudResetPending ||
        Number(existing.istighfarScopeV) < 2
      ? 0 : participantCleanCount(
        existing.legacyBase, 10000000000);
    var legacyDhikrBase = cloudResetPending ? 0 : participantCleanCount(
      existing.legacyDhikrBase, 10000000000);
    var existingTotalDhikr = cloudResetPending ? 0
      : participantCleanCount(
        existing.totalDhikr, 10000000000);
    if (existingTotalDhikr >
        existingDailyDhikrSum + legacyDhikrBase)
      legacyDhikrBase = participantCleanCount(
        legacyDhikrBase + existingTotalDhikr -
        existingDailyDhikrSum - legacyDhikrBase, 10000000000);
    var pruned = participantPruneDaily(
      merged, legacyBase, legacyDhikrBase);
    var summary = participantSummarizeDaily(
      pruned.daily, pruned.legacyBase, pruned.legacyDhikrBase);
    /* ملفه الشخصي إن حدّثه: اسمه ودولته كما اختارهما،
       والمزامنة لا تستبدلهما باسم جوجل والدولة المكتشفة،
       وصورته تروح لسطر اللوحة إن كان سامحاً بظهوره */
    var profile = existing.profile
      ? cleanParticipantProfile(existing.profile) : null;
    if (participantUser && participantUser.uid === uid){
      participantProfile = profile;
      participantProfileUid = uid;
      if (!participantProfileDirty) resetProfileDraft();
    }
    var displayName = (profile && profile.name) || googleName;
    var photo = "";
    if (profile && profile.photoSource === "custom")
      photo = profile.photo;
    else if (profile && profile.photoSource === "google")
      photo = profile.photo ||
        cleanProfilePhotoSrc(participantUser.photoURL);
    /* دولة اختارها بنفسه أولاً، ثم المكتشفة، ودولة
       معروفة من قبل لا يمسحها جهاز لم تُعرف دولته */
    var country = (profile && profile.country) ||
      detectedCountry ||
      (typeof existing.country === "string"
        ? existing.country.replace(/\s+/g, " ").trim().slice(0, 60)
        : "");
    /* اختيار الظهور في لوحة المنافسة يبقى كما اختاره
       المشارك، والمزامنة وحدها لا تغيّره أبداً */
    var leaderboardOptIn = existing.leaderboardOptIn === true;
    participantLeaderboardOptIn = leaderboardOptIn;
    participantSyncedCountry = country;
    var statsFields = participantStatsFields(
      cloudResetPending ? {} : existing, true);
    var data = {
      schemaVersion: 1,
      displayName: displayName,
      email: email,
      country: country,
      /* الرقم والصورة لا يدخلان كتابة المزامنة الأساسية:
         يُكتبان من حفظ الملف وحده، فرفض القواعد لهما لا
         يعطّل مزامنة إحصائيات أحد */
      leaderboardOptIn: leaderboardOptIn,
      istighfarScopeV: 2,
      totalIstighfar: summary.totalIstighfar,
      todayIstighfar: summary.todayIstighfar,
      weekIstighfar: summary.weekIstighfar,
      totalDhikr: summary.totalDhikr,
      todayDhikr: summary.todayDhikr,
      weekDhikr: summary.weekDhikr,
      streakDays: summary.streakDays,
      statsDate: participantIsoDate(new Date()),
      lastActiveDate: summary.lastActiveDate,
      wirdToday: {
        read: participantCleanCount(wp.read, 1000),
        total: participantCleanCount(wp.total, 1000),
        done: !!wp.done
      },
      daily: pruned.daily,
      legacyBase: pruned.legacyBase,
      legacyDhikrBase: pruned.legacyDhikrBase,
      countersResetAppliedAt:
        deviceState.countersResetAppliedAt || "",
      countersResetAppliedV:
        Number(deviceState.countersResetAppliedV) || 0,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    Object.keys(statsFields).forEach(function(key){
      data[key] = statsFields[key];
    });
    if (!snap.exists || !existing.createdAt)
      data.createdAt =
        firebase.firestore.FieldValue.serverTimestamp();
    var comparable = JSON.stringify({
      schemaVersion: data.schemaVersion,
      displayName: data.displayName,
      email: data.email,
      country: data.country,
      leaderboardOptIn: data.leaderboardOptIn,
      istighfarScopeV: data.istighfarScopeV,
      totalIstighfar: data.totalIstighfar,
      todayIstighfar: data.todayIstighfar,
      weekIstighfar: data.weekIstighfar,
      totalDhikr: data.totalDhikr,
      todayDhikr: data.todayDhikr,
      weekDhikr: data.weekDhikr,
      streakDays: data.streakDays,
      statsDate: data.statsDate,
      lastActiveDate: data.lastActiveDate,
      wirdToday: data.wirdToday,
      daily: data.daily,
      legacyBase: data.legacyBase,
      legacyDhikrBase: data.legacyDhikrBase,
      countersResetAppliedAt: data.countersResetAppliedAt,
      countersResetAppliedV: data.countersResetAppliedV,
      stats: statsFields
    });
    var existingComparable = JSON.stringify({
      schemaVersion: existing.schemaVersion,
      displayName: existing.displayName || "",
      email: existing.email || "",
      country: typeof existing.country === "string"
        ? existing.country.replace(/\s+/g, " ").trim().slice(0, 60)
        : "",
      leaderboardOptIn: existing.leaderboardOptIn === true,
      istighfarScopeV: Number(existing.istighfarScopeV) || 0,
      totalIstighfar: participantCleanCount(
        existing.totalIstighfar, 10000000000),
      todayIstighfar: participantCleanCount(
        existing.todayIstighfar, 100000000),
      weekIstighfar: participantCleanCount(
        existing.weekIstighfar, 100000000),
      totalDhikr: participantCleanCount(
        existing.totalDhikr, 10000000000),
      todayDhikr: participantCleanCount(
        existing.todayDhikr, 100000000),
      weekDhikr: participantCleanCount(
        existing.weekDhikr, 100000000),
      streakDays: participantCleanCount(existing.streakDays, 10000),
      statsDate: existing.statsDate || "",
      lastActiveDate: existing.lastActiveDate || "",
      wirdToday: {
        read: participantCleanCount(
          existing.wirdToday && existing.wirdToday.read, 1000),
        total: participantCleanCount(
          existing.wirdToday && existing.wirdToday.total, 1000),
        done: !!(existing.wirdToday && existing.wirdToday.done)
      },
      daily: participantMergeDaily(existing.daily, {}),
      legacyBase: participantCleanCount(
        existing.legacyBase, 10000000000),
      legacyDhikrBase: participantCleanCount(
        existing.legacyDhikrBase, 10000000000),
      countersResetAppliedAt:
        existing.countersResetAppliedAt || "",
      countersResetAppliedV:
        Number(existing.countersResetAppliedV) || 0,
      stats: participantStatsFields(existing, false)
    });
    /* الحفظ السحابي: استرجاع إعداداته وأذكاره وسجلاته من
       حسابه إلى هذا الجهاز، وتجهيز ما يُكتب منها إلى
       الحساب. يُطبَّق الاسترجاع هنا فوراً، وكتابته خطوة
       منفصلة بعد مزامنة الأعداد */
    var boardInfo = {
      uid: uid, optIn: leaderboardOptIn,
      displayName: displayName, country: country, photo: photo,
      totalIstighfar: summary.totalIstighfar,
      backupPlan: backupPlan
    };
    if (!countersReset && snap.exists && existing.createdAt &&
        comparable === existingComparable)
      return boardInfo;
    var writing = !snap.exists ? ref.set(data)
      : ref.update(data).catch(function(e){
          if (e && e.code && e.code.indexOf("not-found") !== -1)
            return ref.set(data);
          throw e;
        });
    return writing.then(function(){ return boardInfo; });
  }).then(function(boardInfo){
    if (boardInfo && boardInfo.abortedAccountSwitch) return false;
    /* من سمح بظهوره يُحدَّث سطره في اللوحة مع المزامنة؛
       تعذّر اللوحة وحدها لا يُفشل المزامنة ولا يمسّ حسابه */
    var boardStep = boardInfo && boardInfo.optIn && leaderboardEnabled
      ? upsertLeaderboardEntry(boardInfo)
      : Promise.resolve(true);
    return boardStep.then(function(boardOk){
      /* كتابة الحفظ السحابي خطوة وحدها: رفضها من قواعد
         القاعدة لا يُفشل مزامنة الأعداد ولا اللوحة */
      var plan = boardInfo && boardInfo.backupPlan;
      var backupStep = Promise.resolve(true);
      if (plan && !participantBackupBlocked &&
          (plan.settingsToWrite || plan.dataToWrite)){
        var backupData = {};
        if (plan.settingsToWrite)
          backupData.settingsBackup = plan.settingsToWrite;
        if (plan.dataToWrite)
          backupData.dataBackup = plan.dataToWrite;
        backupStep = ref.set(backupData, {merge: true})
          .then(function(){ return true; })
          .catch(function(e){
            if (e && e.code &&
                e.code.indexOf("permission-denied") !== -1)
              participantBackupBlocked = true;
            return false;
          });
      }
      return backupStep.then(function(backupOk){
        participantLastSyncedKey =
          participantLocalKey(participantLocalDaily());
        participantLastSyncAt = Date.now();
        participantSyncRetryAfter = 0;
        renderAccount();
        var restored = plan &&
          (plan.appliedSettings || plan.appliedData);
        if (participantUser && participantUser.uid === uid){
          setAccountStatus("إحصائياتك متزامنة ✓" +
            (boardOk ? "" :
              " — وتعذّر تحديث سطرك في لوحة المنافسة.") +
            (backupOk ? "" :
              " والحفظ السحابي للإعدادات والأذكار لسا غير " +
              "مفعّل من الأدمن."),
            boardOk && backupOk ? "ok" : "");
        }
        if (typeof renderLeaderboardMine === "function")
          renderLeaderboardMine();
        /* استُرجع شيء من الحساب إلى هذا الجهاز: إعادة فتح
           واحدة لتظهر الإعدادات والأذكار والسجلات كما هي،
           مع رسالة بعد الفتح ورجوع لصفحته. الاسترجاع
           مدموج بلا فقدان، فلا يتكرر عند الفتح التالي */
        if (restored && !participantLeaving && participantUser &&
            participantUser.uid === uid){
          var notice = plan.appliedSettings
            ? "استرجعنا إعداداتك وأذكارك وإحصائياتك من حسابك ✓"
            : "حدّثنا إحصائياتك وأذكارك من حسابك ✓";
          deviceState.cloudRestoreNotice = {
            at: Date.now(), text: notice,
            view: typeof currentView !== "undefined"
              ? currentView : "home"
          };
          saveDeviceState();
          setAccountStatus(notice, "ok");
          if (typeof showToast === "function")
            showToast(notice);
          setTimeout(function(){
            window.location.reload();
          }, 1100);
        }
        return true;
      });
    });
  }).catch(function(e){
    var code = (e && e.code) || "";
    if (code.indexOf("permission-denied") !== -1 ||
        code.indexOf("unavailable") !== -1 ||
        code.indexOf("network") !== -1)
      participantSyncRetryAfter = Date.now() + 5 * 60 * 1000;
    if (participantLeaderboardOptIn === null){
      participantLeaderboardOptIn = false;
      renderAccount();
    }
    if (participantUser && participantUser.uid === uid)
      showParticipantError(e);
    return false;
  }).then(function(result){
    participantSyncPromise = null;
    if (participantSyncQueued){
      participantSyncQueued = false;
      return syncParticipantStats(true);
    }
    return result;
  });
  participantSyncPromise = promise;
  return promise;
}
/* المزامنة التلقائية مفتاح حقيقي على هذا الجهاز: إيقافه
   يوقف الجدولة والدورية وعند إخفاء الصفحة، و«زامن الآن»
   اليدوي يبقى يعمل دائماً */
function participantAutoSyncOn(){
  try { return deviceState.participantAutoSync !== false; }
  catch(e){ return true; }
}
function scheduleParticipantSync(){
  if (!participantAutoSyncOn()) return;
  if (!participantUser || !participantDb || participantSuppressSync ||
      accountOwnerSwitching ||
      activeAccountOwner !== accountOwnerKey(participantUser.uid))
    return;
  var localKey = participantLocalKey(participantLocalDaily());
  if (localKey === participantLastSyncedKey) return;
  /* لا نؤجّل المؤقّت مع كل عدّة: كان التأجيل 12 ثانية
     يتجدد بكل ضغطة فلا تصل المزامنة ما دام يعدّ، وبقي
     رقم اللوحة خلف رقم الموقع (33 مقابل 39). الآن أول
     تغيير يجدول بعد ثانية، والعدّات التالية لا تؤجّله،
     فتُكتب أحدث قيمة، وما يصل أثناء الكتابة يُعاد بعدها */
  if (participantSyncTimer) return;
  participantSyncTimer = setTimeout(function(){
    participantSyncTimer = null;
    syncParticipantStats(false);
  }, 1000);
}
window.__scheduleParticipantSync = scheduleParticipantSync;
/* إنجاز الورد اليومي أو اللطيف يُزامَن فوراً بلا انتظار
   جدولة العدّ، ما دامت المزامنة التلقائية مفعّلة */
window.__syncParticipantNow = function(){
  if (participantAutoSyncOn()) syncParticipantStats(true);
};

/* سطر المشارك في لوحة المنافسة: الاسم والصورة إن اختارها
   والدولة والمجموع فقط — لا بريد ولا رقم تلفون أبداً.
   يُكتب عند سماحه ويُحدَّث مع مزامنته، ولا يُعاد كتابته
   إن لم يتغير شيء فيه */
function upsertLeaderboardEntry(info){
  if (!leaderboardEnabled || !participantDb || !info || !info.uid)
    return Promise.resolve(false);
  var entry = {
    displayName: (info.displayName || "مشارك").slice(0, 120),
    country: (info.country || "").slice(0, 60),
    photo: cleanProfilePhotoSrc(info.photo),
    totalIstighfar: participantCleanCount(
      info.totalIstighfar, 10000000000)
  };
  var key = info.uid + "|" + entry.displayName + "|" +
    entry.country + "|" + entry.photo + "|" +
    entry.totalIstighfar;
  if (key === participantLeaderboardKey)
    return Promise.resolve(true);
  entry.updatedAt =
    firebase.firestore.FieldValue.serverTimestamp();
  return participantDb.collection("leaderboard")
    .doc(info.uid).set(entry)
    .then(function(){
      participantLeaderboardKey = key;
      return true;
    })
    .catch(function(){ return false; });
}
function deleteLeaderboardEntry(uid){
  if (!participantDb || !uid) return Promise.resolve(false);
  return participantDb.collection("leaderboard").doc(uid)
    .delete()
    .then(function(){
      if (participantUser && participantUser.uid === uid)
        participantLeaderboardKey = "";
      return true;
    })
    .catch(function(){ return false; });
}
/* مفتاح السماح: التشغيل يحفظ الاختيار في حسابه ثم يزامن
   فيظهر سطره بمجموعه الحالي، والإيقاف يمسح سطره من
   اللوحة فوراً قبل أي شيء آخر */
function setLeaderboardOptIn(allow){
  if (!leaderboardEnabled){
    setAccountStatus("لوحة المنافسة موقوفة من الأدمن حالياً، واختيارك محفوظ كما هو.", "");
    return Promise.resolve(false);
  }
  if (!participantUser || participantLeaderboardBusy)
    return Promise.resolve(false);
  participantLeaderboardBusy = true;
  renderAccount();
  var uid = participantUser.uid;
  var step;
  if (allow){
    step = ensureParticipantFirebase().then(function(){
      return participantDb.collection("participants").doc(uid)
        .set({leaderboardOptIn: true}, {merge: true});
    }).then(function(){
      participantLeaderboardOptIn = true;
      participantLeaderboardKey = "";
      return syncParticipantStats(true);
    }).then(function(){
      setAccountStatus(participantLeaderboardKey
        ? "صرت ظاهراً في لوحة المنافسة باسمك ودولتك ومجموعك."
        : "حفظنا سماحك، وتعذّر تحديث سطرك في اللوحة الآن.",
        participantLeaderboardKey ? "ok" : "");
      return true;
    });
  } else {
    step = ensureParticipantFirebase().then(function(){
      return deleteLeaderboardEntry(uid);
    }).then(function(){
      return participantDb.collection("participants").doc(uid)
        .set({leaderboardOptIn: false}, {merge: true});
    }).then(function(){
      participantLeaderboardOptIn = false;
      setAccountStatus(
        "أوقفنا ظهورك في لوحة المنافسة، واختفى اسمك منها.", "ok");
      return true;
    });
  }
  return step.catch(function(e){
    showParticipantError(e);
    return false;
  }).then(function(result){
    participantLeaderboardBusy = false;
    renderAccount();
    if (typeof renderLeaderboardMine === "function")
      renderLeaderboardMine();
    if (result && typeof loadLeaderboard === "function" &&
        currentView === "leaderboard")
      loadLeaderboard();
    return result;
  });
}

/* ---------- لوحة المنافسة: القراءة والعرض ----------
   اللوحة من مزايا الداخلين بحسابهم وحدهم (2026-12-29،
   احمد: «اذا ما فتح ايميله ما بتعطيه صلاحية»): غير
   الداخل لا تُحمَّل له ولا يرى أسماء ولا مجاميع، بل
   بطاقة دعوة للدخول بمزاياه. الترتيب بمجموع الاستغفار:
   عالمياً، أو بين أهل دولة المشارك وحدهم، ولا يظهر في
   القائمة إلا من سمح بظهوره */
var leaderboardEntries = null;
var leaderboardScope = "world";
var leaderboardLoading = false;
var leaderboardFailed = ""; /* "" أو "off" غير مفعّلة أو "net" */

function leaderboardMyCountry(){
  if (participantSyncedCountry) return participantSyncedCountry;
  if (participantUser && leaderboardEntries){
    for (var i = 0; i < leaderboardEntries.length; i++)
      if (leaderboardEntries[i].uid === participantUser.uid &&
          leaderboardEntries[i].country)
        return leaderboardEntries[i].country;
  }
  return participantCountry();
}
function leaderboardRankIn(entries, uid){
  var mine = null;
  entries.forEach(function(entry){
    if (entry.uid === uid) mine = entry;
  });
  if (!mine) return null;
  var rank = 1;
  entries.forEach(function(entry){
    if (entry.totalIstighfar > mine.totalIstighfar) rank++;
  });
  return {rank: rank, of: entries.length, entry: mine};
}
function leaderboardNum(n){
  return Number(n || 0).toLocaleString("ar-EG-u-nu-latn");
}
var leaderboardFetchedAt = 0;
var LEADERBOARD_CACHE_MS = 3 * 60 * 1000;
function loadLeaderboard(force){
  if (!leaderboardEnabled){
    leaderboardEntries = null;
    leaderboardFailed = "admin-off";
    renderLeaderboard();
    return;
  }
  if (!participantUser){
    leaderboardEntries = null;
    leaderboardFailed = "";
    renderLeaderboard();
    return;
  }
  if (leaderboardLoading) return;
  if (force !== true && leaderboardEntries &&
      Date.now() - leaderboardFetchedAt < LEADERBOARD_CACHE_MS){
    renderLeaderboard();
    return;
  }
  leaderboardLoading = true;
  leaderboardFailed = "";
  renderLeaderboard();
  ensureParticipantFirebase().then(function(){
    return participantDb.collection("leaderboard").limit(1000).get();
  }).then(function(snap){
    var entries = [];
    snap.forEach(function(doc){
      var data = doc.data() || {};
      entries.push({
        uid: doc.id,
        displayName: String(data.displayName || "")
          .replace(/\s+/g, " ").trim().slice(0, 120) || "مشارك",
        country: String(data.country || "")
          .replace(/\s+/g, " ").trim().slice(0, 60),
        photo: cleanProfilePhotoSrc(data.photo),
        totalIstighfar: participantCleanCount(
          data.totalIstighfar, 10000000000)
      });
    });
    entries.sort(function(a, b){
      return b.totalIstighfar - a.totalIstighfar ||
        a.displayName.localeCompare(b.displayName, "ar");
    });
    leaderboardEntries = entries;
    leaderboardFetchedAt = Date.now();
  }).catch(function(e){
    leaderboardFailed = e && e.code &&
      e.code.indexOf("permission-denied") !== -1 ? "off" : "net";
    leaderboardEntries = null;
  }).then(function(){
    leaderboardLoading = false;
    renderLeaderboard();
  });
}
function renderLeaderboardMine(){
  var box = accountEl("leaderboardMine");
  if (!box) return;
  box.textContent = "";
  function head(text){
    var h = document.createElement("h3");
    h.textContent = text;
    box.appendChild(h);
  }
  function para(text){
    var p = document.createElement("p");
    p.textContent = text;
    box.appendChild(p);
  }
  function action(label, fn){
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "leaderboard-allow-btn";
    btn.textContent = label;
    btn.disabled = participantLeaderboardBusy;
    btn.addEventListener("click", fn);
    box.appendChild(btn);
  }
  if (!participantUser){
    if (!participantAuthKnown){
      head("لوحة المنافسة");
      para("جارٍ التحقق من حسابك…");
      return;
    }
    head("اللوحة للمشاركين الداخلين بحسابهم");
    para("ادخل بجوجل بضغطة واحدة لتحصل على الحفظ السحابي " +
      "لإحصائياتك وإعداداتك وأذكارك تسترجعه إذا غيّرت " +
      "تلفونك، وتعرف ترتيبك هنا بمجموع استغفارك عالمياً " +
      "وفي دولتك. الورد والمسبحة وأوقات الصلاة للجميع " +
      "بدون حساب.");
    var consentRow = document.createElement("div");
    consentRow.className = "privacy-consent leaderboard-consent";
    consentRow.setAttribute("data-privacy-consent-row", "");
    consentRow.innerHTML =
      '<input type="checkbox" class="privacy-consent-check" ' +
      'id="privacyConsentCheckBoard">' +
      '<label for="privacyConsentCheckBoard">أوافق على</label>' +
      '<button type="button" class="privacy-link" ' +
      'data-privacy-open>سياسة الخصوصية</button>';
    box.appendChild(consentRow);
    var loginBtn = document.createElement("button");
    loginBtn.type = "button";
    loginBtn.className = "leaderboard-allow-btn";
    loginBtn.disabled = participantBusy ||
      !privacyConsentGiven();
    loginBtn.innerHTML =
      '<svg class="google-g" viewBox="0 0 48 48" ' +
      'aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1' +
      'H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12' +
      '-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7' +
      'C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9' +
      ' 20-20c0-1.3-.1-2.6-.4-3.9Z"/><path fill="#FF3D00" ' +
      'd="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 ' +
      '5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 ' +
      '9.7 8.3 6.3 14.7Z"/><path fill="#4CAF50" d="M24 44c5.2' +
      ' 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 ' +
      '36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 ' +
      '24 44Z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24' +
      'v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 ' +
      '44 34 44 24c0-1.3-.1-2.6-.4-3.9Z"/></svg>' +
      "الدخول بجوجل";
    loginBtn.addEventListener("click", function(){
      startParticipantLogin("leaderboard");
    });
    box.appendChild(loginBtn);
    renderPrivacyConsent();
    return;
  }
  if (!leaderboardEnabled){
    head("لوحة المنافسة موقوفة");
    para("أوقفها الأدمن حالياً، واختيار ظهورك محفوظ كما هو. إذا فعّلها من جديد يرجع مفتاح ظهورك يعمل من ملفك الشخصي.");
    return;
  }
  if (participantLeaderboardOptIn === null){
    head("ترتيبك أنت");
    para("جارٍ التحقق من اختيارك ومزامنة مجموعك…");
    return;
  }
  if (!participantLeaderboardOptIn){
    head("اسمك لا يظهر في اللوحة");
    para("الظهور بسماحك وحدك: إن سمحت ظهر اسمك وصورتك إن " +
      "اخترتها ودولتك ومجموع استغفارك وترتيبك عالمياً وفي " +
      "دولتك، دون بريدك ورقم تلفونك، وتقدر توقفه بأي وقت " +
      "فيختفي اسمك فوراً.");
    action("اسمح بظهوري في اللوحة", function(){
      setLeaderboardOptIn(true);
    });
    return;
  }
  head("ترتيبك");
  if (!leaderboardEntries){
    para(leaderboardFailed === "off"
      ? "تعذّر تحميل اللوحة الآن، جرّب التحديث بعد قليل."
      : "جارٍ تحميل اللوحة لعرض ترتيبك…");
    return;
  }
  var world = leaderboardRankIn(
    leaderboardEntries, participantUser.uid);
  if (!world){
    para("سماحك محفوظ، وسطرك في اللوحة عم يتجهز — " +
      "اضغط «تحديث اللوحة» بعد لحظات.");
    return;
  }
  var country = leaderboardMyCountry();
  var countryEntries = country
    ? leaderboardEntries.filter(function(entry){
        return entry.country === country;
      })
    : [];
  var inCountry = country
    ? leaderboardRankIn(countryEntries, participantUser.uid)
    : null;
  var ranks = document.createElement("div");
  ranks.className = "leaderboard-ranks";
  function rankBox(rank, label){
    var cell = document.createElement("div");
    cell.className = "leaderboard-rank-box";
    var b = document.createElement("b");
    b.textContent = rank ? "#" + leaderboardNum(rank.rank) : "—";
    var span = document.createElement("span");
    span.textContent = rank
      ? label + " من " + leaderboardNum(rank.of)
      : label;
    cell.appendChild(b);
    cell.appendChild(span);
    ranks.appendChild(cell);
  }
  rankBox(world, "عالمياً");
  rankBox(inCountry, country ? "في " + country : "في دولتك");
  box.appendChild(ranks);
  var total = document.createElement("p");
  total.className = "leaderboard-mine-total";
  total.textContent = "مجموع استغفارك من المسبحة: " +
    leaderboardNum(world.entry.totalIstighfar);
  box.appendChild(total);
}
function renderLeaderboard(){
  var state = accountEl("leaderboardState");
  var list = accountEl("leaderboardList");
  var worldBtn = accountEl("leaderboardScopeWorld");
  var countryBtn = accountEl("leaderboardScopeCountry");
  if (!state || !list || !worldBtn || !countryBtn) return;
  var country = leaderboardMyCountry();
  countryBtn.textContent = country ? "في " + country : "دولتي";
  countryBtn.disabled = !country;
  if (!country && leaderboardScope === "country")
    leaderboardScope = "world";
  worldBtn.setAttribute("aria-pressed",
    leaderboardScope === "world" ? "true" : "false");
  countryBtn.setAttribute("aria-pressed",
    leaderboardScope === "country" ? "true" : "false");
  renderLeaderboardMine();
  list.textContent = "";
  /* غير الداخل: لا نطاق ولا تحديث ولا قائمة، بطاقة
     الدعوة في «ترتيبك» وحدها */
  var scopeBox = accountEl("leaderboardScopeWorld");
  var scopeWrap = scopeBox ? scopeBox.parentNode : null;
  if (scopeWrap) scopeWrap.hidden = !participantUser;
  var refreshBtn = accountEl("leaderboardRefreshBtn");
  if (refreshBtn) refreshBtn.hidden = !participantUser;
  if (!leaderboardEnabled){
    if (scopeWrap) scopeWrap.hidden = true;
    if (refreshBtn) refreshBtn.hidden = true;
    state.hidden = false;
    state.textContent = "لوحة المنافسة موقوفة من الأدمن حالياً.";
    list.hidden = true;
    return;
  }
  if (!participantUser){
    state.hidden = true;
    list.hidden = true;
    return;
  }
  if (leaderboardLoading && !leaderboardEntries){
    state.hidden = false;
    state.textContent = "جارٍ تحميل اللوحة…";
    list.hidden = true;
    return;
  }
  if (leaderboardFailed === "off"){
    state.hidden = false;
    state.textContent = "تعذّر الوصول إلى لوحة المنافسة الآن. اختيار ظهورك محفوظ، وجرّب التحديث بعد قليل.";
    list.hidden = true;
    return;
  }
  if (leaderboardFailed || !leaderboardEntries){
    state.hidden = false;
    state.textContent = "تعذّر تحميل اللوحة الآن، " +
      "جرّب «تحديث اللوحة» بعد قليل.";
    list.hidden = true;
    return;
  }
  var entries = leaderboardScope === "country" && country
    ? leaderboardEntries.filter(function(entry){
        return entry.country === country;
      })
    : leaderboardEntries;
  if (!entries.length){
    state.hidden = false;
    state.textContent = leaderboardScope === "country"
      ? "لسا ما حدا من " + country + " فعّل ظهوره في اللوحة."
      : "لسا ما حدا فعّل ظهوره في اللوحة. كن أول من يسمح " +
        "بظهوره فيتصدّرها بمجموع استغفاره.";
    list.hidden = true;
    return;
  }
  state.hidden = true;
  list.hidden = false;
  var myUid = participantUser ? participantUser.uid : "";
  var shown = entries.slice(0, 50);
  var mineShown = shown.some(function(entry){
    return entry.uid === myUid;
  });
  var entryRanks = new Map();
  var prevScore = null, prevRank = 1;
  for (var ri = 0; ri < entries.length; ri++){
    var sc = entries[ri].totalIstighfar;
    if (prevScore === null || sc !== prevScore){
      prevRank = ri + 1;
      prevScore = sc;
    }
    entryRanks.set(entries[ri].uid, prevRank);
  }
  function row(entry){
    var rank = entryRanks.get(entry.uid) || 1;
    var item = document.createElement("div");
    item.className = "leaderboard-row" +
      (entry.uid === myUid ? " is-me" : "");
    var rankEl = document.createElement("span");
    rankEl.className = "leaderboard-rank" +
      (rank <= 3 ? " r" + rank : "");
    rankEl.textContent = leaderboardNum(rank);
    var who = document.createElement("span");
    who.className = "leaderboard-who";
    var strong = document.createElement("strong");
    var name = document.createElement("span");
    name.className = "lb-name";
    name.textContent = entry.displayName;
    strong.appendChild(name);
    if (entry.uid === myUid){
      var you = document.createElement("span");
      you.className = "leaderboard-you";
      you.textContent = "أنت";
      strong.appendChild(you);
    }
    who.appendChild(strong);
    if (entry.country){
      var sub = document.createElement("small");
      sub.textContent = entry.country;
      who.appendChild(sub);
    }
    var total = document.createElement("span");
    total.className = "leaderboard-total";
    total.textContent = leaderboardNum(entry.totalIstighfar);
    var unit = document.createElement("small");
    unit.textContent = "استغفار من المسبحة";
    total.appendChild(unit);
    /* صورته إن اختارها في ملفه وسمح بظهوره، وإلا أول
       حرف من اسمه */
    var avatar = document.createElement("span");
    avatar.className = "leaderboard-avatar";
    avatar.setAttribute("aria-hidden", "true");
    if (entry.photo){
      var avatarImg = document.createElement("img");
      avatarImg.src = entry.photo;
      avatarImg.alt = "";
      avatarImg.loading = "lazy";
      avatarImg.decoding = "async";
      avatar.appendChild(avatarImg);
    } else {
      avatar.textContent = entry.displayName
        ? entry.displayName.charAt(0) : "؟";
    }
    item.appendChild(rankEl);
    item.appendChild(avatar);
    item.appendChild(who);
    item.appendChild(total);
    return item;
  }
  shown.forEach(function(entry){ list.appendChild(row(entry)); });
  if (myUid && !mineShown){
    var mine = null;
    entries.forEach(function(entry){
      if (entry.uid === myUid) mine = entry;
    });
    if (mine){
      var gap = document.createElement("div");
      gap.className = "leaderboard-gap";
      gap.setAttribute("aria-hidden", "true");
      gap.textContent = "•••";
      list.appendChild(gap);
      list.appendChild(row(mine));
    }
  }
}
accountEl("leaderboardScopeWorld").addEventListener("click", function(){
  leaderboardScope = "world";
  renderLeaderboard();
});
accountEl("leaderboardScopeCountry").addEventListener("click", function(){
  if (this.disabled) return;
  leaderboardScope = "country";
  renderLeaderboard();
});
accountEl("leaderboardRefreshBtn").addEventListener("click", function(){
  if (!leaderboardEnabled) return;
  if (participantUser && participantLeaderboardOptIn)
    syncParticipantStats(true).then(function(){ loadLeaderboard(true); });
  else loadLeaderboard(true);
});
accountEl("statsLeaderboardBtn").addEventListener("click", function(){
  if (leaderboardEnabled) pushView("leaderboard");
});
accountEl("accountLeaderboardBtn").addEventListener("click", function(){
  if (leaderboardEnabled) pushView("leaderboard");
});
accountEl("accountBoardSwitch").addEventListener("click", function(){
  if (this.disabled) return;
  setLeaderboardOptIn(participantLeaderboardOptIn !== true);
});
if (typeof viewHooks !== "undefined")
  viewHooks.leaderboard = function(){
    renderLeaderboard();
    if (!leaderboardEnabled) return;
    loadLeaderboard();
    /* داخل بحسابه ولسا ما عرفنا اختياره: المزامنة تجيبه
       وتحدّث سطره في اللوحة إن كان سامحاً */
    if (leaderboardEnabled && participantUser &&
        participantLeaderboardOptIn === null)
      syncParticipantStats(true).then(function(){ loadLeaderboard(true); });
  };

/* ---------- ملف المشارك الشخصي: التحديث والحفظ ----------
   كله اختياري: الاسم والدولة ورقم التلفون حقول يقدر
   يتركها فاضية أو يمسحها، والصورة من جوجل أو من جهازه
   أو بدون صورة. صورة جهازه تُقصّ دائرة صغيرة وتُضغط
   على جهازه وتُحفظ مضمّنة في مستنده، فلا رفع ملفات
   ولا كلفة. الرقم للأدمن وحده، والصورة والاسم والدولة
   لا تدخل لوحة المنافسة إلا بسماح الظهور */
function compressProfilePhoto(file){
  return new Promise(function(resolve, reject){
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function(){
      try {
        var width = img.naturalWidth;
        var height = img.naturalHeight;
        if (!width || !height) throw new Error("bad image");
        var side = Math.min(width, height);
        var sx = Math.round((width - side) / 2);
        var sy = Math.round((height - side) / 2);
        var dim = 256;
        var dataUrl = "";
        while (true){
          var canvas = document.createElement("canvas");
          canvas.width = dim;
          canvas.height = dim;
          var ctx = canvas.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, dim, dim);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, dim, dim);
          var quality = 0.82;
          dataUrl = canvas.toDataURL("image/jpeg", quality);
          while (dataUrl.length > 48000 && quality > 0.45){
            quality -= 0.07;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }
          if (dataUrl.length <= 48000 || dim <= 128) break;
          dim = Math.round(dim * 0.75);
        }
        URL.revokeObjectURL(url);
        if (dataUrl.length > 70000)
          reject(new Error("too large"));
        else resolve(dataUrl);
      } catch(e){
        URL.revokeObjectURL(url);
        reject(e);
      }
    };
    img.onerror = function(){
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });
}
function loadParticipantProfile(){
  if (!participantUser) return Promise.resolve(false);
  var uid = participantUser.uid;
  if (participantProfileUid === uid)
    return Promise.resolve(true);
  return ensureParticipantFirebase().then(function(){
    return participantDb.collection("participants").doc(uid).get();
  }).then(function(snap){
    if (!participantUser || participantUser.uid !== uid)
      return false;
    var data = snap.exists ? (snap.data() || {}) : {};
    participantProfile = data.profile
      ? cleanParticipantProfile(data.profile) : null;
    participantProfileUid = uid;
    if (!participantProfileDirty) resetProfileDraft();
    renderAccount();
    return true;
  }).catch(function(){ return false; });
}
function saveParticipantProfile(){
  if (!participantUser || participantProfileBusy) return;
  var nameInput = accountEl("profileNameInput");
  var countryInput = accountEl("profileCountryInput");
  var phoneInput = accountEl("profilePhoneInput");
  var phone = phoneInput
    ? phoneInput.value.replace(/\s+/g, " ").trim() : "";
  if (phone){
    var digits = phone.replace(/\D/g, "");
    if (!/^\+?[0-9\s\-()]+$/.test(phone) ||
        digits.length < 7 || digits.length > 15){
      setProfileStatus("رقم التلفون شكله غير صحيح، " +
        "اكتبه مع مفتاح الدولة مثل ‎+962…‎ أو اتركه فاضياً.",
        "err");
      if (phoneInput) phoneInput.focus();
      return;
    }
  }
  if (profileDraftPhotoSource === "custom" &&
      !profileDraftCustomPhoto){
    setProfileStatus("اختر صورة من جهازك أولاً، أو اختر " +
      "صورة جوجل أو «بدون صورة».", "err");
    return;
  }
  var profile = cleanParticipantProfile({
    name: nameInput ? nameInput.value : "",
    country: countryInput ? countryInput.value : "",
    phone: phone,
    photoSource: profileDraftPhotoSource,
    photo: profileDraftPhotoSource === "custom"
      ? profileDraftCustomPhoto
      : profileDraftPhotoSource === "google"
        ? cleanProfilePhotoSrc(participantUser.photoURL) : "",
    updatedAtMs: Date.now()
  });
  var uid = participantUser.uid;
  var displayName = profile.name ||
    String(participantUser.displayName || "").trim().slice(0, 120);
  var country = profile.country || participantSyncedCountry ||
    participantCountry();
  var photo = profile.photoSource === "none" ? "" : profile.photo;
  participantProfileBusy = true;
  renderProfile();
  setProfileStatus("جارٍ حفظ بياناتك…", "");
  ensureParticipantFirebase().then(function(){
    return participantDb.collection("participants").doc(uid)
      .set({
        profile: profile,
        displayName: displayName,
        country: country,
        phone: profile.phone,
        photo: photo
      }, {merge: true});
  }).then(function(){
    participantProfile = profile;
    participantProfileUid = uid;
    participantSyncedCountry = country;
    resetProfileDraft();
    renderAccount();
    var panel = accountEl("profilePanel");
    var toggle = accountEl("accountProfileBtn");
    if (panel) panel.hidden = true;
    if (toggle){
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "عدّل";
    }
    setProfileStatus("", "");
    var saveStatus = accountEl("profileSaveStatus");
    if (saveStatus){
      saveStatus.textContent = "انحفظت بياناتك ✓ وتقدر تعدّلها أو تمسحها بأي وقت.";
      saveStatus.hidden = false;
    }
    if (typeof showToast === "function")
      showToast("انحفظت بياناتك ✓");
    /* ظاهر في اللوحة؟ سطره يتحدّث باسمه وصورته الجديدين */
    if (leaderboardEnabled && participantLeaderboardOptIn)
      syncParticipantStats(true);
  }).catch(function(e){
    var code = (e && e.code) || "";
    setProfileStatus(code.indexOf("permission-denied") !== -1
      ? "حفظ الملف الشخصي لسا غير مفعّل من الأدمن، " +
        "جرّب بعد قليل."
      : "تعذّر حفظ بياناتك الآن، جرّب مرة أخرى.", "err");
  }).then(function(){
    participantProfileBusy = false;
    renderProfile();
  });
}
accountEl("accountProfileBtn").addEventListener("click", function(){
  var panel = accountEl("profilePanel");
  if (!panel || !participantUser) return;
  var opening = panel.hidden;
  panel.hidden = !opening;
  this.setAttribute("aria-expanded", opening ? "true" : "false");
  this.textContent = opening ? "إغلاق" : "حدّث بياناتي";
  if (opening){
    renderProfile();
    loadParticipantProfile();
  }
});
Array.prototype.forEach.call(
  document.querySelectorAll("[data-profile-photo]"),
  function(btn){
    btn.addEventListener("click", function(){
      if (this.disabled || participantProfileBusy) return;
      profileDraftPhotoSource =
        this.getAttribute("data-profile-photo");
      participantProfileDirty = true;
      renderProfile();
      /* «من اختياري» ولسا ما اختار صورة: نفتح منتقي
         الصور من جهازه مباشرة */
      if (profileDraftPhotoSource === "custom" &&
          !profileDraftCustomPhoto){
        var input = accountEl("profilePhotoInput");
        if (input) input.click();
      }
    });
  });
accountEl("profileChooseBtn").addEventListener("click", function(){
  var input = accountEl("profilePhotoInput");
  if (input) input.click();
});
accountEl("profilePhotoInput").addEventListener("change", function(event){
  var file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file) return;
  if (!/^image\//.test(file.type || "") ||
      file.size > 30 * 1024 * 1024){
    setProfileStatus("اختر صورة بصيغة JPG أو PNG.", "err");
    return;
  }
  participantProfileBusy = true;
  renderProfile();
  setProfileStatus("جارٍ تجهيز صورتك…", "");
  compressProfilePhoto(file).then(function(src){
    profileDraftCustomPhoto = src;
    profileDraftPhotoSource = "custom";
    participantProfileDirty = true;
    setProfileStatus("صورتك جاهزة، اضغط «حفظ بياناتي» " +
      "لتثبيتها.", "");
  }).catch(function(){
    setProfileStatus("تعذّرت قراءة الصورة، جرّب صورة أخرى " +
      "بصيغة JPG أو PNG.", "err");
  }).then(function(){
    participantProfileBusy = false;
    renderProfile();
  });
});
["profileNameInput", "profileCountryInput", "profilePhoneInput"]
  .forEach(function(id){
    var input = accountEl(id);
    if (input) input.addEventListener("input", function(){
      participantProfileDirty = true;
    });
  });
accountEl("profileSaveBtn").addEventListener("click",
  saveParticipantProfile);

/* الدخول بجوجل من أي مكان: حسابه بالإعدادات، شريط
   الرئيسية، أو بطاقة اللوحة المقفلة. الرسالة تظهر حيث
   ضغط: سطر الحالة بالإعدادات، ورسالة عابرة بغيرها */
function startParticipantLogin(source){
  if (participantBusy || participantUser) return;
  if (!privacyConsentGiven()){
    setAccountStatus("وافق على سياسة الخصوصية أولاً حتى " +
      "تقدر تنشئ حسابك وتدخل.", "err");
    if (source !== "settings" &&
        typeof showToast === "function")
      showToast("وافق على سياسة الخصوصية أولاً");
    renderPrivacyConsent();
    return;
  }
  participantLeaving = false;
  setAccountBusy(true);
  function tell(text, kind){
    setAccountStatus(text, kind || "");
    if (source !== "settings" &&
        typeof showToast === "function")
      showToast(text);
  }
  tell("جارٍ تجهيز الدخول بجوجل…", "");
  ensureParticipantFirebase().then(function(){
    var provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({prompt: "select_account"});
    return participantAuth.signInWithPopup(provider);
  }).then(function(){
    tell("تم الدخول، وعم نزامن إحصائياتك ونحفظها بحسابك…", "");
  }).catch(function(e){
    var code = (e && e.code) || "";
    if (code.indexOf("popup-blocked") !== -1 &&
        participantAuth){
      tell("جارٍ تحويلك لصفحة دخول جوجل…", "");
      var provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({prompt: "select_account"});
      return participantAuth.signInWithRedirect(provider)
        .catch(function(err){
          var info = showParticipantError(err);
          if (source !== "settings" &&
              typeof showToast === "function")
            showToast(info.text);
        });
    }
    if (!participantAuth)
      tell("تعذّر تحميل خدمة الدخول الآن. إحصائياتك على " +
        "جهازك، وجرّب مرة أخرى بعد قليل.", "err");
    else {
      var info = showParticipantError(e);
      if (source !== "settings" &&
          typeof showToast === "function")
        showToast(info.text);
    }
  }).then(function(){
    setAccountBusy(false);
    if (typeof currentView !== "undefined" &&
        currentView === "leaderboard")
      renderLeaderboard();
  });
}
accountEl("accountLoginBtn").addEventListener("click", function(){
  startParticipantLogin("settings");
});
accountEl("signinStripBtn").addEventListener("click", function(){
  startParticipantLogin("home");
});
accountEl("signinStripClose").addEventListener("click", function(){
  deviceState.signinPromptDismissedAt = Date.now();
  saveDeviceState();
  renderAccount();
});
accountEl("accountSyncBtn").addEventListener("click", function(){
  if (participantBusy || !participantUser) return;
  participantSuppressSync = false;
  participantSuppressedUid = "";
  setAccountBusy(true);
  syncParticipantStats(true).then(function(){
    setAccountBusy(false);
  });
});
accountEl("accountLogoutBtn").addEventListener("click", function(){
  if (participantBusy || !participantUser || !participantAuth) return;
  participantLeaving = true;
  setAccountBusy(true);
  if (participantSyncTimer) clearTimeout(participantSyncTimer);
  participantSyncTimer = null;
  var syncing = syncParticipantStats(true);
  var waited = new Promise(function(resolve){
    setTimeout(resolve, 6000);
  });
  Promise.race([syncing, waited]).then(function(){
    participantSuppressSync = true;
    participantSuppressedUid = participantUser
      ? participantUser.uid : "";
    return participantAuth.signOut();
  }).then(function(){
    setAccountStatus("سجّلت الخروج، وتوقفت المزامنة. " +
      "بيانات حسابك محفوظة له وحده.", "");
  }).catch(function(e){
    showParticipantError(e);
  }).then(function(){ setAccountBusy(false); });
});
accountEl("accountDeleteBtn").addEventListener("click", function(){
  if (participantBusy || !participantUser || !participantAuth ||
      !participantDb) return;
  var btn = accountEl("accountDeleteBtn");
  if (!btn.classList.contains("armed")){
    btn.classList.add("armed");
    btn.textContent = "اضغط مرة أخرى للحذف";
    setAccountStatus("هذا يمسح بيانات المزامنة والحفظ السحابي " +
      "ونسخة هذا الحساب على جهازك، ولا يمسّ بيانات الزائر " +
      "ولا أي حساب آخر.",
      "err");
    if (participantDeleteArmTimer)
      clearTimeout(participantDeleteArmTimer);
    participantDeleteArmTimer = setTimeout(function(){
      btn.classList.remove("armed");
      btn.textContent = "حذف بياناتي";
    }, 4500);
    return;
  }
  if (participantDeleteArmTimer)
    clearTimeout(participantDeleteArmTimer);
  btn.classList.remove("armed");
  btn.textContent = "حذف بياناتي";
  participantLeaving = true;
  setAccountBusy(true);
  if (participantSyncTimer) clearTimeout(participantSyncTimer);
  participantSyncTimer = null;
  participantSuppressSync = true;
  participantSuppressedUid = participantUser.uid;
  accountOwnerDiscardUid = participantUser.uid;
  /* سطره في لوحة المنافسة يُمسح مع بياناته، قبل الخروج */
  deleteLeaderboardEntry(participantUser.uid)
    .then(function(){
      return participantDb.collection("participants")
        .doc(participantUser.uid).delete();
    })
    .then(function(){ return participantAuth.signOut(); })
    .then(function(){
      participantLastSyncedKey = "";
      delete deviceState.cloudSettings;
      delete deviceState.cloudRestoreNotice;
      saveDeviceState();
      setAccountStatus("انحذفت بيانات هذا الحساب، وسجّلت الخروج.",
        "ok");
    })
    .catch(function(e){
      participantSuppressSync = false;
      participantSuppressedUid = "";
      accountOwnerDiscardUid = "";
      showParticipantError(e);
    })
    .then(function(){ setAccountBusy(false); });
});
document.addEventListener("visibilitychange", function(){
  if (document.hidden && participantAutoSyncOn()){
    if (participantSyncTimer) clearTimeout(participantSyncTimer);
    participantSyncTimer = null;
    syncParticipantStats(false);
  }
});
window.addEventListener("pagehide", function(){
  if (participantAutoSyncOn()){
    if (participantSyncTimer) clearTimeout(participantSyncTimer);
    participantSyncTimer = null;
    syncParticipantStats(false);
  }
});
setInterval(scheduleParticipantSync, 60000);
accountEl("accountAutoSyncSwitch")
  .addEventListener("click", function(){
    deviceState.participantAutoSync = !participantAutoSyncOn();
    saveDeviceState();
    if (!participantAutoSyncOn() && participantSyncTimer){
      clearTimeout(participantSyncTimer);
      participantSyncTimer = null;
    }
    renderAccount();
    if (participantAutoSyncOn()) scheduleParticipantSync();
  });
renderAccount();
/* بعد استرجاع من الحساب وإعادة الفتح: رسالة تؤكد ما
   رجع، ورجوع لصفحته التي كان عليها قبل الاسترجاع */
(function(){
  var notice = deviceState.cloudRestoreNotice;
  if (!participantIsPlainObject(notice) ||
      Date.now() - (Math.floor(Number(notice.at)) || 0) >
        3 * 60 * 1000)
    return;
  delete deviceState.cloudRestoreNotice;
  saveDeviceState();
  setTimeout(function(){
    if (typeof showToast === "function" && notice.text)
      showToast(String(notice.text).slice(0, 120));
    if (["settings", "stats", "leaderboard", "tasbih",
        "istighfar"].indexOf(notice.view) !== -1 &&
        typeof pushView === "function")
      pushView(notice.view);
  }, 450);
})();
setTimeout(function(){
  ensureParticipantFirebase().catch(function(){
    /* خدمة الدخول لم تُحمَّل: يُعامل كغير داخل حتى لا
       تبقى الدعوة واللوحة معلّقتين، وزر الدخول يعيد
       المحاولة عند ضغطه */
    participantAuthKnown = true;
    renderAccount();
    if (typeof currentView !== "undefined" &&
        currentView === "leaderboard")
      renderLeaderboard();
    setAccountStatus("تعذّر تحميل خدمة الدخول الآن. " +
      "إحصائياتك على جهازك، وجرّب الدخول مرة أخرى بعد قليل.",
      "err");
  });
}, 900);
/* ---------- الشيخ عون: مقالاته، ورسائل المشاركين للأدمن
   (2026-12-29) ----------
   المقالات في مستند محتوى الموقع site/content بحقل
   sheikhArticles: قائمة {id, title, body, at, images}
   الأحدث أولاً، قراءتها عامة وكتابتها لحساب الأدمن وحده
   بقواعد القاعدة. النشر والتعديل والحذف من لوحة التحكم
   وحدها (احمد: «خليها باللوحة ويكون عندي صلاحية لنشر
   صور داخل المقال»)، فالموقع للقراءة فقط حتى وهو داخل
   بحساب الأدمن. الصورة داخل المقال بسطر
   ![وصف الصورة](رابطها) في موضعها بين الفقرات — رابط
   https أو صورة مضمّنة data:image/…;base64,… مضغوطة من
   اللوحة — أو قائمة images [{url, caption}] بجانب النص
   فتظهر أعلى المقال، وأول صورة غلافٌ على بطاقته.
   الرسائل: كل مشارك داخل بحسابه يكتب رسائله في مستنده
   participants/{uid} بحقل messages: قائمة
   {id, text, at, images}، فتصل الأدمن وحده (يقرأ كل
   المشاركين بقواعد القاعدة) ولا يراها مشارك آخر، و«حذف
   بياناتي» يمسحها مع بياناته. علامات قراءة الأدمن في
   مستنده هو adminReadMessageIds.
   الصور (2026-12-29، احمد: «اضف خاصية ارسال صور»): رفع
   الملفات على Firebase بده خطة مدفوعة، فالصورة تُضغط على
   جهاز المرسل (أطول ضلع 1600، JPEG) وتُحفظ مضمّنة
   data:image داخل الرسالة نفسها بلا أي كلفة. حتى ثلاث
   صور في الرسالة، ومجموع صور الرسائل كلها بسقف يحفظ
   مستند المشارك تحت حدّ القاعدة (1 ميغا مع إحصائياته
   وحفظه السحابي): عند تجاوزه تُحذف صور أقدم الرسائل
   وحدها ويبقى نصها مع علامة droppedImages. روابط صور
   خارجية لا تُقبل أبداً حتى لا يصل رابط غريب للأدمن */
/* لا وضع إداري داخل الموقع إطلاقاً (احمد 2026-12-29):
   كل شغل الأدمن بلوحة التحكم وحدها، وهنا حتى حساب
   الأدمن نفسه مشارك عادي بقسم «رسائلي» مثل الجميع */
var currentArticleId = "";
var messagesBusy = false;
var myMessages = null;
var myOwnMessages = [];
var myReplies = [];
var messagesLoadedForUid = "";
var lastMessageSentAt = 0;
var pendingMessageImages = [];
var messageImagesBusy = false;
var messageImageViewerReturnFocus = null;
var MESSAGE_IMAGE_MAX = 3;
var MESSAGE_IMAGE_CHARS = 210000;
var MESSAGE_IMAGES_TOTAL_CHARS = 660000;

/* صورة مقال مقبولة: رابط https (أو http) أو صورة مضمّنة
   data:image بعد ضغطها في اللوحة، وغير ذلك يُتجاهل فلا
   يصل أي رابط غريب إلى صفحة المشاركين */
function articleImageSrc(raw){
  var src = String(raw || "").trim();
  if (/^https?:\/\/[^\s"'<>]{1,2048}$/i.test(src)) return src;
  var compact = src.replace(/\s+/g, "");
  if (compact.length <= 1500000 &&
      /^data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/i
        .test(compact))
    return compact;
  return "";
}
function sanitizeArticleImages(raw){
  var out = [];
  (Array.isArray(raw) ? raw : []).forEach(function(item){
    if (out.length >= 12) return;
    var url = typeof item === "string" ? item
      : item && (item.url || item.src || item.image);
    var src = articleImageSrc(url);
    if (!src) return;
    out.push({src: src,
      caption: item && typeof item === "object"
        ? String(item.caption || item.alt || "").trim()
            .slice(0, 200)
        : ""});
  });
  return out;
}
function articleInlineImages(body){
  var out = [];
  var pattern = /!\[([^\]]*)\]\(([^)\s]+)\)/g;
  var match;
  while ((match = pattern.exec(String(body || ""))) !== null){
    var src = articleImageSrc(match[2]);
    if (src) out.push({src: src,
      caption: String(match[1] || "").trim().slice(0, 200)});
  }
  return out;
}
function articleFirstImage(article){
  if (article.images && article.images.length)
    return article.images[0];
  var inline = articleInlineImages(article.body);
  return inline.length ? inline[0] : null;
}
function articleExcerptText(body){
  return String(body || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\s+/g, " ").trim();
}
function sanitizeSheikhArticles(raw){
  var out = [];
  (Array.isArray(raw) ? raw : []).forEach(function(item){
    if (!item || typeof item !== "object") return;
    var title = String(item.title || "").trim().slice(0, 160);
    /* النص أطول من قبل لأن الصورة المضمّنة داخله تأخذ
       حروفاً كثيرة، ومستند المحتوى نفسه حدّه عند القاعدة */
    var body = String(item.body || "").trim().slice(0, 200000);
    var images = sanitizeArticleImages(item.images);
    if (!title || (!body && !images.length)) return;
    out.push({
      id: String(item.id || "").slice(0, 80) ||
        ("a" + out.length + "-" + title.length),
      title: title, body: body, images: images,
      at: item.at === undefined || item.at === null
        ? "" : item.at
    });
  });
  return out.slice(0, 50);
}
/* صورة رسالة مقبولة: مضمّنة data:image فقط بعد ضغطها على
   جهاز المرسل، لا رابط خارجي أبداً */
function sanitizeMessageImages(raw){
  var out = [];
  (Array.isArray(raw) ? raw : []).forEach(function(item){
    if (out.length >= MESSAGE_IMAGE_MAX) return;
    var src = String(item || "").replace(/\s+/g, "");
    if (src.length <= 300000 &&
        /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i
          .test(src))
      out.push(src);
  });
  return out;
}
function sanitizeParticipantMessages(raw){
  var out = [];
  (Array.isArray(raw) ? raw : []).forEach(function(item){
    if (!item || typeof item !== "object") return;
    var text = String(item.text || "").trim().slice(0, 1000);
    var images = sanitizeMessageImages(item.images);
    var dropped = Math.floor(Number(item.droppedImages)) || 0;
    dropped = Math.max(0, Math.min(30, dropped));
    if (!text && !images.length && !dropped) return;
    var entry = {
      id: String(item.id || "").slice(0, 80) ||
        ("m" + out.length + "-" + text.length),
      text: text,
      at: item.at === undefined || item.at === null
        ? "" : item.at
    };
    if (images.length) entry.images = images;
    if (dropped) entry.droppedImages = dropped;
    out.push(entry);
  });
  return out.slice(-30);
}
/* سقف مجموع الصور: الأقدم تُحذف صورتها أولاً ويبقى نصها،
   حتى لا يتجاوز مستند المشارك حدّ القاعدة فتتعطل رسائله
   ومزامنته معاً. الرسائل هنا من الأقدم إلى الأحدث */
function pruneMessageImages(messages){
  var total = 0;
  messages.forEach(function(message){
    (message.images || []).forEach(function(src){
      total += src.length;
    });
  });
  for (var i = 0;
       i < messages.length && total > MESSAGE_IMAGES_TOTAL_CHARS;
       i++){
    var message = messages[i];
    while (message.images && message.images.length &&
           total > MESSAGE_IMAGES_TOTAL_CHARS){
      total -= message.images[0].length;
      message.images.shift();
      message.droppedImages = (message.droppedImages || 0) + 1;
    }
    if (message.images && !message.images.length)
      delete message.images;
  }
  return messages;
}
function sheikhDateText(at){
  var date = null;
  if (typeof at === "number" && isFinite(at) && at > 0)
    date = new Date(at);
  else if (typeof at === "string" && at.trim()){
    var num = Number(at);
    date = isFinite(num) && num > 100000000000
      ? new Date(num) : new Date(at);
  }
  if (!date || isNaN(date.getTime())) return "";
  try {
    return date.toLocaleDateString("ar-EG-u-nu-latn", {
      day: "numeric", month: "long", year: "numeric"});
  } catch(e){ return ""; }
}
function sheikhDateTimeText(at){
  var date = null;
  if (typeof at === "number" && isFinite(at) && at > 0)
    date = new Date(at);
  else if (typeof at === "string" && at.trim()){
    var num = Number(at);
    date = isFinite(num) && num > 100000000000
      ? new Date(num) : new Date(at);
  }
  if (!date || isNaN(date.getTime())) return "";
  try {
    return date.toLocaleDateString("ar-EG-u-nu-latn", {
        day: "numeric", month: "long", year: "numeric"}) +
      "، " + date.toLocaleTimeString("ar-EG-u-nu-latn", {
        hour: "numeric", minute: "2-digit"});
  } catch(e){ return ""; }
}
function setFormStatus(id, text, kind){
  var el = accountEl(id);
  if (!el) return;
  el.textContent = text || "";
  el.className = "form-status" + (kind ? " " + kind : "");
}

/* صفحة الشيخ عون: كلمته إن وصلت ومقالاته للقراءة فقط،
   والنشر من لوحة التحكم وحدها */
function renderSheikhPage(){
  var wordBox = accountEl("sheikhWordBox");
  var wordFull = accountEl("sheikhWordFull");
  var empty = accountEl("articlesEmpty");
  var list = accountEl("articlesList");
  if (!wordBox || !empty || !list) return;
  var word = typeof sheikhWordData !== "undefined"
    ? sheikhWordData : "";
  wordBox.hidden = !word;
  if (word && wordFull) wordFull.textContent = word;
  var articles = typeof sheikhArticlesData !== "undefined"
    ? sheikhArticlesData : null;
  list.textContent = "";
  if (!articles){
    empty.hidden = false;
    empty.textContent = typeof sheikhArticlesFailed !== "undefined" &&
        sheikhArticlesFailed
      ? "تعذّر تحميل المقالات الآن، اضغط «تحديث» بعد قليل."
      : "جارٍ تحميل المقالات…";
    list.hidden = true;
    return;
  }
  if (!articles.length){
    empty.hidden = false;
    empty.textContent =
      "أهلاً بكم يا محبّي شيخنا عون القدومي. قريباً بإذن الله " +
      "تُنشر هنا مقالاته وكلماته المباركة، فنسأل الله أن " +
      "ينفعنا وإيّاكم بعلمه، وأن يحفظه ويبارك فيه.";
    list.hidden = true;
    return;
  }
  empty.hidden = true;
  list.hidden = false;
  articles.forEach(function(article){
    var card = document.createElement("button");
    card.type = "button";
    card.className = "article-card";
    card.setAttribute("aria-label",
      "مقال: " + article.title + " — اضغط للقراءة");
    var cover = articleFirstImage(article);
    if (cover){
      var coverWrap = document.createElement("span");
      coverWrap.className = "article-cover";
      var coverImg = document.createElement("img");
      coverImg.src = cover.src;
      coverImg.alt = "";
      coverImg.loading = "lazy";
      coverImg.decoding = "async";
      coverImg.referrerPolicy = "no-referrer";
      coverImg.addEventListener("error", function(){
        coverWrap.remove();
      });
      coverWrap.appendChild(coverImg);
      card.appendChild(coverWrap);
    }
    var title = document.createElement("strong");
    title.textContent = article.title;
    card.appendChild(title);
    var dateText = sheikhDateText(article.at);
    if (dateText){
      var date = document.createElement("small");
      date.textContent = dateText;
      card.appendChild(date);
    }
    var excerptText = articleExcerptText(article.body);
    if (excerptText){
      var excerpt = document.createElement("span");
      excerpt.className = "article-excerpt";
      excerpt.textContent = excerptText;
      card.appendChild(excerpt);
    }
    card.addEventListener("click", function(){
      openSheikhArticle(article.id);
    });
    list.appendChild(card);
  });
}
function findSheikhArticle(id){
  var articles = typeof sheikhArticlesData !== "undefined" &&
    sheikhArticlesData ? sheikhArticlesData : [];
  for (var i = 0; i < articles.length; i++)
    if (articles[i].id === id) return articles[i];
  return null;
}
function openSheikhArticle(id){
  currentArticleId = id;
  pushView("article");
}
function appendArticleFigure(container, image){
  var figure = document.createElement("figure");
  figure.className = "article-figure";
  var img = document.createElement("img");
  img.src = image.src;
  img.alt = image.caption || "";
  img.loading = "lazy";
  img.decoding = "async";
  img.referrerPolicy = "no-referrer";
  img.addEventListener("error", function(){ figure.remove(); });
  figure.appendChild(img);
  if (image.caption){
    var caption = document.createElement("figcaption");
    caption.textContent = image.caption;
    figure.appendChild(caption);
  }
  container.appendChild(figure);
}
/* نص المقال فقراتٍ، وسطر الصورة ![وصف](رابط) صورةً في
   موضعه بينها؛ سطر صورة برابط غير مقبول يبقى نصاً كما هو */
function appendArticleBody(container, text){
  function addText(chunk){
    chunk.split(/\n\s*\n/).forEach(function(part){
      var trimmed = part.trim();
      if (!trimmed) return;
      var para = document.createElement("p");
      para.textContent = trimmed;
      container.appendChild(para);
    });
  }
  var pattern = /!\[([^\]]*)\]\(([^)\s]+)\)/g;
  var last = 0;
  var match;
  while ((match = pattern.exec(text)) !== null){
    var src = articleImageSrc(match[2]);
    if (!src) continue;
    addText(text.slice(last, match.index));
    appendArticleFigure(container, {src: src,
      caption: String(match[1] || "").trim().slice(0, 200)});
    last = match.index + match[0].length;
  }
  addText(text.slice(last));
}
function renderArticleReader(){
  var article = findSheikhArticle(currentArticleId);
  var title = accountEl("articleReaderTitle");
  var date = accountEl("articleReaderDate");
  var body = accountEl("articleReaderBody");
  if (!title || !body) return;
  body.textContent = "";
  if (!article){
    title.textContent = "المقال غير موجود";
    if (date) date.textContent = "";
    var p = document.createElement("p");
    p.textContent = "يمكن انحذف المقال أو لسا عم يتحمّل. " +
      "ارجع لقائمة المقالات وحدّثها.";
    body.appendChild(p);
    return;
  }
  title.textContent = article.title;
  if (date) date.textContent = sheikhDateText(article.at);
  (article.images || []).forEach(function(image){
    appendArticleFigure(body, image);
  });
  appendArticleBody(body, article.body);
}
/* الرسائل: محادثة المشارك وحده مع الأدمن — رسائله وردود
   الأدمن مرتبة زمنياً بقسم «رسائلي». لا شيء إدارياً هنا */
function mergeMyConversation(){
  return myOwnMessages.map(function(m){
      return {id: m.id, text: m.text, at: m.at,
        images: m.images || [],
        droppedImages: m.droppedImages || 0, fromAdmin: false};
    }).concat(myReplies.map(function(m){
      return {id: m.id, text: m.text, at: m.at,
        images: [], droppedImages: 0, fromAdmin: true,
        from: m.from === "supervisor" ? "supervisor" : "admin",
        senderName: m.senderName || "",
        broadcast: !!m.broadcast, welcome: !!m.welcome};
    })).sort(function(a, b){
      return (Number(a.at) || 0) - (Number(b.at) || 0);
    });
}
function seenReplyAt(){
  if (!participantUser) return 0;
  try {
    return Number(window.localStorage.getItem(
      "istighfar-reply-seen-at-" + participantUser.uid)) || 0;
  } catch(e){ return 0; }
}
function renderMessagesPage(){
  var gate = accountEl("messagesGate");
  var form = accountEl("messageFormBox");
  var head = accountEl("messagesListHead");
  var listTitle = accountEl("messagesListTitle");
  var empty = accountEl("messagesEmpty");
  var list = accountEl("messagesList");
  var markAll = accountEl("messagesMarkAllBtn");
  var title = accountEl("messagesTitle");
  var sub = accountEl("messagesSub");
  if (!gate || !form || !empty || !list) return;
  if (title) title.textContent = "رسائلي";
  if (sub) sub.textContent =
    "محادثتك مع الأدمن، ورسائلك تصله وحده";
  if (listTitle) listTitle.textContent = "المحادثة";
  if (markAll) markAll.hidden = true;
  if (!participantUser){
    gate.hidden = false;
    form.hidden = true;
    if (head) head.hidden = true;
    empty.hidden = true;
    list.hidden = true;
    var loginBtn = accountEl("messagesLoginBtn");
    if (loginBtn)
      loginBtn.disabled = participantBusy ||
        !renderPrivacyConsent();
    if (!participantAuthKnown){
      gate.hidden = true;
      empty.hidden = false;
      empty.textContent = "جارٍ التحقق من حسابك…";
    }
    return;
  }
  gate.hidden = true;
  form.hidden = false;
  if (head) head.hidden = false;
  var items = myMessages;
  list.textContent = "";
  if (!items){
    empty.hidden = false;
    empty.textContent = "جارٍ تحميل محادثتك…";
    list.hidden = true;
    return;
  }
  if (!items.length){
    empty.hidden = false;
    empty.textContent =
      "لسا ما أرسلت رسائل للأدمن. اكتب أول رسالة أو أرفق صورة فوق.";
    list.hidden = true;
    return;
  }
  empty.hidden = true;
  list.hidden = false;
  var seenAt = seenReplyAt();
  var newestReplyAt = seenAt;
  items.forEach(function(item){
    var isNewReply = item.fromAdmin &&
      (Number(item.at) || 0) > seenAt;
    if (item.fromAdmin)
      newestReplyAt = Math.max(newestReplyAt,
        Number(item.at) || 0);
    var card = document.createElement("div");
    card.className = "message-card" +
      (isNewReply ? " is-unread" : "");
    var headRow = document.createElement("div");
    headRow.className = "message-head";
    var who = document.createElement("strong");
    who.textContent = item.fromAdmin
      ? (item.from === "supervisor"
        ? "المشرف" + (item.senderName
          ? " (" + item.senderName + ")" : "")
        : "الأدمن")
      : "أنت";
    headRow.appendChild(who);
    if (isNewReply){
      var chip = document.createElement("span");
      chip.className = "message-new-chip";
      chip.textContent = "رد جديد";
      headRow.appendChild(chip);
    }
    if (item.broadcast || item.welcome){
      var kindChip = document.createElement("span");
      kindChip.className = "message-new-chip";
      kindChip.textContent = item.welcome ? "ترحيب" : "رسالة جماعية";
      headRow.appendChild(kindChip);
    }
    var meta = document.createElement("small");
    meta.textContent = sheikhDateTimeText(item.at);
    if (meta.textContent) headRow.appendChild(meta);
    card.appendChild(headRow);
    if (item.text){
      var text = document.createElement("p");
      text.className = "message-text";
      text.textContent = item.text;
      card.appendChild(text);
    }
    if (item.images && item.images.length){
      var imagesWrap = document.createElement("div");
      imagesWrap.className = "message-images" +
        (item.images.length > 1 ? " multi" : "");
      item.images.forEach(function(src, index){
        var imageBtn = document.createElement("button");
        imageBtn.type = "button";
        imageBtn.className = "message-image-btn";
        imageBtn.setAttribute("aria-label",
          "تكبير الصورة المرفقة " + (index + 1) +
          " من " + item.images.length);
        var image = document.createElement("img");
        image.className = "message-image"; image.src = src;
        image.alt = "صورة مرفقة بالرسالة"; image.loading = "lazy";
        image.decoding = "async";
        imageBtn.appendChild(image);
        imageBtn.addEventListener("click", function(){
          openMessageImageViewer(src);
        });
        imagesWrap.appendChild(imageBtn);
      });
      card.appendChild(imagesWrap);
    }
    if (item.droppedImages){
      var droppedNote = document.createElement("p");
      droppedNote.className = "message-image-note";
      droppedNote.textContent = item.droppedImages > 1
        ? "حُذفت صور هذه الرسالة القديمة لتوفير مساحة لصور أحدث."
        : "حُذفت صورة هذه الرسالة القديمة لتوفير مساحة لصور أحدث.";
      card.appendChild(droppedNote);
    }
    list.appendChild(card);
  });
  if (newestReplyAt > seenAt){
    try {
      window.localStorage.setItem(
        "istighfar-reply-seen-at-" + participantUser.uid,
        String(newestReplyAt));
    } catch(e){}
  }
}
function messagesErrorText(e){
  var code = (e && e.code) || "";
  if (code.indexOf("permission-denied") !== -1)
    return "الرسائل لسا غير مفعّلة من الأدمن، جرّب بعد قليل.";
  if (code.indexOf("invalid-argument") !== -1)
    return "الصورة كبيرة على الإرسال، جرّب صورة أصغر " +
      "أو أرسلها وحدها.";
  if (code.indexOf("unavailable") !== -1 ||
      code.indexOf("network") !== -1)
    return "تعذّر الاتصال الآن، جرّب مرة أخرى بعد قليل.";
  return "تعذّر إكمال العملية الآن، جرّب مرة أخرى.";
}
function loadMessages(force){
  if (!participantUser){
    renderMessagesPage();
    return;
  }
  var uid = participantUser.uid;
  if (!force && messagesLoadedForUid === uid && myMessages){
    renderMessagesPage();
    return;
  }
  renderMessagesPage();
  ensureParticipantFirebase().then(function(){
    return Promise.all([
      participantDb.collection("participants").doc(uid).get(),
      participantDb.collection("replies").doc(uid).get()
        .catch(function(){ return null; }),
      participantDb.collection("site").doc("content").get()
        .catch(function(){ return null; })
    ]);
  }).then(function(results){
    var data = results[0].exists
      ? (results[0].data() || {}) : {};
    myOwnMessages = sanitizeParticipantMessages(data.messages);
    var replyData = results[1] && results[1].exists
      ? (results[1].data() || {}) : {};
    myReplies = (Array.isArray(replyData.items)
      ? replyData.items : [])
      .filter(function(item){
        return item && typeof item.text === "string" &&
          item.text.trim();
      }).map(function(item){
        return {id: String(item.id || "").slice(0, 80),
          text: item.text.trim().slice(0, 2000),
          at: item.at || "",
          from: item.from === "supervisor" ? "supervisor" : "admin",
          senderName: typeof item.senderName === "string"
            ? item.senderName.slice(0, 80) : "",
          broadcast: !!item.broadcast};
      }).slice(-100);
    /* رسالة الترحيب: مرة واحدة للمشارك الجديد وحده. النص
       والتفعيل من لوحة التحكم، والعلامة على مستنده حتى لا
       تتكرر على أي جهاز، وبلا كتابة في replies */
    var contentData = results[2] && results[2].exists
      ? (results[2].data() || {}) : {};
    var welcomeText = typeof contentData.welcomeText === "string" &&
        contentData.welcomeText.trim()
      ? contentData.welcomeText.trim().slice(0, 2000)
      : DEFAULT_WELCOME_TEXT;
    var welcomeOn = contentData.welcomeOn !== false;
    var welcomeSinceMs = Date.parse(
      typeof contentData.welcomeSince === "string" &&
        contentData.welcomeSince
        ? contentData.welcomeSince : DEFAULT_WELCOME_SINCE);
    var createdMs = data.createdAt &&
        typeof data.createdAt.toMillis === "function"
      ? data.createdAt.toMillis()
      : (Date.parse(data.createdAt) || 0);
    var welcomeLocalKey = "istighfar-welcome-seen-" + uid;
    var welcomeSeenLocal = false;
    try {
      welcomeSeenLocal =
        window.localStorage.getItem(welcomeLocalKey) === "1";
    } catch(e){}
    if (welcomeOn && welcomeText && !data.welcomeSeen &&
        !welcomeSeenLocal && createdMs &&
        !isNaN(welcomeSinceMs) && createdMs >= welcomeSinceMs){
      myReplies = [{
        id: "welcome", text: welcomeText, at: createdMs,
        from: "admin", senderName: "الأدمن", welcome: true
      }].concat(myReplies);
      try {
        window.localStorage.setItem(welcomeLocalKey, "1");
      } catch(e){}
      participantDb.collection("participants").doc(uid).set(
        { welcomeSeen: true, welcomeSeenAt: Date.now() },
        { merge: true }).catch(function(){});
    }
    myMessages = mergeMyConversation();
  }).then(function(){
    if (participantUser && participantUser.uid === uid){
      messagesLoadedForUid = uid;
      renderMessagesPage();
    }
  }).catch(function(e){
    if (participantUser && participantUser.uid === uid){
      myMessages = [];
      renderMessagesPage();
      var empty = accountEl("messagesEmpty");
      if (empty){
        empty.hidden = false;
        empty.textContent = messagesErrorText(e);
      }
    }
  });
}
/* ضغط الصورة على جهاز المرسل: أطول ضلع 1600 وJPEG بجودة
   تنزل حتى تدخل سقف الحروف، ثم تصغير الأبعاد إن لزم.
   لقطة الشاشة تبقى مقروءة وهي أصغر بكثير من السقف */
function compressMessageImage(file){
  return new Promise(function(resolve, reject){
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function(){
      try {
        var width = img.naturalWidth;
        var height = img.naturalHeight;
        if (!width || !height) throw new Error("bad image");
        var maxDim = 1600;
        var dataUrl = "";
        while (true){
          var scale = Math.min(1, maxDim / Math.max(width, height));
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(width * scale));
          canvas.height = Math.max(1, Math.round(height * scale));
          var ctx = canvas.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          var quality = 0.8;
          dataUrl = canvas.toDataURL("image/jpeg", quality);
          while (dataUrl.length > MESSAGE_IMAGE_CHARS &&
                 quality > 0.45){
            quality -= 0.07;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }
          if (dataUrl.length <= MESSAGE_IMAGE_CHARS ||
              maxDim <= 640) break;
          maxDim = Math.round(maxDim * 0.78);
        }
        URL.revokeObjectURL(url);
        if (dataUrl.length > 300000)
          reject(new Error("too large"));
        else resolve(dataUrl);
      } catch(e){
        URL.revokeObjectURL(url);
        reject(e);
      }
    };
    img.onerror = function(){
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });
}
function renderPendingMessageImages(){
  var wrap = accountEl("messageAttachPreview");
  var btn = accountEl("messageAttachBtn");
  if (btn)
    btn.disabled = messageImagesBusy || messagesBusy ||
      pendingMessageImages.length >= MESSAGE_IMAGE_MAX;
  if (!wrap) return;
  wrap.textContent = "";
  pendingMessageImages.forEach(function(src, index){
    var thumb = document.createElement("span");
    thumb.className = "message-attach-thumb";
    var img = document.createElement("img");
    img.src = src;
    img.alt = "صورة مرفقة جاهزة للإرسال";
    thumb.appendChild(img);
    var remove = document.createElement("button");
    remove.type = "button";
    remove.className = "message-attach-remove";
    remove.disabled = messagesBusy;
    remove.setAttribute("aria-label",
      "إزالة الصورة المرفقة " + (index + 1));
    remove.innerHTML = '<svg viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2.6" ' +
      'stroke-linecap="round" aria-hidden="true">' +
      '<path d="M6 6l12 12M18 6L6 18"/></svg>';
    remove.addEventListener("click", function(){
      pendingMessageImages.splice(index, 1);
      renderPendingMessageImages();
    });
    thumb.appendChild(remove);
    wrap.appendChild(thumb);
  });
}
function addMessageImageFiles(files){
  if (messagesBusy || messageImagesBusy) return;
  var list = Array.prototype.slice.call(files || [])
    .filter(function(file){
      return file && /^image\//.test(file.type || "");
    });
  if (!list.length) return;
  var room = MESSAGE_IMAGE_MAX - pendingMessageImages.length;
  if (room <= 0){
    setFormStatus("messageStatus",
      "أقصى حد 3 صور في الرسالة الواحدة.", "err");
    return;
  }
  var extra = list.length > room;
  list = list.slice(0, room);
  messageImagesBusy = true;
  renderPendingMessageImages();
  setFormStatus("messageStatus", "جارٍ تجهيز الصورة…", "");
  var failed = 0;
  var chain = Promise.resolve();
  list.forEach(function(file){
    chain = chain.then(function(){
      if (file.size > 30 * 1024 * 1024){
        failed++;
        return null;
      }
      return compressMessageImage(file).then(function(src){
        pendingMessageImages.push(src);
        renderPendingMessageImages();
      }).catch(function(){ failed++; });
    });
  });
  chain.then(function(){
    messageImagesBusy = false;
    renderPendingMessageImages();
    if (failed)
      setFormStatus("messageStatus",
        "تعذّرت قراءة صورة، جرّب صورة أخرى بصيغة JPG أو PNG.",
        "err");
    else if (extra)
      setFormStatus("messageStatus",
        "أرفقنا أول 3 صور، وهو أقصى حد في الرسالة الواحدة.", "");
    else setFormStatus("messageStatus", "", "");
  });
}
function openMessageImageViewer(src){
  var viewer = accountEl("messageImageViewer");
  if (!viewer) return;
  var img = accountEl("messageImageViewerImg");
  var download = accountEl("messageImageViewerDownload");
  var body = accountEl("messageImageViewerBody");
  if (img) img.src = src;
  if (download) download.href = src;
  if (body){
    body.classList.remove("zoomed");
    body.scrollTop = 0;
    body.scrollLeft = 0;
  }
  messageImageViewerReturnFocus = document.activeElement;
  viewer.hidden = false;
  document.body.style.overflow = "hidden";
  var close = accountEl("messageImageViewerClose");
  if (close) close.focus();
}
function closeMessageImageViewer(){
  var viewer = accountEl("messageImageViewer");
  if (!viewer || viewer.hidden) return;
  viewer.hidden = true;
  document.body.style.overflow = "";
  var img = accountEl("messageImageViewerImg");
  if (img) img.removeAttribute("src");
  if (messageImageViewerReturnFocus &&
      messageImageViewerReturnFocus.focus)
    messageImageViewerReturnFocus.focus();
  messageImageViewerReturnFocus = null;
}
function sendParticipantMessage(){
  if (messagesBusy || !participantUser) return;
  var input = accountEl("messageInput");
  var text = input ? input.value.trim() : "";
  if (messageImagesBusy){
    setFormStatus("messageStatus",
      "انتظر تجهيز الصورة لحظة ثم أرسل.", "err");
    return;
  }
  if (!text && !pendingMessageImages.length){
    setFormStatus("messageStatus",
      "اكتب رسالتك أو أرفق صورة قبل الإرسال.", "err");
    return;
  }
  if (Date.now() - lastMessageSentAt < 15000){
    setFormStatus("messageStatus",
      "رسالتك السابقة وصلت، انتظر لحظات قبل رسالة جديدة.",
      "err");
    return;
  }
  messagesBusy = true;
  var sendBtn = accountEl("messageSendBtn");
  if (sendBtn) sendBtn.disabled = true;
  renderPendingMessageImages();
  var sentImages = pendingMessageImages.slice();
  setFormStatus("messageStatus", sentImages.length
    ? "جارٍ إرسال رسالتك وصورك…" : "جارٍ إرسال رسالتك…", "");
  var uid = participantUser.uid;
  var message = {
    id: "m" + Date.now().toString(36) +
      Math.random().toString(36).slice(2, 7),
    text: text.slice(0, 1000), at: Date.now()
  };
  if (sentImages.length) message.images = sentImages;
  ensureParticipantFirebase().then(function(){
    var ref = participantDb.collection("participants").doc(uid);
    return ref.get().then(function(snap){
      var data = snap.exists ? (snap.data() || {}) : {};
      var next = pruneMessageImages(
        sanitizeParticipantMessages(data.messages)
          .concat([message]).slice(-30));
      return ref.set({
        messages: next,
        displayName: participantProfileName().slice(0, 120),
        email: String(participantUser.email || "").trim(),
        lastMessageAt: message.at
      }, {merge: true}).then(function(){ return next; });
    });
  }).then(function(next){
    lastMessageSentAt = Date.now();
    myOwnMessages = next;
    myMessages = mergeMyConversation();
    messagesLoadedForUid = uid;
    if (input) input.value = "";
    pendingMessageImages = [];
    syncMessageCount();
    renderMessagesPage();
    var arrived = sentImages.length
      ? "وصلت رسالتك وصورك للأدمن ✓ بارك الله فيك."
      : "وصلت رسالتك للأدمن ✓ بارك الله فيك.";
    setFormStatus("messageStatus", arrived, "ok");
    if (typeof showToast === "function") showToast(arrived);
  }).catch(function(e){
    setFormStatus("messageStatus", messagesErrorText(e),
      "err");
  }).then(function(){
    messagesBusy = false;
    if (sendBtn) sendBtn.disabled = false;
    renderPendingMessageImages();
  });
}
function syncMessageCount(){
  var input = accountEl("messageInput");
  var count = accountEl("messageCount");
  if (input && count)
    count.textContent = input.value.length + " / 1000";
}

/* مداخل الصفحتين وربط أزرارهما */
accountEl("sheikhWordCard").addEventListener("click", function(){
  if (typeof homeEditing !== "undefined" && homeEditing) return;
  pushView("sheikh");
});
accountEl("sheikhWordCard").addEventListener("keydown",
  function(e){
    if (e.key !== "Enter" && e.key !== " ") return;
    if (typeof homeEditing !== "undefined" && homeEditing) return;
    e.preventDefault();
    pushView("sheikh");
  });
accountEl("settingsProfileBtn").addEventListener("click", function(){
  pushView("profile");
});
accountEl("profileStatsBtn").addEventListener("click", function(){
  pushView("stats");
});
document.querySelectorAll("[data-profile-stat-category]")
  .forEach(function(btn){
    btn.addEventListener("click", function(){ pushView("stats"); });
  });
accountEl("contactAdminBtn").addEventListener("click", function(){
  pushView("messages");
});
accountEl("profileLogoutBtn").addEventListener("click", function(){
  var btn = accountEl("accountLogoutBtn");
  if (btn && !btn.disabled) btn.click();
});
accountEl("accountMessagesBtn").addEventListener("click", function(){
  pushView("messages");
});
accountEl("sheikhRefreshBtn").addEventListener("click", function(){
  if (typeof loadSiteContent === "function") loadSiteContent();
  renderSheikhPage();
});
accountEl("articleBackBtn").addEventListener("click", function(){
  goBackOneStep();
});
accountEl("messagesLoginBtn").addEventListener("click", function(){
  startParticipantLogin("messages");
});
accountEl("messageSendBtn").addEventListener("click",
  sendParticipantMessage);
accountEl("messageInput").addEventListener("input",
  syncMessageCount);
accountEl("messageAttachBtn").addEventListener("click",
  function(){
    var fileInput = accountEl("messageImageInput");
    if (fileInput) fileInput.click();
  });
accountEl("messageImageInput").addEventListener("change",
  function(event){
    addMessageImageFiles(event.target.files);
    event.target.value = "";
  });
accountEl("messageInput").addEventListener("paste",
  function(event){
    var files = event.clipboardData &&
      event.clipboardData.files;
    var hasImage = files && Array.prototype.some.call(files,
      function(file){
        return file && /^image\//.test(file.type || "");
      });
    if (!hasImage) return;
    event.preventDefault();
    addMessageImageFiles(files);
  });
accountEl("messageImageViewerClose").addEventListener("click",
  closeMessageImageViewer);
accountEl("messageImageViewerBody").addEventListener("click",
  function(event){
    if (event.target === this){
      closeMessageImageViewer();
      return;
    }
    this.classList.toggle("zoomed");
  });
document.addEventListener("keydown", function(event){
  if (event.key === "Escape") closeMessageImageViewer();
});
accountEl("messagesRefreshBtn").addEventListener("click",
  function(){ loadMessages(true); });
if (typeof viewHooks !== "undefined"){
  viewHooks.sheikh = function(){
    renderSheikhPage();
    if (typeof loadSiteContent === "function")
      loadSiteContent();
  };
  viewHooks.article = function(){ renderArticleReader(); };
  viewHooks.profile = function(){
    renderAccount();
    if (participantUser) loadParticipantProfile();
    if (typeof renderCustomSessions === "function")
      renderCustomSessions();
  };
  viewHooks.messages = function(){
    renderMessagesPage();
    if (participantUser) loadMessages(false);
    else if (!participantAuthKnown)
      ensureParticipantFirebase().catch(function(){
        participantAuthKnown = true;
        renderMessagesPage();
      });
  };
}
syncMessageCount();
renderSheikhPage();

