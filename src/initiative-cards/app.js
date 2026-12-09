(function(){
  "use strict";
  var DRAFT = "pf2e-init-draft-v1", LIB_LOCAL = "pf2e-init-lib", SEL = "pf2e-init-sel";
  var $ = function(id){ return document.getElementById(id); };
  var pane = $("pane"), cardbox = $("cardbox"), phFile = $("phFile");
  var ZOOMS = [.75, 1, 1.25, 1.5, 2, 2.5];
  var NSK = 10;
  var SKILLS = ["Acrobatics","Arcana","Athletics","Crafting","Deception","Diplomacy","Intimidation","Medicine",
    "Nature","Occultism","Performance","Religion","Society","Stealth","Survival","Thievery"];
  var FIELDS = ["name","ac","hp","fort","ref","will","per","recall"];
  var IRW = [["immune","Imm"],["resist","Res"],["weak","Weak"]];
  /* Movement types, in the order they print. Each gets a small glyph (foot, wing, shovel, ladder, fin)
     (10-unit boxes, filled paths — drawn the same way on screen and in the PDF). */
  var SPEEDS = [["land","Walk"],["fly","Fly"],["burrow","Burrow"],["climb","Climb"],["swim","Swim"]];
  var SPNAME = {}; SPEEDS.forEach(function(s){ SPNAME[s[0]] = s[1]; });
  /* Senses: [key, name, printed label, takes a range]. The common ones first; "other" carries its own label.
     Names follow the Monster Core / Bestiary glossary (Archives of Nethys creature abilities). */
  var SENSES = [
    ["darkvision","Darkvision","Darkvision",false], ["greater-darkvision","Greater Darkvision","Greater Darkvision",false],
    ["low-light","Low-Light Vision","Low-Light Vision",false], ["scent","Scent","Scent",true], ["tremorsense","Tremorsense","Tremorsense",true],
    ["all-around","All-Around Vision","All-Around Vision",false], ["bloodsense","Bloodsense","Bloodsense",true],
    ["echolocation","Echolocation","Echolocation",true], ["infrared","Infrared Vision","Infrared Vision",false],
    ["lifesense","Lifesense","Lifesense",true], ["magic-sense","Magic Sense","Magic Sense",true], ["mist-vision","Mist Vision","Mist Vision",false],
    ["motion-sense","Motion Sense","Motion Sense",true], ["painsight","Painsight","Painsight",false], ["see-invisibility","See Invisibility","See Invisibility",false],
    ["spiritsense","Spiritsense","Spiritsense",true], ["thoughtsense","Thoughtsense","Thoughtsense",true], ["truesight","Truesight","Truesight",false],
    ["wavesense","Wavesense","Wavesense",true],
    ["other","Other","",true]
  ];
  var SENSE = {}; SENSES.forEach(function(s){ SENSE[s[0]] = {name:s[1], label:s[2], ranged:s[3]}; });
  var COMMON_SENSES = ["darkvision","low-light","scent","tremorsense","greater-darkvision"];
  /* Strike marks, set in the modifier box beside the bonus: a sword for melee, a bow for ranged. */
  var ATKICO = {
    melee:"M10,0 L9.6,2.2 L4.1,7.7 L2.3,5.9 L7.8,0.4 Z M0.9,5.1 L1.8,4.2 L5.8,8.2 L4.9,9.1 Z M2.1,7.1 L2.9,7.9 L0.8,10 L0,9.2 Z",
    ranged:"M2.2,0.2 C8.4,1.4 8.4,8.6 2.2,9.8 L2.2,8.6 C6.8,7.5 6.8,2.5 2.2,1.4 Z M1.6,0.8 L2.3,0.8 L2.3,9.2 L1.6,9.2 Z M0,4.7 L8.6,4.7 L8.6,4 L10,5 L8.6,6 L8.6,5.3 L0,5.3 Z"
  };
  /* a heater shield, for a defensive reaction's box */
  var SHIELD = "M5,0.3 L9.3,1.7 C9.3,6.1 7.6,8.5 5,9.7 C2.4,8.5 0.7,6.1 0.7,1.7 Z";
  /* The reaction mark, the same swoosh the item, feat and hazard cards draw: a band along three
     quarters of an ellipse, thin at the tail, thick at the head, head pointing left. 24-unit box,
     kept as one path so the screen and the PDF draw the same shape. It sits in front of the name. */
  var SWOOSH = (function(){
    var cx = 13, cy = 11.5, rx = 10, ry = 8.5, a0 = 215, a1 = 480, n = 48, outer = [], inner = [];
    var f = function(v){ return Math.round(v * 100) / 100; };
    for(var i = 0; i <= n; i++){
      var t = i / n, a = (a0 + (a1 - a0) * t) * Math.PI / 180, w = 0.6 + 4.6 * t;
      outer.push([f(cx + rx * Math.cos(a)), f(cy + ry * Math.sin(a))]);
      inner.unshift([f(cx + (rx - w) * Math.cos(a)), f(cy + (ry - w) * Math.sin(a))]);
    }
    var ah = a1 * Math.PI / 180, w1 = 0.6 + 4.6;
    var bx = cx + (rx - w1 / 2) * Math.cos(ah), by = cy + (ry - w1 / 2) * Math.sin(ah);
    var dx = -rx * Math.sin(ah), dy = ry * Math.cos(ah), L = Math.hypot(dx, dy); dx /= L; dy /= L;
    var px = -dy, py = dx, s = 4.6, len = 7;
    var head = [[f(bx + dx * len), f(by + dy * len)], [f(bx + px * s), f(by + py * s)], [f(bx - px * s), f(by - py * s)]];
    var d = function(pts){ return "M" + pts.map(function(p){ return p.join(","); }).join(" L") + " Z"; };
    return d(outer.concat(inner)) + " " + d(head);
  })();
  /* Action-cost marks, the same shapes the item, feat and hazard cards draw (after the Paizo glyphs,
     drawn here, never a font — Paizo's icon font may not be redistributed): a small diamond notched
     with a thick chevron, one more chevron per extra action; a hollow-cut diamond for a free action;
     the swoosh for a reaction; and, for a passive ability, a solid diamond with a P cut out of it.
     Every mark is 24 units tall and as wide as it needs (w). Each is a list of filled layers; a
     "paper" layer is the white cut-out. Kept as M/L/C/Z paths so the screen and the PDF match. */
  var COSTICO = (function(){
    var f = function(v){ return Math.round(v * 1000) / 1000; };
    var poly = function(pts){ return "M" + pts.map(function(q){ return f(q[0]) + "," + f(q[1]); }).join(" L") + " Z"; };
    /* a polyline (x+1,3) (x+10,12) (x+1,21) stroked 5.2 wide with a mitred corner and square-cut
       ends, as the outline of the stroke */
    var chevron = function(x0, y0, x1, y1, x2, y2, sw){
      var h = sw / 2, o = h / Math.SQRT2, mt = h * Math.SQRT2;
      return poly([[x0 + o, y0 - o], [x1 + mt, y1], [x2 + o, y2 + o], [x2 - o, y2 - o], [x1 - mt, y1], [x0 - o, y0 + o]]);
    };
    var chev = function(x){ return chevron(x + 1, 3, x + 10, 12, x + 1, 21, 5.2); };
    var dot = poly([[5, 7.5], [9.5, 12], [5, 16.5], [0.5, 12]]);
    var big = poly([[12, 0.5], [23.5, 12], [12, 23.5], [0.5, 12]]);
    var ink = function(p){ return {p:p}; }, paper = function(p){ return {p:p, paper:true}; };
    return {
      "1":{w:24, layers:[ink(dot), ink(chev(10))]},
      "2":{w:35, layers:[ink(dot), ink(chev(10)), ink(chev(21))]},
      "3":{w:46, layers:[ink(dot), ink(chev(10)), ink(chev(21)), ink(chev(32))]},
      free:{w:24, layers:[ink(big), paper(poly([[7.5, 8.5], [11, 12], [7.5, 15.5], [4, 12]])), paper(chevron(10.5, 6, 16.5, 12, 10.5, 18, 3.4))]},
      reaction:{w:24, layers:[ink(SWOOSH)]},
      passive:{w:24, layers:[ink(big),
        paper("M7.9,5.8 L13,5.8 C15,5.8 16.2,7.3 16.2,9.6 C16.2,11.9 15,13.4 13,13.4 L10.4,13.4 L10.4,18.2 L7.9,18.2 Z"),
        ink("M10.4,7.9 L12.7,7.9 C13.6,7.9 14.1,8.6 14.1,9.6 C14.1,10.6 13.6,11.3 12.7,11.3 L10.4,11.3 Z")]}
    };
  })();
  var COST_KEY = {"1":"1", "2":"2", "3":"3", free:"free", f:"free", reaction:"reaction", r:"reaction"};
  /* the mark a row carries before its name, or null */
  function rowMark(e){
    if(e.k === "action") return COSTICO[COST_KEY[e.c] || "1"];
    if(e.k === "reaction") return COSTICO.reaction;
    if(e.k === "passive") return COSTICO.passive;
    return null;
  }
  var MARK_EM = 0.72;   /* a mark's height, in the row's type size (the CSS .rico carries the same) */
  function markSvg(g){
    return '<svg class="rico" viewBox="0 0 ' + g.w + ' 24" aria-hidden="true">' +
      g.layers.map(function(l){ return '<path' + (l.paper ? ' class="pp"' : '') + ' d="' + l.p + '"/>'; }).join("") + '</svg>';
  }
  var SPICO = {
    land:"M0.6,8.4 L0.6,3.2 C0.6,2.3 1.2,1.7 2.1,1.7 L3.1,1.7 C3.9,1.8 4.5,2.4 4.8,3.2 C5.4,4.8 6.9,5.6 8.5,6.3 C9.4,6.7 9.8,7.2 9.8,7.9 L9.8,8.4 Z M0.6,8.75 L9.8,8.75 L9.8,10 L4.2,10 L4.2,9.45 L2.7,9.45 L2.7,10 L0.6,10 Z",
    fly:"M0,9.2 C0.8,4.2 4,1 10,0.4 C8.6,1.9 7.6,3 6.7,3.7 L8.8,3.5 C7.7,4.9 6.5,5.7 5.3,6.1 L7.1,6.3 C5.6,7.8 3.6,8.9 0,9.2 Z",
    burrow:"M8.39,0 L10,1.61 L9.2,2.41 L8.76,1.97 L4.89,5.84 L4.16,5.11 L8.03,1.24 L7.59,0.8 Z M2.77,3.72 L6.28,7.23 L4.67,8.83 C3.5,10 1.9,9.85 1.02,8.98 C0.15,8.1 0,6.5 1.17,5.33 Z",
    climb:"M1.2,0 L2.6,0 L2.6,10 L1.2,10 Z M7.4,0 L8.8,0 L8.8,10 L7.4,10 Z M2.6,1.5 L7.4,1.5 L7.4,2.6 L2.6,2.6 Z M2.6,4.5 L7.4,4.5 L7.4,5.6 L2.6,5.6 Z M2.6,7.5 L7.4,7.5 L7.4,8.6 L2.6,8.6 Z",
    swim:"M0,10 C1.2,5.6 3.4,2.2 7.2,0 C7.3,3.6 8.4,7 10,10 Z"
  };

  /* ---------------- geometry, in points, measured from the reference card ----------------
     The card is 2.6 x 7.8 in. The stat half is laid out from the fold; the same numbers
     place the boxes on screen (CSS) and in the PDF. The top is packed a little tighter
     than the reference, and the Perception box keeps its senses to two lines so the row list
     holds ten: reactions, actions, spells and skills. */
  var G = {
    W:187.2, H:561.6, HALF:280.8,
    name:{x:4, y:4, w:177.2, h:18, size:15},
    rule:{x:24, y:24.5, w:139.2, h:2},
    traits:{x:6, y:22.6, w:175.2, h:8.4, size:6.6},   /* the line under the name; it takes the rule's band when the creature has traits */
    hdr:{y:31, h:15.5, w:48, xs:[5, 69.6], size:10.4},   /* the Speed header is centred over whichever frame is in use */
    shield:{x:10.4, y:50, w:36, h:40, path:"M18,1 C23,4 30,3 36,5 L36,20 C36,31 27,37 18,40 C9,37 0,31 0,20 L0,5 C6,3 13,4 18,1 Z"},
    heart:{x:73.6, y:51, w:40, h:38, path:"M20,37 C12,30 0,22 0,11 C0,5 4.5,1 10,1 C14.5,1 18,3.5 20,7.5 C22,3.5 25.5,1 30,1 C35.5,1 40,5 40,11 C40,22 28,30 20,37 Z"},
    big:{size:20, baseline:26},
    /* speeds: the frame grows with the count. One speed sits alone, centred, in a narrow frame. With more,
       the walking speed takes the arrow point and the others fill the space to its left, fastest first:
       two or three speeds use the medium frame (two speeds stack as equals, faster first; three put the
       extras on the left), four or
       five the wide one with a 2x2 grid (top right, bottom right, top left, bottom left). */
    spd:{y:50, h:40, tiers:[
      {n:1, x:148, w:34, path:"M0,0 L24,0 L34,20 L24,40 L0,40 Z", point:{x:1.5, y:0, w:29, h:40, size:14}, grid:{}},
      {n:2, x:132, w:50, path:"M0,0 L36,0 L50,20 L36,40 L0,40 Z", point:{x:21, y:0, w:25, h:40, size:13}, pair:[{x:2, y:0, w:38, h:20, size:11}, {x:2, y:20, w:38, h:20, size:11}], grid:{
        1:[{x:2, y:0, w:19, h:40, size:10}],
        2:[{x:2, y:0, w:19, h:20, size:9}, {x:2, y:20, w:19, h:20, size:9}]}},
      {n:4, x:124, w:58, path:"M0,0 L44,0 L58,20 L44,40 L0,40 Z", point:{x:29, y:0, w:25, h:40, size:13}, grid:{
        4:[{x:15.5, y:0, w:13.5, h:20, size:7.5}, {x:15.5, y:20, w:13.5, h:20, size:7.5}, {x:2, y:0, w:13.5, h:20, size:7.5}, {x:2, y:20, w:13.5, h:20, size:7.5}]}}
    ]},
    /* the left column (immunities, saves, recall) is 58 wide, leaving the rows room for long ability names */
    irw:{x:4.3, y:92, w:58, h:24, max:74, size:7, lh:7.6, pad:1.5},   /* grows from h to max as it fills; the saves and recall box move down */
    skills:{x:65, y:130, labelW:92.5, gap:3, boxW:22.5, rowH:14.8, n:NSK, size:11, baseline:11},
    saves:{x:4.3, y:122, w:58, labelW:28, rowH:20, size:12, lblSize:11.5, baseline:14},
    per:{x:78, y:92, w:105, capH:17, rowH:16, labelW:56, labelSize:8.8, senseSize:7, senseLh:7.8},
    rec:{x:4.3, y:188, w:58, capH:18, rowH:22, capSize:11.5},
    img:{pad:4}
  };

  var EXAMPLE = {
    name:"Tooth Fairy Swarm", ac:"18", hp:"28", speeds:[{t:"land", v:"10"}, {t:"fly", v:"40"}], fort:"+5", ref:"+10", will:"+7",
    per:"+8", senses:[{t:"greater-darkvision"}, {t:"other", l:"painsight"}], recall:"Nature 18",
    immune:"grabbed, precision, prone, restrained, swarm mind", resist:"bludg. 2, pierc. 5, slash. 5",
    weak:"area damage 5, cold iron 5, splash damage 5",
    skills:[{n:"Acrobatics", m:"+10"}, {n:"Stealth", m:"+10"}, {n:"Thievery", m:"+12"}],
    imgScale:100
  };

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  /* Art from another origin (the cloud library) needs CORS to reach the PDF canvas; local and data: art does not. */
  function cors(src){ return /^https?:/i.test(src) ? ' crossorigin="anonymous"' : ""; }
  function pt(v){ return (Math.round(v * 100) / 100) + "pt"; }
  function pos(x, y, w, h){ return 'style="left:' + pt(x) + ';top:' + pt(y) + ';width:' + pt(w) + ';height:' + pt(h) + '"'; }

  /* ---------------- the card as markup: editable in the editor, static elsewhere ---------------- */
  /* flipped: the picture half printed upside down, so it reads right way up once the card is folded into a tent */
  function cardHtml(d, edit, opts){
    opts = opts || {}; var flipped = !!opts.flip;
    /* no immunities, resistances or weaknesses: the strip is left off a printed card and the blocks below close up */
    /* the strip keeps its place (the layout stays steady); with nothing in it, its box isn't drawn */
    var showIrw = true, dy = 0;
    d = d || {};
    var ce = edit ? ' contenteditable="true" spellcheck="false"' : '';
    var fld = function(name, cls, ph, extra){
      return '<span class="fld ' + cls + '" data-f="' + name + '"' + ce + (edit && ph ? ' data-ph="' + ph + '"' : '') + (extra || '') + '>' + esc(d[name]) + '</span>';
    };
    var ico = function(g, cls){
      return '<svg class="ico ' + cls + '" viewBox="0 0 ' + g.w + ' ' + g.h + '" ' + pos(g.x, g.y, g.w, g.h) + ' aria-hidden="true"><path d="' + g.path + '"/></svg>';
    };
    var src = d.image || d.imageUrl || (d.imageId ? "/_blob/" + d.imageId : "");
    var scale = (d.imgScale || 100) / 100;
    var sp = normSpeeds(d), sg = placeSpeeds(sp).g;   /* the speed frame is sized to the number of speeds */
    var tl = normTraits(d);
    var s = G.skills, sv = G.saves, p = G.per, r = G.rec;
    var rows = cardRows(d), skills = "";
    for(var i = 0; i < NSK; i++) skills += rowHtml(rows[i] || {k:"skill", n:"", m:"", c:"", lvl:0}, i, edit);
    return '<article class="card">' +
      '<div class="half top"><div class="photo' + (src ? " has-img" : "") + (flipped ? " flip" : "") + '"' + (edit ? ' id="photo"' : "") + ' style="--img-scale:' + scale + '"' + (edit ? ' tabindex="0" role="button" aria-label="Add a picture"' : '') + '>' +
        (src ? '<img alt=""' + cors(src) + ' src="' + esc(src) + '">' : '') +
        (edit ? '<span class="ph-hint">Drop picture<br>or tap</span>' : '') + '</div></div>' +
      '<div class="half stats">' +
        fld("name", "c-name fit", "Creature name", " " + pos(G.name.x, G.name.y, G.name.w, G.name.h)) +
        (tl.length
          ? '<div class="traits fit"' + (edit ? ' id="traitLine" tabindex="0" role="button" aria-label="Edit traits"' : '') + ' ' + pos(G.traits.x, G.traits.y, G.traits.w, G.traits.h) + '>' + traitsHtml(tl) + '</div>'
          : '<div class="rule" ' + pos(G.rule.x, G.rule.y, G.rule.w, G.rule.h) + '></div>' +
            (edit ? '<div class="traits add" id="traitLine" tabindex="0" role="button" aria-label="Add traits" ' + pos(G.traits.x, G.traits.y, G.traits.w, G.traits.h) + '>+ traits</div>' : '')) +
        ["AC","HP","Speed"].map(function(t, k){ return '<div class="hdr" ' + pos(G.hdr.xs.concat(sg.hdrX)[k], G.hdr.y, G.hdr.w, G.hdr.h) + '>' + t + '</div>'; }).join("") +
        ico(G.shield, "shield") + ico(G.heart, "heart") + ico(sg, "speed") +
        fld("ac", "big fit", "", " " + pos(G.shield.x, G.shield.y + 7, G.shield.w, 26)) +
        fld("hp", "big fit", "", " " + pos(G.heart.x + 7, G.heart.y + 6, G.heart.w - 14, 26)) +
        '<div class="spdwrap" ' + pos(sg.x, sg.y, sg.w, sg.h) + '>' + speedsHtml(sp, edit) + '</div>' +
        '<div class="skills" ' + pos(s.x, s.y + dy, s.labelW + s.gap + s.boxW, s.rowH * NSK).replace(/"$/, ';--rowh:' + pt(s.rowH) + ';--skfs:' + pt(s.size) + '"') + '>' + skills + '</div>' +
        '<div class="tbl" ' + pos(sv.x, sv.y + dy, sv.w, sv.rowH * 3) + '>' +
          [["Fort","fort"],["Ref","ref"],["Will","will"]].map(function(q){ return '<div><span class="lbl">' + q[0] + '</span><span class="val">' + fld(q[1], "fit", "") + '</span></div>'; }).join("") +
        '</div>' +
        '<div class="blk per" ' + pos(p.x, p.y + dy, p.w, p.capH + p.rowH) + '>' +
          '<div class="prow" style="height:' + pt(p.capH) + ';grid-template-columns:' + pt(p.labelW) + ' 1fr"><span class="lbl">Perception</span><span class="val">' + fld("per", "fit", "") + '</span></div>' +
          '<div class="senses"' + (edit ? ' id="senseLine" tabindex="0" role="button" aria-label="Edit senses"' : '') + '>' + sensesHtml(normSenses(d)) + '</div></div>' +
        '<div class="blk rec" ' + pos(r.x, r.y + dy, r.w, r.capH + r.rowH) + '><span class="cap" style="height:' + pt(r.capH) + '">Recall info</span>' +
          '<div class="row">' + fld("recall", "fit", "Skill DC") + '</div></div>' +
        (showIrw ? '<div class="irw' + (hasIrw(d) ? '' : ' no-irw') + '" ' + pos(G.irw.x, G.irw.y, G.irw.w, G.irw.h) + '><div class="irw-in">' +
          irwHtml(d) + '</div></div>' : '') +
      '</div></article>';
  }
  /* ---------------- the ten rows: reactions, actions, passives, spells, then skills ----------------
     The card's row block is one ordered list, not a skill list: reactions first, then actions,
     then passive abilities, then spells lowest rank first, then skills by modifier, highest first. Whatever doesn't fit
     is still kept on the card's record and listed in the editor under the rows panel.
     Stored as `extras` (everything that isn't a skill) alongside the existing `skills`. */
  var ORD = ["1st","2nd","3rd","4th","5th","6th","7th","8th","9th","10th"];
  /* an earlier artifact build stored `attacks` ({k:"melee"|"ranged", hit, dmg} or {k:"reaction", n});
     read them as rows when a card has no `extras` yet */
  function oldAttacks(d){
    return (Array.isArray(d.attacks) ? d.attacks : []).map(function(a){
      if(!a) return null;
      if(a.k === "reaction") return {k:"reaction", c:"reaction", n:a.n || "Reaction", m:"", lvl:0, a:a.role === "def" ? "def" : "off"};
      if(a.k === "melee" || a.k === "ranged") return {k:"action", c:"1", n:"Strike", m:a.hit || "", lvl:0, a:a.k, d:diceOf(a.dmg)};
      return null;
    }).filter(Boolean);
  }
  /* the dice a row prints between its name and its box: just the NdX, e.g. "4d6" out of "4d6+8 fire" */
  /* the damage an import puts in a row's detail: the dice and any flat modifier, e.g. "2d8+4" out of "2d8+4 fire" */
  function diceOf(s){
    var q = /(\d+)\s*d\s*(\d+)(?:\s*([+-])\s*(\d+))?/i.exec(String(s || ""));
    return q ? q[1] + "d" + q[2] + (q[3] ? q[3] + q[4] : "") : "";
  }
  /* A row's detail, printed small between its name and its box: whatever the GM types — damage with
     its modifier ("2d8+6"), a rider ("grab on hit"), the check it forces ("Reflex DC 18"). Kept short. */
  function detailOf(s){ return String(s || "").replace(/\s+/g, " ").trim().slice(0, 40); }
  /* a reaction with no stance given: defensive if its name reads like one, offensive otherwise */
  function reactStance(n){ return /shield|block|deflect|parry|dodge|ward|guard|wriggle|evade|retreat|protect|brace|sidestep|avoid|escape/i.test(n || "") ? "def" : "off"; }
  /* Archives of Nethys copies its action icons as text — "[one-action]", "[two-actions]", "[reaction]"…
     Read as the parser's short tokens, and never left in a name (cards saved before this kept them). */
  var COST_WORDS = [[/\[(?:one|single|1)[- ]actions?\]|◆(?!◆)/gi, "[1]"], [/\[(?:two|2)[- ]actions?\]|◆◆(?!◆)/gi, "[2]"],
    [/\[(?:three|3)[- ]actions?\]|◆◆◆/gi, "[3]"], [/\[free[- ]actions?\]|◇/gi, "[free]"], [/\[reactions?\]|⬲/gi, "[reaction]"]];
  function costTokens(s){
    s = String(s || "");
    /* longest runs first, so ◆◆◆ isn't read as three single diamonds */
    [2, 1, 0, 3, 4].forEach(function(i){ s = s.replace(COST_WORDS[i][0], " " + COST_WORDS[i][1] + " "); });
    return s.replace(/[ \t]{2,}/g, " ");
  }
  function stripCost(n){
    return costTokens(n).replace(/\s*\[(?:\d|free|reaction)\]\s*/gi, " ").replace(/\s+/g, " ").trim();
  }
  function normExtras(d){
    return (Array.isArray(d.extras) ? d.extras : oldAttacks(d)).map(function(e){
      e = e || {};
      var k = e.k || "action";
      var a = k === "reaction" ? (e.a === "def" || e.a === "off" ? e.a : reactStance(e.n))
            : k === "action" && (e.a === "melee" || e.a === "ranged") ? e.a : "";
      return {k:k, n:stripCost(e.n), m:e.m || "", c:e.c || "", lvl:+e.lvl || 0, a:a,
              d:k !== "skill" ? detailOf(e.d) : ""};
    }).filter(function(e){ return e.n || e.m; });
  }
  /* what sits in a row's box beside the bonus: a bow or sword on a Strike, a sword (offensive) or
     shield (defensive) on a reaction. All in 10-unit boxes. */
  function boxIcon(e){
    if(e.k === "reaction") return e.a === "def" ? SHIELD : ATKICO.melee;
    if(e.k === "action" && ATKICO[e.a]) return ATKICO[e.a];
    return "";
  }
  function boxTitle(e){
    if(e.k === "reaction") return e.a === "def" ? "Defensive reaction" : "Offensive reaction";
    return e.a === "ranged" ? "Ranged Strike" : "Melee Strike";
  }
  function modNum(m){ var v = parseFloat(String(m || "").replace(/[^0-9+-.]/g, "")); return isNaN(v) ? -999 : v; }
  /* the whole list in print order; the first NSK are the ones the card has room for */
  function cardRows(d){
    var ex = normExtras(d), out = [];
    var take = function(f){ ex.filter(f).forEach(function(e){ out.push(e); }); };
    take(function(e){ return e.k === "reaction"; });
    take(function(e){ return e.k === "action"; });
    take(function(e){ return e.k === "passive"; });
    ex.filter(function(e){ return e.k === "spell"; })
      .sort(function(a, b){ return (a.lvl || 0) - (b.lvl || 0); })
      .forEach(function(e){ out.push(e); });
    (d.skills || []).filter(function(s){ return s && (s.n || s.m); })
      .slice().sort(function(a, b){ return modNum(b.m) - modNum(a.m) || String(a.n).localeCompare(String(b.n)); })
      .forEach(function(s){ out.push({k:"skill", n:s.n, m:s.m, c:"", lvl:0}); });
    return out;
  }
  function rowLabel(e){
    if(e.k === "spell" && e.lvl) return ORD[e.lvl - 1] || (e.lvl + "th");
    return "";
  }
  function rowHtml(e, i, edit){
    var ce = edit ? ' contenteditable="true" spellcheck="false"' : '';
    /* before the name: the action-cost mark, the reaction swoosh, the passive P, or a spell's rank */
    var g = rowMark(e);
    var mark = g ? markSvg(g) : (rowLabel(e) ? '<span class="rlvl">' + rowLabel(e) + '</span>' : "");
    /* after the name, before the box: the damage dice */
    var dice = e.d || (edit && e.k !== "skill" && e.n)
      ? '<span class="fld fit rdice" data-f="sk' + i + 'd"' + ce + (edit ? ' data-ph="+ detail" title="Damage with its modifier, on-hit effects, the save it forces…"' : '') + '>' + esc(e.d) + '</span>' : "";
    var mod = '<span class="fld fit m" data-f="sk' + i + 'm"' + ce + '>' + esc(e.m) + '</span>';
    var bi = boxIcon(e);
    if(bi)
      mod = '<span class="mbox' + (e.k === "reaction" ? " rx" : "") + '" title="' + boxTitle(e) + (edit && e.k === "reaction" ? " — click to switch" : "") + '">' +
        '<svg class="aico" viewBox="0 0 10 10" aria-hidden="true"><path d="' + bi + '"/></svg>' + mod + '</span>';
    return '<div class="sk' + (e.k !== "skill" ? " ex" : "") + '" data-i="' + i + '">' +
      '<span class="ncell">' + mark + '<span class="fld fit n" data-f="sk' + i + 'n"' + ce + (edit ? ' data-ph="skill"' : '') + '>' + esc(e.n) + '</span>' + dice + '</span><span></span>' +
      mod + '</div>';
  }
  /* ---------------- traits: the line under the creature's name ----------------
     Stored as a list of names in print order — rarity, size, legacy alignment, then types, which is
     the order a stat block uses. TRAIT_DATA (traits.js) carries the vocabulary and, per trait, the
     companions it most often appears with, so the picker can suggest from what is already chosen. */
  var TRAIT_KIND = {}, TRAIT_ALL = [], TRAIT_GROUPS = [];
  (function(){
    if(typeof TRAIT_DATA === "undefined") return;
    TRAIT_DATA.order.split(",").forEach(function(k){
      var list = (TRAIT_DATA[k] || "").split(",").filter(Boolean);
      list.forEach(function(t){ TRAIT_KIND[t.toLowerCase()] = k; });
      TRAIT_GROUPS.push({k:k, label:{r:"Rarity", s:"Size", a:"Alignment (legacy)", t:"Type"}[k] || k, list:list});
      TRAIT_ALL = TRAIT_ALL.concat(list);
    });
  })();
  var TRAIT_CANON = {}; TRAIT_ALL.forEach(function(t){ TRAIT_CANON[t.toLowerCase()] = t; });
  function traitName(t){ return TRAIT_CANON[String(t).toLowerCase()] || titleCase(String(t)); }
  function traitRank(t){ var k = TRAIT_KIND[String(t).toLowerCase()] || "t"; return "rsat".indexOf(k); }
  /* rarity, size, alignment, then types; within a group, the order they were added */
  function sortTraits(list){
    var seen = {}, out = [];
    list.forEach(function(t){ var n = traitName(t); if(n && !seen[n.toLowerCase()]){ seen[n.toLowerCase()] = 1; out.push(n); } });
    return out.map(function(t, i){ return {t:t, i:i}; })
      .sort(function(a, b){ return (traitRank(a.t) - traitRank(b.t)) || (a.i - b.i); })
      .map(function(x){ return x.t; });
  }
  function normTraits(d){ return sortTraits(Array.isArray(d.traits) ? d.traits : []); }
  function traitsHtml(list){
    return list.map(function(t){ return '<span class="tr">' + esc(t) + '</span>'; }).join('<span class="sep">|</span>');
  }
  /* Suggestions: every companion of a chosen trait, scored by how strongly it goes with it, with the
     common traits as the fallback when nothing is chosen yet. Already-chosen traits drop out. */
  function traitSuggestions(have, n){
    var near = (typeof TRAIT_DATA !== "undefined" && TRAIT_DATA.near) || {}, score = {};
    /* rarity goes with everything, so it doesn't steer the suggestions */
    have.filter(function(t){ return TRAIT_KIND[String(t).toLowerCase()] !== "r"; }).forEach(function(t){
      (near[traitName(t)] || "").split(",").filter(Boolean).forEach(function(c, i){
        score[c] = (score[c] || 0) + (10 - i);
      });
    });
    var out = Object.keys(score).sort(function(a, b){ return score[b] - score[a] || TRAIT_ALL.indexOf(a) - TRAIT_ALL.indexOf(b); });
    if(!out.length) out = TRAIT_ALL.slice(0, 40);
    var lower = have.map(function(t){ return t.toLowerCase(); });
    return out.filter(function(t){ return lower.indexOf(t.toLowerCase()) < 0; }).slice(0, n || 14);
  }
  /* the core creature types — the "kind of creature" row at the top of the picker */
  var CREATURE_KINDS = ["Aberration","Animal","Astral","Beast","Celestial","Construct","Dragon","Dream","Elemental",
    "Ethereal","Fey","Fiend","Fungus","Giant","Humanoid","Monitor","Ooze","Petitioner","Plant","Spirit","Time","Undead"];
  function isTopTrait(t){ var n = traitName(t); return CREATURE_KINDS.indexOf(n) >= 0 || TRAIT_KIND[n.toLowerCase()] === "r"; }
  /* ---------------- speeds: [{t:"fly", v:"40"}], land first, then the others in SPEEDS order ---------------- */
  /* ---------------- speeds: [{t:"fly", v:"40"}], land first, then the others in SPEEDS order ---------------- */
  /* Imm / Res / Weak: typed in the panel under the card; the strip prints only the filled ones. */
  function irwHtml(d){
    return IRW.filter(function(q){ return String(d[q[0]] || "").trim(); }).map(function(q){
      return '<div class="irwl"><b>' + q[1] + '</b> <span class="iv">' + esc(titleCase(d[q[0]])) + '</span></div>';
    }).join("");
  }
  function hasIrw(d){ return IRW.some(function(q){ return String(d[q[0]] || "").trim(); }); }
  function normSpeeds(d){
    var list = [];
    if(Array.isArray(d.speeds)) list = d.speeds.map(function(s){ return {t:s && s.t || "land", v:String(s && s.v || "").trim(), l:s && s.l || ""}; });
    else if(d.speed){
      /* older cards kept a text block: "10" / "40 fly" */
      String(d.speed).split(/\n/).forEach(function(line){
        var m = /^(\d+)\s*([a-z][a-z ]*)?$/i.exec(line.trim()) || /^([a-z][a-z ]*?)\s+(\d+)/i.exec(line.trim());
        if(!m) return;
        var num = /^\d/.test(m[1]) ? m[1] : m[2], word = (/^\d/.test(m[1]) ? m[2] : m[1]) || "";
        list.push(speedOf(word, num));
      });
    }
    return sortSpeeds(list);
  }
  function speedOf(word, num){
    word = String(word || "").trim().toLowerCase();
    if(!word) return {t:"land", v:num};
    if(SPNAME[word]) return {t:word, v:num};
    return {t:"other", v:num, l:word};
  }
  function sortSpeeds(list){
    var rank = function(s){ var i = SPEEDS.map(function(x){ return x[0]; }).indexOf(s.t); return i < 0 ? 99 : i; };
    return list.filter(function(s){ return s.t; }).sort(function(a, b){ return rank(a) - rank(b); });
  }
  function speedIcon(t){ return SPICO[t] ? '<svg class="spico" viewBox="0 0 10 10" aria-hidden="true"><path d="' + SPICO[t] + '"/></svg>' : ""; }
  /* The frame tier for n speeds (the largest tier whose n fits), with the shared y / h folded in */
  function speedFrame(n){
    var t = G.spd.tiers[0];
    G.spd.tiers.forEach(function(x){ if(x.n <= Math.max(n, 1)) t = x; });
    return {x:t.x, y:G.spd.y, w:t.w, h:G.spd.h, path:t.path, point:t.point, pair:t.pair, grid:t.grid, hdrX:Math.min(t.x + t.w / 2 - G.hdr.w / 2, G.W - 5 - G.hdr.w)};   /* centred, but never past the card edge */
  }
  /* Walking speed in the point (the fastest if there is none); the others, fastest first, take the
     cells to its left — up to four. Returns {g: frame, items: [{s, c}]} — speed and its cell. */
  function placeSpeeds(list){
    var rank = function(s){ var i = SPEEDS.map(function(x){ return x[0]; }).indexOf(s.t); return i < 0 ? 99 : i; };
    var num = function(s){ var n = parseFloat(s.v); return isNaN(n) ? -1 : n; };
    var rest = list.slice().sort(function(a, b){ return (num(b) - num(a)) || (rank(a) - rank(b)); }), point = null;
    for(var i = 0; i < rest.length; i++) if(rest[i].t === "land"){ point = rest.splice(i, 1)[0]; break; }
    if(!point) point = rest.shift();
    rest = rest.slice(0, 4);
    var g = speedFrame(point ? 1 + rest.length : 0);
    if(!point) return {g:g, items:[]};
    /* exactly two speeds: equal weight, stacked, the faster on top — no point placement */
    if(rest.length === 1 && g.pair){
      var pair = [point, rest[0]].sort(function(a, b){ return (num(b) - num(a)) || (rank(a) - rank(b)); });
      return {g:g, items:pair.map(function(s, k){ return {s:s, c:g.pair[k]}; })};
    }
    var cells = rest.length ? g.grid[rest.length <= 2 ? rest.length : 4] : [];
    return {g:g, items:[{s:point, c:g.point}].concat(rest.map(function(s, k){ return {s:s, c:cells[k]}; }))};
  }
  function speedsHtml(list, edit){
    var ce = edit ? ' contenteditable="true" spellcheck="false"' : '';
    return '<div class="spd">' + placeSpeeds(list).items.map(function(p, i){
      var s = p.s, c = p.c;
      return '<span class="sprow fit" ' + pos(c.x, c.y, c.w, c.h).replace(/"$/, ';--sps:' + pt(c.size) + '"') + ' data-t="' + esc(s.t) + '"' + (s.l ? ' data-l="' + esc(s.l) + '"' : '') + ' title="' + esc(SPNAME[s.t] || s.l || "") + '">' +
        speedIcon(s.t) + (s.t === "other" ? '<span class="spl">' + esc(s.l) + '</span>' : '') +
        '<span class="spv" data-s="' + i + '"' + ce + '>' + esc(s.v) + '</span></span>';
    }).join("") + '</div>';
  }
  function readSpeeds(){
    return Array.prototype.map.call(cardbox.querySelectorAll(".sprow"), function(r){
      return {t:r.dataset.t, v:textOf(r.querySelector(".spv")).trim(), l:r.dataset.l || ""};
    });
  }
  function renderSpeeds(list){
    list = sortSpeeds(list);
    var g = placeSpeeds(list).g, wrap = cardbox.querySelector(".spdwrap"), frame = cardbox.querySelector(".ico.speed");
    var box = function(el){ el.style.left = pt(g.x); el.style.top = pt(g.y); el.style.width = pt(g.w); el.style.height = pt(g.h); };
    wrap.innerHTML = speedsHtml(list, true); box(wrap);
    /* the frame and its header move with the tier */
    if(frame){ box(frame); frame.setAttribute("viewBox", "0 0 " + g.w + " " + g.h); frame.querySelector("path").setAttribute("d", g.path); }
    var hdr = cardbox.querySelectorAll(".hdr")[2]; if(hdr) hdr.style.left = pt(g.hdrX);
    fitAll(cardbox);
    renderSpeedList();
  }
  /* ---------------- senses: [{t:"scent", v:"30 ft"}], printed in SENSES order under the Perception bar ---------------- */
  function senseOf(text){
    var s = String(text || "").replace(/\((?:imprecise|precise|vague)\)/gi, "").replace(/\s+/g, " ").trim();
    if(!s) return null;
    var low = s.toLowerCase(), m = /(\d+)\s*(?:feet|ft|foot|-foot)?/.exec(low), v = m ? m[1] + " ft" : "";
    var hit = null;
    SENSES.forEach(function(q){
      if(hit || q[0] === "other") return;
      var names = [q[1].toLowerCase(), q[2].toLowerCase()];
      if(names.some(function(n){ return n && new RegExp("(^|\\W)" + n.replace(/[-]/g, "[- ]") + "(\\W|$)").test(low); })) hit = q[0];
    });
    if(hit === "darkvision" && /greater/.test(low)) hit = "greater-darkvision";
    if(hit) return {t:hit, v:SENSE[hit].ranged ? v : ""};
    return {t:"other", l:s.replace(/\bfeet\b/gi, "ft")};
  }
  function normSenses(d){
    var list = [];
    if(Array.isArray(d.senses)) list = d.senses.map(function(s){ return s && s.t ? {t:s.t, v:String(s.v || "").trim(), l:String(s.l || "").trim()} : null; });
    else if(d.senses) list = String(d.senses).split(/\n|;\s*/).map(senseOf);
    return sortSenses(list.filter(Boolean));
  }
  function sortSenses(list){
    var order = SENSES.map(function(q){ return q[0]; });
    var rank = function(s){ var i = order.indexOf(s.t); return i < 0 ? 99 : i; };
    return list.filter(function(s){ return s.t && (s.t !== "other" || s.l); }).sort(function(a, b){ return rank(a) - rank(b); });
  }
  /* Title Case for printed lists: "bludg. 2, cold iron 5 (not adamantine)" → "Bludg. 2, Cold Iron 5 (not Adamantine)".
     Connectives stay lower-case; the stored text is left as typed. */
  var SMALL = {not:1, and:1, or:1, of:1, to:1, from:1, except:1, the:1, a:1, an:1, in:1, with:1, vs:1};
  function titleCase(s){
    return String(s || "").replace(/[A-Za-z][A-Za-z'’.]*/g, function(w){
      return SMALL[w.toLowerCase()] ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1);
    });
  }
  function senseLabel(s){ return s.t === "other" ? titleCase(s.l) : SENSE[s.t] ? SENSE[s.t].label + (s.v ? " " + s.v : "") : s.t; }
  /* printed like the item card's traits: "DV | scent 60 ft | mist vision" */
  function senseName(s){ return s.t === "other" ? titleCase(s.l) : SENSE[s.t] ? SENSE[s.t].label : s.t; }
  /* each sense is a little stack — name, and its range on a second line — separated by " | " */
  function sensesHtml(list){
    return list.map(function(s){
      return '<span class="srow" data-t="' + esc(s.t) + '" data-v="' + esc(s.v || "") + '" data-l="' + esc(s.l || "") + '">' +
        '<span class="sn">' + esc(senseName(s)) + '</span>' + (s.v ? '<span class="srng">' + esc(s.v) + '</span>' : '') + '</span>';
    }).join('<span class="sep">|</span>');
  }
  function readSenses(){
    return Array.prototype.map.call(cardbox.querySelectorAll(".srow"), function(r){ return {t:r.dataset.t, v:r.dataset.v || "", l:r.dataset.l || ""}; });
  }
  function renderSenses(list){
    cardbox.querySelector(".senses").innerHTML = sensesHtml(sortSenses(list));
    if(!$("sensePicker").hidden) renderSensePicker();
  }

  /* ---------------- sense picker: a sheet of chips, like the item card's traits ---------------- */
  /* ---------------- the trait picker ---------------- */
  var traitPicker = $("traitPicker"), traitSearch = $("traitSearch"), cardTraits = [];
  function readTraits(){ return cardTraits.slice(); }
  function renderTraits(list){
    cardTraits = sortTraits(list);
    var line = cardbox.querySelector(".traits");
    if(line){
      line.className = "traits" + (cardTraits.length ? " fit" : " add");
      line.innerHTML = cardTraits.length ? traitsHtml(cardTraits) : "+ traits";
    }
    var rule = cardbox.querySelector(".rule"); if(rule) rule.style.visibility = cardTraits.length ? "hidden" : "";
    fitAll(cardbox);
  }
  function traitChip(t, on){
    var b = document.createElement("button");
    b.type = "button"; b.className = "chip" + (on ? " on" : ""); b.dataset.trait = t; b.textContent = t;
    return b;
  }
  function renderTraitPicker(){
    var q = traitSearch.value.trim().toLowerCase(), have = readTraits();
    var has = function(t){ return have.some(function(s){ return s.toLowerCase() === t.toLowerCase(); }); };
    var match = function(t){ return !q || t.toLowerCase().indexOf(q) >= 0; };
    var sel = $("traitSel"); sel.innerHTML = "";
    have.forEach(function(t){ sel.appendChild(traitChip(t, true)); });
    /* the same order as every other card builder: kind of creature, rarity, the traits that usually
       go with what's chosen, then the rest (size, other traits, legacy alignment) */
    var group = function(dest, label, list){
      var hits = list.filter(match); if(!hits.length) return;
      var lab = document.createElement("span"); lab.className = "bar-label"; lab.textContent = label; dest.appendChild(lab);
      var box = document.createElement("div"); box.className = "chips";
      hits.forEach(function(t){ box.appendChild(traitChip(t, has(t))); });
      dest.appendChild(box);
    };
    var byKind = function(k){ return (TRAIT_GROUPS.filter(function(g){ return g.k === k; })[0] || {list:[]}).list; };
    var top = $("traitTopWrap"), wrap = $("traitAllWrap"); top.innerHTML = ""; wrap.innerHTML = "";
    group(top, "Kind of creature", CREATURE_KINDS);
    group(top, "Rarity", byKind("r"));
    var sug = $("traitSug"); sug.innerHTML = "";
    traitSuggestions(have, 99).filter(function(t){ return !isTopTrait(t); }).slice(0, 14)
      .forEach(function(t){ if(match(t)) sug.appendChild(traitChip(t, has(t))); });
    $("traitSugLabel").textContent = have.length ? "Often seen with " + have.join(", ") : "Common traits";
    group(wrap, "Size", byKind("s"));
    group(wrap, "Other traits", byKind("t").filter(function(t){ return !isTopTrait(t); }));
    group(wrap, "Alignment (legacy)", byKind("a"));
  }
  function toggleTrait(t){
    var list = readTraits(), i = -1;
    list.forEach(function(s, k){ if(s.toLowerCase() === t.toLowerCase()) i = k; });
    /* one rarity and one size at a time — picking a second replaces the first */
    if(i >= 0) list.splice(i, 1);
    else{
      var k = TRAIT_KIND[t.toLowerCase()];
      if(k === "r" || k === "s" || k === "a") list = list.filter(function(s){ return TRAIT_KIND[s.toLowerCase()] !== k; });
      list.push(traitName(t));
    }
    renderTraits(list); refresh(); saveDraft(); renderTraitPicker();
  }
  function openTraitPicker(){ traitSearch.value = ""; renderTraitPicker(); traitPicker.hidden = false; $("scrim").hidden = false; if(window.innerWidth > 760) traitSearch.focus(); }
  function closeTraitPicker(){ traitPicker.hidden = true; $("scrim").hidden = true; }
  cardbox.addEventListener("click", function(e){ if(e.target.closest("#traitLine")) openTraitPicker(); });
  cardbox.addEventListener("keydown", function(e){ if(e.target.id === "traitLine" && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); openTraitPicker(); } });
  $("traitBtn").addEventListener("click", openTraitPicker);
  $("traitPickerDone").addEventListener("click", closeTraitPicker);
  traitPicker.addEventListener("click", function(e){ var t = e.target.dataset && e.target.dataset.trait; if(t && e.target.tagName === "BUTTON") toggleTrait(t); });
  traitSearch.addEventListener("input", renderTraitPicker);
  traitSearch.addEventListener("keydown", function(e){
    if(e.key === "Escape"){ closeTraitPicker(); return; }
    if(e.key !== "Enter") return;
    e.preventDefault();
    var q = traitSearch.value.trim(); if(!q) return;
    var hit = TRAIT_ALL.filter(function(t){ return t.toLowerCase() === q.toLowerCase(); })[0]
           || TRAIT_ALL.filter(function(t){ return t.toLowerCase().indexOf(q.toLowerCase()) === 0; })[0];
    toggleTrait(hit || titleCase(q));
    traitSearch.value = ""; renderTraitPicker();
  });
  var sensePicker = $("sensePicker"), senseSearch = $("senseSearch");
  function senseChip(s, on){
    var b = document.createElement("button");
    b.type = "button"; b.className = "chip" + (on ? " on" : ""); b.dataset.sense = s.t; b.dataset.l = s.l || "";
    b.textContent = s.t === "other" ? s.l : SENSE[s.t] ? SENSE[s.t].name : s.t; return b;
  }
  function renderSensePicker(){
    var q = senseSearch.value.trim().toLowerCase(), have = readSenses();
    var has = function(t, l){ return have.some(function(s){ return s.t === t && (t !== "other" || s.l.toLowerCase() === (l || "").toLowerCase()); }); };
    var match = function(name){ return !q || name.toLowerCase().indexOf(q) >= 0; };
    var sel = $("senseSel"); sel.innerHTML = "";
    have.forEach(function(s){
      var wrap = document.createElement("span"); wrap.className = "sense-on";
      wrap.appendChild(senseChip(s, true));
      if(s.t !== "other" && SENSE[s.t] && SENSE[s.t].ranged){
        var inp = document.createElement("input"); inp.type = "number"; inp.min = "0"; inp.step = "5"; inp.placeholder = "ft";
        inp.className = "srange"; inp.dataset.sense = s.t; inp.value = (s.v || "").replace(/\s*ft$/, ""); inp.setAttribute("aria-label", SENSE[s.t].name + " range");
        wrap.appendChild(inp);
      }
      sel.appendChild(wrap);
    });
    var sug = $("senseSug"); sug.innerHTML = "";
    COMMON_SENSES.forEach(function(t){ if(match(SENSE[t].name)) sug.appendChild(senseChip({t:t}, has(t))); });
    var all = $("senseAll"); all.innerHTML = "";
    SENSES.forEach(function(q2){ if(q2[0] !== "other" && match(q2[1])) all.appendChild(senseChip({t:q2[0]}, has(q2[0]))); });
  }
  function toggleSense(t, l){
    var list = readSenses(), i = -1;
    list.forEach(function(s, k){ if(s.t === t && (t !== "other" || s.l.toLowerCase() === (l || "").toLowerCase())) i = k; });
    if(i >= 0) list.splice(i, 1); else list.push(t === "other" ? {t:"other", l:l} : {t:t, v:""});
    renderSenses(list); refresh(); saveDraft();
    if(i < 0 && SENSE[t] && SENSE[t].ranged){ var inp = $("senseSel").querySelector('.srange[data-sense="' + t + '"]'); if(inp) inp.focus(); }
  }
  function openSensePicker(){ senseSearch.value = ""; renderSensePicker(); sensePicker.hidden = false; $("scrim").hidden = false; if(window.innerWidth > 760) senseSearch.focus(); }
  function closeSensePicker(){ sensePicker.hidden = true; $("scrim").hidden = true; }
  cardbox.addEventListener("click", function(e){ if(e.target.closest("#senseLine")) openSensePicker(); });
  cardbox.addEventListener("keydown", function(e){ if(e.target.id === "senseLine" && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); openSensePicker(); } });
  $("senseBtn").addEventListener("click", openSensePicker);
  sensePicker.addEventListener("click", function(e){ var t = e.target.dataset && e.target.dataset.sense; if(t && e.target.tagName === "BUTTON") toggleSense(t, e.target.dataset.l); });
  sensePicker.addEventListener("input", function(e){
    var inp = e.target; if(!inp.classList.contains("srange")) return;
    var list = readSenses().map(function(s){ return s.t === inp.dataset.sense ? {t:s.t, v:inp.value.trim() ? inp.value.trim() + " ft" : ""} : s; });
    cardbox.querySelector(".senses").innerHTML = sensesHtml(sortSenses(list)); fitAll(cardbox); saveDraft();
  });
  $("sensePickerDone").addEventListener("click", closeSensePicker);
  senseSearch.addEventListener("input", renderSensePicker);
  senseSearch.addEventListener("keydown", function(e){
    if(e.key !== "Enter") return;
    e.preventDefault();
    var q = senseSearch.value.trim(); if(!q) return;
    var hit = SENSES.filter(function(s){ return s[0] !== "other" && s[1].toLowerCase() === q.toLowerCase(); })[0];
    toggleSense(hit ? hit[0] : "other", hit ? "" : q.toLowerCase());
    senseSearch.value = ""; renderSensePicker();
  });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !sensePicker.hidden) closeSensePicker(); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !traitPicker.hidden) closeTraitPicker(); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !traitPicker.hidden) closeTraitPicker(); });
  /* The checklist mirrors the card: a ticked type is a row on the card, and its number is the row's value. */
  function renderSpeedList(){
    var box = $("spdList"); if(!box) return;
    var have = {};
    readSpeeds().forEach(function(s){ have[s.t] = s.v; });
    box.querySelectorAll("li").forEach(function(li){
      var t = li.dataset.t, on = have[t] !== undefined;
      li.querySelector("input[type=checkbox]").checked = on;
      var num = li.querySelector(".spnum"); num.hidden = !on;
      if(on && document.activeElement !== num) num.value = have[t];
    });
  }

  /* Short strings only: shrink any .fit field until it fits its box (down to half size). */
  function fitAll(root){
    /* font steps 1.00, 0.95 … 0.50, by binary search */
    var shrink = function(el, fits){
      el.style.fontSize = "";
      if(fits()) return;
      var base = parseFloat(getComputedStyle(el).fontSize);
      TB.firstFit(10, function(k){ el.style.fontSize = (base * (1 - 0.05 * k)) + "px"; }, fits);
    };
    root.querySelectorAll(".fit").forEach(function(el){ shrink(el, function(){ return el.scrollWidth <= el.clientWidth + 0.5; }); });
    root.querySelectorAll(".blk.per .senses").forEach(function(el){ shrink(el, function(){ return el.scrollHeight <= el.clientHeight + 0.5; }); });
    /* the Imm / Res / Weak box grows with its text (up to G.irw.max), pushing the saves and Recall
       box down; only past that does the text shrink */
    root.querySelectorAll(".card").forEach(function(card){
      var box = card.querySelector(".irw"), el = box && box.querySelector(".irw-in"); if(!el) return;
      el.style.fontSize = ""; el.style.lineHeight = ""; box.style.height = pt(G.irw.h);
      var empty = !el.textContent.trim(); box.classList.toggle("no-irw", empty);
      var need = box.clientHeight && !empty ? el.scrollHeight / box.clientHeight * G.irw.h : G.irw.h;
      var H = Math.max(G.irw.h, Math.min(G.irw.max, Math.ceil(need + 1)));
      box.style.height = pt(H);
      var base = parseFloat(getComputedStyle(el).fontSize), lh = parseFloat(getComputedStyle(el).lineHeight), sc = 1;
      if(el.scrollHeight > box.clientHeight + 0.5)
        TB.firstFit(8, function(k){ sc = 1 - 0.05 * k; el.style.fontSize = (base * sc) + "px"; el.style.lineHeight = (lh * sc) + "px"; },
                    function(){ return el.scrollHeight <= box.clientHeight + 0.5; });
      var dl = H - G.irw.h, tbl = card.querySelector(".tbl"), rec = card.querySelector(".blk.rec");
      if(tbl) tbl.style.top = pt(G.saves.y + dl);
      if(rec) rec.style.top = pt(G.rec.y + dl);
    });
  }

  /* ---------------- editor state ---------------- */
  var zoom = 1, currentId = null;
  var img = {src:"", data:"", id:"", meta:"", dirty:false};   /* what's shown, a pending upload, the stored asset */
  var imgScale = 100, source = "", block = "";   /* block: the full stat block as imported, for Next Session */
  var cardEl = null, photo = null;

  function texts(){ return cardbox.querySelectorAll("[data-f]"); }
  /* The text of a field, line breaks included, whether or not the editor is on screen (innerText loses them when hidden). */
  function textOf(el){
    var h = el.innerHTML.replace(/<div>/gi, "\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "");
    var t = document.createElement("textarea"); t.innerHTML = h;
    return t.value.replace(/ /g, " ").replace(/\n+$/, "");
  }
  function isEmpty(el){ return textOf(el).replace(/\s+/g, "") === ""; }
  function field(name){ return cardbox.querySelector('[data-f="' + name + '"]'); }

  function collect(){
    var d = {skills:[], imgScale:imgScale, source:source, level:level};
    FIELDS.forEach(function(f){ var el = field(f); d[f] = el ? textOf(el) : ""; });
    d.speeds = readSpeeds(); d.senses = readSenses(); d.traits = readTraits(); readIrw(d);
    d.skills = readSkills(); d.extras = readExtras();
    while(d.skills.length && !d.skills[d.skills.length - 1].n && !d.skills[d.skills.length - 1].m) d.skills.pop();
    syncBlockFromCard(d);   /* the card's edits go into the full stat block */
    d.block = block;
    return d;
  }
  function saveDraft(){
    var d = collect();
    d.id = currentId; d.zoom = zoom;
    d.image = img.data; d.imageId = img.id; d.imageSrc = img.src; d.imageMeta = img.meta; d.imageDirty = img.dirty;
    var pic = TB.splitPics(d);   /* pictures go to TB.store, and only when they change */
    try{ localStorage.setItem(DRAFT, JSON.stringify(d)); }catch(e){}
    TB.putPic(DRAFT, pic);
  }
  /* typing: re-fit once per frame, write the draft once typing pauses (and when leaving) */
  var saveDraftSoon = TB.debounce(saveDraft, 400), refreshSoon = TB.perFrame(refresh);
  TB.onLeave(saveDraftSoon.flush);
  function load(d){
    d = d || {};
    setIrw(d);
    FIELDS.forEach(function(f){ var el = field(f); if(el) el.innerText = d[f] == null ? "" : d[f]; });
    renderSpeeds(normSpeeds(d)); renderSenses(normSenses(d)); renderTraits(normTraits(d));
    setRows(cardRows(d));
    currentId = d.id || null;
    setImage({src:d.imageSrc || d.image || d.imageUrl || (d.imageId ? "/_blob/" + d.imageId : ""),
              data:d.image || "", id:d.imageId || "", meta:d.imageMeta || "", dirty:!!d.imageDirty});
    setImgScale(d.imgScale || 100);
    setSource(d.source || ""); block = d.block || ""; level = d.level != null && d.level !== "" ? d.level : null;
    if(d.zoom) setZoom(d.zoom);
    refresh();
    sbReset();
  }
  function setSource(u){
    source = String(u || "").trim();
    var row = $("sourceRow"), a = $("sourceLink");
    row.hidden = !source;
    a.href = source; a.textContent = source.replace(/^https?:\/\/(www\.)?/, "");
  }
  /* the three strip entries live in the panel under the card */
  /* the fields are one-line textareas that grow as a long list wraps; pasted line breaks become commas */
  function readIrw(d){ IRW.forEach(function(q){ d[q[0]] = $(q[0] + "In").value.replace(/\s*\n+\s*/g, ", ").replace(/\s+/g, " ").trim(); }); return d; }
  function setIrw(d){ IRW.forEach(function(q){ var el = $(q[0] + "In"); el.value = d[q[0]] || ""; growField(el); }); renderIrw(d); }
  function renderIrw(d){
    cardbox.querySelector(".irw-in").innerHTML = irwHtml(d);
    cardbox.querySelector(".irw").classList.toggle("no-irw", !hasIrw(d));
  }
  function growField(el){ el.style.height = "auto"; el.style.height = (el.scrollHeight + 2) + "px"; }
  IRW.forEach(function(q){ $(q[0] + "In").addEventListener("input", function(){ growField(this); renderIrw(readIrw({})); fitAll(cardbox); saveDraftSoon(); }); });
  window.addEventListener("resize", function(){ IRW.forEach(function(q){ growField($(q[0] + "In")); }); });

  /* ---------------- type-ahead for Imm / Res / Weak: the current comma-separated item is matched
     against damage types, materials, conditions and the usual special cases (abbreviated the way the
     importer prints them) ---------------- */
  var IRW_WORDS = [
    "acid","bleed","bludg.","cold","elec.","fire","force","mental","pierc.","poison","prec.","slash.","sonic","spirit","vitality","void",
    "phys.","energy","all dmg","area dmg","splash dmg","critical hits","nonlethal attacks","unarmed attacks","magic","spells",
    "cold iron","silver","adamantine","orichalcum",
    "blinded","clumsy","confused","controlled","dazzled","deafened","doomed","drained","enfeebled","fascinated","fatigued","fleeing",
    "frightened","grabbed","immobilized","off-guard","paralyzed","petrified","prone","restrained","sickened","slowed","stunned","stupefied","unconscious",
    "disease","curse","sleep","death effects","emotion","fear","healing","inhaled","olfactory","visual","auditory","polymorph","possession","swarm mind","trip","persistent dmg"
  ];
  var sugBox = $("irwSuggest"), sugFor = null, sugItems = [], sugIdx = -1;
  function currentToken(inp){
    var v = inp.value, at = inp.selectionStart == null ? v.length : inp.selectionStart;
    var before = v.slice(0, at), start = before.lastIndexOf(",") + 1;
    return {start:start, end:at, text:before.slice(start).replace(/^\s+/, "")};
  }
  function showSuggest(inp){
    var tok = currentToken(inp), q = tok.text.toLowerCase();
    if(!q){ hideSuggest(); return; }
    var starts = IRW_WORDS.filter(function(w){ return w.indexOf(q) === 0; });
    var inside = IRW_WORDS.filter(function(w){ return w.indexOf(q) > 0; });
    sugItems = starts.concat(inside).slice(0, 8);
    if(!sugItems.length || (sugItems.length === 1 && sugItems[0] === q)){ hideSuggest(); return; }
    sugFor = inp; sugIdx = -1;
    sugBox.innerHTML = sugItems.map(function(w, i){ return '<button type="button" class="sug" data-i="' + i + '">' + esc(w) + '</button>'; }).join("");
    var r = inp.getBoundingClientRect();
    sugBox.style.left = (r.left + window.scrollX) + "px"; sugBox.style.top = (r.bottom + window.scrollY + 2) + "px"; sugBox.style.minWidth = r.width + "px";
    sugBox.hidden = false;
  }
  function hideSuggest(){ sugBox.hidden = true; sugFor = null; sugItems = []; sugIdx = -1; }
  function acceptSuggest(i){
    if(!sugFor || !sugItems[i]) return;
    var inp = sugFor, tok = currentToken(inp), v = inp.value;
    var lead = tok.start && v[tok.start - 1] === "," ? " " : "";
    inp.value = v.slice(0, tok.start) + lead + sugItems[i] + v.slice(tok.end);
    var caret = tok.start + lead.length + sugItems[i].length;
    inp.setSelectionRange(caret, caret);
    inp.dispatchEvent(new Event("input", {bubbles:true}));
    hideSuggest(); inp.focus();
  }
  function markSuggest(){ Array.prototype.forEach.call(sugBox.children, function(b, i){ b.classList.toggle("on", i === sugIdx); }); }
  IRW.forEach(function(q){
    var inp = $(q[0] + "In");
    inp.setAttribute("autocomplete", "off");
    inp.addEventListener("input", function(){ showSuggest(inp); });
    inp.addEventListener("focus", function(){ showSuggest(inp); });
    inp.addEventListener("blur", function(){ setTimeout(function(){ if(document.activeElement !== inp) hideSuggest(); }, 150); });
    inp.addEventListener("keydown", function(e){
      if(sugBox.hidden || sugFor !== inp){ if(e.key === "Enter") e.preventDefault(); return; }
      if(e.key === "ArrowDown"){ e.preventDefault(); sugIdx = (sugIdx + 1) % sugItems.length; markSuggest(); }
      else if(e.key === "ArrowUp"){ e.preventDefault(); sugIdx = (sugIdx - 1 + sugItems.length) % sugItems.length; markSuggest(); }
      else if(e.key === "Enter" || e.key === "Tab"){ if(sugIdx >= 0 || e.key === "Enter"){ e.preventDefault(); acceptSuggest(sugIdx >= 0 ? sugIdx : 0); } }
      else if(e.key === "Escape"){ hideSuggest(); }
    });
  });
  sugBox.addEventListener("mousedown", function(e){ e.preventDefault(); });
  sugBox.addEventListener("click", function(e){ var i = e.target.dataset && e.target.dataset.i; if(i !== undefined) acceptSuggest(+i); });
  function setZoom(z){
    zoom = z;
    document.documentElement.style.setProperty("--zoom", z);
    $("z-lvl").textContent = Math.round(z * 100) + "%";
  }
  function setImgScale(v){
    imgScale = Math.max(40, Math.min(100, Math.round(v / 5) * 5));
    $("imgScale").value = imgScale; $("imgScaleLbl").textContent = imgScale + "%";
    photo.style.setProperty("--img-scale", imgScale / 100);
  }
  function setImage(next){
    img = next;
    var el = photo.querySelector("img");
    if(img.src){
      if(!el){ el = document.createElement("img"); el.alt = ""; photo.insertBefore(el, photo.firstChild); }
      if(cors(img.src)) el.crossOrigin = "anonymous"; else el.removeAttribute("crossorigin");
      el.src = img.src;
      photo.classList.add("has-img");
    }else{
      if(el) el.remove();
      photo.classList.remove("has-img");
    }
    $("phMeta").textContent = img.meta || "Drop an image on the picture half, or paste one.";
    renderBlock();   /* the stat block shows the picture small */
  }
  function refresh(){
    fitAll(cardbox); renderSkillOptions(); renderSpeedList();
    var n = Math.min(NSK, readRows().length);
    $("cardNote").innerHTML = "2.6 &times; 7.8 in, folded at the middle &middot; <b>" + n + "</b> of " + NSK + " rows used";
  }

  /* speeds: a checklist of movement types, stacked; tick as many as the creature has and type each speed */
  SPEEDS.forEach(function(s){
    var li = document.createElement("li"); li.dataset.t = s[0];
    li.innerHTML = '<label><input type="checkbox" data-t="' + s[0] + '"> ' + s[1] + '</label>' +
      '<input type="number" class="spnum" data-t="' + s[0] + '" min="0" step="5" placeholder="ft" aria-label="' + s[1] + ' speed" hidden>';
    $("spdList").appendChild(li);
  });
  $("spdList").addEventListener("change", function(e){
    var cb = e.target; if(cb.type !== "checkbox") return;
    var t = cb.dataset.t, list = readSpeeds().filter(function(s){ return s.t !== t; });
    if(cb.checked) list.push({t:t, v:""});
    renderSpeeds(list); refresh(); saveDraft();
    if(cb.checked){ var num = $("spdList").querySelector('.spnum[data-t="' + t + '"]'); num.hidden = false; num.focus(); }
  });
  $("spdList").addEventListener("input", function(e){
    var num = e.target; if(!num.classList.contains("spnum")) return;
    var row = Array.prototype.filter.call(cardbox.querySelectorAll(".sprow"), function(r){ return r.dataset.t === num.dataset.t; })[0];
    if(row){ row.querySelector(".spv").innerText = num.value; fitAll(cardbox); saveDraft(); }
  });

  /* ---------------- image processing (background knockout + trim) ---------------- */
  var bgToggle = $("bgToggle");
  try{ bgToggle.checked = localStorage.getItem("pf2e-init-bg") !== "off"; }catch(e){}
  bgToggle.addEventListener("change", function(){
    try{ localStorage.setItem("pf2e-init-bg", this.checked ? "on" : "off"); }catch(e){}
    toast(this.checked ? "Next picture: background removed" : "Next picture: left as is");
  });
  function knockout(cv){
    var w = cv.width, h = cv.height, ctx = cv.getContext("2d");
    var im = ctx.getImageData(0, 0, w, h), d = im.data;
    var corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
    if(corners.some(function(i){ return d[i + 3] < 24; })) return false;
    var bg = [0, 0, 0], spread = 0;
    for(var k = 0; k < 3; k++){
      var vals = corners.map(function(i){ return d[i + k]; });
      bg[k] = (vals[0] + vals[1] + vals[2] + vals[3]) / 4;
      spread = Math.max(spread, Math.max.apply(null, vals) - Math.min.apply(null, vals));
    }
    if(spread > 40) return false;
    var IN = 48, OUT = 150;
    function dist(p){ var i = p * 4; return Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]); }
    var seen = new Uint8Array(w * h), stack = [];
    function push(p){ if(!seen[p] && dist(p) < OUT){ seen[p] = 1; stack.push(p); } }
    for(var x = 0; x < w; x++){ push(x); push((h - 1) * w + x); }
    for(var y = 0; y < h; y++){ push(y * w); push(y * w + w - 1); }
    while(stack.length){
      var p = stack.pop(), px = p % w, py = (p - px) / w;
      if(px > 0) push(p - 1); if(px < w - 1) push(p + 1);
      if(py > 0) push(p - w); if(py < h - 1) push(p + w);
    }
    var n = 0;
    for(var q = 0; q < w * h; q++){
      if(!seen[q]) continue;
      var dd = dist(q), i = q * 4, a = dd <= IN ? 0 : Math.min(1, (dd - IN) / (OUT - IN));
      if(a <= 0){ d[i + 3] = 0; }
      else{
        for(var c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, Math.round((d[i + c] - (1 - a) * bg[c]) / a)));
        d[i + 3] = Math.round(a * 255);
      }
      n++;
    }
    if(n) ctx.putImageData(im, 0, 0);
    return n > 0;
  }
  function trimBox(cv){
    var w = cv.width, h = cv.height, d = cv.getContext("2d").getImageData(0, 0, w, h).data;
    var corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
    var alphaMode = corners.some(function(i){ return d[i + 3] < 24; });
    var bg = [0, 0, 0];
    if(!alphaMode){
      var spread = 0;
      for(var k = 0; k < 3; k++){
        var vals = corners.map(function(i){ return d[i + k]; });
        bg[k] = (vals[0] + vals[1] + vals[2] + vals[3]) / 4;
        spread = Math.max(spread, Math.max.apply(null, vals) - Math.min.apply(null, vals));
      }
      if(spread > 40) return null;
    }
    var TOL = 34;
    function isBg(i){
      if(d[i + 3] < 24) return true;
      if(alphaMode) return false;
      return Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) < TOL * 3;
    }
    var top = -1, bottom = -1, left = w, right = -1;
    for(var y = 0; y < h; y++){
      var rowHas = false;
      for(var x = 0; x < w; x++){
        if(!isBg((y * w + x) * 4)){ rowHas = true; if(x < left) left = x; if(x > right) right = x; }
      }
      if(rowHas){ if(top < 0) top = y; bottom = y; }
    }
    if(top < 0) return null;
    var pad = Math.round(Math.max(w, h) * 0.02);
    left = Math.max(0, left - pad); top = Math.max(0, top - pad);
    right = Math.min(w - 1, right + pad); bottom = Math.min(h - 1, bottom + pad);
    var bw = right - left + 1, bh = bottom - top + 1;
    if(bw * bh > w * h * 0.92) return null;
    return {x:left, y:top, w:bw, h:bh};
  }
  function loadImage(file, opts){
    opts = opts || {};
    if(!file) return;
    var isImage = /^image\//.test(file.type) || /\.(webp|png|jpe?g|gif|bmp|avif)$/i.test(file.name || "");
    if(!isImage) return;
    photo.classList.add("busy");
    var reader = new FileReader();
    reader.onload = function(){
      var im = new Image();
      im.onload = function(){
        var fw = im.width, fh = im.height, WORK = 1200;
        if(fw > WORK || fh > WORK){ var fs = Math.min(WORK / fw, WORK / fh); fw = Math.round(fw * fs); fh = Math.round(fh * fs); }
        var full = document.createElement("canvas"); full.width = fw; full.height = fh;
        full.getContext("2d").drawImage(im, 0, 0, fw, fh);
        /* The picture half is 2.6 x 3.9 in; 900px on the long side prints cleanly. */
        function encode(src, sx, sy, sw, sh, asJpeg){
          var max = 900, w = sw, h = sh;
          if(w > max || h > max){ var s = Math.min(max / w, max / h); w = Math.round(w * s); h = Math.round(h * s); }
          var out = document.createElement("canvas"); out.width = w; out.height = h;
          out.getContext("2d").drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
          return {url:asJpeg ? out.toDataURL("image/jpeg", 0.88) : out.toDataURL("image/png"), w:w, h:h};
        }
        var isJpeg = /jpe?g/i.test(file.type), v;
        if(opts.bg === false ? false : bgToggle.checked){
          var cut = false, box = null;
          try{ cut = knockout(full); }catch(e){}
          try{ box = trimBox(full); }catch(e){}
          v = box ? encode(full, box.x, box.y, box.w, box.h, false) : encode(full, 0, 0, fw, fh, isJpeg && !cut);
          v.meta = (isJpeg && !cut && !box ? "JPG" : "PNG") + " · " + v.w + "×" + v.h + (cut ? " · background removed" : (box ? " · trimmed" : ""));
        }else{
          v = encode(full, 0, 0, fw, fh, isJpeg);
          v.meta = (isJpeg ? "JPG" : "PNG") + " · " + v.w + "×" + v.h;
        }
        if(opts.from) v.meta += " · from " + opts.from;
        setImage({src:v.url, data:v.url, id:"", meta:v.meta, dirty:true});
        photo.classList.remove("busy");
        refresh(); saveDraft();
      };
      im.onerror = function(){ photo.classList.remove("busy"); };
      im.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ---------------- editor wiring ---------------- */
  cardbox.innerHTML = cardHtml({}, true);
  cardEl = cardbox.querySelector(".card"); photo = $("photo");
  var MULTI = {};

  document.addEventListener("input", function(e){ if(e.target && e.target.isContentEditable){ refreshSoon(); saveDraftSoon(); } });
  cardbox.addEventListener("keydown", function(e){
    var t = e.target; if(!t || !t.isContentEditable) return;
    if(e.key === "Enter"){
      e.preventDefault();
      if(MULTI[t.dataset.f]) document.execCommand("insertText", false, "\n");
      else{ var all = Array.prototype.slice.call(texts()), i = all.indexOf(t); if(all[i + 1]) all[i + 1].focus(); }
    }
  });
  document.addEventListener("paste", function(e){
    if(!e.target || !e.target.isContentEditable) return;
    /* the stat block editor takes text as text, line breaks and all */
    if(e.target.closest && e.target.closest("#sbEdit")){
      e.preventDefault();
      document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain"));
      return;
    }
    var items = (e.clipboardData || {}).items || [];
    for(var i = 0; i < items.length; i++){
      if(items[i].type && items[i].type.indexOf("image/") === 0){ e.preventDefault(); loadImage(items[i].getAsFile()); return; }
    }
    e.preventDefault();
    var txt = (e.clipboardData || window.clipboardData).getData("text/plain");
    /* A whole stat block pasted onto any field fills the card. */
    if(looksLikeBlock(txt)){ importText(txt, ""); return; }
    if(!MULTI[e.target.dataset.f]) txt = txt.replace(/\s*\n\s*/g, " ");
    document.execCommand("insertText", false, txt);
  });
  photo.addEventListener("click", function(){ if(!img.src) phFile.click(); });
  photo.addEventListener("keydown", function(e){ if((e.key === "Enter" || e.key === " ") && !img.src){ e.preventDefault(); phFile.click(); } });
  $("phPick").addEventListener("click", function(){ phFile.click(); });
  phFile.addEventListener("change", function(){ loadImage(this.files[0]); this.value = ""; });
  $("phClear").addEventListener("click", function(){ setImage({src:"", data:"", id:"", meta:"", dirty:true}); refresh(); saveDraft(); });
  $("imgScale").addEventListener("input", function(){ setImgScale(+this.value); saveDraftSoon(); });
  function hasFile(e){ var t = e.dataTransfer; return t && t.types && Array.prototype.indexOf.call(t.types, "Files") >= 0; }
  ["dragenter","dragover"].forEach(function(t){
    cardEl.addEventListener(t, function(e){ if(!hasFile(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; photo.classList.add("drop"); });
  });
  cardEl.addEventListener("dragleave", function(e){ if(!cardEl.contains(e.relatedTarget)) photo.classList.remove("drop"); });
  cardEl.addEventListener("drop", function(e){ if(!hasFile(e)) return; e.preventDefault(); photo.classList.remove("drop"); loadImage(e.dataTransfer.files[0]); });
  window.addEventListener("dragover", function(e){ if(hasFile(e)) e.preventDefault(); });
  window.addEventListener("drop", function(e){ if(hasFile(e)) e.preventDefault(); });

  /* The ten rows on the card are a view of `shownRows`; anything past them waits in `hiddenRows`
     and is listed in the rows panel. Editing a row's text edits the entry it came from. */
  var shownRows = [], hiddenRows = [];
  function setRows(list){
    list = (list || []).filter(function(e){ return e && (e.n || e.m); });
    shownRows = list.slice(0, NSK); hiddenRows = list.slice(NSK);
    var box = cardbox.querySelector(".skills");
    if(box){
      var html = "";
      for(var i = 0; i < NSK; i++) html += rowHtml(shownRows[i] || {k:"skill", n:"", m:"", c:"", lvl:0}, i, true);
      box.innerHTML = html;
    }
    renderRowList();
  }
  /* the rows as they now read, the hidden ones kept on the end */
  function readRows(){
    var out = [];
    for(var i = 0; i < NSK; i++){
      var e = (shownRows || [])[i] || {k:"skill", n:"", m:"", c:"", lvl:0};
      var n = textOf(field("sk" + i + "n")).trim(), m = textOf(field("sk" + i + "m")).trim();
      if(!n && !m) continue;
      var de = field("sk" + i + "d"), d = de ? detailOf(textOf(de)) : (e.d || "");
      out.push({k:e.k, n:n, m:m, c:e.c || "", lvl:e.lvl || 0, a:e.a || "", d:e.k !== "skill" ? d : ""});
    }
    return out.concat(hiddenRows || []);
  }
  function readSkills(){ return readRows().filter(function(e){ return e.k === "skill"; }).map(function(e){ return {n:e.n, m:e.m}; }); }
  function readExtras(){ return readRows().filter(function(e){ return e.k !== "skill"; }); }
  function sortRows(){ setRows(cardRows({skills:readSkills(), extras:readExtras()})); }
  /* The rows panel: what is on the card, in order, and what did not fit. */
  var ROW_LABEL = {reaction:"Reaction", action:"Action", passive:"Passive", spell:"Spell", skill:"Skill"};
  function rowChip(e, on, i){
    var b = document.createElement("button");
    b.type = "button"; b.className = "chip row-chip" + (on ? " on" : " off"); b.dataset.row = i;
    b.title = "Click to edit this row";
    var kind = e.k === "spell" && e.lvl ? (ORD[e.lvl - 1] || e.lvl + "th")
      : e.k === "action" && ATKICO[e.a] ? (e.a === "ranged" ? "Ranged" : "Melee") : ROW_LABEL[e.k] || e.k;
    if(e.k === "reaction") kind = e.a === "def" ? "Def. reaction" : "Off. reaction";
    b.innerHTML = '<span class="rk">' + esc(kind) + '</span> ' + esc(e.n) + (e.d ? ' ' + esc(e.d) : '') + (e.m ? ' <b>' + esc(e.m) + '</b>' : '') + ' <span class="x" title="Remove this row">&times;</span>';
    if(editKey && rowKey(e) === editKey) b.classList.add("editing");
    return b;
  }
  function renderRowList(){
    var box = $("rowList"), extra = $("rowExtra"), note = $("rowNote");
    if(!box) return;
    box.innerHTML = ""; extra.innerHTML = "";
    shownRows.forEach(function(e, i){ box.appendChild(rowChip(e, true, i)); });
    hiddenRows.forEach(function(e, i){ extra.appendChild(rowChip(e, false, NSK + i)); });
    $("rowExtraWrap").hidden = !hiddenRows.length;
    /* the row being edited moved or went away (an import, a removal): stop editing it */
    if(editKey && !document.querySelector("#rowList .row-chip.editing, #rowExtra .row-chip.editing")) stopEdit(true);
    note.textContent = hiddenRows.length
      ? hiddenRows.length + (hiddenRows.length === 1 ? " row doesn't fit" : " rows don't fit") + " — remove something above to make space"
      : shownRows.length + " of " + NSK + " rows used";
  }
  function dropRow(i){
    var all = readRows(); all.splice(i, 1);
    setRows(cardRows({skills:all.filter(function(e){ return e.k === "skill"; }),
                      extras:all.filter(function(e){ return e.k !== "skill"; })}));
    refresh(); saveDraft();
  }
  /* A row chip: its × removes the row; anywhere else picks it for editing in the Add-a-row bar
     (click it again to put it down). */
  [$("rowList"), $("rowExtra")].forEach(function(box){
    box.addEventListener("click", function(e){
      var b = e.target.closest(".row-chip"); if(!b) return;
      if(e.target.closest(".x")){ dropRow(+b.dataset.row); return; }
      if(b.classList.contains("editing")) stopEdit(); else startEdit(+b.dataset.row);
    });
  });
  /* Add a row: a series of dropdowns — the kind, then what that kind needs (actions, spell rank, or
     which skill) — then the name and bonus. The row drops into its place in the order. Skills already
     on the card carry a tick, and picking one again replaces its bonus; Lore asks for its subject and prints as "L: Subject". */
  ORD.forEach(function(o, i){ var op = document.createElement("option"); op.value = i + 1; op.textContent = o + " rank"; $("arRank").appendChild(op); });
  SKILLS.concat(["Lore"]).forEach(function(s){ var op = document.createElement("option"); op.value = s; op.textContent = s === "Lore" ? "Lore…" : s; $("arSkill").appendChild(op); });
  function renderSkillOptions(){
    var have = {};
    readSkills().forEach(function(s){ have[String(s.n).toLowerCase()] = 1; });
    Array.prototype.forEach.call($("arSkill").options, function(op){
      var on = op.value !== "Lore" && have[op.value.toLowerCase()];
      op.textContent = (op.value === "Lore" ? "Lore…" : op.value) + (on ? " ✓" : "");
    });
  }
  function arKindChanged(){
    var k = $("arKind").value, skill = k === "skill", lore = skill && $("arSkill").value === "Lore";
    $("arCost").hidden = k !== "action" && k !== "melee" && k !== "ranged";
    $("arStance").hidden = k !== "reaction";
    $("arDice").hidden = k === "skill";
    $("arRank").hidden = k !== "spell";
    $("arSkill").hidden = !skill;
    $("arName").hidden = skill && !lore;
    $("arName").placeholder = lore ? "Lore subject" : k === "melee" || k === "ranged" ? "Weapon" : "Name";
    var strike = k === "melee" || k === "ranged";
    $("arMod").placeholder = k === "spell" ? "DC 20" : strike ? "to hit +12" : k === "reaction" || k === "action" || k === "passive" ? "(optional)" : "+12";
    $("arMod").setAttribute("aria-label", k === "spell" ? "Spell DC" : strike ? "Attack modifier (to hit)" : "Bonus");
    $("arMod").title = strike ? "The Strike's attack modifier: the bonus to hit" : "";
  }
  $("arKind").addEventListener("change", arKindChanged);
  $("arSkill").addEventListener("change", arKindChanged);
  renderSkillOptions(); arKindChanged();
  /* ---- editing an existing row: it loads into the bar, Add becomes Save, and an × removes it ---- */
  var editKey = "";
  function rowKey(e){ return [e.k, e.n, e.m, e.c, e.lvl, e.a, e.d].join("\u0001"); }
  function editIndex(){
    if(!editKey) return -1;
    var all = readRows();
    for(var i = 0; i < all.length; i++) if(rowKey(all[i]) === editKey) return i;
    return -1;
  }
  function startEdit(i){
    var e = readRows()[i]; if(!e) return;
    editKey = rowKey(e);
    var kind = e.k === "action" && (e.a === "melee" || e.a === "ranged") ? e.a : e.k;
    $("arKind").value = kind;
    if(e.k === "action") $("arCost").value = e.c || "1";
    if(e.k === "reaction") $("arStance").value = e.a === "def" ? "def" : "off";
    if(e.k === "spell") $("arRank").value = String(e.lvl || 1);
    var n = e.n;
    if(e.k === "skill"){
      var lore = /^L:\s*/i.test(n) || !SKILLS.some(function(sk){ return sk.toLowerCase() === n.toLowerCase(); });
      if(lore){ $("arSkill").value = "Lore"; n = n.replace(/^L:\s*/i, ""); }
      else $("arSkill").value = SKILLS.filter(function(sk){ return sk.toLowerCase() === n.toLowerCase(); })[0];
    }
    $("arName").value = e.k === "skill" && $("arSkill").value !== "Lore" ? "" : n;
    $("arMod").value = e.m || ""; $("arDice").value = e.d || "";
    arKindChanged();
    $("arAdd").textContent = "Save"; $("arDel").hidden = false;
    $("addRowLabel").textContent = "Edit row";
    renderRowList();
    ($("arName").hidden ? $("arMod") : $("arName")).focus();
  }
  function stopEdit(keepFields){
    editKey = "";
    $("arAdd").textContent = "Add"; $("arDel").hidden = true;
    $("addRowLabel").textContent = "Add a row";
    if(!keepFields){ $("arName").value = ""; $("arMod").value = ""; $("arDice").value = ""; }
    Array.prototype.forEach.call(document.querySelectorAll(".row-chip.editing"), function(b){ b.classList.remove("editing"); });
  }
  $("arDel").addEventListener("click", function(){
    var i = editIndex(); stopEdit();
    if(i >= 0) dropRow(i);
  });
  function addRow(){
    var k = $("arKind").value, n = $("arName").value.trim(), m = $("arMod").value.trim();
    if(k === "skill"){
      var sk = $("arSkill").value;
      if(sk === "Lore"){ if(!n){ $("arName").focus(); return; } n = "L: " + n.replace(/^l(ore)?\s*:\s*/i, "").replace(/\s+lore$/i, ""); }
      else n = sk;
    }
    if(!n){ $("arName").focus(); return; }
    /* a Strike needs its attack modifier: that is what goes in its box */
    if((k === "melee" || k === "ranged") && !m){ $("arMod").focus(); toast("Add the Strike's modifier to hit"); return; }
    if(/^\d/.test(m) && k !== "spell" && k !== "passive") m = "+" + m;
    var all = readRows(), e, ei = editIndex();
    if(ei >= 0) all.splice(ei, 1);   /* saving an edit replaces the row */
    if(k === "skill"){
      /* a skill already on the card just takes the new bonus */
      all = all.filter(function(r){ return !(r.k === "skill" && r.n.toLowerCase() === n.toLowerCase()); });
      e = {k:"skill", n:n, m:m, c:"", lvl:0, a:""};
    }
    else if(k === "spell") e = {k:"spell", n:n, m:m, c:"", lvl:+$("arRank").value || 1, a:"", d:detailOf($("arDice").value)};
    else if(k === "passive") e = {k:"passive", n:n, m:m, c:"", lvl:0, a:"", d:detailOf($("arDice").value)};
    else if(k === "reaction") e = {k:"reaction", n:n, m:m, c:"reaction", lvl:0, a:$("arStance").value, d:detailOf($("arDice").value)};
    else e = {k:"action", n:n, m:m, c:$("arCost").value, lvl:0, a:k === "melee" || k === "ranged" ? k : "", d:detailOf($("arDice").value)};
    /* an edited row keeps its place; a new one goes on the end of its kind */
    if(ei >= 0 && k !== "skill") all.splice(Math.min(ei, all.length), 0, e); else all.push(e);
    setRows(cardRows({skills:all.filter(function(r){ return r.k === "skill"; }),
                      extras:all.filter(function(r){ return r.k !== "skill"; })}));
    $("arName").value = ""; $("arMod").value = ""; $("arDice").value = "";
    stopEdit();
    refresh(); saveDraft(); arKindChanged();
    ($("arName").hidden ? $("arMod") : $("arName")).focus();
  }
  $("arAdd").addEventListener("click", addRow);
  /* on the card, clicking a reaction's sword or shield switches it between offensive and defensive */
  cardbox.addEventListener("click", function(ev){
    var box = ev.target.closest && ev.target.closest(".mbox.rx"); if(!box || ev.target.closest(".m")) return;
    var i = +box.closest(".sk").dataset.i, e = shownRows[i]; if(!e || e.k !== "reaction") return;
    var rows = readRows(); rows[i].a = e.a === "def" ? "off" : "def";
    setRows(cardRows({skills:rows.filter(function(r){ return r.k === "skill"; }),
                      extras:rows.filter(function(r){ return r.k !== "skill"; })}));
    refresh(); saveDraft();
  });
  [$("arName"), $("arMod"), $("arDice")].forEach(function(el){ el.addEventListener("keydown", function(ev){
    if(ev.key === "Enter"){ ev.preventDefault(); addRow(); }
    else if(ev.key === "Escape" && editKey){ ev.preventDefault(); stopEdit(); }
  }); });
  /* Typed names fall into place once you leave the field. */
  cardbox.addEventListener("focusout", function(e){
    var t = e.target; if(!t || !t.dataset || !/^sk\d+[nmd]$/.test(t.dataset.f || "")) return;
    var before = JSON.stringify(readSkills()); sortRows();
    if(JSON.stringify(readSkills()) !== before){ refresh(); saveDraft(); }
  });

  /* ---------------- import: a pasted stat block (Demiplane, Archives of Nethys, a PDF) ----------------
     Cards can't fetch pages themselves, so the page text comes in by paste; the link is kept as the
     card's source. Recall Knowledge is worked out from what the block says: the skill from the creature's
     trait, the DC from its level and rarity (Core Rulebook table 10-5). */
  var LEVEL_DC = {"-1":13, 0:14, 1:15, 2:16, 3:18, 4:19, 5:20, 6:22, 7:23, 8:24, 9:26, 10:27, 11:28, 12:30,
    13:31, 14:32, 15:34, 16:35, 17:36, 18:38, 19:39, 20:40, 21:42, 22:44, 23:46, 24:48, 25:50};
  var RARITY_ADJ = {uncommon:2, rare:5, unique:10};
  var RK = [["aberration","Occultism"],["animal","Nature"],["astral","Occultism"],["beast","Arcana/Nature"],
    ["celestial","Religion"],["construct","Arcana/Crafting"],["dragon","Arcana"],["elemental","Arcana/Nature"],
    ["ethereal","Occultism"],["fey","Nature"],["fiend","Religion"],["fungus","Nature"],["humanoid","Society"],
    ["monitor","Religion"],["ooze","Occultism"],["plant","Nature"],["spirit","Occultism"],["undead","Religion"]];
  function looksLikeBlock(t){ return /\bAC\s+\d+/.test(t) && /\bHP\s+\d+/.test(t) && /\bPerception\s+[+\-–]?\s*\d/i.test(t); }
  function abbrSense(s){
    return s.replace(/\(imprecise\)|\(precise\)|\(vague\)/gi, "").replace(/greater darkvision/i, "greater DV")
      .replace(/\bdarkvision\b/i, "DV").replace(/low-light vision/i, "LLV").replace(/\bfeet\b/gi, "ft")
      .replace(/\s+/g, " ").trim();
  }
  /* the lines of a stat block that are never an ability */
  var NOT_ABILITY = /^(?:Perception|Languages|Skills|Str|Items|AC|HP|Fort|Ref|Will|Immunities|Resistances|Weaknesses|Speed|Melee|Ranged|Rituals|Trigger|Effect|Requirements?|Frequency|Critical Success|Critical Failure|Success|Failure|Saving Throw|Stage \d|Onset|Maximum Duration|Recall Knowledge|Source|Level|Activate|Heightened|Cantrips|Constant|Note|Sidebar|Related|Creature Family|Monster Core|Bestiary|Legacy|Remaster|Access|Price|Usage|Bulk)\b|\bSpells\b/;
  /* the word a PF2e ability's text usually opens with, right after the bold name */
  var OPENERS = {"A":1, "An":1, "The":1, "This":1, "These":1, "That":1, "When":1, "Whenever":1, "If":1, "Each":1, "Any":1,
    "Its":1, "It":1, "While":1, "Creatures":1, "Once":1, "As":1, "After":1, "Until":1, "All":1, "Every":1, "Enemies":1,
    "Allies":1, "You":1, "Your":1, "Some":1, "Damage":1, "Attacks":1, "On":1, "For":1, "In":1};
  var LEADS = {"Trigger":1, "Effect":1, "Requirements":1, "Requirement":1, "Frequency":1};
  function passiveName(l){
    if(NOT_ABILITY.test(l)) return "";
    var tok = l.split(/\s+/), run = [], i = 0;
    var cap = function(w){ return /^[A-Z][\w'’-]*$/.test(w || ""); };
    while(i < tok.length && (cap(tok[i]) || (/^(of|the|and|in|on|to|with|from)$/.test(tok[i]) && run.length && cap(tok[i + 1])))){
      if(LEADS[tok[i]]) break;
      run.push(tok[i]); i++;
    }
    if(!run.length || run.length > 6) return "";
    var next = tok[i];
    if(next === undefined) return "";   /* a name on a line of its own is a heading (a sidebar, a family), not an ability */
    if(LEADS[next] || /^\(/.test(next)) return run.join(" ");
    if(/^\d/.test(next)) return tok.length > i + 1 ? run.join(" ") : "";   /* "Regeneration 15 (…)", not a "Name 2" list entry */
    /* "Embed Quill A creature …": the last capitalised word opens the sentence */
    if(run.length >= 2 && /^[a-z]/.test(next) && OPENERS[run[run.length - 1]] && !OPENERS[run[0]]) return run.slice(0, -1).join(" ");
    return "";
  }
  /* The save an ability forces, read from its text: "DC 20 Will save", "DC 18 basic Reflex save",
     "Fortitude DC 22", or a bare "(basic Reflex save)". The DC goes in the row's detail (with any
     damage after it) and the save, short (Will, Fort, Ref), in its box. */
  var SAVE_SHORT = {fortitude:"Fort", fort:"Fort", reflex:"Ref", ref:"Ref", will:"Will"};
  function saveOf(t){
    t = String(t || ""); var m;
    if((m = /\bDC\s+(\d+)\s+(?:basic\s+)?(Fortitude|Reflex|Will|Fort|Ref)\b/i.exec(t))) return {dc:"DC " + m[1], s:SAVE_SHORT[m[2].toLowerCase()]};
    if((m = /\b(Fortitude|Reflex|Will)\s+(?:save\s+)?(?:against\s+)?(?:a\s+)?DC\s+(\d+)/i.exec(t))) return {dc:"DC " + m[2], s:SAVE_SHORT[m[1].toLowerCase()]};
    if((m = /\b(?:basic\s+)?(Fortitude|Reflex|Will)\s+save\b/.exec(t))) return {dc:"", s:SAVE_SHORT[m[1].toLowerCase()]};
    return null;
  }
  function withSave(row, t){
    var sv = saveOf(t); if(!sv) return row;
    row.m = sv.s;
    row.d = [sv.dc, row.d].filter(Boolean).join(", ");
    return row;
  }
  function parseStatBlock(text){
    var t = costTokens(String(text || "").replace(/\r/g, "").replace(/[–−]/g, "-").replace(/ /g, " "));
    var lines = t.split("\n").map(function(l){ return l.trim(); }).filter(Boolean);
    /* a name marked "Name ¦ text" (Demiplane's bold lead-ins, see dpText): remember it, then read the line plainly */
    var bold = lines.map(function(l, i){
      var q = /^([^¦]{1,60}?)\s*¦\s*(.*)$/.exec(l); if(!q) return "";
      lines[i] = (q[1] + " " + q[2]).trim(); return q[1];
    });
    lines = lines.map(function(l){ return l.replace(/\s*¦\s*/g, " "); });
    var out = {skills:[], extras:[]}, lvl = null, li = -1, m;
    for(var i = 0; i < lines.length; i++){
      m = /^(.*?)\s*\bCreature\s+(-?\d+|\?)\s*$/i.exec(lines[i]);
      if(m){ li = i; lvl = m[2] === "?" ? null : +m[2]; out.level = lvl; if(m[1].trim()) out.name = m[1].trim(); break; }
    }
    if(li >= 0 && !out.name){
      for(var j = li - 1; j >= 0; j--){ if(!/^(monster core|bestiary|source\b|creature family|creatures$)/i.test(lines[j])){ out.name = lines[j]; break; } }
    }
    if(out.name && out.name === out.name.toUpperCase()) out.name = titleCase(out.name.toLowerCase());
    var pi = -1;
    for(var k = 0; k < lines.length; k++){ if(/^Perception\s+[+-]?\s*\d/i.test(lines[k])){ pi = k; break; } }
    var traitWords = (li >= 0 && pi > li ? lines.slice(li + 1, pi).join(" ") : "").toLowerCase().split(/[^a-z-]+/);
    /* the same words, matched against the trait vocabulary, become the card's trait line */
    out.traits = sortTraits(traitWords.map(function(w){ return TRAIT_CANON[w]; }).filter(Boolean));
    if(pi >= 0){
      m = /^Perception\s+([+-]?)\s*(\d+)\s*;?\s*(.*)$/i.exec(lines[pi]); m = [m[0], m[1] + m[2], m[3]];
      out.per = (m[1][0] === "-" ? "" : "+") + parseInt(m[1], 10);
      out.senses = sortSenses(m[2].split(/[;,]\s*/).map(senseOf).filter(Boolean));
    }
    var i0 = pi >= 0 ? pi : -1, seen = {};
    lines.forEach(function(l, li2){
      if((m = /^Skills\s+(.*)$/i.exec(l))){
        m[1].replace(/\([^)]*\)/g, "").split(/,\s*/).forEach(function(s){
          var q = /^(.+?)\s*([+-])\s*(\d+)/.exec(s.trim()); if(!q) return;   /* "Stealth+ 23" happens in the source data */
          var n = q[1].trim();
          if(/\sLore$/i.test(n)) n = "L: " + n.replace(/\sLore$/i, "");
          out.skills.push({n:n, m:q[2] + q[3]});
        });
      }
      /* Attacks: "Melee [1] jaws +29 (traits), Damage …" — the weapon and its bonus become an action row. */
      if((m = /^(Melee|Ranged)\s*(?:\[(\d|free|reaction)\])?\s*(.+)$/i.exec(l))){
        var rest = m[3].replace(/\([^)]*\)/g, " ");
        var q2 = /^\s*(.+?)\s*([+-])\s*(\d+)/.exec(rest);
        if(q2) out.extras.push({k:"action", c:m[2] || "1", n:titleCase(q2[1].trim()), m:q2[2] + q2[3], lvl:0, a:m[1].toLowerCase(),
                                d:diceOf((/Damage\s+(.*)$/i.exec(m[3]) || [])[1])});
      }
      /* Named abilities with a cost icon: "Rearward Rush [2] Effect …", "Wriggle [reaction] Trigger …".
         Found anywhere a sentence can start, since a paste can run two abilities onto one line;
         a variable cost ("[1] to [3]") takes the first. Dice: the first NdX after the name. */
      else if(li2 > i0 && /\[(?:\d|free|reaction)\]/.test(l)){
        var re = /(?:^|[.!?]\s*)([A-Z][\w'’-]*(?:\s+(?:of|the|and|in|on|to|with|from|[A-Z][\w'’-]*))*)\s*\[(\d|free|reaction)\]/g, mm;
        while((mm = re.exec(l))){
          var nm = mm[1].trim();
          if(/^(melee|ranged|speed|skills|perception|ac|hp)$/i.test(nm) || seen[nm.toLowerCase()]) continue;
          seen[nm.toLowerCase()] = 1;
          var after = l.slice(re.lastIndex), next = after.search(/[.!?]\s*[A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*)*\s*\[(?:\d|free|reaction)\]/);
          var body = next >= 0 ? after.slice(0, next) : after;
          out.extras.push(withSave({k:mm[2] === "reaction" ? "reaction" : "action", c:mm[2], n:titleCase(nm), m:"", lvl:0,
                           a:mm[2] === "reaction" ? reactStance(nm) : "", d:diceOf(body)}, body));
        }
      }
      /* Passive abilities: a line that opens with a name and no cost icon — "Quills A creature that hits…",
         "Frightful Presence (aura, …) 90 feet", "Regeneration 15 (deactivated by …)". Kept to the
         stat block (after Perception) and to names followed by a sentence's usual first word, a
         bracket or a number, so description text stays out. The box takes a DC when the line gives one. */
      else if(li2 > i0){
        var pn = bold[li2] ? (NOT_ABILITY.test(bold[li2]) || /^[a-z]/.test(bold[li2]) ? "" : bold[li2]) : passiveName(l);
        if(pn && !seen[pn.toLowerCase()] && pn.toLowerCase() !== String(out.name || "").toLowerCase()){
          seen[pn.toLowerCase()] = 1;
          var dcm = /\bDC\s+(\d+)/.exec(l), prow = {k:"passive", c:"", n:titleCase(pn), m:"", lvl:0, a:"", d:diceOf(l.slice(pn.length))};
          /* a save it forces: DC in the detail, the save in the box; else a bare DC goes in the box */
          if(saveOf(l)) withSave(prow, l); else if(dcm) prow.m = "DC " + dcm[1];
          out.extras.push(prow);
        }
      }
      /* Spells: "Primal Innate Spells DC 36; 3rd wall of wind; 2nd gust of wind (at will), obscuring mist" */
      if((m = /^(?:[A-Z][a-z]+\s+)*Spells\b\s*(.*)$/.exec(l))){
        var tail = m[1], dc = /DC\s+(\d+)/.exec(tail);
        tail.split(/;\s*/).forEach(function(part){
          var lv = /^(\d+)(?:st|nd|rd|th)\b\s*(.*)$/i.exec(part.trim());
          if(!lv) return;
          lv[2].replace(/\((?:at will|constant|×\d+|x\d+)\)/gi, "").split(/,\s*/).forEach(function(sp){
            var nm2 = sp.replace(/\([^)]*\)/g, "").trim();
            if(nm2) out.extras.push({k:"spell", c:"", n:titleCase(nm2), m:dc ? "DC " + dc[1] : "", lvl:+lv[1]});
          });
        });
      }
      if(!out.speeds && (m = /^Speed\s+(.*)$/i.exec(l))){
        out.speeds = sortSpeeds(m[1].replace(/\([^)]*\)/g, "").split(/,\s*/).map(function(s){
          var q = /^([a-z][a-z ]*?)?\s*(\d+)\s*(?:feet|ft)?/i.exec(s.trim()); if(!q) return null;
          return speedOf(q[1], q[2]);
        }).filter(Boolean));
      }
    });
    var flat = lines.join("\n").replace(/\([^)]*\)/g, "");
    if((m = /\bAC\s+(\d+)/.exec(flat))) out.ac = m[1];
    var sm = function(re){ var r = re.exec(flat); return r ? r[1] + r[2] : ""; };   /* sign, digits — a stray space between them happens */
    if(sm(/\bFort\w*\s+([+-])\s*(\d+)/)) out.fort = sm(/\bFort\w*\s+([+-])\s*(\d+)/);
    if(sm(/\bRef\w*\s+([+-])\s*(\d+)/)) out.ref = sm(/\bRef\w*\s+([+-])\s*(\d+)/);
    if(sm(/\bWill\s+([+-])\s*(\d+)/)) out.will = sm(/\bWill\s+([+-])\s*(\d+)/);
    if((m = /\bHP\s+(\d+)/.exec(flat))) out.hp = m[1];
    /* immunities / resistances / weaknesses share the HP line, split by semicolons */
    var abbr = function(s){
      return s.replace(/\s+/g, " ").trim()
        .replace(/bludgeoning/gi, "bludg.").replace(/piercing/gi, "pierc.").replace(/slashing/gi, "slash.")
        .replace(/electricity/gi, "elec.").replace(/precision/gi, "prec.").replace(/physical/gi, "phys.")
        .replace(/\(except ([^)]+)\)/gi, "(not $1)").replace(/\bdamage\b/gi, "dmg");
    };
    var hpLine = lines.filter(function(l){ return /^HP\s+\d+/.test(l); })[0] || "";
    [["immune", /Immunities\s+([^;]+)/i], ["resist", /Resistances\s+([^;]+)/i], ["weak", /Weaknesses\s+([^;]+)/i]].forEach(function(q){
      var mm = q[1].exec(hpLine) || q[1].exec(flat); if(mm) out[q[0]] = abbr(mm[1]);
    });
    /* Archives of Nethys prints the Recall Knowledge line; take it as written. */
    if((m = /^Recall Knowledge\s+DC\s+(\d+).*\(([^)]+)\)\s*$/im.exec(lines.join("\n")))){
      out.recall = m[2].replace(/,\s*/g, "/") + " " + m[1];
    }
    if(!out.recall && lvl !== null && LEVEL_DC[lvl] !== undefined){
      var dc = LEVEL_DC[lvl], rar = "";
      Object.keys(RARITY_ADJ).forEach(function(r){ if(traitWords.indexOf(r) >= 0){ dc += RARITY_ADJ[r]; rar = r; } });
      /* every creature-type trait counts: an undead beast can be recalled with Religion or Nature */
      var skills = [];
      RK.forEach(function(p){ if(traitWords.indexOf(p[0]) >= 0) p[1].split("/").forEach(function(s){ if(skills.indexOf(s) < 0) skills.push(s); }); });
      out.recall = (skills.join("/") || "DC") + " " + dc;
      out.level = lvl; out.rarity = rar;
    }
    return out;
  }
  /* Put a parsed block on the card. The picture and the card's identity stay; every text field is replaced. */
  function importText(text, link){
    var whole = String(text || "").trim();
    var p = parseStatBlock(text);
    var got = ["name","per","ac","fort","ref","will","hp","speeds","recall"].filter(function(f){ return p[f]; });
    if(!got.length && !p.skills.length){ toast("No stat block found in that text", 4000); return false; }
    setIrw(p);
    FIELDS.forEach(function(f){ var el = field(f); if(el) el.innerText = p[f] || ""; });
    setRows(cardRows(p)); renderSpeeds(p.speeds || []); renderSenses(p.senses || []); renderTraits(p.traits || []);
    if(link) setSource(link);
    block = cleanBlock(whole); level = p.level != null ? p.level : null;
    refresh(); sbReset(); saveDraft();
    var missing = ["name","ac","hp","speeds","fort","ref","will","per","recall"].filter(function(f){ return !p[f]; });
    toast(missing.length ? "Filled the card — still needs " + missing.join(", ") : "Filled the card from the stat block", 4000);
    return true;
  }
  /* ---------------- Demiplane, read directly ----------------
     Demiplane's GraphQL API answers without a login and allows other sites, so on the website the
     page fetches the stat block and the official art itself. The claude.ai artifact can't make
     outbound requests, so there a link still goes to Claude (queueLink). Unofficial API: if it ever
     changes, the paste-the-page-text route below keeps working. */
  var DP_API = "https://apiv4.demiplane.com/v1/graphql", DP_SITE = "https://app.demiplane.com/nexus/pathfinder2e/creature/";
  var DP_FIELDS = "id name level traits element_display element_image is_legacy elementDisplayByElementDisplayId { slug }";
  var DP_WHERE = 'category:{_eq:"creature"}, nexus:{slug:{_eq:"pathfinder2e"}}';
  function canFetch(){ return !(window.claude && window.claude.use); }
  function dpQuery(query, variables){
    return (TB.dpFetch || fetch)(DP_API, {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({query:query, variables:variables})})
      .then(function(r){ if(!r.ok) throw new Error("Demiplane answered " + r.status); return r.json(); })
      .then(function(j){ if(j.errors) throw new Error(j.errors[0].message); return (j.data && j.data.demiplane_element_display_version) || []; });
  }
  function dpBySlug(slug){
    return dpQuery("query($slug:String!){ demiplane_element_display_version(order_by:{version_number:desc}, where:{elementDisplayByElementDisplayId:{slug:{_eq:$slug}, " + DP_WHERE + "}}, limit:1){ " + DP_FIELDS + " } }", {slug:slug});
  }
  function dpByName(pattern){
    return dpQuery("query($n:String!){ demiplane_element_display_version(order_by:{version_number:desc}, where:{name:{_ilike:$n}, elementDisplayByElementDisplayId:{" + DP_WHERE + "}}, limit:12){ " + DP_FIELDS + " } }", {n:pattern});
  }
  /* the entry as the text parseStatBlock reads: "Name Creature N", the traits, then the stat block */
  function dpText(v){
    var ta = document.createElement("textarea");
    /* the action-cost icons are spans; keep them as [1] [2] [3] [free] [reaction] so the parser
       can tell an action from a reaction once the tags are gone */
    var COST = {"single action":"1", "two actions":"2", "three actions":"3", "free action":"free", "reaction":"reaction"};
    ta.innerHTML = String(v.element_display || "")
      .replace(/<span[^>]*aria-label="([^"]*)"[^>]*>\s*<\/span>/gi, function(m, a){ var c = COST[a.toLowerCase()]; return c ? " [" + c + "] " : " "; })
      /* each entry's bold lead-in is its name: mark it so the parser needn't guess where the name ends */
      .replace(/<p[^>]*>\s*<strong>\s*([^<]+?)\s*<\/strong>/gi, "<p>$1 ¦ ")
      .replace(/<\/p>/gi, "\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "");
    var traits = String(v.traits || "").split(",").map(function(t){ return t.split("|")[0].trim(); }).filter(Boolean);
    return v.name + " Creature " + v.level + "\n" + traits.join(" ") + "\n" + ta.value;
  }
  function dpArt(v){
    var url = "https://images.demiplane.com/" + encodeURI(v.element_image).replace(/#/g, "%23") + "?format=webp&width=900";
    photo.classList.add("busy");
    fetch(url).then(function(r){ if(!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function(b){ loadImage(new File([b], "demiplane.webp", {type:b.type || "image/webp"}), {bg:false, from:"Demiplane"}); })
      .catch(function(){ photo.classList.remove("busy"); toast("Couldn't fetch the art from Demiplane", 4000); });
  }
  /* k: {ref: slug} from a link, or {name} typed in. Remaster entries win over legacy ones on a name search. */
  function fetchDemiplane(k){
    var note = $("importNote"); note.textContent = "Asking Demiplane…";
    var p = k.ref ? dpBySlug(k.ref) : dpByName(k.name).then(function(list){ return list.length ? list : dpByName("%" + k.name + "%"); })
      .then(function(list){ return list.sort(function(a, b){ return (a.is_legacy ? 1 : 0) - (b.is_legacy ? 1 : 0); }); });
    return p.then(function(list){
      var v = list[0];
      if(!v) throw new Error(k.ref ? "Demiplane has no creature at that link." : "No creature called “" + k.name + "” on Demiplane.");
      var slug = v.elementDisplayByElementDisplayId && v.elementDisplayByElementDisplayId.slug;
      if(!importText(dpText(v), k.url || (slug ? DP_SITE + slug : ""))) throw new Error("Demiplane's entry for " + v.name + " has no stat block.");
      closeImport();
      if(v.element_image && !/LORE\.png$/i.test(v.element_image)) dpArt(v);
    }).catch(function(e){ note.textContent = errText(e); });
  }
  /* Which site a link points at. Only creature pages count. */
  function linkKind(u){
    u = String(u || "").trim(); if(!u) return null;
    if(!/^https?:\/\//i.test(u)) u = "https://" + u;
    var m;
    if((m = /^https?:\/\/(?:app\.)?demiplane\.com\/nexus\/pathfinder2e\/creatures?\/([^/?#]+)/i.exec(u)))
      return {url:u, kind:"demiplane", label:"Demiplane", ref:m[1], name:titleCase(m[1].replace(/-rm$/, "").replace(/-/g, " "))};
    if((m = /^https?:\/\/2e\.aonprd\.com\/(Monsters|NPCs)\.aspx\?(?:.*&)?ID=(\d+)/i.exec(u)))
      return {url:u, kind:"aon", label:"Archives of Nethys", ref:m[1] + " #" + m[2], name:m[1].replace(/s$/, "") + " " + m[2]};
    return {url:u, kind:"", label:"", ref:"", name:""};
  }

  /* ---------------- the link queue: links Claude fills in ----------------
     A link alone can't be read from here, so it goes into the library's "imports" collection as a
     request. Claude works through the queue (stat block, and the official art when Demiplane has it),
     saves the creature to the library, and marks the request done; the page picks that up live. */
  var importPanel = $("importPanel"), queue = [], acked = {};
  try{ acked = JSON.parse(localStorage.getItem("pf2e-init-acked")) || {}; }catch(e){}
  function saveAcked(){ try{ localStorage.setItem("pf2e-init-acked", JSON.stringify(acked)); }catch(e){} }
  function openImport(){
    $("importLink").value = source || ""; $("importText").value = ""; $("importNote").textContent = "";
    importPanel.hidden = false; $("scrim").hidden = false;
    updateImportUi();
    $(source ? "importText" : "importLink").focus();
  }
  function closeImport(){ importPanel.hidden = true; $("scrim").hidden = true; }
  $("importBtn").addEventListener("click", openImport);
  $("importClose").addEventListener("click", closeImport);
  /* a bare creature name (no dots or slashes) in the link box searches Demiplane by name */
  function nameQuery(raw){ raw = String(raw || "").trim(); return raw && !/[.\/]/.test(raw) && /^[a-z]/i.test(raw) ? raw : ""; }
  function updateImportUi(){
    var raw = $("importLink").value, k = linkKind(raw), name = nameQuery(raw), txt = $("importText").value.trim(), badge = $("linkBadge");
    if(!k){ badge.textContent = ""; badge.className = "badge"; }
    else if(k.kind){ badge.textContent = k.label + " · " + k.ref; badge.className = "badge on"; }
    else if(name && canFetch()){ badge.textContent = "Search Demiplane for “" + name + "”"; badge.className = "badge on"; }
    else{ badge.textContent = "Not a Demiplane or Archives of Nethys creature link"; badge.className = "badge warn"; }
    var direct = canFetch() && !txt && ((k && k.kind === "demiplane") || (k && !k.kind && name));
    var canQueue = k && k.kind && !txt;
    $("importGo").textContent = direct ? "Fetch" : canQueue ? (Lib.mode === "db" ? "Send to Claude" : "Fill card from text") : "Fill card from text";
  }
  function runImport(){
    var raw = $("importLink").value, k = linkKind(raw), link = k ? k.url : "", txt = $("importText").value;
    if(!txt.trim()){
      if(canFetch()){
        /* the website reads Demiplane itself: a creature link, or just a name */
        if(k && k.kind === "demiplane"){ fetchDemiplane(k); return; }
        if(k && !k.kind && nameQuery(raw)){ fetchDemiplane({name:nameQuery(raw)}); return; }
        if(k && k.kind === "aon"){ $("importNote").textContent = "Archives of Nethys doesn't let other sites read its pages. Paste the page text below, or give the creature's Demiplane link or just its name."; return; }
        $("importNote").textContent = "Paste a Demiplane creature link, type the creature's name, or paste the page text."; return;
      }
      if(!k || !k.kind){ $("importNote").textContent = "Paste a creature link from Demiplane or Archives of Nethys, or the page text."; return; }
      if(Lib.mode !== "db"){
        setSource(link); saveDraft();
        $("importNote").textContent = "This copy isn't connected to your library, so Claude can't pick the link up from here. Paste the link to Claude in chat, or paste the page text below.";
        return;
      }
      queueLink(k); return;
    }
    if(importText(txt, link)) closeImport();
    else $("importNote").textContent = "That doesn't look like a PF2e stat block (no AC / HP / Perception lines).";
  }
  /* Send: the link goes into the queue, and the page pings Claude through an artifact comment so the
     session that owns the pipeline wakes up and fills it. If no session is listening, it stays queued. */
  var Cm = null;
  function queueLink(k){
    var dup = queue.filter(function(q){ return q.url === k.url && q.status === "pending"; })[0];
    if(dup){ $("importNote").textContent = "Already queued."; pingClaude(dup); return; }
    var ref = Lib.db.collection("imports").doc(Lib.newId());
    var doc = {url:k.url, kind:k.kind, ref:k.ref, name:k.name, status:"pending", createdAt:new Date().toISOString()};
    ref.set(doc)
      .then(function(){ $("importLink").value = ""; updateImportUi(); return pingClaude(doc); })
      .catch(function(e){ $("importNote").textContent = "Couldn't queue the link: " + errText(e); });
  }
  function pingClaude(q){
    if(!Cm) { toast("Queued " + q.name + " — Claude will pick it up when a session is listening", 5000); return; }
    return Cm.canSendToClaude().then(function(state){
      if(state !== "available"){ toast("Queued " + q.name + " — Claude isn't listening right now; it'll be picked up later", 5000); return; }
      return Cm.anchorFor($("importBtn")).then(function(anchor){
        return Cm.sendToClaude({anchor:anchor, text:"Fill my queued link: " + q.name + " — " + q.url});
      }).then(function(){ toast("Sent " + q.name + " to Claude — the card lands in your library in a minute or two", 5000); });
    }).catch(function(e){
      var c = e && e.code;
      if(c === "consent_required") toast("Queued, but the ping wasn't sent — allow this page to comment as you, then press Send again", 7000);
      else if(c === "forbidden") toast("Queued. Pinging Claude from the page is switched off for you; ask Claude to fill your queued links", 7000);
      else toast("Queued " + q.name + " — couldn't reach Claude right now (" + errText(e) + ")", 6000);
    });
  }
  function renderQueue(){
    var box = $("queueList"), open = queue.filter(function(q){ return q.status !== "done"; });
    box.innerHTML = "";
    $("queueWrap").hidden = open.length === 0;
    open.forEach(function(q){
      var li = document.createElement("li");
      li.innerHTML = '<span class="qname">' + esc(q.name || q.ref) + '</span> <span class="qsrc">' + esc(q.kind === "aon" ? "Archives of Nethys" : "Demiplane") + '</span> ' +
        (q.status === "failed" ? '<span class="qfail">' + esc(q.note || "Claude couldn't read this one") + '</span>' : '<span class="qwait">waiting for Claude</span>') +
        ' <button class="qdel" data-q="' + esc(q.id) + '" aria-label="Remove from the queue">&times;</button>';
      box.appendChild(li);
    });
    var n = queue.filter(function(q){ return q.status === "pending"; }).length;
    $("queueNote").hidden = n === 0;
    $("queueNote").innerHTML = n + (n === 1 ? " link" : " links") + " waiting for Claude";
  }
  $("queueList").addEventListener("click", function(e){
    var id = e.target.dataset && e.target.dataset.q; if(!id || Lib.mode !== "db") return;
    Lib.db.collection("imports").doc(id).delete().catch(function(){});
  });
  /* A finished request: say so, load the creature if the editor is idle, then clear the request. */
  function watchQueue(db){
    db.collection("imports").onSnapshot(function(snap){
      queue = snap.docs.map(function(s){ var d = Object.assign({}, s.data()); d.id = s.id; return d; });
      queue.forEach(function(q){
        if(q.status !== "done" || acked[q.id]) return;
        acked[q.id] = 1; saveAcked();
        var c = Lib.cards.filter(function(x){ return x.id === q.creatureId; })[0];
        toast((c ? c.name : q.name) + " is in your library" + (q.note ? " — " + q.note : ""), 5000);
        if(c && !currentId && isEmpty(field("name"))){ load(Object.assign({}, c, {zoom:zoom})); saveDraft(); }
        db.collection("imports").doc(q.id).delete().catch(function(){});
      });
      renderQueue();
    }, function(){});
  }
  $("importGo").addEventListener("click", runImport);
  if(!canFetch()){ $("importHint").hidden = true; $("importHintArtifact").hidden = false; }
  $("importLink").addEventListener("input", updateImportUi);
  $("importText").addEventListener("input", updateImportUi);
  $("importText").addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); runImport(); } });
  $("importLink").addEventListener("keydown", function(e){ if(e.key === "Enter"){ e.preventDefault(); runImport(); } });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !importPanel.hidden) closeImport(); });

  function stepZoom(dir){ var i = ZOOMS.indexOf(zoom); if(i < 0) i = 1; i = Math.min(ZOOMS.length - 1, Math.max(0, i + dir)); setZoom(ZOOMS[i]); refresh(); saveDraft(); }
  $("z-out").addEventListener("click", function(){ stepZoom(-1); });
  $("z-in").addEventListener("click", function(){ stepZoom(1); });
  $("example").addEventListener("click", function(){ var d = JSON.parse(JSON.stringify(EXAMPLE)); d.id = null; d.zoom = zoom; load(d); saveDraft(); });
  $("clear").addEventListener("click", function(){ load({id:currentId, zoom:zoom}); saveDraft(); field("name").focus(); });
  /* the library's "+ New card" does what the editor's New does */
  $("libNew").addEventListener("click", function(){ $("newCard").click(); });
  $("newCard").addEventListener("click", function(){ load({zoom:zoom}); saveDraft(); showView("editor"); field("name").focus(); });

  /* Side-by-side halves are ~2 x 250px wide at 100%: pick the largest zoom that fits. */
  function fitZoom(){
    var room = Math.min(window.innerWidth - 40, 1100), best = ZOOMS[0];
    ZOOMS.forEach(function(z){ if(z <= 2 && 500 * z <= room) best = z; });
    return best;
  }

  /* ---------------- toast ---------------- */
  var toastT = null;
  function toast(msg, ms){
    var t = $("toast"); t.textContent = msg; t.classList.remove("hide");
    clearTimeout(toastT);
    toastT = setTimeout(function(){ t.classList.add("hide"); }, ms || (/failed|not stored/i.test(msg) ? 6000 : 2200));
  }

  /* ---------------- a saved card, rendered (library + sheet) ---------------- */
  function renderCard(d, opts){
    var box = document.createElement("div");
    box.className = "cardbox";
    box.innerHTML = cardHtml(d, false, opts);
    return box;
  }

  /* ---------------- library store: artifact db when hosted, cloud when signed in, localStorage otherwise ---------------- */
  var Lib = {mode:"local", cards:[], listeners:[], db:null, assets:null};
  Lib.emit = function(){ Lib.listeners.forEach(function(f){ f(Lib.cards); }); };
  Lib.onChange = function(f){ Lib.listeners.push(f); f(Lib.cards); };
  /* The local library lives in IndexedDB (TB.store), loaded once at start; a card saved before
     that finishes is kept and merged in. */
  Lib.ready = false;
  Lib.loadLocal = function(){
    Lib.mode = "local"; Lib.cards = []; Lib.ready = false;
    return TB.store.get(LIB_LOCAL).then(null, function(){ return null; }).then(function(v){
      if(Lib.mode !== "local" || Lib.ready) return;
      var early = Lib.cards, ids = {};
      early.forEach(function(c){ ids[c.id] = 1; });
      Lib.cards = (Array.isArray(v) ? v : []).filter(function(c){ return !ids[c.id]; }).concat(early);
      Lib.ready = true;
      if(early.length) Lib.writeLocal();
      Lib.emit();
    });
  };
  Lib.writeLocal = function(){ if(Lib.ready) TB.store.set(LIB_LOCAL, Lib.cards).catch(function(){ toast("Storage full — picture too large to keep"); }); };
  Lib.newId = function(){ return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  Lib.save = function(card, id){
    var now = new Date().toISOString();
    if(Lib.mode === "db"){
      var ref = Lib.db.collection("creatures").doc(id || Lib.newId());
      var existing = Lib.cards.filter(function(c){ return c.id === ref.id; })[0];
      card.createdAt = existing ? existing.createdAt : now; card.updatedAt = now;
      return ref.set(card).then(function(){ return ref.id; });
    }
    id = id || Lib.newId();
    var i = Lib.cards.findIndex(function(c){ return c.id === id; });
    card.createdAt = i >= 0 ? Lib.cards[i].createdAt : now; card.updatedAt = now;
    if(Lib.mode === "cloud") return Cloud.save(id, card).then(function(){ return id; });
    card.id = id;
    if(i >= 0) Lib.cards[i] = card; else Lib.cards.push(card);
    Lib.writeLocal(); Lib.emit();
    return Promise.resolve(id);
  };
  Lib.remove = function(id){
    if(Lib.mode === "db") return Lib.db.collection("creatures").doc(id).delete();
    if(Lib.mode === "cloud") return Cloud.remove(id);
    Lib.cards = Lib.cards.filter(function(c){ return c.id !== id; });
    Lib.writeLocal(); Lib.emit();
    return Promise.resolve();
  };
  Lib.start = function(){
    Lib.loadLocal();
    $("status").innerHTML = "Saved on <b>this device</b>";
    if(window.Cloud && Cloud.available){
      Cloud.init({kind:"creatures", mount:$("account"),
        onStatus:function(html){ $("status").innerHTML = html; },
        onCards:function(cards){
          if(cards){ Lib.mode = "cloud"; Lib.cards = cards; }
          else{ Lib.loadLocal(); $("status").innerHTML = "Saved on <b>this device</b>"; }
          Lib.emit();
        }});
      return;
    }
    var tries = 0;
    (function wait(){
      if(window.claude && window.claude.use) return Lib.connect();
      if(++tries < 40) setTimeout(wait, 250);
    })();
  };
  Lib.connect = function(){
    claude.use("comments").then(function(c){ Cm = c; }).catch(function(){});
    Promise.all([claude.use("db"), claude.use("assets")]).then(function(r){
      var db = r[0]; Lib.assets = r[1];
      if(!db) return;
      Lib.db = db; Lib.mode = "db";
      $("status").innerHTML = "Library: <b>synced</b>";
      watchQueue(db);
      db.collection("creatures").onSnapshot(function(snap){
        Lib.cards = snap.docs.map(function(s){ var d = Object.assign({}, s.data()); d.id = s.id; return d; });
        Lib.emit();
      }, function(e){ $("status").innerHTML = "Library: <b>sync lost</b> — " + esc(e.code); });
    }).catch(function(){});
  };

  /* A data: URL back into a Blob without fetch(), which the sandbox blocks. */
  function dataUrlToBlob(u){
    var m = /^data:([^;,]+)(;base64)?,(.*)$/.exec(u);
    if(!m) return null;
    var type = m[1], raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
    var bytes = new Uint8Array(raw.length);
    for(var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return new Blob([bytes], {type:type});
  }
  function errText(e){ if(!e) return "unknown"; return (e.code ? e.code + " " : "") + (e.message || ""); }

  /* Save opens a preview first — the same rendering the Library uses, not the editor's
     contenteditable one — so what gets saved is what you'll actually see there. */
  var previewModal = $("previewModal"), previewCard = $("previewCard");
  function openPreview(){
    var card = collect();
    card.image = img.data || img.src || ""; card.imageMeta = img.meta || "";
    previewCard.innerHTML = "";
    previewCard.appendChild(renderCard(card));
    previewModal.hidden = false; $("scrim").hidden = false;
    fitAll(previewCard);
    $("previewSave").focus();
  }
  function closePreview(){ previewModal.hidden = true; $("scrim").hidden = true; }
  $("saveCard").addEventListener("click", openPreview);
  $("previewCancel").addEventListener("click", closePreview);
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !previewModal.hidden) closePreview(); });

  $("previewSave").addEventListener("click", function(){
    var btn = this; btn.disabled = true;
    var card = collect();
    var note = "";
    var p = Promise.resolve();
    if(Lib.mode === "db"){
      if(img.dirty && img.data){
        if(!Lib.assets){
          note = " (picture not stored: uploads unavailable here)";
        }else{
          var blob = dataUrlToBlob(img.data);
          p = Lib.assets.upload(blob, {type:blob.type || "image/png"})
            .then(function(res){ img.id = res.id; img.src = res.url; img.data = ""; img.dirty = false; },
                  function(e){ note = " (picture not stored: " + errText(e) + ")"; });
        }
      }else if(img.dirty && !img.src){ img.id = ""; img.dirty = false; }
      p = p.then(function(){ card.imageId = img.id || ""; card.imageMeta = img.meta || ""; });
    }else if(Lib.mode === "cloud"){
      /* the picture lives in Storage under the card's id, so a new card gets its id before the upload */
      var isNew = !Lib.cards.some(function(c){ return c.id === currentId; });
      if(isNew && Cloud.full()){ toast(Cloud.fullMessage(), 5000); btn.disabled = false; return; }
      currentId = isNew ? Lib.newId() : currentId;
      if(img.dirty && img.data){
        p = Cloud.upload(currentId, dataUrlToBlob(img.data))
          .then(function(url){ img.src = url; img.data = ""; img.dirty = false; },
                function(e){ note = " (picture not stored: " + errText(e) + ")"; });
      }else if(img.dirty && !img.src){ Cloud.removeArt(currentId); img.dirty = false; }
      p = p.then(function(){ card.imageUrl = img.src || ""; card.imageMeta = img.meta || ""; });
    }else{
      card.image = img.data || img.src || ""; card.imageMeta = img.meta || "";
    }
    p.then(function(){ return Lib.save(card, currentId); })
     .then(function(id){ currentId = id; saveDraft(); closePreview(); toast("Saved to library" + note); showView("library"); })
     .catch(function(e){ toast("Save failed: " + errText(e), 5000); console.error("save", e); if(Lib.mode === "cloud" && isNew){ Cloud.removeArt(currentId); currentId = null; } })
     .then(function(){ btn.disabled = false; });
  });

  /* ---------------- library view ---------------- */
  var sortMode = "created", selected = [];
  try{ selected = JSON.parse(localStorage.getItem(SEL)) || []; }catch(e){}
  function saveSel(){ try{ localStorage.setItem(SEL, JSON.stringify(selected)); }catch(e){} }
  function sorted(){
    var a = Lib.cards.slice();
    if(sortMode === "name") a.sort(function(x, y){ return (x.name || "~").localeCompare(y.name || "~"); });
    else if(sortMode === "edited") a.sort(function(x, y){ return (y.updatedAt || "").localeCompare(x.updatedAt || ""); });
    else a.sort(function(x, y){ return (y.createdAt || "").localeCompare(x.createdAt || ""); });
    return a;
  }
  function fmtDate(s){ if(!s) return "—"; var d = new Date(s); return isNaN(d) ? "—" : d.toLocaleDateString(undefined, {month:"short", day:"numeric"}); }
  function renderGallery(){
    var g = $("gallery"); g.innerHTML = "";
    var list = sorted();
    $("libEmpty").hidden = list.length > 0;
    selected = selected.filter(function(id){ return Lib.cards.some(function(c){ return c.id === id; }); });
    list.forEach(function(d){
      var w = document.createElement("div");
      w.className = "gcard" + (selected.indexOf(d.id) >= 0 ? " sel" : ""); w.tabIndex = 0; w.dataset.id = d.id;
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.className = "gsel"; cb.checked = selected.indexOf(d.id) >= 0; cb.setAttribute("aria-label", "Select for the sheet");
      var del = document.createElement("button"); del.className = "gdel"; del.innerHTML = "&times;"; del.title = "Delete card";
      var dup = document.createElement("button"); dup.className = "gdup"; dup.innerHTML = "&#10697;"; dup.title = "Duplicate card"; dup.setAttribute("aria-label", "Duplicate card");
      w.appendChild(cb); w.appendChild(del); w.appendChild(dup); w.appendChild(renderCard(d));
      var meta = document.createElement("div"); meta.className = "gmeta";
      meta.innerHTML = "<b>" + esc(d.name || "unnamed") + "</b><span>" + (sortMode === "edited" ? "edited " + fmtDate(d.updatedAt) : "made " + fmtDate(d.createdAt)) + "</span>";
      w.appendChild(meta);
      g.appendChild(w);
    });
    /* an empty slot after the last card starts a new one */
    var nw = document.createElement("button"); nw.type = "button"; nw.className = "gnew"; nw.title = "Start a new blank card";
    nw.innerHTML = "<span>+</span>New card";
    nw.addEventListener("click", function(){ $("newCard").click(); });
    g.appendChild(nw);
    fitAll(g);
    $("toSheet").textContent = "Print sheet (" + selected.length + ")";
  }
  $("gallery").addEventListener("click", function(e){
    var w = e.target.closest(".gcard"); if(!w) return;
    var id = w.dataset.id;
    if(e.target.classList.contains("gsel")){
      var i = selected.indexOf(id);
      if(e.target.checked && i < 0) selected.push(id); else if(!e.target.checked && i >= 0) selected.splice(i, 1);
      w.classList.toggle("sel", e.target.checked); saveSel();
      $("toSheet").textContent = "Print sheet (" + selected.length + ")";
      return;
    }
    if(e.target.classList.contains("gdup")){
      var src = Lib.cards.filter(function(c){ return c.id === id; })[0]; if(!src) return;
      e.target.disabled = true;
      TB.dupCard(Lib, src).then(function(){ toast("Made a copy of “" + (src.name || "card") + "”"); },
        function(err){ toast("Couldn't duplicate: " + (err && err.message || err), 5000); e.target.disabled = false; });
      return;
    }
    if(e.target.classList.contains("gdel")){
      var d = Lib.cards.filter(function(c){ return c.id === id; })[0];
      if(confirm("Delete “" + (d && d.name || "this card") + "” from the library?")){
        Lib.remove(id).then(function(){ if(currentId === id){ currentId = null; saveDraft(); } toast("Deleted"); });
      }
      return;
    }
    var d2 = Lib.cards.filter(function(c){ return c.id === id; })[0];
    if(d2){ load(Object.assign({}, d2, {zoom:zoom})); saveDraft(); showView("editor"); }
  });
  $("gallery").addEventListener("keydown", function(e){ if(e.key === "Enter" && e.target.classList.contains("gcard")) e.target.click(); });
  document.querySelectorAll("[data-sort]").forEach(function(b){
    b.addEventListener("click", function(){
      sortMode = b.dataset.sort;
      document.querySelectorAll("[data-sort]").forEach(function(x){ x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      try{ localStorage.setItem("pf2e-init-sort", sortMode); }catch(e){}
      renderGallery();
    });
  });
  $("selAll").addEventListener("click", function(){ selected = sorted().map(function(c){ return c.id; }); saveSel(); renderGallery(); });
  $("selNone").addEventListener("click", function(){ selected = []; saveSel(); renderGallery(); });
  $("toSheet").addEventListener("click", function(){ showView("sheet"); });
  Lib.onChange(function(){ renderGallery(); if(!$("sheetView").hidden) renderSheet(); });

  /* ---------------- print sheet: 4 across landscape letter, borders shared ---------------- */
  var blankCount = 0, sheetItems = [];
  function renderSheet(){
    var wrap = $("pages"); wrap.innerHTML = "";
    var order = sorted().filter(function(c){ return selected.indexOf(c.id) >= 0; });
    var items = order.map(function(c){ return {d:c}; });
    for(var i = 0; i < blankCount; i++) items.push({d:{}, blank:true});
    sheetItems = items;
    var z = Math.min(1, (window.innerWidth - 32) / 1056);
    document.documentElement.style.setProperty("--sheet-zoom", z.toFixed(3));
    for(var p = 0; p < items.length; p += 4){
      var page = document.createElement("div"); page.className = "page";
      items.slice(p, p + 4).forEach(function(it){
        var slot = document.createElement("div"); slot.className = "slot";
        slot.appendChild(renderCard(it.d, {flip:true, blank:it.blank})); page.appendChild(slot);
      });
      wrap.appendChild(page);
    }
    /* the selected creatures' full stat blocks follow the cards */
    var sbx = sheetBlocksHtml();
    if(sbx) wrap.insertAdjacentHTML("beforeend", sbx);
    fitAll(wrap);
    var n = items.length;
    $("sheetNote").textContent = n
      ? n + (n === 1 ? " card" : " cards") + " on " + Math.ceil(n / 4) + (n > 4 ? " letter pages" : " letter page") + " (landscape) · cut along the shared lines, fold at the middle" +
        (sheetBlocks().length ? " · then " + sheetBlocks().length + " full stat block" + (sheetBlocks().length > 1 ? "s" : "") + " on portrait pages" : "")
      : "Nothing on the sheet yet. Tick creatures in the Library, or add a blank card.";
    $("print").disabled = n === 0;
  }
  $("addBlank").addEventListener("click", function(){ blankCount++; renderSheet(); });
  $("sheetClear").addEventListener("click", function(){ blankCount = 0; selected = []; saveSel(); renderSheet(); renderGallery(); });

  /* ---- the sheet as a PDF, drawn directly from the same geometry as the screen card ---- */
  var libsReady = null;
  function loadScript(src, sri){
    return new Promise(function(res, rej){
      var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = function(){ rej(new Error("could not load " + src)); };
      if(sri){ s.integrity = sri; s.crossOrigin = "anonymous"; }
      document.head.appendChild(s);
    });
  }
  function loadLibs(){
    if(!libsReady) libsReady = loadScript(TB.JSPDF.url, TB.JSPDF.sri);
    return libsReady;
  }
  var fontsLoaded = false, fontData = null;
  /* The PDF is drawn with the page's own typefaces (jsPDF wants TrueType). The site build fetches
     them from fonts/ on the first export; the artifact build carries them inline in #pdfFonts. */
  var FONT_FILES = {body:"ebgaramond-400.ttf", bodyBold:"ebgaramond-600.ttf", title:"eczar-700.ttf", sub:"teko-700.ttf", subReg:"teko-400.ttf", caps:"tauri-400.ttf"};
  function loadFontData(){
    if(fontData) return Promise.resolve(fontData);
    var raw = $("pdfFonts");
    if(raw){ fontData = JSON.parse(raw.textContent); return Promise.resolve(fontData); }
    var keys = Object.keys(FONT_FILES);
    return Promise.all(keys.map(function(k){
      return fetch("fonts/" + FONT_FILES[k]).then(function(r){ if(!r.ok) throw new Error(r.status + " " + FONT_FILES[k]); return r.arrayBuffer(); })
        .then(function(buf){ var b = new Uint8Array(buf), out = "", CH = 0x8000; for(var i = 0; i < b.length; i += CH) out += String.fromCharCode.apply(null, b.subarray(i, i + CH)); return btoa(out); });
    })).then(function(list){ fontData = {}; keys.forEach(function(k, i){ fontData[k] = list[i]; }); return fontData; });
  }
  function registerFonts(pdf){
    var F = fontData; if(!F) return;
    var add = function(k, name, style){ pdf.addFileToVFS(FONT_FILES[k], F[k]); pdf.addFont(FONT_FILES[k], name, style); };
    add("body", "Sans", "normal"); add("bodyBold", "Sans", "bold");
    add("title", "Serif", "bold");
    add("sub", "Sub", "bold"); if(F.subReg) add("subReg", "Sub", "normal");   /* the saves' and recall labels are regular */
    add("caps", "Caps", "normal"); add("caps", "Caps", "bold");   /* Tauri has one weight */
    fontsLoaded = true;
  }
  /* the card's accent — the deep blue twin of the item card's red; bars, title, speed icons, strip labels */
  var ACC = [22, 50, 94];
  /* An image element as a data: URL for jsPDF (JPEG if opaque, else PNG), turned upside down when the card is. */
  function imgData(el, flipIt){
    try{
      var w = el.naturalWidth || el.width || 1, h = el.naturalHeight || el.height || 1;
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      var ctx = cv.getContext("2d");
      if(flipIt){ ctx.translate(w, h); ctx.rotate(Math.PI); }
      ctx.drawImage(el, 0, 0);
      return {data:TB.canvasData(cv), w:w, h:h};
    }catch(e){ return null; }
  }
  /* The icon paths (M/L/C/Z, absolute) as jsPDF relative segments. */
  /* One entry per subpath (each M starts a new one). */
  function pathSegs(path){
    var tok = path.match(/[MLCZ]|-?[\d.]+/g), i = 0, cmd = "", subs = [], sub = null, cur = null;
    var num = function(){ return parseFloat(tok[i++]); };
    while(i < tok.length){
      var t = tok[i];
      if(/[MLCZ]/.test(t)){ cmd = t; i++; if(cmd === "Z") continue; }
      if(cmd === "M"){ cur = [num(), num()]; sub = {start:cur, segs:[]}; subs.push(sub); }
      else if(cmd === "L"){ var p = [num(), num()]; sub.segs.push([p[0] - cur[0], p[1] - cur[1]]); cur = p; }
      else if(cmd === "C"){ var c1 = [num(), num()], c2 = [num(), num()], e = [num(), num()];
        sub.segs.push([c1[0] - cur[0], c1[1] - cur[1], c2[0] - cur[0], c2[1] - cur[1], e[0] - cur[0], e[1] - cur[1]]); cur = e; }
    }
    return subs;
  }
  function drawCard(pdf, d, im, X, Y, blank){
    d = d || {};
    var SUB = 1.25;   /* Teko renders small for its em; the CSS bars carry the same bump */
    var font = function(style, size, fam){
      fam = fam || "Sans";
      pdf.setFont(fontsLoaded ? fam : (fam === "Serif" ? "times" : "helvetica"), fam === "Caps" && !fontsLoaded ? "normal" : style);
      pdf.setFontSize(size * (fam === "Sub" && fontsLoaded ? SUB : 1));
    };
    var tw = function(s){ return pdf.getTextWidth(s); };
    /* the same rule as the screen: shrink a short string until it fits, down to half size */
    var fit = function(s, w, size, fam){ var sc = 1; font("bold", size, fam); while(tw(s) > w && sc > 0.5){ sc -= 0.05; font("bold", size * sc, fam); } return size * sc; };
    var ink = function(){ pdf.setDrawColor(0); pdf.setFillColor(0); pdf.setTextColor(0); };
    var accent = function(){ pdf.setDrawColor(ACC[0], ACC[1], ACC[2]); pdf.setFillColor(ACC[0], ACC[1], ACC[2]); pdf.setTextColor(ACC[0], ACC[1], ACC[2]); };
    var text = function(s, x, y, o){ if(s) pdf.text(String(s), X + x, Y + y, o || {}); };
    var rect = function(x, y, w, h, style){ pdf.rect(X + x, Y + y, w, h, style); };
    var line = function(x1, y1, x2, y2, w){ pdf.setLineWidth(w); pdf.line(X + x1, Y + y1, X + x2, Y + y2); };
    /* centred, single line, shrunk to fit */
    var centred = function(s, x, w, baseline, size, fam){ if(!s) return; var sz = fit(s, w - 2, size, fam); font("bold", sz, fam); text(s, x + w / 2, baseline, {align:"center"}); };
    /* a caption: blue Teko centred in its cell, no fill, like the CSS .hdr / .lbl / .cap */
    var bar = function(label, x, y, w, h, size, style){
      accent(); font(style || "bold", size, "Sub"); text(label, x + w / 2, y + h * 0.5 + size * 0.35, {align:"center"}); ink();
    };
    var lines = function(s){ return String(s || "").split(/\n/).map(function(l){ return l.trim(); }).filter(Boolean); };
    ink();
    /* frame and fold */
    line(0.5, 0.5, G.W - 0.5, 0.5, 1); line(0.5, G.H - 0.5, G.W - 0.5, G.H - 0.5, 1);
    line(0.5, 0, 0.5, G.H, 1); line(G.W - 0.5, 0, G.W - 0.5, G.H, 1);
    line(0, G.HALF, G.W, G.HALF, 0.6);
    /* picture: contained in the top half, then scaled by the size setting */
    if(im && im.data){
      var bw = G.W - 2 * G.img.pad - 2, bh = G.HALF - 2 * G.img.pad - 1;
      var r = Math.min(bw / im.w, bh / im.h) * ((d.imgScale || 100) / 100);
      var w = im.w * r, h = im.h * r;
      pdf.addImage(im.data, TB.imgFormat(im.data), X + 1 + G.img.pad + (bw - w) / 2, Y + 1 + G.img.pad + (bh - h) / 2, w, h, undefined, "FAST");
    }
    var oy = G.HALF, showIrw = true, oy2 = oy;
    /* name, then either the trait line or the plain rule under it */
    centred(d.name, G.name.x, G.name.w, oy + G.name.y + 14, G.name.size, "Serif");
    var tl2 = normTraits(d);
    if(tl2.length){
      var tg = G.traits, tsz = tg.size;
      font("normal", tsz, "Caps");
      var wOf = function(size){ font("normal", size, "Caps"); return tl2.reduce(function(a, t){ return a + tw(t.toUpperCase()); }, 0) + tw(" | ") * (tl2.length - 1); };
      for(var ts = 1; ts >= 0.6 && wOf(tsz) > tg.w; ts -= 0.05) tsz = tg.size * ts;
      var tx2 = tg.x + (tg.w - wOf(tsz)) / 2, tbase = oy + tg.y + tg.h * 0.5 + tsz * 0.35;
      tl2.forEach(function(t, k){
        if(k){ ink(); font("normal", tsz, "Caps"); text(" | ", tx2, tbase); tx2 += tw(" | "); }
        accent(); font("normal", tsz, "Caps"); text(t.toUpperCase(), tx2, tbase); tx2 += tw(t.toUpperCase());
      });
      ink();
    }else rect(G.rule.x, oy + G.rule.y, G.rule.w, G.rule.h, "F");
    /* AC / HP / Speed headers — the Speed one sits over whichever frame the speed count calls for */
    var spl = placeSpeeds(normSpeeds(d)), sg = spl.g;
    ["AC","HP","Speed"].forEach(function(t, k){
      var hx = G.hdr.xs.concat(sg.hdrX)[k];
      bar(t, hx, oy + G.hdr.y, G.hdr.w, G.hdr.h, G.hdr.size);
      accent(); line(hx, oy + G.hdr.y + G.hdr.h - 0.5, hx + G.hdr.w, oy + G.hdr.y + G.hdr.h - 0.5, 1); ink();
    });
    /* icons */
    [G.shield, G.heart, sg].forEach(function(g){
      var p = pathSegs(g.path)[0];
      pdf.setLineWidth(1.5); pdf.setLineJoin(1);
      pdf.lines(p.segs, X + g.x + p.start[0], Y + oy + g.y + p.start[1], [1, 1], "S", true);
    });
    centred(d.ac, G.shield.x, G.shield.w, oy + G.shield.y + 7 + 19, G.big.size);
    centred(d.hp, G.heart.x + 7, G.heart.w - 14, oy + G.heart.y + 6 + 19, G.big.size);   /* the heart narrows: three digits shrink to fit */
    /* speeds: walk in the arrow point, the rest to its left — same cells as on screen, each shrunk to its cell */
    spl.items.forEach(function(p){
      var sp = p.s, c = p.c, label = sp.t === "other" ? sp.l + " " : "", tx = label + sp.v;
      var iconW = SPICO[sp.t] ? 0.85 * c.size : 0, gap = SPICO[sp.t] ? 0.12 * c.size : 0;
      var size = fit(tx, c.w - 1 - iconW - gap, c.size), sc = size / c.size;
      iconW *= sc; gap *= sc;
      var wText = tw(tx), x = sg.x + c.x + (c.w - wText - iconW - gap) / 2, mid = oy + sg.y + c.y + c.h / 2;
      if(SPICO[sp.t]){
        accent();
        pathSegs(SPICO[sp.t]).forEach(function(p){
          pdf.lines(p.segs, X + x + p.start[0] * iconW / 10, Y + mid - iconW / 2 + p.start[1] * iconW / 10, [iconW / 10, iconW / 10], "F", true);
        });
        ink();
      }
      text(tx, x + iconW + gap, mid + size * 0.35);
    });
    /* rows: right-aligned names with their cost glyph or spell rank, boxed modifiers */
    var s = G.skills, bx = s.x + s.labelW + s.gap;
    pdf.setLineWidth(0.75);
    rect(bx, oy2 + s.y, s.boxW, s.rowH * s.n, "S");
    for(var i = 1; i < s.n; i++) line(bx, oy2 + s.y + i * s.rowH, bx + s.boxW, oy2 + s.y + i * s.rowH, 0.75);
    cardRows(d).slice(0, s.n).forEach(function(sk, k){
      var base = oy2 + s.y + k * s.rowH + s.baseline;
      var lvl = sk.k === "spell" ? rowLabel(sk) : "";
      /* the mark before the name: the action-cost mark, reaction swoosh or passive P (24 units tall) */
      var glyph = rowMark(sk);
      var rmid = oy2 + s.y + k * s.rowH + s.rowH / 2;
      var icon = function(path, unit, x, w){
        pathSegs(path).forEach(function(p){
          pdf.lines(p.segs, X + x + p.start[0] * w / unit, Y + rmid - w / 2 + p.start[1] * w / unit, [w / unit, w / unit], "F", true);
        });
      };
      /* a mark h tall with its left edge at x: its layers in turn, the cut-outs in white */
      var markAt = function(g, x, h){
        g.layers.forEach(function(l){
          if(l.paper){ pdf.setFillColor(255, 255, 255); pdf.setDrawColor(255, 255, 255); } else accent();
          icon(l.p, 24, x, h);
        });
        ink();
      };
      if(sk.n){
        /* right to left: the dice against the box, then the name, then its mark */
        var dsz = s.size * 0.72, dw = 0;
        if(sk.d){
          font("normal", dsz);
          for(var ds = 1; ds > 0.5 && tw(sk.d) > s.labelW * 0.5; ds -= 0.05){ dsz = s.size * 0.72 * ds; font("normal", dsz); }
          dw = tw(sk.d) + s.size * 0.25;
        }
        var mh = s.size * MARK_EM, mark = glyph ? mh * glyph.w / 24 + s.size * 0.16 : 0;
        if(lvl){ font("normal", s.size * 0.62, "Caps"); mark = tw(lvl) + s.size * 0.25; }
        var right = s.x + s.labelW - dw;
        var sz = fit(sk.n, s.labelW - dw - mark, s.size); font("bold", sz);
        var nw = tw(sk.n), x0 = right - nw - mark;
        if(glyph) markAt(glyph, x0, mh);
        else if(lvl){ accent(); font("normal", s.size * 0.62, "Caps"); text(lvl, x0, base - s.size * 0.08); ink(); }
        font("bold", sz); text(sk.n, right, base, {align:"right"});
        if(sk.d){ font("normal", dsz); text(sk.d, s.x + s.labelW, base, {align:"right"}); }
      }
      var bi = boxIcon(sk);
      if(bi && sk.m){
        /* the sword, bow or shield, then the bonus, centred together in the box */
        var aw = s.size * 0.55, ag = s.size * 0.04, msz = fit(sk.m, s.boxW - 2 - aw - ag, s.size);
        aw *= msz / s.size; ag *= msz / s.size;
        var mx = bx + (s.boxW - tw(sk.m) - aw - ag) / 2;
        accent(); icon(bi, 10, mx, aw);
        ink(); font("bold", msz); text(sk.m, mx + aw + ag, base);
      }else if(bi){
        var bw = s.size * 0.8;
        accent(); icon(bi, 10, bx + (s.boxW - bw) / 2, bw); ink();
      }else centred(sk.m, bx, s.boxW, base, s.size);
    });
    /* immunities / resistances / weaknesses: each starts its own line; the box grows with the text up to
       G.irw.max (the saves and Recall box move down), and only shrinks the text past that */
    var w = G.irw, wy = oy + w.y;
    var entries = IRW.filter(function(q){ return String(d[q[0]] || "").trim(); }).map(function(q){ return [{t:q[1].toUpperCase() + " ", b:true, c:true}, {t:titleCase(d[q[0]]), b:false}]; });
    var inner = w.w - 2 * w.pad - 1, size = w.size, lh = w.lh, blocks, total = 0;
    for(var sc = 1; sc >= 0.6; sc -= 0.05){
      size = w.size * sc; lh = w.lh * sc;
      blocks = entries.map(function(runs){ return wrapRuns(pdf, runs, inner, size); });
      total = blocks.reduce(function(a, b2){ return a + b2.length; }, 0);
      if(total * lh + 2 * w.pad <= w.max + 0.5) break;
    }
    var irwH = Math.max(w.h, Math.min(w.max, Math.ceil(total * lh + 2 * w.pad + 1))), dl = irwH - w.h;
    /* no immunities, resistances or weaknesses: no box at all */
    if(entries.length){ pdf.setLineWidth(1); rect(w.x, wy, w.w, irwH, "S"); }
    var k = 0;
    blocks.forEach(function(lines2){
      lines2.forEach(function(ln){
        var x = w.x + w.pad + 0.5, base = wy + w.pad + k * lh + lh * 0.5 + size * 0.35; k++;
        ln.forEach(function(seg){ font(seg.b ? "bold" : "normal", seg.c ? size * 0.85 : size, seg.c ? "Caps" : "Sans"); if(seg.c) accent(); text(seg.t, x, base); x += tw(seg.t); if(seg.c) ink(); });
      });
    });
    /* saves */
    var sv = G.saves;
    [["Fort","fort"],["Ref","ref"],["Will","will"]].forEach(function(q, k){
      var y = oy2 + sv.y + dl + k * sv.rowH;
      bar(q[0], sv.x, y, sv.labelW, sv.rowH, sv.lblSize, "normal");
      line(sv.x + sv.labelW, y, sv.x + sv.labelW, y + sv.rowH, 0.75);
      centred(d[q[1]], sv.x + sv.labelW, sv.w - sv.labelW, y + sv.baseline, sv.size);
      if(k) line(sv.x, y, sv.x + sv.w, y, 0.75);
    });
    pdf.setLineWidth(1); rect(sv.x, oy2 + sv.y + dl, sv.w, sv.rowH * 3, "S");
    /* perception */
    var p = G.per, py = oy2 + p.y;
    /* label cell and mod cell, like the saves */
    bar("Perception", p.x, py, p.labelW, p.capH, p.labelSize);
    line(p.x + p.labelW, py, p.x + p.labelW, py + p.capH, 0.75);
    centred(d.per, p.x + p.labelW, p.w - p.labelW, py + p.capH * 0.5 + 12 * 0.35, 12);
    line(p.x, py + p.capH, p.x + p.w, py + p.capH, 0.75);
    pdf.setLineWidth(1); rect(p.x, py, p.w, p.capH + p.rowH, "S");
    /* senses: each a small stack (name over range), laid out in rows with " | " between, centred, shrunk to fit */
    var sl2 = normSenses(d);
    if(sl2.length){
      var ssz, slh2, rows2, rowsH;
      for(var ss = 1; ss >= 0.55; ss -= 0.05){
        ssz = p.senseSize * ss; slh2 = p.senseLh * ss;
        font("bold", ssz);
        var sepW = tw(" | ");
        var items = sl2.map(function(s){
          font("bold", ssz); var nw = tw(senseName(s));
          font("normal", ssz * 0.9); var rw = s.v ? tw(s.v) : 0;
          return {s:s, w:Math.max(nw, rw), two:!!s.v};
        });
        rows2 = [[]]; var cur = 0;
        items.forEach(function(it){
          var add = it.w + (rows2[rows2.length - 1].length ? sepW : 0);
          if(cur + add > p.w - 4 && rows2[rows2.length - 1].length){ rows2.push([it]); cur = it.w; }
          else{ rows2[rows2.length - 1].push(it); cur += add; }
        });
        rowsH = rows2.reduce(function(a, r){ return a + (r.some(function(it){ return it.two; }) ? slh2 * 1.9 : slh2); }, 0);
        if(rowsH <= p.rowH - 1) break;
      }
      var yy = py + p.capH + (p.rowH - rowsH) / 2;
      rows2.forEach(function(r){
        var rh = r.some(function(it){ return it.two; }) ? slh2 * 1.9 : slh2;
        font("bold", ssz); var sepW2 = tw(" | ");
        var rw2 = r.reduce(function(a, it){ return a + it.w; }, 0) + sepW2 * (r.length - 1), x = p.x + (p.w - rw2) / 2;
        var base1 = yy + slh2 * 0.5 + ssz * 0.35;
        r.forEach(function(it, k){
          if(k){ font("bold", ssz); text(" | ", x, base1); x += sepW2; }
          font("bold", ssz); text(senseName(it.s), x + it.w / 2, base1, {align:"center"});
          if(it.two){ font("normal", ssz * 0.9); text(it.s.v, x + it.w / 2, base1 + slh2 * 0.9, {align:"center"}); }
          x += it.w;
        });
        yy += rh;
      });
    }
    /* recall info */
    var r2 = G.rec, ry = oy2 + r2.y + dl;
    bar("Recall info", r2.x, ry, r2.w, r2.capH, r2.capSize, "normal");
    line(r2.x, ry + r2.capH, r2.x + r2.w, ry + r2.capH, 0.75);
    pdf.setLineWidth(1); rect(r2.x, ry, r2.w, r2.capH + r2.rowH, "S");
    centred(d.recall, r2.x + 2, r2.w - 4, ry + r2.capH + 14.2, 12);
  }
  /* Word-wrap styled runs to a width, measuring with the PDF's own fonts. */
  function wrapRuns(pdf, runs, width, size){
    var lines = [[]], cur = 0;
    var pdfw = function(s, b, c){ pdf.setFont(fontsLoaded ? (c ? "Caps" : "Sans") : "helvetica", b && !(c && !fontsLoaded) ? "bold" : "normal"); pdf.setFontSize(c ? size * 0.85 : size); return pdf.getTextWidth(s); };
    runs.forEach(function(r){
      r.t.split(/(\s+)/).forEach(function(word){
        if(!word) return;
        var ww = pdfw(word, r.b, r.c);
        if(cur + ww > width && cur > 0){ lines.push([]); cur = 0; if(/^\s+$/.test(word)) return; }
        var line = lines[lines.length - 1], last = line[line.length - 1];
        if(last && last.b === r.b && !!last.c === !!r.c) last.t += word; else line.push({t:word, b:r.b, c:r.c});
        cur += ww;
      });
    });
    return lines.map(function(l){ if(l.length){ l[0].t = l[0].t.replace(/^\s+/, ""); } return l; }).filter(function(l){ return l.length; });
  }
  function buildPdf(){
    return loadLibs().then(function(){ return loadFontData().catch(function(e){ console.warn("fonts", e); fontData = null; }); }).then(function(){
      var pdf = new jspdf.jsPDF({unit:"pt", format:"letter", orientation:"landscape", compress:true});
      try{ registerFonts(pdf); }catch(e){ console.warn("fonts", e); fontsLoaded = false; }
      var slots = $("pages").querySelectorAll(".slot");
      var items = sheetItems.map(function(it, i){
        var el = slots[i] && slots[i].querySelector("img");
        return {d:it.d, img:el ? imgData(el, true) : null};
      });
      /* 4 across; the block is 10.4 x 7.8 in centred on landscape letter */
      var ox = (792 - 4 * G.W + 3) / 2, oy = (612 - G.H) / 2;
      items.forEach(function(it, i){
        var p = Math.floor(i / 4), k = i % 4;
        if(k === 0 && p > 0) pdf.addPage("letter", "landscape");
        drawCard(pdf, it.d, it.img, ox + k * (G.W - 1), oy, it.blank);
      });
      drawBlocks(pdf, sheetBlocks().map(function(b){
        var el = slots[b.i] && slots[b.i].querySelector("img");
        return {t:b.t, img:el ? imgMini(el) : null};
      }));
      return pdf.output("blob");
    });
  }
  /* The sheet as a standalone web page: the same markup and stylesheet, images inlined. */
  /* fonts.css with its url()s made absolute, so an exported page (opened from a blob: URL or saved
     elsewhere) still finds the typefaces. The artifact build has no fonts.css — its faces are
     embedded in #cardCss — so the fetch simply yields nothing there. */
  var fontsCssText = "";
  if(!$("pdfFonts")) fetch("fonts.css").then(function(r){ return r.ok ? r.text() : ""; }).then(function(t){ fontsCssText = t; }).catch(function(){});
  function fontsCssAbs(){
    var base = new URL(".", location.href).href;
    return fontsCssText.replace(/url\((['"]?)(?!data:|https?:)([^)'"]+)\1\)/g, function(m, q, p){ return "url(" + base + p + ")"; });
  }
  function buildHtml(){
    var live = $("pages"), copy = live.cloneNode(true);
    var srcImgs = live.querySelectorAll("img");
    copy.querySelectorAll("img").forEach(function(im, i){ var v = srcImgs[i] && imgData(srcImgs[i], false); if(v) im.src = v.data; });
    var n = copy.querySelectorAll(".page").length;
    return '<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Initiative cards</title>' +
      '<style>' + fontsCssAbs() + '</style><style>' + $("cardCss").textContent + '</style>' +
      '<style>:root{--sheet-zoom:1;--shadow:0 12px 30px rgba(0,0,0,.12);--ink-3:#777}body{margin:0;padding:1.5rem 0 3rem;background:#D9DCE1;font-family:var(--font-body,Georgia,serif)}' +
      '.hint{text-align:center;font-style:italic;font-size:.9rem;color:#4E5560;margin:0 0 1.2rem}' +
      '@media print{.hint{display:none}body{padding:0;background:#fff}}</style></head><body>' +
      '<p class="hint">' + n + (n === 1 ? " letter page" : " letter pages") + ', landscape · print at 100% (Ctrl+P / ⌘P), or choose “Save as PDF” in the print dialog.</p>' +
      '<section class="view" id="sheetView"><div class="sheet-wrap" id="pages">' + copy.innerHTML + '</div></section></body></html>';
  }

  /* the artifact's downloads when hosted on claude.ai (set below), a plain download link on the site */
  var dlNs = window.claude ? null : TB.downloads, lastPdf = null, lastHtml = "";
  var printModal = $("printModal"), scrim = $("scrim");
  function closePrintModal(){ printModal.hidden = true; scrim.hidden = true; }
  $("print").addEventListener("click", function(){
    var btn = this; if(btn.disabled) return;
    btn.disabled = true; renderSheet(); toast("Building the PDF…");
    lastHtml = buildHtml();
    buildPdf().then(function(b){
      lastPdf = b;
      $("saveSheet").hidden = !dlNs;
      printModal.hidden = false; scrim.hidden = false;
      (dlNs ? $("saveSheet") : $("openHtml")).focus();
      btn.disabled = false;
    }).catch(function(e){
      toast("Could not build the PDF: " + errText(e)); console.error("pdf", e);
      btn.disabled = false;
    });
  });
  $("saveSheet").addEventListener("click", function(){
    if(!dlNs || !lastPdf) return;
    dlNs.save({filename:"initiative-cards.pdf", data:lastPdf})
      .then(function(){ toast("Saved initiative-cards.pdf"); closePrintModal(); })
      .catch(function(e){ if(e && e.code !== "cancelled") toast("Could not save: " + errText(e)); });
  });
  $("openHtml").addEventListener("click", function(){
    if(!lastHtml) return;
    var blob = new Blob([lastHtml], {type:"text/html"}), url = "", w = null;
    try{ url = URL.createObjectURL(blob); }catch(e){}
    if(url){ try{ w = window.open(url, "_blank"); }catch(e){} }
    if(w){ toast("Sheet opened in a new tab"); closePrintModal(); return; }
    if(!dlNs){ toast("Could not open a tab here, and saving isn't available", 6000); return; }
    dlNs.save({filename:"initiative-cards.html", data:blob})
      .then(function(){ toast("Saved initiative-cards.html — open it in your browser to view or print", 6000); closePrintModal(); })
      .catch(function(e){ if(e && e.code !== "cancelled") toast("Could not save: " + errText(e), 6000); });
  });
  $("printModalClose").addEventListener("click", closePrintModal);
  scrim.addEventListener("click", function(){ closePrintModal(); closeImport(); closeSensePicker(); closeTraitPicker(); closePreview(); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !printModal.hidden) closePrintModal(); });
  (function waitDl(n){
    if(window.claude && window.claude.use){ claude.use("downloads").then(function(d){ dlNs = d; }).catch(function(){}); }
    else if(n < 20) setTimeout(function(){ waitDl(n + 1); }, 500);
  })(0);
  window.addEventListener("resize", function(){ if(!$("sheetView").hidden) renderSheet(); });
  /* Next Session asks for printed cards through this (toolbag-core.js TB.exportApi). */
  TB.exportApi({kind:"creature", ready:function(){ return TB.libReady(Lib); }, pages:function(){ return $("pages"); },
    show:function(ids){
      var keep = selected, keepBlank = blankCount;
      selected = ids; blankCount = 0; renderSheet();
      return function(){ selected = keep; blankCount = keepBlank; renderSheet(); };
    },
    build:buildPdf});
  window.addEventListener("beforeprint", renderSheet);

  /* ================= the full stat block =================
     `block` is the creature's whole stat block as text, one entry per line, in the order Paizo prints
     it: "Name Creature N", the traits, Perception, Languages, Skills, attributes, Items, then AC and
     saves, HP, defensive abilities, then Speed, Strikes, actions, spells. Action costs are written
     [1] [2] [3] [free] [reaction]. Imports keep the source's block (cleaned); a card built by hand
     gets one written from its fields (genBlock).
     The editor shows it under the card, drawn like a printed stat block, and it can be edited in place.
     The two stay in step both ways, as differences: a stat changed in the block (AC, HP, a skill, an
     ability) changes that stat on the card, and a stat changed on the card is written into the block.
     Taking a row off the card leaves the block alone — the card shows ten rows of a longer block. */
  var level = null;   /* the creature's level, kept for the block's header */
  var SB_LABEL = /^((?:[A-Z][a-z]+\s+){0,3}Spells|Perception|Languages|Skills|Str|Items|AC|HP|Speed|Melee|Ranged|Source|Recall Knowledge|Rituals|Trigger|Effect|Requirements?|Frequency|Critical Success|Critical Failure|Success|Failure|Saving Throw|Stage \d+|Onset|Maximum Duration|Heightened(?: \([^)]*\))?)(?=[\s:;,]|$)/;
  var SB_KEYWORD = /(^|[;,)\]]\s*)(Fort|Ref|Will|Immunities|Resistances|Weaknesses|Dex|Con|Int|Wis|Cha|Damage|Trigger|Effect|Requirements|Frequency|Range|Area|Targets|Duration|Saving Throw|Cantrips(?: \(\d+(?:st|nd|rd|th)\))?|Constant(?: \(\d+(?:st|nd|rd|th)\))?|\d+(?:st|nd|rd|th))(?=\s)/g;
  var SB_DEGREE = /^(Critical Success|Success|Failure|Critical Failure)\b/;
  var SB_HEAD = /^(.*?)\s*\b(Creature\s+(?:-?\d+|\?))\s*$/i;
  var SB_COST = /\[(1|2|3|free|reaction)\]/g;
  var SIZES = {tiny:1, small:1, medium:1, large:1, huge:1, gargantuan:1};
  var ALIGN = {lg:1, ng:1, cg:1, ln:1, n:1, cn:1, le:1, ne:1, ce:1};
  function traitTone(t){
    var l = String(t).toLowerCase();
    return l === "uncommon" ? "unc" : l === "rare" ? "rar" : l === "unique" ? "uni" : SIZES[l] ? "size" : ALIGN[l] ? "align" : "";
  }
  /* the block as rows: head, traits, rule, line, sub (a degree of success). A line is a list of runs:
     {t:text, b:bold} or {ico:cost}. Bold: the line's label or ability name, and the stat keywords. */
  function sbModel(text){
    var lines = String(text || "").split("\n").map(function(l){ return l.trim(); }).filter(Boolean);
    var names = {};
    try{ (parseStatBlock(text).extras || []).forEach(function(e){ if(e.k === "passive") names[e.n.toLowerCase()] = 1; }); }catch(e){}
    var hi = -1;
    for(var i = 0; i < Math.min(lines.length, 4); i++) if(SB_HEAD.test(lines[i])){ hi = i; break; }
    var rows = [];
    lines.forEach(function(l, i){
      if(i === hi){ var m = SB_HEAD.exec(l); rows.push({k:"head", name:m[1], lvl:m[2]}); return; }
      if(hi >= 0 && i === hi + 1 && !SB_LABEL.test(l)){ rows.push({k:"traits", traits:l.split(/\s+/)}); return; }
      if((/^AC\s+\d/.test(l) || /^Speed\b/.test(l)) && rows.length) rows.push({k:"hr"});
      rows.push({k:SB_DEGREE.test(l) ? "sub" : "line", runs:sbRuns(l, names)});
    });
    return rows;
  }
  function sbRuns(l, names){
    /* how much of the start is the label or ability name */
    var lead = 0, m;
    if((m = SB_LABEL.exec(l))) lead = m[1].length;
    else if((m = /^([A-Z][^\[;]{1,46}?)\s*\[(?:1|2|3|free|reaction)\]/.exec(l))) lead = m[1].length;
    else Object.keys(names).forEach(function(n){ if(!lead && l.toLowerCase().indexOf(n) === 0 && /^($|[\s(])/.test(l.charAt(n.length))) lead = n.length; });
    var bold = []; for(var i = 0; i < l.length; i++) bold.push(i < lead);
    l.replace(SB_KEYWORD, function(all, pre, word, at){ for(var j = at + pre.length; j < at + pre.length + word.length; j++) bold[j] = true; return all; });
    var runs = [], last = 0;
    var push = function(a, b){
      for(var k = a; k < b; k++){
        var r = runs[runs.length - 1];
        if(r && !r.ico && r.b === bold[k]) r.t += l.charAt(k); else runs.push({t:l.charAt(k), b:bold[k]});
      }
    };
    l.replace(SB_COST, function(all, c, at){ push(last, at); runs.push({ico:c}); last = at + all.length; return all; });
    push(last, l.length);
    return runs;
  }
  function sbIcon(c){
    var g = COSTICO[COST_KEY[c] || "1"];
    return '<span class="sb-ico" contenteditable="false" data-c="' + c + '" style="width:' + (0.9 * g.w / 24).toFixed(3) + 'em">' + markSvg(g) + '</span>';
  }
  /* src: the creature's picture, shown small at the right under the level, the text flowing round it */
  function sbHtml(text, src){
    return sbModel(text).map(function(r){
      if(r.k === "head") return '<div class="sb-head"><span class="sb-name">' + esc(r.name) + '</span> <span class="sb-lvl">' + esc(r.lvl) + '</span></div>' +
        (src ? '<img class="sb-mini" contenteditable="false" alt="" src="' + esc(src) + '"' + (cors(src) ? ' crossorigin="anonymous"' : '') + '>' : '');
      if(r.k === "traits") return '<div class="sb-traits">' + r.traits.map(function(t){ return '<span class="sb-tr ' + traitTone(t) + '">' + esc(t) + '</span>'; }).join(" ") + '</div>';
      if(r.k === "hr") return '<div class="sb-hr" contenteditable="false"></div>';
      return '<p class="sb-l' + (r.k === "sub" ? " sub" : "") + '">' + r.runs.map(function(x){
        return x.ico ? sbIcon(x.ico) : x.b ? '<b>' + esc(x.t) + '</b>' : esc(x.t);
      }).join("") + '</p>';
    }).join("");
  }
  /* the edited block back to text: one line per block element, icons as their tokens */
  function sbSerialize(root){
    var out = [], cur = "";
    var flush = function(){ out.push(cur); cur = ""; };
    var walk = function(n){
      Array.prototype.forEach.call(n.childNodes, function(c){
        if(c.nodeType === 3){ cur += c.nodeValue; return; }
        if(c.nodeType !== 1) return;
        if(c.classList.contains("sb-hr")) return;
        if(c.classList.contains("sb-ico")){ cur += " [" + c.dataset.c + "] "; return; }
        if(c.tagName === "BR"){ flush(); return; }
        if(c.classList.contains("sb-tr")){ cur += " " + c.textContent + " "; return; }
        var blockEl = /^(DIV|P|LI)$/.test(c.tagName);
        if(blockEl && cur.trim()) flush();
        walk(c);
        if(blockEl) flush();
      });
    };
    walk(root); flush();
    return out.map(function(l){ return l.replace(/\s+/g, " ").trim(); }).filter(Boolean).join("\n");
  }
  /* an imported page cut down to the stat block itself */
  function cleanBlock(text){
    var t = costTokens(String(text || "").replace(/\r/g, "").replace(/ /g, " ")).replace(/\s*¦\s*/g, " ");
    var lines = t.split("\n").map(function(l){ return l.replace(/[ \t]+/g, " ").trim(); }).filter(Boolean);
    var hi = -1, i;
    for(i = 0; i < lines.length; i++) if(SB_HEAD.test(lines[i])){ hi = i; break; }
    if(hi > 0 && /^Creature\s/i.test(lines[hi])){ lines[hi] = lines[hi - 1] + " " + lines[hi]; }
    if(hi < 0){ for(i = 0; i < lines.length; i++) if(/^Perception\s/i.test(lines[i])){ hi = Math.max(0, i - 2); break; } }
    lines = lines.slice(Math.max(hi, 0));
    var end = -1;
    for(i = 0; i < lines.length; i++) if(/^(Site Owner:|Treasure and Rewards$|Related Groups\b|Sidebar\b)/i.test(lines[i])){ end = i; break; }
    if(end > 0) lines = lines.slice(0, end);
    return lines.filter(function(l){ return !/^There is a (Legacy|Remastered) version/i.test(l); }).join("\n");
  }
  function lvlFromRecall(r){
    var m = /(\d+)\s*$/.exec(String(r || "")); if(!m) return null;
    var dc = +m[1], best = null;
    Object.keys(LEVEL_DC).forEach(function(k){ if(LEVEL_DC[k] === dc && best === null) best = +k; });
    return best;
  }
  var ORDS = ["1st","2nd","3rd","4th","5th","6th","7th","8th","9th","10th"];
  function skillText(s){ var n = String(s.n || ""); return (/^L:\s*/i.test(n) ? n.replace(/^L:\s*/i, "") + " Lore" : n) + " " + s.m; }
  function senseText(s){ return (s.t === "other" ? s.l : SENSE[s.t] ? SENSE[s.t].label.toLowerCase() : s.t) + (s.v ? " " + String(s.v).replace(/\bft\b/, "feet") : ""); }
  function speedText(list){
    return sortSpeeds(list || []).filter(function(s){ return s.v; }).map(function(s){
      return (s.t === "land" ? "" : (s.t === "other" ? s.l : SPNAME[s.t].toLowerCase()) + " ") + s.v + " feet";
    }).join(", ");
  }
  function irwText(d){
    return [["Immunities", d.immune], ["Resistances", d.resist], ["Weaknesses", d.weak]]
      .filter(function(q){ return q[1]; }).map(function(q){ return "; " + q[0] + " " + q[1]; }).join("");
  }
  function strikeText(e){ return (e.a === "ranged" ? "Ranged" : "Melee") + " [" + (e.c || 1) + "] " + String(e.n).toLowerCase() + " " + (e.m || "+0") + (e.d ? ", Damage " + e.d : ""); }
  function abilityText(e){ return e.n + (e.k === "reaction" ? " [reaction]" : e.k === "action" ? " [" + (e.c || 1) + "]" : "") + (e.d ? " " + e.d : "") + (e.k === "passive" && e.m ? " " + e.m : ""); }
  /* a block written from the card, for creatures built by hand */
  function genBlock(d){
    var L = [], ex = d.extras || [], lv = level != null ? level : lvlFromRecall(d.recall);
    L.push((d.name || "Unnamed Creature") + " Creature " + (lv == null ? "?" : lv));
    if((d.traits || []).length) L.push(d.traits.join(" "));
    L.push("Perception " + (d.per || "+0") + ((d.senses || []).length ? "; " + d.senses.map(senseText).join(", ") : ""));
    if((d.skills || []).length) L.push("Skills " + d.skills.map(skillText).join(", "));
    L.push("AC " + (d.ac || "?") + "; Fort " + (d.fort || "+0") + ", Ref " + (d.ref || "+0") + ", Will " + (d.will || "+0"));
    L.push("HP " + (d.hp || "?") + irwText(d));
    ex.filter(function(e){ return e.k === "reaction" || e.k === "passive"; }).forEach(function(e){ L.push(abilityText(e)); });
    L.push("Speed " + (speedText(d.speeds) || "?"));
    ex.filter(function(e){ return e.k === "action" && (e.a === "melee" || e.a === "ranged"); }).forEach(function(e){ L.push(strikeText(e)); });
    ex.filter(function(e){ return e.k === "action" && e.a !== "melee" && e.a !== "ranged"; }).forEach(function(e){ L.push(abilityText(e)); });
    var spells = ex.filter(function(e){ return e.k === "spell"; });
    if(spells.length){
      var dc = (spells.filter(function(e){ return e.m; })[0] || {}).m || "", by = {};
      spells.forEach(function(e){ (by[e.lvl || 1] = by[e.lvl || 1] || []).push(e.n.toLowerCase()); });
      L.push("Spells" + (dc ? " " + dc : "") + "; " + Object.keys(by).sort(function(a, b){ return b - a; }).map(function(r){ return (ORDS[r - 1] || r + "th") + " " + by[r].join(", "); }).join("; "));
    }
    return L.join("\n");
  }
  /* ---- the card's edits, written into the block ---- */
  function cardSnap(d){
    return JSON.parse(JSON.stringify({name:d.name, per:d.per, ac:d.ac, fort:d.fort, ref:d.ref, will:d.will, hp:d.hp,
      speeds:d.speeds, senses:d.senses, traits:d.traits, immune:d.immune, resist:d.resist, weak:d.weak,
      skills:d.skills, extras:d.extras}));
  }
  var sbSnap = null, sbParse = null, sbFromBlock = false;
  function lineIdx(L, re){ for(var i = 0; i < L.length; i++) if(re.test(L[i])) return i; return -1; }
  function headIdx(L){ for(var i = 0; i < Math.min(L.length, 4); i++) if(SB_HEAD.test(L[i])) return i; return -1; }
  /* where a new line goes: after the last line matching `after`, else before the first matching `before`, else at the end */
  function insertLine(L, line, after, before){
    var at = -1;
    for(var i = 0; i < L.length; i++) if(after && after.test(L[i])) at = i + 1;
    if(at < 0 && before){ var b = lineIdx(L, before); if(b >= 0) at = b; }
    if(at < 0) at = L.length;
    L.splice(at, 0, line);
  }
  function abKey(e){ return (e.k === "skill" ? "s" : e.k === "spell" ? "p" : "x") + ":" + String(e.n || "").toLowerCase(); }
  function escRe(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function syncBlockFromCard(d){
    var now = cardSnap(d), prev = sbSnap; sbSnap = now;
    if(sbFromBlock || !prev) return;
    var has = now.name || now.ac || now.hp || now.per;
    if(!block.trim()){ if(has){ block = genBlock(d); sbParse = parseStatBlock(block); renderBlock(); } return; }
    var ch = function(k){ return JSON.stringify(now[k]) !== JSON.stringify(prev[k]); };
    var L = block.split("\n"), hi = headIdx(L), i;
    if(ch("name") && now.name){
      if(hi >= 0){ var hm = SB_HEAD.exec(L[hi]); L[hi] = now.name + " " + hm[2]; }
      else { L.unshift(now.name + " Creature " + (level == null ? "?" : level)); hi = 0; }
    }
    if((ch("per") || ch("senses")) && now.per){
      i = lineIdx(L, /^Perception\b/);
      var senses = (now.senses || []).map(senseText).join(", ");
      if(i < 0) L.splice(hi >= 0 ? hi + (L[hi + 1] && !SB_LABEL.test(L[hi + 1]) ? 2 : 1) : 0, 0, "Perception " + now.per + (senses ? "; " + senses : ""));
      else{
        L[i] = L[i].replace(/^Perception\s+[+-]?\s*\d+/, "Perception " + now.per);
        if(ch("senses")) L[i] = L[i].replace(/^(Perception\s+[+-]?\d+)(;.*)?$/, "$1" + (senses ? "; " + senses : ""));
      }
    }
    if(ch("traits") && hi >= 0){
      var tl = (now.traits || []).join(" ");
      if(L[hi + 1] !== undefined && !SB_LABEL.test(L[hi + 1])){ if(tl) L[hi + 1] = tl; else L.splice(hi + 1, 1); }
      else if(tl) L.splice(hi + 1, 0, tl);
    }
    if(ch("ac") || ch("fort") || ch("ref") || ch("will")){
      i = lineIdx(L, /^AC\s/);
      if(i < 0) insertLine(L, "AC " + (now.ac || "?") + "; Fort " + (now.fort || "+0") + ", Ref " + (now.ref || "+0") + ", Will " + (now.will || "+0"), /^(Perception|Languages|Skills|Str|Items)\b/, /^HP\b/);
      else [["ac", /\bAC\s+\d+/, "AC "], ["fort", /\bFort\s+[+-]?\s*\d+/, "Fort "], ["ref", /\bRef\s+[+-]?\s*\d+/, "Ref "], ["will", /\bWill\s+[+-]?\s*\d+/, "Will "]].forEach(function(q){
        if(ch(q[0]) && now[q[0]]) L[i] = L[i].replace(q[1], q[2] + now[q[0]]);
      });
    }
    if(ch("hp") && now.hp){
      i = lineIdx(L, /^HP\s/);
      if(i < 0) insertLine(L, "HP " + now.hp + irwText(now), /^AC\s/, /^Speed\b/);
      else L[i] = L[i].replace(/^HP\s+\d+/, "HP " + now.hp);
    }
    if(ch("immune") || ch("resist") || ch("weak")){
      i = lineIdx(L, /^HP\s/);
      if(i >= 0) L[i] = L[i].replace(/;\s*(Immunities|Resistances|Weaknesses)\b[^;]*/g, "") + irwText(now);
    }
    if(ch("speeds")){
      i = lineIdx(L, /^Speed\b/); var st = "Speed " + (speedText(now.speeds) || "?");
      if(i < 0) insertLine(L, st, /^(HP|AC)\s/, /^(Melee|Ranged)\b/); else L[i] = st;
    }
    if(ch("skills")) syncSkills(L, prev.skills || [], now.skills || []);
    if(ch("extras")) syncAbilities(L, prev.extras || [], now.extras || []);
    block = L.join("\n");
    sbParse = parseStatBlock(block);
    renderBlock();
  }
  /* skills: a changed bonus or name is rewritten; a new skill is added to the line. One taken off the
     card stays in the block. */
  function syncSkills(L, prev, now){
    var i = lineIdx(L, /^Skills\b/);
    var key = function(s){ return String(s.n || "").toLowerCase(); }, pk = {}, nk = {};
    prev.forEach(function(s){ pk[key(s)] = s; }); now.forEach(function(s){ nk[key(s)] = s; });
    var gone = prev.filter(function(s){ return !nk[key(s)]; });
    now.forEach(function(s){
      if(!s.n) return;
      var o = pk[key(s)], from = o || (gone.length ? gone.shift() : null), name = skillText(s).replace(/\s+\S+$/, "");
      if(i < 0){ insertLine(L, "Skills " + skillText(s), /^(Perception|Languages)\b/, /^(Str|Items|AC)\b/); i = lineIdx(L, /^Skills\b/); return; }
      if(from){
        var old = skillText(from).replace(/\s+\S+$/, ""), re = new RegExp("(^Skills\\s+|,\\s*)" + escRe(old) + "\\s*[+-]\\s*\\d+", "i");
        if(re.test(L[i])){ L[i] = L[i].replace(re, "$1" + name + " " + s.m); return; }
        if(o) return;
      }
      L[i] += ", " + skillText(s);
    });
  }
  /* abilities: renamed or re-costed rows are rewritten where they stand; new rows are written in */
  function syncAbilities(L, prev, now){
    var pk = {}, nk = {};
    prev.forEach(function(e){ pk[abKey(e)] = e; }); now.forEach(function(e){ nk[abKey(e)] = e; });
    var gone = prev.filter(function(e){ return !nk[abKey(e)]; });
    now.forEach(function(e){
      if(!e.n) return;
      var o = pk[abKey(e)];
      if(!o){
        var gi = -1;
        gone.forEach(function(g, j){ if(gi < 0 && g.k === e.k && (g.a === "melee" || g.a === "ranged") === (e.a === "melee" || e.a === "ranged")) gi = j; });
        if(gi >= 0){ o = gone.splice(gi, 1)[0]; }
      }
      var strike = e.k === "action" && (e.a === "melee" || e.a === "ranged");
      if(o){
        if(strike){
          var si = lineIdx(L, new RegExp("^(Melee|Ranged)\\s*\\[\\w+\\]\\s*" + escRe(o.n) + "\\s*[+-]\\s*\\d+", "i"));
          if(si >= 0) L[si] = L[si].replace(new RegExp("^(Melee|Ranged)\\s*\\[\\w+\\]\\s*" + escRe(o.n) + "\\s*[+-]\\s*\\d+", "i"),
            (e.a === "ranged" ? "Ranged" : "Melee") + " [" + (e.c || 1) + "] " + e.n.toLowerCase() + " " + (e.m || "+0"));
          return;
        }
        if(e.k === "spell"){
          if(o.n !== e.n){ var pi = lineIdx(L, /\bSpells\b/); if(pi >= 0) L[pi] = L[pi].replace(new RegExp("\\b" + escRe(o.n) + "\\b", "i"), e.n.toLowerCase()); }
          return;
        }
        var ai = lineIdx(L, new RegExp("^" + escRe(o.n) + "(?=$|[\\s(\\[])", "i"));
        if(ai >= 0){
          L[ai] = L[ai].replace(new RegExp("^" + escRe(o.n), "i"), e.n);
          if(o.c !== e.c && e.k === "action") L[ai] = L[ai].replace(/^([^\[]*?)\s*\[(?:1|2|3|free)\]/, "$1 [" + (e.c || 1) + "]");
        }
        return;
      }
      /* new on the card: written into the block */
      if(strike) insertLine(L, strikeText(e), /^(Speed|Melee|Ranged)\b/, null);
      else if(e.k === "spell"){
        var si2 = lineIdx(L, /\bSpells\b/), rk = ORDS[(e.lvl || 1) - 1] || (e.lvl + "th");
        if(si2 < 0) L.push("Spells" + (e.m ? " " + e.m : "") + "; " + rk + " " + e.n.toLowerCase());
        else if(new RegExp(";\\s*" + rk + "\\b").test(L[si2])) L[si2] = L[si2].replace(new RegExp("(;\\s*" + rk + "\\b[^;]*)"), "$1, " + e.n.toLowerCase());
        else L[si2] += "; " + rk + " " + e.n.toLowerCase();
      }
      else if(e.k === "action") L.push(abilityText(e));
      else insertLine(L, abilityText(e), /^(HP|Immunities|Resistances|Weaknesses)\b/, /^Speed\b/);
    });
  }
  /* ---- the block's edits, applied to the card ---- */
  function applyBlockToCard(oldP, newP){
    var same = function(a, b){ return JSON.stringify(a) === JSON.stringify(b); };
    ["name","per","ac","fort","ref","will","hp"].forEach(function(f){
      if(!same(oldP[f], newP[f]) && newP[f] != null){ var el = field(f); if(el) el.innerText = newP[f]; }
    });
    if(!same(oldP.level, newP.level) && newP.level != null && !isNaN(newP.level)) level = newP.level;
    if(!same(oldP.speeds, newP.speeds) && newP.speeds) renderSpeeds(newP.speeds);
    if(!same(oldP.senses, newP.senses) && newP.senses) renderSenses(newP.senses);
    if(!same(oldP.traits, newP.traits)) renderTraits(newP.traits || []);
    var irw = ["immune","resist","weak"].filter(function(k){ return !same(oldP[k], newP[k]); });
    if(irw.length){ var cur = readIrw({}); irw.forEach(function(k){ cur[k] = newP[k] || ""; }); setIrw(cur); }
    var list = function(p){ return (p.extras || []).concat((p.skills || []).map(function(s){ return {k:"skill", n:s.n, m:s.m}; })); };
    var oldL = list(oldP), newL = list(newP);
    if(same(oldL, newL)) return;
    var rows = readRows(), idx = {}, ok = {}, nk = {};
    rows.forEach(function(r, i){ idx[abKey(r)] = i; });
    oldL.forEach(function(e){ ok[abKey(e)] = e; }); newL.forEach(function(e){ nk[abKey(e)] = e; });
    var removed = oldL.filter(function(e){ return !nk[abKey(e)]; });
    var added = newL.filter(function(e){ return !ok[abKey(e)]; });
    /* a removed and an added entry of the same kind is a rename: the card row keeps its detail */
    added = added.filter(function(a){
      var ri = -1; removed.forEach(function(r, j){ if(ri < 0 && r.k === a.k && (r.a || "") === (a.a || "")) ri = j; });
      if(ri < 0) return true;
      var r = removed.splice(ri, 1)[0], i = idx[abKey(r)];
      if(i !== undefined){ var row = rows[i]; row.n = a.n; ["m","c","lvl"].forEach(function(f){ if((r[f] || "") !== (a[f] || "")) row[f] = a[f]; }); if((r.d || "") !== (a.d || "") && (row.d || "") === (r.d || "")) row.d = a.d; }
      return false;
    });
    newL.forEach(function(e){
      var o = ok[abKey(e)], i = idx[abKey(e)]; if(!o || i === undefined) return;
      var row = rows[i];
      ["m","c","lvl","a"].forEach(function(f){ if((o[f] || "") !== (e[f] || "")) row[f] = e[f]; });
      if((o.d || "") !== (e.d || "") && (row.d || "") === (o.d || "")) row.d = e.d;
    });
    removed.forEach(function(e){ var i = idx[abKey(e)]; if(i !== undefined) rows[i] = null; });
    rows = rows.filter(Boolean).concat(added);
    setRows(cardRows({skills:rows.filter(function(r){ return r.k === "skill"; }).map(function(r){ return {n:r.n, m:r.m}; }),
                      extras:rows.filter(function(r){ return r.k !== "skill"; })}));
  }
  var sbEl = $("sbEdit");
  function renderBlock(){
    if(!sbEl || document.activeElement === sbEl) return;
    sbEl.innerHTML = block.trim() ? sbHtml(block, img && img.src) : "";
  }
  function sbApply(){
    var text = sbSerialize(sbEl);
    if(text === block) return;
    var oldP = sbParse || parseStatBlock(block), newP = parseStatBlock(text);
    block = text; sbParse = newP;
    applyBlockToCard(oldP, newP);
    sbFromBlock = true;
    try{ refresh(); saveDraft(); } finally { sbFromBlock = false; }
  }
  var sbApplySoon = TB.debounce(sbApply, 350);
  /* a card just loaded or imported: its block becomes the baseline both ways */
  /* Cards saved before the importer read saves: a row with an empty box whose ability, in the stat
     block, forces a save gets it now — the DC in its detail and Will, Fort or Ref in its box. */
  function fillSaves(){
    if(!block.trim()) return;
    var p; try{ p = parseStatBlock(block); }catch(e){ return; }
    var by = {}; (p.extras || []).forEach(function(e){ if(/^(Will|Fort|Ref)$/.test(e.m || "")) by[String(e.n).toLowerCase()] = e; });
    var rows = readRows(), changed = false;
    rows.forEach(function(r){
      var e = by[String(r.n || "").toLowerCase()];
      if(!e || r.k === "skill" || (r.m || "").trim()) return;
      r.m = e.m;
      if(!/\bDC\s*\d/.test(r.d || "")) r.d = detailOf([e.d.replace(/,.*$/, ""), r.d].filter(Boolean).join(", ").replace(/^(DC \d+), \1/, "$1"));
      changed = true;
    });
    if(changed) setRows(cardRows({skills:rows.filter(function(r){ return r.k === "skill"; }).map(function(r){ return {n:r.n, m:r.m}; }),
                                  extras:rows.filter(function(r){ return r.k !== "skill"; })}));
  }
  function sbReset(){
    fillSaves();
    sbSnap = null;
    var d = collect();   /* takes the card's snapshot */
    if(!block.trim() && (d.name || d.ac || d.hp || d.per)) block = genBlock(d);
    sbParse = parseStatBlock(block);
    if(sbEl && document.activeElement === sbEl) sbEl.blur();
    renderBlock();
  }
  if(sbEl){
    sbEl.addEventListener("input", function(){ sbApplySoon(); });
    sbEl.addEventListener("blur", function(){ sbApplySoon.flush ? sbApplySoon.flush() : sbApply(); sbApply(); renderBlock(); });
    $("sbRebuild").addEventListener("click", function(){
      if(block.trim() && !confirm("Rewrite the stat block from the card? Ability text and anything else the card doesn't hold will be lost.")) return;
      block = ""; sbReset(); saveDraft();
    });
  }

  /* ---- stat blocks on the print sheet: after the cards, two columns on portrait pages ---- */
  /* the stat blocks to print: each with its creature's picture (src) and its sheet position (i) */
  function sheetBlocks(){
    var out = [];
    (sheetItems || []).forEach(function(it, i){
      if(it.blank || !it.d || !String(it.d.block || "").trim()) return;
      var d = it.d;
      out.push({t:d.block, i:i, src:d.image || d.imageUrl || (d.imageId ? "/_blob/" + d.imageId : "")});
    });
    return out;
  }
  function sheetBlocksHtml(){
    var list = sheetBlocks(); if(!list.length) return "";
    return '<div class="sbpages"><div class="sbcols">' + list.map(function(b){ return '<div class="sb sbprint">' + sbHtml(b.t, b.src) + '</div>'; }).join("") + '</div></div>';
  }
  /* a picture, upright and small enough for a stat block, for the PDF */
  function imgMini(el){
    try{
      var w = el.naturalWidth || el.width, h = el.naturalHeight || el.height; if(!w || !h) return null;
      var k = Math.min(1, 360 / Math.max(w, h)), cv = document.createElement("canvas");
      cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      cv.getContext("2d").drawImage(el, 0, 0, cv.width, cv.height);
      return {data:TB.canvasData(cv), w:cv.width, h:cv.height};
    }catch(e){ return null; }
  }
  var TRAIT_RGB = {unc:[152,81,61], rar:[0,38,100], uni:[84,22,110], size:[58,122,88], align:[87,98,147], "":[93,0,0]};
  /* Lay out and draw the stat blocks into the PDF. A block that fits a column is never split; one taller
     than a whole column runs on into the next. A rule separates blocks in a column. */
  function drawBlocks(pdf, list){
    if(!list.length) return;
    var PW = 612, PH = 792, M = 36, GAP = 20, CW = (PW - 2 * M - GAP) / 2, SZ = 8.6, LH = SZ * 1.24, IND = 9;
    var fnt = function(fam, style, size){
      var f = fontsLoaded ? fam : (fam === "Serif" ? "times" : "helvetica");
      pdf.setFont(f, fontsLoaded && fam === "Caps" ? "normal" : style); pdf.setFontSize(size);
    };
    var col = 0, y = M;
    pdf.addPage("letter", "portrait");
    var colX = function(){ return M + col * (CW + GAP); };
    var nextCol = function(){ col++; y = M; if(col > 1){ pdf.addPage("letter", "portrait"); col = 0; } };
    var drawMark = function(c, x, yTop, h){
      var g = COSTICO[COST_KEY[c] || "1"];
      g.layers.forEach(function(l){
        if(l.paper) pdf.setFillColor(255, 255, 255); else pdf.setFillColor(0, 0, 0);
        pathSegs(l.p).forEach(function(p){ pdf.lines(p.segs, x + p.start[0] * h / 24, yTop + p.start[1] * h / 24, [h / 24, h / 24], "F", true); });
      });
      pdf.setFillColor(0, 0, 0);
      return h * g.w / 24;
    };
    /* each row as pieces of fixed height with a draw(x, y) */
    var layout = function(text, im){
      var pieces = [], oy = 0, IW = 0, IH2 = 0, ITOP = 0;
      /* the picture: up to an inch wide, under the level, the lines beside it shortened */
      if(im){ var k = Math.min(72 / im.w, 88 / im.h); IW = im.w * k; IH2 = im.h * k; }
      var widthAt = function(top){ return IW && top < ITOP + IH2 + 2 && top + LH > ITOP ? CW - IW - 7 : CW; };
      var add = function(p){ pieces.push(p); oy += p.h; };
      sbModel(text).forEach(function(r){
        if(r.k === "head"){
          pieces.push({h:SZ * 1.9, draw:function(x, yy){
            fnt("Serif", "bold", SZ * 1.35); pdf.setTextColor(0, 0, 0);
            var lv = r.lvl.toUpperCase(), lw = pdf.getTextWidth(lv);
            pdf.text(lv, x + CW - lw, yy + SZ * 1.35);
            var nm = r.name.toUpperCase(), max = CW - lw - 8;
            while(pdf.getTextWidth(nm) > max && pdf.getFontSize() > SZ * 0.8) pdf.setFontSize(pdf.getFontSize() - 0.3);
            pdf.text(nm, x, yy + SZ * 1.35);
            pdf.setLineWidth(0.8); pdf.setDrawColor(0, 0, 0); pdf.line(x, yy + SZ * 1.65, x + CW, yy + SZ * 1.65);
            if(IW){ try{ pdf.addImage(im.data, TB.imgFormat(im.data), x + CW - IW, yy + SZ * 1.9 + 2, IW, IH2, undefined, "FAST"); }catch(e){} }
          }});
          oy += SZ * 1.9; ITOP = oy + 2;
          return;
        }
        if(r.k === "traits"){
          fnt("Caps", "normal", SZ * 0.72);
          var rowsT = [[]], wx = 0, PAD = 3, H = SZ * 1.15;
          var tw0 = widthAt(oy);
          r.traits.forEach(function(t){
            var w = pdf.getTextWidth(t.toUpperCase()) + PAD * 2;
            if(wx + w > tw0 && wx > 0){ rowsT.push([]); wx = 0; }
            rowsT[rowsT.length - 1].push({t:t, x:wx, w:w}); wx += w + 2;
          });
          rowsT.forEach(function(rt){
            add({h:H + 2, draw:function(x, yy){
              fnt("Caps", "normal", SZ * 0.72);
              rt.forEach(function(p){
                var c = TRAIT_RGB[traitTone(p.t)] || TRAIT_RGB[""];
                pdf.setFillColor(c[0], c[1], c[2]); pdf.rect(x + p.x, yy + 1, p.w, H, "F");
                pdf.setTextColor(255, 255, 255); pdf.text(p.t.toUpperCase(), x + p.x + PAD, yy + 1 + H * 0.74);
              });
              pdf.setTextColor(0, 0, 0); pdf.setFillColor(0, 0, 0);
            }});
          });
          return;
        }
        if(r.k === "hr"){
          var hw = widthAt(oy);
          add({h:5, draw:function(x, yy){ pdf.setLineWidth(0.5); pdf.setDrawColor(0, 0, 0); pdf.line(x, yy + 2.5, x + hw, yy + 2.5); }});
          return;
        }
        /* a text line: words and icons wrapped to the column, later lines indented (hanging) */
        var first = r.k === "sub" ? IND : 0, rest = IND, toks = [];
        r.runs.forEach(function(run){
          if(run.ico){ toks.push({ico:run.ico}); return; }
          run.t.split(/(\s+)/).forEach(function(w){ if(w) toks.push({t:w, b:run.b}); });
        });
        var wrapped = [[]], cx = first, IH = SZ * 0.86;
        toks.forEach(function(tk){
          var w;
          if(tk.ico){ var g = COSTICO[COST_KEY[tk.ico] || "1"]; w = IH * g.w / 24 + 1; }
          else{ fnt("Sans", tk.b ? "bold" : "normal", SZ); w = pdf.getTextWidth(tk.t); }
          if(!tk.ico && /^\s+$/.test(tk.t) && !wrapped[wrapped.length - 1].length) return;
          if(cx + w > widthAt(oy + (wrapped.length - 1) * LH) && wrapped[wrapped.length - 1].length){
            if(!tk.ico && /^\s+$/.test(tk.t)) return;
            wrapped.push([]); cx = rest;
          }
          wrapped[wrapped.length - 1].push({tk:tk, x:cx, w:w}); cx += w;
        });
        wrapped.forEach(function(ln){
          add({h:LH, draw:function(x, yy){
            ln.forEach(function(p){
              if(p.tk.ico) drawMark(p.tk.ico, x + p.x, yy + LH - SZ * 0.24 - IH, IH);
              else{ fnt("Sans", p.tk.b ? "bold" : "normal", SZ); pdf.setTextColor(0, 0, 0); pdf.text(p.tk.t, x + p.x, yy + LH - SZ * 0.24); }
            });
          }});
        });
      });
      /* a short block still clears its picture */
      if(IW && oy < ITOP + IH2 + 3) pieces.push({h:ITOP + IH2 + 3 - oy, draw:function(){}});
      return pieces;
    };
    list.forEach(function(b){
      var pieces = layout(b.t, b.img), total = pieces.reduce(function(s, p){ return s + p.h; }, 0);
      var sep = y > M ? 10 : 0;
      if(y + sep + total > PH - M && total <= PH - 2 * M) { nextCol(); sep = 0; }
      if(sep){ pdf.setLineWidth(1.2); pdf.setDrawColor(0, 0, 0); pdf.line(colX(), y + 4, colX() + CW, y + 4); y += sep; }
      pieces.forEach(function(p){
        if(y + p.h > PH - M) nextCol();
        p.draw(colX(), y); y += p.h;
      });
      y += 4;
    });
  }

  /* ---------------- views ---------------- */
  function showView(name){
    ["editor","library","sheet"].forEach(function(v){
      $(v + "View").hidden = v !== name;
      document.querySelectorAll('.bar-group[data-for="' + v + '"]').forEach(function(g){ g.hidden = v !== name; });
    });
    document.querySelectorAll("[data-view]").forEach(function(b){ b.setAttribute("aria-pressed", b.dataset.view === name ? "true" : "false"); });
    if(name === "library") renderGallery();
    if(name === "sheet") renderSheet();
    if(name === "editor") refresh();
    try{ localStorage.setItem("pf2e-init-view", name); }catch(e){}
  }
  document.querySelectorAll("[data-view]").forEach(function(b){ b.addEventListener("click", function(){ showView(b.dataset.view); }); });

  /* ---------------- theme ---------------- */
  function setTheme(t){
    if(t) document.documentElement.setAttribute("data-theme", t); else document.documentElement.removeAttribute("data-theme");
    document.querySelectorAll("button[data-theme]").forEach(function(b){ b.setAttribute("aria-pressed", b.dataset.theme === (t || "") ? "true" : "false"); });
    try{ localStorage.setItem("pf2e-init-theme", t || ""); }catch(e){}
  }
  document.querySelectorAll("button[data-theme]").forEach(function(b){ b.addEventListener("click", function(){ setTheme(b.dataset.theme); }); });
  try{ setTheme(localStorage.getItem("pf2e-init-theme") || ""); }catch(e){}

  /* ---------------- start ---------------- */
  $("opts").open = window.innerWidth > 760;
  try{ sortMode = localStorage.getItem("pf2e-init-sort") || "created"; }catch(e){}
  document.querySelectorAll("[data-sort]").forEach(function(x){ x.setAttribute("aria-pressed", x.dataset.sort === sortMode ? "true" : "false"); });
  var draft = null;
  try{ draft = JSON.parse(localStorage.getItem(DRAFT)); }catch(e){}
  /* tool.html#new (Next Session's "New card"): open straight on a blank card, not the saved draft */
  var wantNew = location.hash === "#new";
  if(wantNew) draft = null;
  if(draft && (draft.name || draft.ac || draft.hp || draft.image || draft.picStored || draft.imageId)){ if(!draft.zoom) draft.zoom = fitZoom(); load(draft); }
  else{ var ex = JSON.parse(JSON.stringify(EXAMPLE)); ex.zoom = fitZoom(); load(ex); }
  TB.restorePic(DRAFT, draft, function(p){
    if(img.data) return;
    setImage({src:p.imageSrc || img.src || p.image || "", data:p.image || "", id:img.id, meta:img.meta, dirty:img.dirty});
    refresh();
  });
  Lib.start();
  var lastView = "editor";
  try{ lastView = localStorage.getItem("pf2e-init-view") || "editor"; }catch(e){}
  showView(lastView === "sheet" ? "library" : lastView);
  if(wantNew){ try{ history.replaceState(null, "", location.pathname + location.search); }catch(e){} $("newCard").click(); }
  /* fonts arrive after first paint; fit again once they do */
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ refresh(); });
})();

/* Toolbag tool switcher (site build): close on outside click or Escape. */
(function(){
  var sw = document.getElementById("toolSwitch"); if(!sw) return;
  document.addEventListener("click", function(e){ if(sw.open && !sw.contains(e.target)) sw.open = false; });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && sw.open){ sw.open = false; sw.querySelector("summary").focus(); } });
})();
