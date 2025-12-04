require([
  "esri/config",
  "esri/WebMap",
  "esri/views/MapView"
], function (esriConfig, WebMap, MapView) {
  // Use your organization's portal
  esriConfig.portalUrl = "https://uhm.maps.arcgis.com";

  // Your web map
  const webmap = new WebMap({
    portalItem: {
      id: "ad961efa343e40b9b402af0e1bf3cc04" // HCPT-style map
    }
  });

  // Basic view; uses webmap's initial extent
  const view = new MapView({
    container: "viewDiv",
    map: webmap
  });

  // The group layer that contains your 15 parent layers
  const GROUP_LAYER_TITLE = "Input Data";

  view.when().then(function () {
    return webmap.when();
  }).then(function () {
    // Try to find the specific group layer by title
    let groupLayer = webmap.allLayers.find(function (lyr) {
      return lyr.type === "group" && lyr.title === GROUP_LAYER_TITLE;
    });

    // Fallback: use the first group layer if the title doesn't match
    if (!groupLayer) {
      groupLayer = webmap.allLayers.find(function (lyr) {
        return lyr.type === "group";
      });

      console.warn(
        "Group layer with title '" + GROUP_LAYER_TITLE +
        "' not found. Using first group layer instead:",
        groupLayer && groupLayer.title
      );
    }

    if (!groupLayer) {
      console.error("No group layer found in this web map.");
      return;
    }

    groupLayer.visible = true; // ensure the group is visible

    const container = document.getElementById("layerRadios");
    container.innerHTML = "";

    // Build one radio button per child of the group
    groupLayer.layers.forEach(function (parentLayer, index) {
      const id = "layer-radio-" + index;

      const row = document.createElement("div");
      row.className = "radio-row";

      const input = document.createElement("calcite-radio-button");
      input.setAttribute("name", "parentLayer");
      input.setAttribute("value", parentLayer.id);
      input.id = id;

      const label = document.createElement("label");
      label.setAttribute("for", id);
      label.textContent = parentLayer.title;

      // Using calcite's internal change event
      input.addEventListener("calciteRadioButtonChange", function () {
        if (input.checked) {
          setActiveParentLayer(groupLayer, parentLayer);
        }
      });

      row.appendChild(input);
      row.appendChild(label);
      container.appendChild(row);
    });

    // Initialize selection: make the first visible, or default to first
    const initiallyVisible =
      groupLayer.layers.find(function (lyr) { return lyr.visible; }) ||
      groupLayer.layers.at(0);

    if (initiallyVisible) {
      setActiveParentLayer(groupLayer, initiallyVisible);

      // Check the corresponding calcite radio
      const radios = container.querySelectorAll("calcite-radio-button");
      radios.forEach(function (rb) {
        if (rb.value === initiallyVisible.id) {
          rb.checked = true;
        }
      });
    }
  });

  // Turn ONE parent on, all others off, including their sublayers
  function setActiveParentLayer(groupLayer, activeLayer) {
    groupLayer.visible = true;

    groupLayer.layers.forEach(function (parentLayer) {
      const isActive = parentLayer.id === activeLayer.id;
      parentLayer.visible = isActive;

      // Handle map image layers / feature layers with sublayers
      if (parentLayer.sublayers && parentLayer.sublayers.length > 0) {
        parentLayer.sublayers.forEach(function (sl) {
          sl.visible = isActive;
        });
      }
    });
  }
});
