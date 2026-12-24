/** @jest-environment jsdom */
const React = require("react");
const { render } = require("@testing-library/react");
const Mic = require("../frontend/src/Mic").default;

test("soundwave paths use stable subpixel precision across rendering engines", () => {
  const { container } = render(React.createElement(Mic));
  const paths = container.querySelectorAll("g[stroke] path");
  expect(paths).toHaveLength(89);
  for (const path of paths) {
    expect(path.getAttribute("d")).toMatch(
      /^M\d+ \d+(?:\.\d{1,3})?v\d+(?:\.\d{1,3})?$/,
    );
  }
  // Node and Edge originally disagreed on the last decimals of this bar.
  expect(paths[63].getAttribute("d")).toBe("M388 224.810v48.381");
});
