/**
 * Smart TVs keep the browser they were sold with, so a 2023 TV is years behind any phone. Tailwind
 * puts every rule inside @layer, which those browsers skip whole: the TV showed plain text.
 *
 * This runs after Tailwind. It unwraps the layers, which are already written in order, and names
 * the sides, since the site only reads left to right. Everything else sits behind an @supports that
 * is only true on old browsers. Check a change with scripts/old-browser.mjs, back to Chrome 68.
 */
const BEFORE = {
  clamp: "not (width: clamp(1px, 1px, 1px))", // Chrome 79
  flexGap: "not (color: revert)", // Chrome 84, the same version that brought gap to flex
  where: "not selector(:where(*))", // Chrome 88
  clip: "not (overflow: clip)", // Chrome 90
  move: "not (translate: none)", // Chrome 104
  defaults: "not (translate: none)", // See @property below.
};

/** Splits on commas, or spaces, that are not inside brackets. */
function split(text, mark = ",") {
  const parts = [""];
  let depth = 0;
  for (const char of text) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === mark && depth === 0) parts.push("");
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Replaces every `name(...)` with `swap(what is inside)`, working from the outside in. */
function unwrap(text, name, swap) {
  for (let from = text.indexOf(`${name}(`); from >= 0; from = text.indexOf(`${name}(`, from)) {
    const start = from + name.length + 1;
    let end = start;
    for (let depth = 1; depth > 0; end++) {
      if (text[end] === "(") depth++;
      if (text[end] === ")") depth--;
    }
    text = text.slice(0, from) + swap(text.slice(start, end - 1)) + text.slice(end);
  }
  return text;
}
const first = (inside) => split(inside)[0];
const plain = (selector) => unwrap(unwrap(selector, ":where", first), ":is", first);

const SIDES = { inline: ["left", "right"], block: ["top", "bottom"] };
const SIDE_PROP = /^(margin|padding|inset|border)-(inline|block)(?:-(start|end))?(-width|-style|-color)?$/;

/** `padding-inline: 1px 2px` becomes `padding-left: 1px; padding-right: 2px`. The short form is from Chrome 87. */
function nameSides(node) {
  const [, box, axis, end, detail = ""] = SIDE_PROP.exec(node.prop);
  const isOneValue = end || (box === "border" && !detail); // `border-inline: 1px solid red`
  const values = isOneValue ? [node.value] : split(node.value, " ");
  SIDES[axis].forEach((side, i) => {
    if (end && end !== ["start", "end"][i]) return;
    const prop = box === "inset" ? side : `${box}-${side}${detail}`;
    node.before(node.clone({ prop, value: values[i] ?? values[0] }));
  });
  node.remove();
}

/** What a rule's `translate`, `scale` and `rotate` come to as one `transform`. */
function transformOf(rule) {
  const parts = [];
  rule.each((node) => {
    if (node.type !== "decl" || !["translate", "scale", "rotate"].includes(node.prop)) return;
    if (node.value !== "none") parts.push(`${node.prop}(${split(node.value, " ").join(", ")})`);
  });
  return parts.join(" ");
}

export default function oldBrowsers() {
  return {
    postcssPlugin: "bunot-old-browsers",
    OnceExit(root, { AtRule, Rule, Declaration }) {
      const decl = (prop, value) => new Declaration({ prop, value });
      /** Adds a rule for old browsers right after `rule`, so it keeps its place in the order. */
      const patch = (rule, when, nodes, { selector = rule.selector, media } = {}) => {
        const block = new AtRule({ name: "supports", params: BEFORE[when], source: rule.source });
        let inside = block;
        if (media) {
          inside = new AtRule({ name: "media", params: media, source: rule.source });
          block.append(inside);
        }
        inside.append(new Rule({ selector, nodes, source: rule.source }));
        rule.after(block);
      };

      root.walkAtRules("layer", (layer) => {
        if (layer.params === "properties") {
          layer.walkRules((rule) => {
            const block = new AtRule({ name: "supports", params: BEFORE.defaults, source: rule.source });
            block.append(rule.clone({ selector: "*, :before, :after" }));
            layer.before(block);
          });
        }
        if (layer.nodes?.length) layer.replaceWith(layer.nodes);
        else layer.remove();
      });
      // Tailwind keeps its default values in @property. Chrome 85 to 87, on every 2022 TV, crashes on
      // the second page that has it, so only new browsers see it and the rest get the plain defaults.
      const registered = new AtRule({ name: "supports", params: "(translate: none)", source: root.source });
      root.walkAtRules("property", (rule) => void registered.append(rule));
      if (registered.nodes?.length) root.append(registered);

      root.walkDecls(SIDE_PROP, nameSides);
      root.walkDecls(/height$/, (node) => {
        const older = node.value.replace(/(\d)[dsl]vh\b/g, "$1vh"); // Chrome 108
        if (older !== node.value) node.before(node.clone({ value: older }));
      });

      const rules = [];
      root.walkRules((rule) => {
        const isKeyframe = rule.parent.type === "atrule" && /keyframes$/.test(rule.parent.name);
        // `pnpm dev` keeps rules nested. Old browsers only ever get the production build.
        if (!isKeyframe && !rule.selector.includes("&")) rules.push(rule);
      });
      for (const rule of rules) {
        // One unknown selector makes a browser drop the whole rule, and this one is in the reset.
        const odd = "::file-selector-button";
        const known = rule.selectors.filter((s) => !s.includes(odd));
        if (known.length > 0 && known.length < rule.selectors.length) {
          rule.before(rule.clone({ selectors: known }));
          rule.selectors = rule.selectors.filter((s) => s.includes(odd));
          continue;
        }

        const clamped = [];
        const clipped = [];
        const gaps = {};
        rule.each((node) => {
          if (node.type !== "decl") return;
          if (node.value.includes("clamp(")) clamped.push(node);
          if (node.prop.startsWith("overflow") && node.value === "clip") clipped.push(decl(node.prop, "hidden"));
          if (node.prop === "gap") gaps.x = gaps.y = node.value;
          if (node.prop === "column-gap") gaps.x = node.value;
          if (node.prop === "row-gap") gaps.y = node.value;
        });

        // Each patch goes directly after the rule, so the ones that must win are added first.
        if (clipped.length > 0) patch(rule, "clip", clipped);
        if (gaps.y) {
          patch(rule, "flexGap", [decl("margin-top", gaps.y)], {
            selector: rule.selectors.map((s) => `${s}.flex-col>*+*`).join(),
          });
        }
        if (gaps.x) {
          patch(rule, "flexGap", [decl("margin-left", gaps.x)], {
            selector: rule.selectors.flatMap((s) => [`${s}.flex:not(.flex-col)>*+*`, `${s}.inline-flex>*+*`]).join(),
          });
        }
        if (clamped.length > 0) {
          const use = (part) =>
            clamped.map((node) => decl(node.prop, unwrap(node.value, "clamp", (inside) => split(inside)[part])));
          // The window width where each end takes over: 4rem at 8vw is 800px.
          const [, low, middle, high] =
            /clamp\(([\d.]+)rem,\s*([\d.]+)vw,\s*([\d.]+)rem\)/.exec(clamped[0].value)?.map(Number) ?? [];
          if (middle) {
            const width = (rem) => `${Math.round((rem * 1600) / middle)}px`;
            patch(rule, "clamp", use(2), { media: `(min-width: ${width(high)})` });
            patch(rule, "clamp", use(0), { media: `(max-width: ${width(low)})` });
          }
          patch(rule, "clamp", use(1));
        }
        const transform = transformOf(rule);
        if (transform) {
          // Inside scale(), a percentage is as new as the property is.
          const scales = rule.nodes
            .filter((n) => n.type === "decl" && n.prop.startsWith("--tw-scale-") && n.value.endsWith("%"))
            .map((n) => decl(n.prop, String(parseFloat(n.value) / 100)));
          patch(rule, "move", [...scales, decl("transform", transform)]);
        }
        if (/:(where|is)\(/.test(rule.selector)) {
          const nodes = rule.nodes.map((n) => n.clone());
          if (transform) nodes.push(decl("transform", transform));
          patch(rule, "where", nodes, { selector: rule.selectors.map(plain).join() });
        }
      }
    },
  };
}
oldBrowsers.postcss = true;
