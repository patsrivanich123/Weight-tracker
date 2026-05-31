/* app.js — UI wiring for Weight Tracker. */
(function () {
  "use strict";

  var state = { profile: "me", editingId: null };

  // --- Element refs ---
  var $ = function (id) { return document.getElementById(id); };
  var profileButtons = document.querySelectorAll(".profile-btn");
  var form = $("entry-form");
  var weightInput = $("weight");
  var dateInput = $("date");
  var entryIdInput = $("entry-id");
  var submitBtn = $("submit-btn");
  var cancelBtn = $("cancel-edit");
  var formTitle = $("form-title");
  var listEl = $("entry-list");
  var emptyList = $("empty-list");
  var emptyChart = $("empty-chart");
  var canvas = $("chart");

  var TOD_LABEL = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };

  // --- Helpers ---
  function todayISO() {
    var d = new Date();
    var off = d.getTimezoneOffset();
    return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
  }

  function fmtDate(iso) {
    var p = iso.split("-");
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  function getSelectedTod() {
    var checked = form.querySelector('input[name="timeOfDay"]:checked');
    return checked ? checked.value : "morning";
  }

  function setSelectedTod(value) {
    var radio = form.querySelector('input[name="timeOfDay"][value="' + value + '"]');
    if (radio) radio.checked = true;
  }

  // --- Rendering ---
  function renderStats(entries) {
    var latest = entries[entries.length - 1];
    $("stat-count").textContent = entries.length;
    $("stat-latest").textContent = latest ? latest.weight.toFixed(1) + " kg" : "—";

    var changeEl = $("stat-change");
    changeEl.className = "stat-value";
    if (entries.length >= 2) {
      var diff = latest.weight - entries[0].weight;
      var sign = diff > 0 ? "+" : "";
      changeEl.textContent = sign + diff.toFixed(1) + " kg";
      changeEl.classList.add(diff > 0 ? "up" : diff < 0 ? "down" : "");
    } else {
      changeEl.textContent = "—";
    }
  }

  function renderList(entries) {
    listEl.innerHTML = "";
    emptyList.hidden = entries.length > 0;

    // Newest first in the list.
    entries.slice().reverse().forEach(function (e) {
      var li = document.createElement("li");
      li.className = "entry-item";
      li.innerHTML =
        '<span class="entry-weight">' + e.weight.toFixed(1) + ' kg</span>' +
        '<span class="entry-meta">' + fmtDate(e.date) +
          ' · <span class="tod">' + (TOD_LABEL[e.timeOfDay] || e.timeOfDay) + '</span></span>' +
        '<span class="entry-actions">' +
          '<button class="icon-btn edit" title="Edit" aria-label="Edit">✏️</button>' +
          '<button class="icon-btn delete" title="Delete" aria-label="Delete">🗑️</button>' +
        '</span>';
      li.querySelector(".edit").addEventListener("click", function () { startEdit(e); });
      li.querySelector(".delete").addEventListener("click", function () { removeEntry(e); });
      listEl.appendChild(li);
    });
  }

  function render() {
    var entries = Store.getEntries(state.profile);
    emptyChart.hidden = entries.length > 0;
    WeightChart.draw(canvas, entries);
    renderStats(entries);
    renderList(entries);
  }

  // --- Actions ---
  function startEdit(entry) {
    state.editingId = entry.id;
    entryIdInput.value = entry.id;
    weightInput.value = entry.weight;
    dateInput.value = entry.date;
    setSelectedTod(entry.timeOfDay);
    formTitle.textContent = "Edit weigh-in";
    submitBtn.textContent = "Update";
    cancelBtn.hidden = false;
    weightInput.focus();
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function resetForm() {
    state.editingId = null;
    form.reset();
    entryIdInput.value = "";
    dateInput.value = todayISO();
    setSelectedTod("morning");
    formTitle.textContent = "Add a weigh-in";
    submitBtn.textContent = "Save";
    cancelBtn.hidden = true;
  }

  function removeEntry(entry) {
    if (confirm("Delete this " + entry.weight.toFixed(1) + " kg entry?")) {
      Store.deleteEntry(entry.id);
      if (state.editingId === entry.id) resetForm();
      render();
    }
  }

  function onSubmit(ev) {
    ev.preventDefault();
    var weight = parseFloat(weightInput.value);
    if (!(weight > 0)) { weightInput.focus(); return; }

    var input = { weight: weight, date: dateInput.value, timeOfDay: getSelectedTod() };
    if (state.editingId) {
      Store.updateEntry(state.editingId, input);
    } else {
      Store.addEntry(state.profile, input);
    }
    resetForm();
    render();
  }

  function switchProfile(id) {
    state.profile = id;
    profileButtons.forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.profile === id);
      b.setAttribute("aria-selected", b.dataset.profile === id ? "true" : "false");
    });
    resetForm();
    render();
  }

  // --- Export / Import ---
  function exportData() {
    var data = Store.exportAll();
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "weight-tracker-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importData(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var obj = JSON.parse(reader.result);
        if (Store.importAll(obj)) { render(); alert("Import complete."); }
        else alert("That file doesn't look like a valid backup.");
      } catch (e) { alert("Could not read that file."); }
    };
    reader.readAsText(file);
  }

  // --- Wire up ---
  profileButtons.forEach(function (b) {
    b.addEventListener("click", function () { switchProfile(b.dataset.profile); });
  });
  form.addEventListener("submit", onSubmit);
  cancelBtn.addEventListener("click", resetForm);
  $("export-link").addEventListener("click", function (e) { e.preventDefault(); exportData(); });
  $("import-link").addEventListener("click", function (e) { e.preventDefault(); $("import-file").click(); });
  $("import-file").addEventListener("change", function (e) {
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = "";
  });

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(render, 120);
  });

  // --- Init ---
  resetForm();
  render();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("service-worker.js").catch(function () {});
    });
  }
})();
