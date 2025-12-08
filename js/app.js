(function () {
  const state = {
    urlPrefix: null,
    databases: [],
    filteredDatabases: [],
    activeDb: null
  };

  const els = {
    dbList: document.getElementById("dbList"),
    dbSearch: document.getElementById("dbSearch"),
    clearSelectionBtn: document.getElementById("clearSelectionBtn"),
    currentDbTitle: document.getElementById("currentDbTitle"),
    currentDbSubtitle: document.getElementById("currentDbSubtitle"),
    placeholder: document.getElementById("placeholder"),
    frameContainer: document.getElementById("frameContainer"),
    frameOverlay: document.getElementById("frameOverlay"),
    frame: document.getElementById("dbFrame"),
    errorBanner: document.getElementById("errorBanner")
  };

  async function init() {
    attachEvents();
    await loadRuntimeConfig();
    await loadDatabases();
    applyInitialState();
  }

  function attachEvents() {
    if (els.dbSearch) {
      els.dbSearch.addEventListener("input", onSearchChange);
    }
    if (els.clearSelectionBtn) {
      els.clearSelectionBtn.addEventListener("click", clearSelection);
    }
    if (els.frame) {
      els.frame.addEventListener("load", onFrameLoad);
    }
  }

  async function loadRuntimeConfig() {
    try {
      const res = await fetch("config/runtime.json", { cache: "no-store" });
      if (!res.ok) throw new Error("No se pudo cargar config/runtime.json");
      const data = await res.json();
      if (!data.urlPrefix) throw new Error("urlPrefix no está definido en runtime.json");
      state.urlPrefix = data.urlPrefix;
    } catch (err) {
      console.error(err);
      showError("No se pudo cargar la configuración de la URL de documentación. Verifique config/runtime.json.");
    }
  }

  async function loadDatabases() {
    try {
      const res = await fetch("data/databases.json", { cache: "no-store" });
      if (!res.ok) throw new Error("No se pudo cargar data/databases.json");
      const dbs = await res.json();
      if (!Array.isArray(dbs)) throw new Error("El archivo databases.json debe contener un arreglo de nombres.");
      state.databases = dbs;
      state.filteredDatabases = dbs.slice();
      renderDatabaseList();
    } catch (err) {
      console.error(err);
      showError("No se pudo cargar la lista de bases de datos. Verifique data/databases.json.");
    }
  }

  function applyInitialState() {
    updateHeader(null);
    showPlaceholder();
  }

  function renderDatabaseList() {
    els.dbList.innerHTML = "";
    if (!state.filteredDatabases.length) {
      const li = document.createElement("li");
      li.className = "db-item";
      li.textContent = "No se encontraron bases de datos para este filtro.";
      li.style.cursor = "default";
      els.dbList.appendChild(li);
      return;
    }

    state.filteredDatabases.forEach((dbName) => {
      const li = document.createElement("li");
      li.className = "db-item";
      li.dataset.dbName = dbName;
      li.setAttribute("role", "button");
      li.setAttribute("tabindex", "0");

      const iconSpan = document.createElement("span");
      iconSpan.className = "db-item-icon";
      iconSpan.textContent = "💾";

      const labelDiv = document.createElement("div");
      labelDiv.className = "db-item-label";

      const nameSpan = document.createElement("span");
      nameSpan.className = "db-item-name";
      nameSpan.textContent = dbName;

      const codeSpan = document.createElement("span");
      codeSpan.className = "db-item-code";
      codeSpan.textContent = "Ver documentación";

      labelDiv.appendChild(nameSpan);
      labelDiv.appendChild(codeSpan);

      li.appendChild(iconSpan);
      li.appendChild(labelDiv);

      li.addEventListener("click", () => selectDatabase(dbName));
      li.addEventListener("keypress", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          selectDatabase(dbName);
        }
      });

      els.dbList.appendChild(li);
    });

    highlightActiveItem();
  }

  function onSearchChange(ev) {
    const term = (ev.target.value || "").trim().toLowerCase();
    if (!term) {
      state.filteredDatabases = state.databases.slice();
    } else {
      state.filteredDatabases = state.databases.filter((name) => name.toLowerCase().includes(term));
    }
    renderDatabaseList();
  }

  function selectDatabase(dbName) {
    if (!state.urlPrefix) {
      showError("La URL base de documentación no está configurada.");
      return;
    }
    state.activeDb = dbName;
    highlightActiveItem();
    updateHeader(dbName);
    hideError();
    hidePlaceholder();
    showFrameContainer();
    setFrameUrl(dbName);
  }

  function highlightActiveItem() {
    const items = els.dbList.querySelectorAll(".db-item");
    items.forEach((item) => {
      const name = item.dataset.dbName;
      if (!name) {
        item.classList.remove("active");
        return;
      }
      if (state.activeDb && name === state.activeDb) {
        item.classList.add("active");
      } else {
        item.classList.remove("active");
      }
    });
  }

  function updateHeader(dbName) {
    if (!dbName) {
      els.currentDbTitle.textContent = "Sin base de datos seleccionada";
      els.currentDbSubtitle.textContent =
        "Seleccione una base de datos en la lista de la izquierda para ver su documentación.";
    } else {
      els.currentDbTitle.textContent = dbName;
      els.currentDbSubtitle.textContent =
        "La documentación puede requerir autenticación adicional en la plataforma de destino.";
    }
  }

  function setFrameUrl(dbName) {
    if (!els.frame) return;
    const url = state.urlPrefix + dbName;
    showFrameOverlay();
    els.frame.src = url;
  }

  function onFrameLoad() {
    hideFrameOverlay();
  }

  function clearSelection() {
    state.activeDb = null;
    highlightActiveItem();
    updateHeader(null);
    showPlaceholder();
    hideFrameContainer();
    hideError();
    if (els.frame) {
      els.frame.src = "about:blank";
    }
  }

  function showPlaceholder() {
    if (els.placeholder) els.placeholder.classList.remove("hidden");
  }

  function hidePlaceholder() {
    if (els.placeholder) els.placeholder.classList.add("hidden");
  }

  function showFrameContainer() {
    if (els.frameContainer) els.frameContainer.classList.remove("hidden");
  }

  function hideFrameContainer() {
    if (els.frameContainer) els.frameContainer.classList.add("hidden");
  }

  function showFrameOverlay() {
    if (els.frameOverlay) els.frameOverlay.classList.remove("hidden");
  }

  function hideFrameOverlay() {
    if (els.frameOverlay) els.frameOverlay.classList.add("hidden");
  }

  function showError(message) {
    if (!els.errorBanner) return;
    els.errorBanner.textContent = message;
    els.errorBanner.classList.remove("hidden");
  }

  function hideError() {
    if (!els.errorBanner) return;
    els.errorBanner.textContent = "";
    els.errorBanner.classList.add("hidden");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
