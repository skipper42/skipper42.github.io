/* Google Analytics 4 (G-CM32EKQ7KM) + zero-double-count adblocker fallback + mobile menu toggle */
window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments);
}
gtag("js", new Date());
gtag("config", "G-CM32EKQ7KM");

(function () {
  "use strict";

  document.documentElement.classList.add("js");

  const GA4_ID = "G-CM32EKQ7KM";
  const isProdRoot = window.location.hostname === "yappit.org";
  let mpFallbackActive = false;
  let mpPageViewSent = false;

  function getSharedClientId(nowSec) {
    try {
      let cid = localStorage.getItem("yappit_cid");
      if (!cid) {
        cid = Math.floor(Math.random() * 1e9) + "." + nowSec;
        localStorage.setItem("yappit_cid", cid);
      }
      return cid;
    } catch (_) {
      return "anon." + nowSec;
    }
  }

  function getSharedSessionId(nowSec) {
    try {
      const rawSid = Number(sessionStorage.getItem("yappit_sid") || "0");
      const lastTs = Number(sessionStorage.getItem("yappit_sid_ts") || "0");
      if (rawSid > 0 && nowSec - (lastTs || rawSid) < 1800) {
        sessionStorage.setItem("yappit_sid_ts", String(nowSec));
        return rawSid;
      }
      sessionStorage.setItem("yappit_sid", String(nowSec));
      sessionStorage.setItem("yappit_sid_ts", String(nowSec));
      return nowSec;
    } catch (_) {
      return nowSec;
    }
  }

  function getRootSlug() {
    const p = window.location.pathname || "/";
    return p.indexOf("/partners") === 0 ? "partners" : "home";
  }

  function sendMpEvent(eventName, extraParams) {
    if (!isProdRoot) return;
    try {
      const nowSec = Math.floor(Date.now() / 1000);
      const params = Object.assign(
        {
          report_slug: getRootSlug(),
          page_location: window.location.href.split("#")[0],
          page_path: window.location.pathname || "/",
          page_title: document.title || "",
          session_id: getSharedSessionId(nowSec),
        },
        extraParams || {}
      );
      if (!params.page_referrer) delete params.page_referrer;

      const payload = JSON.stringify({
        client_id: getSharedClientId(nowSec),
        events: [{ name: eventName, params: params }],
      });

      let queued = false;
      if (navigator.sendBeacon) {
        queued = navigator.sendBeacon(
          "/api/e",
          new Blob([payload], { type: "application/json" })
        );
      }
      if (!queued && window.fetch) {
        fetch("/api/e", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function isGtagLoaded() {
    return Boolean(
      window.google_tag_manager && window.google_tag_manager[GA4_ID]
    );
  }

  function activateMpFallback() {
    if (!isProdRoot || isGtagLoaded()) return;
    mpFallbackActive = true;
    if (mpPageViewSent) return;
    mpPageViewSent = true;
    sendMpEvent("page_view", {
      page_referrer: document.referrer || "",
    });
  }

  if (isProdRoot) {
    const gtagScript = document.querySelector(
      'script[src*="googletagmanager.com/gtag/js"]'
    );
    if (gtagScript) {
      gtagScript.addEventListener("error", activateMpFallback, { once: true });
    }
    const schedulePostLoadCheck = function () {
      window.setTimeout(function () {
        if (!isGtagLoaded()) {
          activateMpFallback();
        }
      }, 1500);
    };
    if (document.readyState === "complete") {
      schedulePostLoadCheck();
    } else {
      window.addEventListener("load", schedulePostLoadCheck, { once: true });
    }
  }

  // Mobile navigation toggle
  const nav = document.querySelector(".site-nav");
  const toggle = document.querySelector(".nav-toggle");
  if (nav && toggle) {
    let openScrollY = 0;
    let openedAt = 0;

    function setOpen(open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      if (open) {
        openScrollY = window.scrollY;
        openedAt = Date.now();
      }
    }

    toggle.addEventListener("click", function () {
      setOpen(!nav.classList.contains("is-open"));
    });

    nav.querySelectorAll(".nav-links a").forEach(function (link) {
      link.addEventListener("click", function () {
        setOpen(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (nav.classList.contains("is-open") && !nav.contains(event.target)) {
        setOpen(false);
      }
    });

    window.addEventListener(
      "scroll",
      function () {
        if (!nav.classList.contains("is-open")) return;
        if (Date.now() - openedAt < 350) {
          openScrollY = window.scrollY;
          return;
        }
        if (Math.abs(window.scrollY - openScrollY) > 40) {
          setOpen(false);
        }
      },
      { passive: true }
    );
  }

  // Structured GA4 resource click tracking (top useful links & product sections)
  const main = document.querySelector("main");
  if (main) {
    main.addEventListener("click", function (event) {
      const link = event.target.closest("a[href]");
      if (!link) return;
      const rawHref = (link.getAttribute("href") || "").trim();
      if (!rawHref || rawHref.startsWith("#")) return;

      const section = link.closest("section");
      let sectionName = "General";
      if (section) {
        const h2 = section.querySelector("h2");
        if (h2) {
          sectionName = h2.textContent.trim();
        } else if (section.id) {
          sectionName = section.id.charAt(0).toUpperCase() + section.id.slice(1);
        }
      }

      let categoryName = "";
      const listEl = link.closest("section > ul");
      if (listEl) {
        let prev = listEl.previousElementSibling;
        while (prev && prev.tagName !== "H2") {
          if (prev.tagName === "H3") {
            categoryName = prev.textContent.trim();
            break;
          }
          prev = prev.previousElementSibling;
        }
      }

      const title =
        (link.textContent || "").replace(/\s+/g, " ").trim() || rawHref;
      const url = link.href || rawHref;

      if (mpFallbackActive) {
        sendMpEvent("resource_click", {
          resource_section: sectionName.slice(0, 100),
          resource_category: (categoryName || "General").slice(0, 100),
          resource_title: title.slice(0, 100),
          resource_url: url.slice(0, 240),
        });
      } else {
        gtag("event", "resource_click", {
          resource_section: sectionName.slice(0, 100),
          resource_category: (categoryName || "General").slice(0, 100),
          resource_title: title.slice(0, 100),
          resource_url: url.slice(0, 100),
        });
      }
    });
  }
})();
