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
  /* arrow pointing any way */
  function point(x1, y1, x2, y2, c) {
    var a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return line(x1, y1, x2, y2, c) + '<path d="M4 0l-9 -5v10z" fill="' + c + '" transform="translate(' + x2 + " " + y2 + ") rotate(" + a + ')"/>';
  }
  /* dashed guides from a point to both axes, with labels */
  function guide(x, y, xl, yl) {
    return line(45, y, x, y, OLD, 1, 1.2) + line(x, y, x, 240, OLD, 1, 1.2) + (yl ? text(39, y + 4, yl, INK, "end") : "") + (xl ? text(x, 256, xl, INK, "middle") : "");
  }
  function curve(d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 2.2) + '"/>'; }
  function sub(a, b) { return a + '<tspan dy="4" font-size="10">' + b + "</tspan>"; }

  /* S shifts right along D: used for the yen and for homes */
  function supplyShift(yl, xl, p) {
    return axes(340, 240, yl, xl) + guide(180, 137.5, sub("Q", 1), sub(p, 1)) + guide(210, 158.6, sub("Q", 2), sub(p, 2)) +
      line(70, 60, 290, 215) + text(294, 220, "D") + line(70, 215, 290, 60, OLD) + text(286, 52, sub("S", 1), OLD, "middle") +
      line(130, 215, 325, 77.6, BLUE, 0, 3) + text(326, 70, sub("S", 2), BLUE, "middle") + arrow(260, 308, 88, BLUE);
  }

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
    minwage: {
      w: 350, h: 285,
      alt: "Labour market with a minimum wage W2 above the market wage W1. The quantity of labour demanded, Qd, is less than the quantity supplied, Qs.",
      draw: function () {
        return axes(340, 240, "Wage", "Workers") + guide(180, 137.5, "", sub("W", 1)) + guide(119.7, 95, "Qd", sub("W", 2)) + guide(240.3, 95, "Qs", "") +
          line(70, 60, 290, 215) + text(294, 220, "D") + line(70, 215, 290, 60) + text(294, 62, "S") +
          line(45, 95, 335, 95, BLUE, 0, 3) + text(338, 111, "Minimum wage", BLUE, "end");
      }
    },
    exports: {
      w: 350, h: 300,
      alt: "Domestic market for clothes with a world price above the domestic price. Firms supply more than people at home buy, and the difference is exported.",
      draw: function () {
        return axes(340, 240, "Price", "") + text(340, 294, "Quantity of clothes", INK, "end") +
          line(70, 60, 290, 215) + text(294, 220, "D") + line(70, 215, 290, 60) + text(294, 62, "S") +
          line(45, 95, 335, 95, BLUE, 0, 3) + text(338, 88, "World price", BLUE, "end") +
          line(119.7, 95, 119.7, 262, BLUE, 1, 1.2) + line(240.3, 95, 240.3, 262, BLUE, 1, 1.2) +
          arrow(119.7, 240.3, 262, BLUE, 1) + text(180, 257, "Exports", BLUE, "middle");
      }
    },
    ppc: {
      w: 350, h: 285,
      alt: "The production possibilities curve shifts outwards.",
      draw: function () {
        return axes(340, 240, "Capital goods", "Consumer goods") +
          curve("M45 120A145 120 0 0 1 190 240", OLD) + curve("M45 50A255 190 0 0 1 300 240", BLUE, 3) +
          text(118, 222, sub("PPC", 1), OLD, "middle") + text(262, 118, sub("PPC", 2), BLUE) + point(156, 149, 212, 114, BLUE);
      }
    },
    oil: {
      w: 350, h: 285,
      alt: "World oil market with steep, price inelastic supply. When demand falls from D1 to D2, the price falls a lot and the quantity only a little.",
      draw: function () {
        return axes(340, 240, "Price of oil", "Quantity of oil") + line(45, 120.3, 193, 120.3, OLD, 1, 1.2) + line(45, 172.8, 182, 172.8, OLD, 1, 1.2) +
          text(39, 124, sub("P", 1), INK, "end") + text(39, 177, sub("P", 2), INK, "end") +
          line(168, 238, 210, 40) + text(214, 44, "S") +
          line(90, 50, 310, 200, OLD) + text(314, 205, sub("D", 1), OLD) + line(60, 89.5, 262, 227.3, RED, 0, 3) + text(267, 230, sub("D", 2), RED) +
          point(262, 172, 224, 192, RED);
      }
    },
    recgap: {
      w: 350, h: 300,
      alt: "AD shifts right only a little, from AD1 to AD2. Output rises from Y1 to Y2 but stays below full employment output Yf.",
      draw: function () {
        return axes(340, 240, "Price level", "Real GDP") +
          line(150.3, 164.4, 150.3, 240, OLD, 1, 1.2) + line(166.2, 154.4, 166.2, 240, OLD, 1, 1.2) +
          line(70, 215, 300, 70) + text(304, 72, "SRAS") + line(250, 38, 250, 240) + text(250, 30, "LRAS", INK, "middle") +
          line(66, 95, 215, 217.6, OLD) + text(192, 233, sub("AD", 1), OLD, "end") + line(76, 80, 258, 230, BLUE, 0, 3) + text(263, 234, sub("AD", 2), BLUE) +
          text(153, 256, sub("Y", 1), INK, "end") + text(160, 256, sub("Y", 2)) + text(250, 256, "Yf", INK, "middle") +
          arrow(168, 249, 266, RED, 1) + text(208, 284, "Gap remains", RED, "middle");
      }
    },
    forex: {
      w: 350, h: 285,
      alt: "Market for yen. Supply shifts right from S1 to S2 and the exchange rate falls from e1 to e2.",
      draw: function () { return supplyShift("Value of the yen in US dollars", "Quantity of yen", "e"); }
    },
    housing: {
      w: 350, h: 285,
      alt: "Market for homes. Supply shifts right from S1 to S2, so the price falls from P1 to P2 and the quantity rises.",
      draw: function () { return supplyShift("Price of homes", "Quantity of homes", "P"); }
    },
    adleft: {
      w: 360, h: 285,
      alt: "Aggregate demand shifts left from AD1 to AD2. The price level is lower and real GDP is lower.",
      draw: function () {
        return axes(340, 240, "Price level", "Real GDP") + guide(220, 120.4, sub("Y", 1), sub("P", 1)) + guide(165, 155.1, sub("Y", 2), sub("P", 2)) +
          line(70, 215, 300, 70) + text(304, 72, "SRAS") + line(110, 32.4, 320, 200.4, OLD) + text(324, 205, sub("AD", 1), OLD) +
          line(75, 83.1, 260, 231, BLUE, 0, 3) + text(265, 234, sub("AD", 2), BLUE) + back(170, 92, 88, BLUE);
      }
    },
    costpush: {
      w: 360, h: 285,
      alt: "Short-run aggregate supply shifts left from SRAS1 to SRAS2. The price level rises and real GDP falls.",
      draw: function () {
        return axes(340, 240, "Price level", "Real GDP") + guide(210.7, 157.9, sub("Y", 1), sub("P", 1)) + guide(167.9, 128.1, sub("Y", 2), sub("P", 2)) +
          line(70, 60, 300, 220) + text(304, 224, "AD") + line(110, 225, 310, 91.7, OLD) + text(312, 90, sub("SRAS", 1), OLD) +
          line(60, 200, 262, 65.3, RED, 0, 3) + text(262, 58, sub("SRAS", 2), RED) + back(258, 210, 112, RED);
      }
    },
    fdi: {
      w: 365, h: 285,
      alt: "Aggregate demand and long-run aggregate supply both shift right. Real GDP rises from Y1 to Y2.",
      draw: function () {
        return axes(340, 240, "Price level", "Real GDP") + line(45, 120, 235, 120, OLD, 1, 1.2) + text(39, 124, "P", INK, "end") +
          line(150, 38, 150, 240, OLD) + text(150, 30, sub("LRAS", 1), OLD, "middle") + line(235, 38, 235, 240, BLUE, 0, 3) + text(235, 30, sub("LRAS", 2), BLUE, "middle") +
          line(80, 71, 260, 197, OLD) + text(264, 202, sub("AD", 1), OLD) + line(135, 50, 325, 183, BLUE, 0, 3) + text(329, 188, sub("AD", 2), BLUE) +
          arrow(157, 228, 218, BLUE) + text(150, 256, sub("Y", 1), INK, "middle") + text(235, 256, sub("Y", 2), INK, "middle");
      }
    },
    infant: {
      w: 385, h: 285,
      alt: "A new firm's average cost starts above the world price and falls below it as output grows.",
      draw: function () {
        return axes(375, 240, "Cost per unit", "Output, over time") +
          line(45, 150, 372, 150, OLD) + text(372, 144, "World price", OLD, "end") +
          curve("M68 45C95 150 170 195 300 204", BLUE, 3) + text(305, 208, "Average cost", BLUE) +
          text(100, 62, "Costs too high at first:", RED) + text(100, 78, "needs protection", RED) + text(205, 173, "Can compete", GREEN);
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
