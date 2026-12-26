// Pure logic for Test Data Generator — no DOM, so it can be unit-tested in Node.
//
// QA idea behind this tool: test data must be REPRODUCIBLE. A bug found with
// random data is hard to re-test if the data changes every run, so generation
// uses a seeded PRNG (mulberry32): the same seed always produces the same
// dataset, on any machine.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TestDataLogic = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var MAX_ROWS = 500;

  var FIRST_NAMES = [
    "Ahmed", "Fatima", "Ali", "Ayesha", "Hassan", "Maryam", "Usman", "Zainab",
    "Bilal", "Hira", "Hamza", "Iqra", "Omar", "Noor", "Talha", "Mahnoor",
    "Shahzaib", "Anum", "Danish", "Sana", "Fahad", "Rabia", "Waqas", "Mehwish",
  ];
  var LAST_NAMES = [
    "Khan", "Ahmed", "Malik", "Sheikh", "Raza", "Iqbal", "Chaudhry", "Butt",
    "Qureshi", "Hashmi", "Siddiqui", "Farooq", "Aslam", "Nawaz", "Akhtar", "Shahid",
  ];
  var CITIES = [
    "Lahore", "Karachi", "Islamabad", "Faisalabad", "Rawalpindi", "Multan",
    "Peshawar", "Quetta", "Gujranwala", "Sialkot", "Hyderabad", "Bahawalpur",
  ];
  var COMPANIES = [
    "TechNova", "SoftBridge", "DataWiz", "CloudNest", "AppCraft", "WebSprint",
    "PixelWorks", "CodeHive", "NetSolutions", "DevOrbit",
  ];
  var JOB_TITLES = [
    "QA Engineer", "Software Developer", "Frontend Developer", "Backend Developer",
    "UI Designer", "Project Manager", "Data Analyst", "DevOps Engineer",
    "SQA Trainee", "Product Manager",
  ];
  var EMAIL_DOMAINS = ["example.com", "testmail.pk", "demo.org", "sample.net"];
  var MOBILE_PREFIXES = ["0300", "0301", "0321", "0322", "0333", "0334", "0345", "0312"];

  // Fields the user can include in a dataset, in display order.
  var FIELDS = [
    { key: "id", label: "ID" },
    { key: "fullName", label: "Full name" },
    { key: "username", label: "Username" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone (PK mobile)" },
    { key: "city", label: "City" },
    { key: "age", label: "Age" },
    { key: "dateOfBirth", label: "Date of birth" },
    { key: "company", label: "Company" },
    { key: "jobTitle", label: "Job title" },
    { key: "salaryPkr", label: "Monthly salary (PKR)" },
  ];

  // mulberry32: small, fast, seedable PRNG. Returns a function giving
  // floats in [0, 1). Same seed -> same sequence, always.
  function createRng(seed) {
    var state = (Number(seed) >>> 0) || 1;
    return function () {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rng, list) {
    return list[Math.floor(rng() * list.length)];
  }

  function intBetween(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function pad(n, width) {
    var s = String(n);
    while (s.length < width) s = "0" + s;
    return s;
  }

  function validateOptions(options) {
    var opts = options || {};
    var count = Number(opts.count);
    if (!Number.isInteger(count) || count < 1 || count > MAX_ROWS) {
      return { ok: false, error: "Rows must be a whole number between 1 and " + MAX_ROWS + "." };
    }
    var seed = Number(opts.seed);
    if (!Number.isInteger(seed) || seed < 0) {
      return { ok: false, error: "Seed must be a whole number (0 or more)." };
    }
    var fields = (opts.fields || []).filter(function (key) {
      return FIELDS.some(function (f) { return f.key === key; });
    });
    if (fields.length === 0) {
      return { ok: false, error: "Select at least one field to generate." };
    }
    // Keep canonical FIELDS order regardless of checkbox order.
    var ordered = FIELDS.map(function (f) { return f.key; }).filter(function (key) {
      return fields.indexOf(key) !== -1;
    });
    return { ok: true, count: count, seed: seed, fields: ordered };
  }

  // Generate `count` records. Emails and usernames are guaranteed unique
  // within the dataset (a numeric suffix is added on collision), because
  // duplicate emails are the first thing that breaks signup-flow testing.
  function generateRecords(options) {
    var checked = validateOptions(options);
    if (!checked.ok) throw new Error(checked.error);

    var rng = createRng(checked.seed);
    var usedEmails = {};
    var usedUsernames = {};
    var records = [];

    for (var i = 0; i < checked.count; i++) {
      var first = pick(rng, FIRST_NAMES);
      var last = pick(rng, LAST_NAMES);
      var age = intBetween(rng, 18, 60);
      var birthYear = 2026 - age;
      var birthMonth = intBetween(rng, 1, 12);
      var birthDay = intBetween(rng, 1, 28); // 28 = valid in every month

      var baseUsername = (first + "." + last).toLowerCase();
      var username = baseUsername;
      var suffix = 1;
      while (usedUsernames[username]) {
        suffix += 1;
        username = baseUsername + suffix;
      }
      usedUsernames[username] = true;

      var domain = pick(rng, EMAIL_DOMAINS);
      var email = username + "@" + domain;
      var emailSuffix = 1;
      while (usedEmails[email]) {
        emailSuffix += 1;
        email = username + emailSuffix + "@" + domain;
      }
      usedEmails[email] = true;

      var full = {
        id: i + 1,
        fullName: first + " " + last,
        username: username,
        email: email,
        phone: pick(rng, MOBILE_PREFIXES) + "-" + pad(intBetween(rng, 0, 9999999), 7),
        city: pick(rng, CITIES),
        age: age,
        dateOfBirth: birthYear + "-" + pad(birthMonth, 2) + "-" + pad(birthDay, 2),
        company: pick(rng, COMPANIES),
        jobTitle: pick(rng, JOB_TITLES),
        salaryPkr: intBetween(rng, 40, 400) * 1000,
      };

      var record = {};
      checked.fields.forEach(function (key) { record[key] = full[key]; });
      records.push(record);
    }
    return records;
  }

  // Edge-case values every tester should try in a text/number field.
  // Each entry explains what bug it is hunting for.
  function edgeCases() {
    return [
      { label: "Empty string", value: "", hunts: "Missing required-field validation" },
      { label: "Only spaces", value: "   ", hunts: "Trim not applied before validation" },
      { label: "Very long text (300 chars)", value: repeat("A", 300), hunts: "No max-length limit / layout overflow" },
      { label: "Leading/trailing spaces", value: "  Ahmed Khan  ", hunts: "Value stored untrimmed, search mismatch" },
      { label: "Special characters", value: "!@#$%^&*()_+-=[]{}|;':\",./<>?", hunts: "Encoding or parsing crashes" },
      { label: "SQL injection attempt", value: "' OR '1'='1", hunts: "Unsanitised queries (must be stored/rejected safely)" },
      { label: "XSS attempt", value: "<script>alert(1)</script>", hunts: "Unescaped output rendering as HTML" },
      { label: "Emoji", value: "Test 😀🔥", hunts: "Database charset (needs utf8mb4) truncating data" },
      { label: "Urdu text", value: "احمد خان", hunts: "RTL / Unicode handling" },
      { label: "Negative number", value: "-1", hunts: "Missing range validation on numeric fields" },
      { label: "Zero", value: "0", hunts: "Falsy-value bugs (0 treated as empty)" },
      { label: "Decimal in integer field", value: "3.14", hunts: "Silent truncation or crash" },
      { label: "Huge number", value: "99999999999999999999", hunts: "Integer overflow" },
      { label: "Invalid email", value: "not-an-email", hunts: "Missing email format validation" },
      { label: "Email without domain", value: "ahmed@", hunts: "Weak email regex" },
      { label: "Past date (1900)", value: "1900-01-01", hunts: "Missing date-range validation" },
      { label: "Future date (2999)", value: "2999-12-31", hunts: "Missing date-range validation" },
      { label: "Newlines / tabs", value: "line1\nline2\ttabbed", hunts: "CSV export breaking, log injection" },
    ];
  }

  function repeat(ch, n) {
    var s = "";
    for (var i = 0; i < n; i++) s += ch;
    return s;
  }

  // RFC 4180-style CSV: quote cells containing commas, quotes or newlines,
  // and double any internal quotes.
  function toCsv(records, fields) {
    if (!records.length) return "";
    var keys = fields && fields.length ? fields : Object.keys(records[0]);
    function cell(value) {
      var s = value === null || value === undefined ? "" : String(value);
      if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    }
    var lines = [keys.map(cell).join(",")];
    records.forEach(function (record) {
      lines.push(keys.map(function (key) { return cell(record[key]); }).join(","));
    });
    return lines.join("\n");
  }

  function toJson(records) {
    return JSON.stringify(records, null, 2);
  }

  return {
    MAX_ROWS: MAX_ROWS,
    FIELDS: FIELDS,
    createRng: createRng,
    validateOptions: validateOptions,
    generateRecords: generateRecords,
    edgeCases: edgeCases,
    toCsv: toCsv,
    toJson: toJson,
  };
});
