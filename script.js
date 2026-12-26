// UI wiring for Test Data Generator. All generation logic lives in logic.js;
// this file only reads inputs and renders. Rendering uses textContent
// everywhere — generated values (and edge-case payloads like the XSS string)
// must never be parsed as HTML.
(function () {
  "use strict";
  var L = window.TestDataLogic;

  var countInput = document.getElementById("count");
  var seedInput = document.getElementById("seed");
  var errorBox = document.getElementById("error");
  var statusBox = document.getElementById("status");
  var preview = document.getElementById("preview");
  var fieldList = document.getElementById("field-list");

  var currentRecords = [];
  var currentFields = [];

  // Build field checkboxes from logic.js so UI and logic never drift apart.
  L.FIELDS.forEach(function (field) {
    var label = document.createElement("label");
    label.className = "field-option";
    var checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = field.key;
    checkbox.checked = true;
    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(" " + field.label));
    fieldList.appendChild(label);
  });

  function selectedFields() {
    return Array.prototype.slice
      .call(fieldList.querySelectorAll("input:checked"))
      .map(function (box) { return box.value; });
  }

  function setExportEnabled(enabled) {
    ["copy-csv", "download-csv", "copy-json", "download-json"].forEach(function (id) {
      document.getElementById(id).disabled = !enabled;
    });
  }

  function renderPreview(records, fields) {
    preview.textContent = "";
    var thead = document.createElement("thead");
    var headRow = document.createElement("tr");
    fields.forEach(function (key) {
      var th = document.createElement("th");
      th.textContent = key;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    preview.appendChild(thead);

    var tbody = document.createElement("tbody");
    records.slice(0, 50).forEach(function (record) {
      var tr = document.createElement("tr");
      fields.forEach(function (key) {
        var td = document.createElement("td");
        td.textContent = String(record[key]);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    preview.appendChild(tbody);
  }

  function generate() {
    var options = {
      count: Number(countInput.value),
      seed: Number(seedInput.value),
      fields: selectedFields(),
    };
    var checked = L.validateOptions(options);
    if (!checked.ok) {
      errorBox.textContent = checked.error;
      errorBox.hidden = false;
      return;
    }
    errorBox.hidden = true;
    currentRecords = L.generateRecords(options);
    currentFields = checked.fields;
    renderPreview(currentRecords, currentFields);
    setExportEnabled(true);
    statusBox.textContent =
      currentRecords.length + " rows generated with seed " + checked.seed +
      (currentRecords.length > 50 ? " (preview shows first 50; export contains all)." : ".") +
      " Same seed = same data, every time.";
  }

  function copyText(text, what) {
    function done() { statusBox.textContent = what + " copied to clipboard."; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        statusBox.textContent = "Copy failed — use Download instead.";
      });
    } else {
      statusBox.textContent = "Clipboard unavailable — use Download instead.";
    }
  }

  function download(filename, text, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  document.getElementById("generate").addEventListener("click", generate);
  document.getElementById("random-seed").addEventListener("click", function () {
    seedInput.value = Math.floor(Math.random() * 100000);
    generate();
  });
  document.getElementById("copy-csv").addEventListener("click", function () {
    copyText(L.toCsv(currentRecords, currentFields), "CSV");
  });
  document.getElementById("download-csv").addEventListener("click", function () {
    download("test-data.csv", L.toCsv(currentRecords, currentFields), "text/csv");
  });
  document.getElementById("copy-json").addEventListener("click", function () {
    copyText(L.toJson(currentRecords), "JSON");
  });
  document.getElementById("download-json").addEventListener("click", function () {
    download("test-data.json", L.toJson(currentRecords), "application/json");
  });

  // Edge-case checklist (static content from logic.js).
  var edgeBody = document.querySelector("#edge-cases tbody");
  L.edgeCases().forEach(function (edge) {
    var tr = document.createElement("tr");

    var labelCell = document.createElement("td");
    labelCell.textContent = edge.label;
    tr.appendChild(labelCell);

    var valueCell = document.createElement("td");
    var code = document.createElement("code");
    code.textContent = edge.value === "" ? "(empty)" : edge.value;
    valueCell.appendChild(code);
    tr.appendChild(valueCell);

    var huntsCell = document.createElement("td");
    huntsCell.textContent = edge.hunts;
    tr.appendChild(huntsCell);

    var actionCell = document.createElement("td");
    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn btn-small";
    copyBtn.textContent = "Copy";
    copyBtn.addEventListener("click", function () {
      copyText(edge.value, '"' + edge.label + '" value');
    });
    actionCell.appendChild(copyBtn);
    tr.appendChild(actionCell);

    edgeBody.appendChild(tr);
  });

  generate(); // show a dataset immediately so the page is never empty
})();
