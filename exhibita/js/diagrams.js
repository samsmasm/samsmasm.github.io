/* Exam diagrams, drawn as SVG and named in data.js (use.diagram, use.own.diagram, know.diagram). Models, not drawn to data. */
(function (root) {
  "use strict";
  var INK = "#1e2a4a", OLD = "#5b6680", BLUE = "#1f5fbf", RED = "#b3410d", GREEN = "#1d7a4c";
  function line(x1, y1, x2, y2, c, dash, w) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (c || INK) + '" stroke-width="' + (w || 2.2) + '"' + (dash ? ' stroke-dasharray="4 4"' : "") + "/>";
  }
  function text(x, y, t, c, anchor) {
    return '<text x="' + x + '" y="' + y + '" fill="' + (c || INK) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : "") + ">" + t + "</text>";
  }
  function arrow(x1, x2, y, c, both) {
    function head(x, d) { return '<path d="M' + x + " " + y + "l" + (-7 * d) + " -4.5v9z\" fill=\"" + c + '"/>'; }
    return line(x1 + (both ? 5 : 0), y, x2 - 5, y, c) + head(x2, 1) + (both ? head(x1, -1) : "");
  }
  function back(x1, x2, y, c) { return line(x1, y, x2 + 5, y, c) + '<path d="M' + x2 + " " + y + 'l7 -4.5v9z" fill="' + c + '"/>'; }
  function axes(right, bottom, yl, xl) {
    return line(45, 20, 45, bottom, INK, 0, 1.6) + line(45, bottom, right, bottom, INK, 0, 1.6) + text(8, 14, yl) + text(right, bottom + 34, xl, INK, "end");
  }
  function sub(a, b) { return a + '<tspan dy="4" font-size="10">' + b + "</tspan>"; }

  var D = {
    lras: {
      w: 350, h: 285,
      alt: "Long-run aggregate supply shifts right from LRAS1 to LRAS2. Real output rises from Y1 to Y2.",
      draw: function () {
        return axes(340, 240, "Price level", "Real GDP") +
          line(80, 60, 310, 215) + text(314, 220, "AD") +
          line(150, 38, 150, 240, OLD) + line(235, 38, 235, 240, BLUE, 0, 3) +
          text(150, 30, sub("LRAS", 1), OLD, "middle") + text(235, 30, sub("LRAS", 2), BLUE, "middle") +
          arrow(157, 228, 62, BLUE) +
          text(244, 66, "Licences ended,", BLUE) + text(244, 82, "tariffs cut", BLUE) +
          line(45, 107, 150, 107, OLD, 1, 1.2) + line(45, 164, 235, 164, OLD, 1, 1.2) +
          text(38, 111, sub("P", 1), INK, "end") + text(38, 168, sub("P", 2), INK, "end") +
          text(150, 256, sub("Y", 1), INK, "middle") + text(235, 256, sub("Y", 2), INK, "middle");
      }
    },
    tariff: {
      w: 385, h: 318,
      alt: "Domestic supply and demand with the world price, a high tariff before 1991 and a lower tariff after. Imports are larger with the lower tariff.",
      draw: function () {
        return axes(375, 245, "Price", "") + text(375, 312, "Quantity", INK, "end") +
          line(60, 225, 270, 45) + text(275, 46, "Domestic S") + line(60, 50, 300, 228) + text(305, 240, "D") +
          line(45, 212, 370, 212, OLD) + text(370, 207, "World price", OLD, "end") +
          line(45, 185, 370, 185, GREEN) + text(370, 180, "After: lower tariff", GREEN, "end") +
          line(45, 150, 370, 150, RED) + text(370, 145, "Before 1991: high tariff", RED, "end") +
          [[147.5, 150, RED], [195, 150, RED], [107, 185, GREEN], [242, 185, GREEN]].map(function (p) { return line(p[0], p[1], p[0], p[2] === RED ? 262 : 286, p[2], 1, 1.2); }).join("") +
          arrow(147.5, 195, 262, RED, 1) + text(100, 266, "Imports before", RED, "end") +
          arrow(107, 242, 286, GREEN, 1) + text(250, 290, "Imports after", GREEN);
      }
    },
    fishing: {
      w: 372, h: 285,
      alt: "Marginal social cost lies above marginal private cost, so with no limit the catch is larger than the best catch for society. A catch limit cuts it back.",
      draw: function () {
        return axes(340, 240, "Price, costs", "Catch of fish") +
          '<path d="M150 107L196 140.5L196 74z" fill="' + RED + '" opacity=".28"/>' +
          line(70, 50, 300, 215) + text(304, 220, "D = MSB") +
          line(70, 215, 290, 85, OLD) + text(286, 78, "MPC", OLD, "middle") +
          line(70, 165, 250, 35, RED) + text(255, 38, "MSC", RED) +
          line(150, 32, 150, 240, BLUE, 0, 3) + text(150, 25, "Catch limit", BLUE, "middle") +
          line(196, 140.5, 196, 240, OLD, 1, 1.2) + back(192, 157, 200, BLUE) +
          text(150, 256, "Best", BLUE, "middle") + text(202, 256, "No limit", OLD, "middle");
      }
    }
  };
  root.ExhibitDiagram = function (name, caption) {
    var d = D[name];
    return '<figure class="diagram"><svg viewBox="0 0 ' + d.w + " " + d.h + '" role="img" aria-label="' + d.alt + '">' + d.draw() + "</svg><figcaption>" + caption + "</figcaption></figure>";
  };
})(window);
