/* JeansProp Modern Client UX (< 10KB Vanilla JS — Zero Framework Overhead) */
(function () {
  "use strict";
  var STORAGE_KEY = "jeansprop_quote_bag_v2";
  var toastTimer = null;

  function loadBag() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("jeansprop_quote_bag_v1");
      var parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.map(function (item) {
        return {
          sku: String(item.sku || ""),
          title: String(item.title || ""),
          img: String(item.img || ""),
          qty: Math.max(5, Math.min(500, Number(item.qty) || 10)),
        };
      }).filter(function (x) { return x.sku; });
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

  function showToast(msg, showBagAction) {
    var el = document.getElementById("jp-toast");
    if (!el) return;
    el.innerHTML =
      "<span>" + escapeHtml(msg) + "</span>" +
      (showBagAction
        ? '<button type="button" class="jp-toast-btn" data-open-drawer="bag-drawer">ดูรายการ</button>'
        : "");
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
    }, 3400);
  }

  function suggestTierValue(totalQty) {
    if (totalQty >= 100) return "100+ ตัว / ยกแพ็กโรงงาน";
    if (totalQty >= 50) return "50–99 ตัว (เรทส่งร้านประจำ)";
    if (totalQty >= 30) return "30–49 ตัว (เรทขายส่งร้านค้า)";
    return "10–29 ตัว (ชุดทดลอง คละทรง)";
  }

  function updateUI() {
    var bag = loadBag();
    var totalQty = bag.reduce(function (sum, item) { return sum + (item.qty || 10); }, 0);

    document.querySelectorAll("[data-bag-count]").forEach(function (el) {
      el.textContent = String(bag.length);
    });

    var summaryEl = document.getElementById("quote-bag-summary");
    if (summaryEl) {
      if (bag.length) {
        summaryEl.style.display = "flex";
        summaryEl.innerHTML =
          "<span>รวม " + bag.length + " รุ่น</span><strong>ประมาณ " + totalQty + " ตัว</strong>";
      } else {
        summaryEl.style.display = "none";
      }
    }

    var skuSet = new Set(bag.map(function (i) { return i.sku; }));
    document.querySelectorAll("[data-add-quote]").forEach(function (btn) {
      var sku = btn.getAttribute("data-sku");
      if (skuSet.has(sku)) {
        btn.classList.add("btn-copper");
        btn.classList.remove("btn-primary");
        btn.textContent = "เลือกแล้ว ✓";
      } else {
        btn.classList.add("btn-primary");
        btn.classList.remove("btn-copper");
        btn.textContent = btn.getAttribute("data-label") || "+ ขอราคาส่ง";
      }
    });

    var drawerList = document.getElementById("quote-bag-list");
    if (drawerList) {
      if (!bag.length) {
        drawerList.innerHTML =
          '<p style="color:#5a6678;font-size:14.5px;margin:8px 0;line-height:1.65;">ยังไม่ได้เลือกรุ่นสินค้า สามารถแตะปุ่ม <strong>+ ขอราคาส่ง</strong> บนรุ่นที่สนใจ หรือไปหน้าส่งคำขอเพื่อให้ทีมงานช่วยแนะนำรุ่นขายดีได้เลยครับ</p>';
      } else {
        drawerList.innerHTML = bag
          .map(function (item) {
            return (
              '<div class="bag-item">' +
              '<img src="' + escapeHtml(item.img) + '" alt="' + escapeHtml(item.title) + '" width="52" height="68" loading="lazy">' +
              '<div class="bag-item-info">' +
              '<p class="bag-item-title">' + escapeHtml(item.title) + "</p>" +
              '<span class="bag-item-sku">' + escapeHtml(item.sku) + "</span>" +
              '<div class="bag-controls">' +
              '<div class="qty-stepper" aria-label="ปรับจำนวนรุ่น ' + escapeHtml(item.sku) + '">' +
              '<button type="button" data-qty-step="-5" data-sku="' + escapeHtml(item.sku) + '" aria-label="ลดจำนวน">−</button>' +
              "<span>" + item.qty + " ตัว</span>" +
              '<button type="button" data-qty-step="5" data-sku="' + escapeHtml(item.sku) + '" aria-label="เพิ่มจำนวน">+</button>' +
              "</div>" +
              '<button type="button" class="bag-remove" data-remove-sku="' + escapeHtml(item.sku) + '">ลบ</button>' +
              "</div>" +
              "</div>" +
              "</div>"
            );
          })
          .join("");
      }
    }

    document.querySelectorAll("[data-selected-items-input]").forEach(function (input) {
      var prefillSku = input.getAttribute("data-prefill-sku");
      var prefillTitle = input.getAttribute("data-prefill-title");
      var merged = bag.slice();
      if (prefillSku && !skuSet.has(prefillSku)) {
        merged.unshift({ sku: prefillSku, title: prefillTitle || prefillSku, img: "", qty: 10 });
      }
      input.value = JSON.stringify(
        merged.map(function (x) { return { sku: x.sku, title: x.title, qty: x.qty || 10 }; })
      );

      // Auto-sync suggested quantity tier dropdown when bag has items
      var form = input.closest("form");
      if (form && bag.length > 0) {
        var tierSel = form.querySelector('select[name="quantity_tier"]');
        if (tierSel && !tierSel.dataset.userTouched) {
          tierSel.value = suggestTierValue(totalQty);
        }
      }

      var preview = input.parentElement && input.parentElement.querySelector("[data-selected-preview]");
      if (preview) {
        if (!merged.length) {
          preview.innerHTML =
            "<strong>รุ่นที่เลือกไว้:</strong> ยังไม่ได้ระบุรุ่นเฉพาะ (ทีมงานจะส่งแคตตาล็อกรุ่นขายดีครบทุกทรงให้ครับ)";
        } else {
          var sumPcs = merged.reduce(function (s, m) { return s + (m.qty || 10); }, 0);
          preview.innerHTML =
            "<strong>รุ่นที่ต้องการขอราคาส่ง (" + merged.length + " รุ่น • ประมาณ " + sumPcs + " ตัว):</strong>" +
            '<div class="selected-chips">' +
            merged
              .map(function (m) {
                return (
                  '<span class="selected-chip">' +
                  escapeHtml(m.sku) + " × " + (m.qty || 10) + " ตัว" +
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
    closeDrawers();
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

  function openQuickView(btn) {
    var body = document.getElementById("qv-body");
    var foot = document.getElementById("qv-foot");
    if (!body || !foot) return;

    var sku = btn.getAttribute("data-sku") || "";
    var title = btn.getAttribute("data-title") || "";
    var img = btn.getAttribute("data-img") || "";
    var slug = btn.getAttribute("data-slug") || "";
    var cat = btn.getAttribute("data-cat") || "";
    var fit = btn.getAttribute("data-fit") || "";
    var fabric = btn.getAttribute("data-fabric") || "";
    var wash = btn.getAttribute("data-wash") || "";
    var sizes = btn.getAttribute("data-sizes") || "";

    body.innerHTML =
      '<div class="qv-grid">' +
      '<div class="qv-media"><img src="' + escapeHtml(img) + '" alt="' + escapeHtml(title) + '"></div>' +
      "<div>" +
      '<span class="product-cat">' + escapeHtml(cat) + " • " + escapeHtml(sku) + "</span>" +
      '<h3 style="margin:4px 0 12px;font-size:18px;line-height:1.3;color:var(--indigo-900);">' + escapeHtml(title) + "</h3>" +
      '<div class="qv-specs">' +
      '<div class="qv-spec-item"><span>ทรงกางเกง</span><strong>' + escapeHtml(fit) + "</strong></div>" +
      '<div class="qv-spec-item"><span>เนื้อผ้า</span><strong>' + escapeHtml(fabric) + "</strong></div>" +
      '<div class="qv-spec-item"><span>สี / การฟอก</span><strong>' + escapeHtml(wash) + "</strong></div>" +
      '<div class="qv-spec-item"><span>ไซส์ที่มี</span><strong>' + escapeHtml(sizes) + "</strong></div>" +
      "</div>" +
      "</div>" +
      "</div>";

    var inBag = loadBag().some(function (i) { return i.sku === sku; });
    foot.innerHTML =
      '<button type="button" class="btn ' + (inBag ? "btn-copper" : "btn-primary") + ' btn-full" ' +
      'data-add-quote data-sku="' + escapeHtml(sku) + '" data-title="' + escapeHtml(title) + '" data-img="' + escapeHtml(img) + '" data-label="+ เพิ่มลงใบขอราคาส่ง">' +
      (inBag ? "เลือกแล้ว ✓" : "+ เพิ่มลงใบขอราคาส่ง") +
      "</button>" +
      '<a href="/products/' + escapeHtml(slug) + '" class="btn btn-outline btn-sm btn-full">ดูรายละเอียดเต็ม &rarr;</a>';

    openDrawer("quickview-drawer");
  }

  // Mark tier dropdown as manually touched if user changes it
  document.addEventListener("change", function (e) {
    if (e.target && e.target.name === "quantity_tier") {
      e.target.dataset.userTouched = "1";
    }
  });

  document.addEventListener("click", function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    var qvBtn = target.closest("[data-quick-view]");
    if (qvBtn) {
      e.preventDefault();
      openQuickView(qvBtn);
      return;
    }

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
        bag.push({ sku: sku, title: title, img: img, qty: 10 });
        saveBag(bag);
        updateUI();
        if (addBtn.closest("#quickview-drawer")) {
          openDrawer("bag-drawer");
        } else {
          showToast("เพิ่ม " + sku + " แล้ว (" + bag.length + " รุ่น)", true);
        }
      }
      return;
    }

    var stepBtn = target.closest("[data-qty-step]");
    if (stepBtn) {
      var sSku = stepBtn.getAttribute("data-sku");
      var delta = Number(stepBtn.getAttribute("data-qty-step")) || 0;
      var updated = loadBag().map(function (item) {
        if (item.sku === sSku) {
          item.qty = Math.max(5, Math.min(500, (item.qty || 10) + delta));
        }
        return item;
      });
      saveBag(updated);
      updateUI();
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

  // Scroll-aware header shadow
  var hdr = document.querySelector(".site-header");
  if (hdr) {
    var onScroll = function () {
      hdr.classList.toggle("scrolled", window.scrollY > 10);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Instant live filter on /catalog (zero-latency search alongside SSR ?q=)
  var catSearch = document.getElementById("cat-search");
  var cards = document.querySelectorAll("[data-product-card]");
  var liveCount = document.getElementById("live-product-count");
  if (catSearch && cards.length > 0) {
    catSearch.addEventListener("input", function () {
      var term = catSearch.value.trim().toLowerCase();
      var visible = 0;
      cards.forEach(function (card) {
        var hay = (card.getAttribute("data-search-text") || "").toLowerCase();
        var show = !term || hay.indexOf(term) !== -1;
        card.style.display = show ? "" : "none";
        if (show) visible++;
      });
      if (liveCount) {
        liveCount.textContent = "แสดง " + visible + " รุ่นพร้อมส่ง";
      }
    });
  }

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
        showToast("ส่งใบขอราคาส่ง #" + data.refCode + " เรียบร้อยแล้ว", false);
      } catch (err) {
        if (statusEl) {
          statusEl.className = "form-status err";
          statusEl.textContent = err && err.message ? err.message : "เกิดข้อผิดพลาด กรุณาลองใหม่";
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitBtn.dataset.orig || "ส่งคำขอใบเสนอราคาขายส่ง";
        }
        if (window.turnstile && typeof window.turnstile.reset === "function") {
          try { window.turnstile.reset(); } catch (_) {}
        }
      }
    });
  });

  updateUI();
})();
