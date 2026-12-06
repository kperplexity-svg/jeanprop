/* JeansProp Progressive Client Enhancement (< 4KB) — Zero Framework Overhead */
(function () {
  "use strict";
  var STORAGE_KEY = "jeansprop_quote_bag_v1";

  function loadBag() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveBag(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (_) {}
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function updateUI() {
    var bag = loadBag();
    document.querySelectorAll("[data-bag-count]").forEach(function (el) {
      el.textContent = String(bag.length);
    });

    // Update toggle buttons on cards / PDP
    var skuSet = new Set(bag.map(function (i) { return i.sku; }));
    document.querySelectorAll("[data-add-quote]").forEach(function (btn) {
      var sku = btn.getAttribute("data-sku");
      if (skuSet.has(sku)) {
        btn.classList.add("btn-copper");
        btn.classList.remove("btn-primary");
        btn.textContent = "เลือกแล้ว ✓ (ดูใบขอราคา)";
      } else {
        btn.classList.add("btn-primary");
        btn.classList.remove("btn-copper");
        btn.textContent = btn.getAttribute("data-label") || "+ เพิ่มลงใบขอราคาส่ง";
      }
    });

    // Render drawer bag list
    var drawerList = document.getElementById("quote-bag-list");
    if (drawerList) {
      if (!bag.length) {
        drawerList.innerHTML =
          '<p style="color:#5c6778;font-size:14.5px;margin:8px 0;">ยังไม่ได้เลือกรุ่นสินค้า สามารถกดเลือกจากแคตตาล็อก หรือส่งคำขอให้ทีมงานแนะนำรุ่นขายดีได้เลยครับ</p>';
      } else {
        drawerList.innerHTML = bag
          .map(function (item) {
            return (
              '<div class="bag-item">' +
              '<img src="' + escapeHtml(item.img) + '" alt="' + escapeHtml(item.title) + '" width="52" height="68" loading="lazy">' +
              '<div class="bag-item-info">' +
              '<p class="bag-item-title">' + escapeHtml(item.title) + "</p>" +
              '<span class="bag-item-sku">' + escapeHtml(item.sku) + "</span>" +
              "</div>" +
              '<button type="button" class="bag-remove" data-remove-sku="' + escapeHtml(item.sku) + '">ลบ</button>' +
              "</div>"
            );
          })
          .join("");
      }
    }

    // Sync selected models into any quote form on the page
    document.querySelectorAll("[data-selected-items-input]").forEach(function (input) {
      var prefillSku = input.getAttribute("data-prefill-sku");
      var prefillTitle = input.getAttribute("data-prefill-title");
      var merged = bag.slice();
      if (prefillSku && !skuSet.has(prefillSku)) {
        merged.unshift({ sku: prefillSku, title: prefillTitle || prefillSku, img: "" });
      }
      input.value = JSON.stringify(merged.map(function (x) { return { sku: x.sku, title: x.title }; }));

      var preview = input.parentElement && input.parentElement.querySelector("[data-selected-preview]");
      if (preview) {
        if (!merged.length) {
          preview.innerHTML = "<strong>รุ่นที่เลือกไว้:</strong> ยังไม่ได้ระบุรุ่นเฉพาะ (ทีมงานจะส่งแคตตาล็อกรุ่นขายดีครบทุกทรงให้ครับ)";
        } else {
          preview.innerHTML =
            "<strong>รุ่นที่ต้องการขอราคาส่ง (" + merged.length + " รุ่น):</strong>" +
            '<div class="selected-chips">' +
            merged
              .map(function (m) {
                return (
                  '<span class="selected-chip">' +
                  escapeHtml(m.sku) + " — " + escapeHtml(m.title.slice(0, 32)) +
                  (m.sku !== prefillSku
                    ? ' <button type="button" aria-label="ลบ" data-remove-sku="' + escapeHtml(m.sku) + '">&times;</button>'
                    : "") +
                  "</span>"
                );
              })
              .join("") +
            "</div>";
        }
      }
    });
  }

  function openDrawer(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeDrawers() {
    document.querySelectorAll(".mobile-drawer.open").forEach(function (el) {
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    });
    document.body.style.overflow = "";
  }

  document.addEventListener("click", function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    var addBtn = target.closest("[data-add-quote]");
    if (addBtn) {
      var sku = addBtn.getAttribute("data-sku");
      var title = addBtn.getAttribute("data-title");
      var img = addBtn.getAttribute("data-img") || "";
      var bag = loadBag();
      var exists = bag.some(function (i) { return i.sku === sku; });
      if (exists) {
        openDrawer("bag-drawer");
      } else {
        bag.push({ sku: sku, title: title, img: img });
        saveBag(bag);
        updateUI();
        openDrawer("bag-drawer");
      }
      return;
    }

    var remBtn = target.closest("[data-remove-sku]");
    if (remBtn) {
      var rSku = remBtn.getAttribute("data-remove-sku");
      var filtered = loadBag().filter(function (i) { return i.sku !== rSku; });
      saveBag(filtered);
      updateUI();
      return;
    }

    var openBtn = target.closest("[data-open-drawer]");
    if (openBtn) {
      openDrawer(openBtn.getAttribute("data-open-drawer"));
      return;
    }

    if (target.closest("[data-close-drawer]") || target.classList.contains("drawer-backdrop")) {
      closeDrawers();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeDrawers();
  });

  // Progressive AJAX Inquiry Form Handler (with Cloudflare Turnstile reset)
  document.querySelectorAll("form[data-quote-form]").forEach(function (form) {
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var statusEl = form.querySelector("[data-form-status]");
      var submitBtn = form.querySelector('button[type="submit"]');
      if (statusEl) {
        statusEl.className = "form-status";
        statusEl.textContent = "";
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.orig = submitBtn.textContent;
        submitBtn.textContent = "กำลังส่งข้อมูลใบขอราคาส่ง...";
      }

      try {
        var fd = new FormData(form);
        var payload = {};
        fd.forEach(function (v, k) { payload[k] = v; });

        var res = await fetch("/api/inquiry", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "ไม่สามารถส่งข้อมูลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง");
        }
        if (statusEl) {
          statusEl.className = "form-status ok";
          statusEl.innerHTML =
            "<strong>ส่งคำขอราคาส่งเรียบร้อยแล้ว!</strong> รหัสอ้างอิง: <code>" +
            escapeHtml(data.refCode) +
            "</code> — ทีมงานจะตรวจสอบสต็อกและติดต่อกลับพร้อมเรทราคาส่งตามช่องทางที่คุณระบุโดยเร็วที่สุดครับ";
        }
        form.reset();
        saveBag([]);
        updateUI();
      } catch (err) {
        if (statusEl) {
          statusEl.className = "form-status err";
          statusEl.textContent = err && err.message ? err.message : "เกิดข้อผิดพลาด กรุณาลองใหม่";
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitBtn.dataset.orig || "ส่งคำขอใบเสนอราคาส่ง";
        }
        if (window.turnstile && typeof window.turnstile.reset === "function") {
          try { window.turnstile.reset(); } catch (_) {}
        }
      }
    });
  });

  updateUI();
})();
